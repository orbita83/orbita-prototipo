import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FocusWorld } from '../types';
import { buildPlanetRig, type PlanetRig } from '../three/planetBuilder';
import { ResilientImage } from './ResilientImage';

interface PlanetStage3DProps {
  world: FocusWorld;
  progress: number; // 0..1
  running: boolean;
  reduceMotion: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function PlanetStage3D({
  world,
  progress,
  running,
  reduceMotion,
}: PlanetStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Refs synced on render so the WebGL loop reads fresh props without remounting
  const progressRef = useRef(progress);
  const runningRef = useRef(running);
  const worldRef = useRef(world);

  progressRef.current = progress;
  runningRef.current = running;
  worldRef.current = world;

  // Imperative hook to swap planet geometry when world.id changes
  const swapWorldRef = useRef<((nextWorld: FocusWorld) => void) | null>(null);

  useEffect(() => {
    if (reduceMotion) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 300;
    const height = container.clientHeight || 300;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Scene & Camera (Fixed Zen framing — no manual camera controls)
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.55, 5.4);
    camera.lookAt(0, 0, 0);

    // Procedural Studio Environment Map for metallic brass, crystals & ocean clearcoat
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // Balanced 3-Point Space Lighting (warm key + cool hemisphere + crisp rim)
    const keyLight = new THREE.DirectionalLight(0xfff1d0, 2.3);
    keyLight.position.set(4.5, 3.2, 4.2);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 1.35);
    rimLight.position.set(-4.2, -1.8, -3.5);
    scene.add(rimLight);

    // Subtle deep-space background starfield (InstancedMesh)
    const starCount = 80;
    const starGeo = new THREE.SphereGeometry(0.018, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const starsMesh = new THREE.InstancedMesh(starGeo, starMat, starCount);
    starsMesh.frustumCulled = false;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const angle = (i / starCount) * Math.PI * 2 * 3.7;
      const dist = 3.2 + ((i * 29) % 100) / 100 * 5.0;
      const y = (((i * 43) % 100) / 100 - 0.5) * 6.5;
      dummy.position.set(Math.cos(angle) * dist, y, -2.5 - ((i * 17) % 100) / 100 * 4.5);
      const s = 0.5 + ((i * 19) % 100) / 100 * 1.1;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      starsMesh.setMatrixAt(i, dummy.matrix);
    }
    starsMesh.instanceMatrix.needsUpdate = true;
    scene.add(starsMesh);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Active procedural planet rig
    let activeRig: PlanetRig = buildPlanetRig(worldRef.current, maxAniso, isSoftwareGl);
    scene.add(activeRig.group);

    // Pre-warm shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    swapWorldRef.current = (nextWorld: FocusWorld) => {
      scene.remove(activeRig.group);
      activeRig.dispose();
      activeRig = buildPlanetRig(nextWorld, maxAniso, isSoftwareGl);
      scene.add(activeRig.group);
    };

    // Context loss handling
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, Math.floor(entry.contentRect.width));
        const h = Math.max(120, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop with software-WebGL afterDraw pacing
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        timeoutId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      starsMesh.rotation.y += delta * 0.015;
      activeRig.update(progressRef.current, delta, elapsed, runningRef.current);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      swapWorldRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      scene.remove(activeRig.group);
      activeRig.dispose();
      starGeo.dispose();
      starMat.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reduceMotion]);

  // Seamlessly swap 3D planet geometry when equipped world changes
  useEffect(() => {
    if (swapWorldRef.current) {
      swapWorldRef.current(world);
    }
  }, [world]);

  if (reduceMotion || webglFailed) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6">
        <div className="w-48 h-48 rounded-full overflow-hidden border border-white/15 bg-[#0B101E] shadow-2xl">
          <ResilientImage
            src={world.image}
            alt={world.name}
            fallbackLabel={world.name}
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label={`Planeta 3D ${world.name} (${world.archetypeLabel}) em rotação zen`}
      className="w-full h-full select-none pointer-events-none"
    />
  );
}
