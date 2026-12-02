import * as THREE from 'three';
import type { FocusWorld } from '../types';
import {
  createCrystalTextures,
  createGardenTextures,
  createGasGiantTextures,
  createMoonTexture,
  createOceanTextures,
  createRockyTextures,
} from './planetTextures';

export interface PlanetRig {
  group: THREE.Group;
  update: (targetProgress: number, delta: number, elapsed: number, running: boolean) => void;
  dispose: () => void;
}

interface DebrisParticle {
  angle: number;
  radius: number;
  height: number;
  speed: number;
  scale: number;
  rotSpeed: number;
}

interface MoonEntry {
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  baseRadius: number;
  orbitSpeed: number;
  phase: number;
  unlockStart: number;
  unlockEnd: number;
}

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Creates RingGeometry with radial UVs (U=0 inner -> U=1 outer) so band textures map cleanly */
function createRadialRingGeometry(innerR: number, outerR: number, segments = 80): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerR, outerR, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.sqrt(x * x + y * y);
    const u = THREE.MathUtils.clamp((r - innerR) / (outerR - innerR), 0, 1);
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Builds a composite 3D planet rig with archetype-specific 4-stage formation & orbiting moons */
export function buildPlanetRig(
  world: FocusWorld,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): PlanetRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const group = new THREE.Group();

  // Tilted planetary axis container
  const axialTiltGroup = new THREE.Group();
  axialTiltGroup.rotation.z = world.axialTilt;
  group.add(axialTiltGroup);

  // Main rotating body around local Y axis
  const spinGroup = new THREE.Group();
  axialTiltGroup.add(spinGroup);

  const planetRadius = 1.05;
  const segs = isSoftwareGl ? 36 : 56;
  const coreSphereGeo = track(new THREE.SphereGeometry(planetRadius, segs, segs));

  // Shared inner seed/proto-core glow (visible during Stage 1 accretion/vortex)
  const seedGeo = track(new THREE.SphereGeometry(0.42, 24, 24));
  const seedMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.auraAccent),
      emissive: new THREE.Color(world.archetype === 'gas' ? '#f5c451' : world.auraAccent),
      emissiveIntensity: 1.6,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const seedMesh = new THREE.Mesh(seedGeo, seedMat);
  spinGroup.add(seedMesh);

  // Archetype-specific parts references
  let mainMaterial: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  let mainMesh: THREE.Mesh;
  let cloudMesh: THREE.Mesh | null = null;
  let cloudMat: THREE.MeshStandardMaterial | null = null;
  let atmosphereMat: THREE.MeshBasicMaterial | null = null;
  let atmosphereMesh: THREE.Mesh | null = null;
  let ringMesh: THREE.Mesh | null = null;
  let ringMat: THREE.MeshStandardMaterial | null = null;
  let accentGroup: THREE.Group | null = null;
  const crystalSpires: { mesh: THREE.Mesh; targetScale: number }[] = [];
  const moons: MoonEntry[] = [];

  // ── 1. BUILD PLANET CORE & ARCHETYPE LAYERS ──────────────────────────────
  if (world.archetype === 'rocky') {
    const tex = createRockyTextures(maxAnisotropy);
    track(tex.albedo);
    track(tex.bump);
    track(tex.magmaEmissive);

    mainMaterial = track(
      new THREE.MeshStandardMaterial({
        map: tex.albedo,
        bumpMap: tex.bump,
        bumpScale: 0.045,
        emissiveMap: tex.magmaEmissive,
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 0,
        roughness: 0.84,
        metalness: 0.08,
      }),
    );
    mainMesh = new THREE.Mesh(coreSphereGeo, mainMaterial);
    spinGroup.add(mainMesh);

    // Subtle indigo atmosphere shell (Stage 3-4)
    const atmoGeo = track(new THREE.SphereGeometry(planetRadius * 1.07, 32, 32));
    atmosphereMat = track(
      new THREE.MeshBasicMaterial({
        color: '#818cf8',
        transparent: true,
        opacity: 0,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    atmosphereMesh = new THREE.Mesh(atmoGeo, atmosphereMat);
    spinGroup.add(atmosphereMesh);

    // Fine engraved brass orbital ring (Stage 4)
    const ringGeo = track(new THREE.TorusGeometry(planetRadius * 1.56, 0.022, 14, 96));
    ringMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f5c451',
        emissive: '#f5c451',
        emissiveIntensity: 0.25,
        metalness: 0.9,
        roughness: 0.22,
        transparent: true,
        opacity: 0,
      }),
    );
    ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2 - 0.14;
    axialTiltGroup.add(ringMesh);

    // Miniature 3-part brass observatory dome resting flush on north-east ridge (Stage 4)
    accentGroup = new THREE.Group();
    const baseGeo = track(new THREE.CylinderGeometry(0.14, 0.17, 0.08, 16));
    const domeGeo = track(new THREE.SphereGeometry(0.13, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const scopeGeo = track(new THREE.CylinderGeometry(0.025, 0.032, 0.16, 10));
    const brassMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f5c451',
        emissive: '#f59e0b',
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.25,
      }),
    );
    const baseMesh = new THREE.Mesh(baseGeo, brassMat);
    const domeMesh = new THREE.Mesh(domeGeo, brassMat);
    domeMesh.position.y = 0.035;
    const scopeMesh = new THREE.Mesh(scopeGeo, brassMat);
    scopeMesh.position.set(0.08, 0.11, 0);
    scopeMesh.rotation.z = -0.65;
    accentGroup.add(baseMesh, domeMesh, scopeMesh);
    // Position flush on upper hemisphere
    accentGroup.position.set(0.42, planetRadius * 0.91, 0.22);
    accentGroup.rotation.z = -0.42;
    accentGroup.rotation.x = 0.2;
    accentGroup.scale.setScalar(0.001);
    spinGroup.add(accentGroup);
  } else if (world.archetype === 'gas') {
    const tex = createGasGiantTextures(maxAnisotropy);
    track(tex.albedo);
    track(tex.ringMap);

    mainMaterial = track(
      new THREE.MeshStandardMaterial({
        map: tex.albedo,
        emissive: new THREE.Color('#c9963b'),
        emissiveIntensity: 0.22,
        roughness: 0.62,
        metalness: 0.05,
      }),
    );
    mainMesh = new THREE.Mesh(coreSphereGeo, mainMaterial);
    // Gas giants are slightly oblate from rapid rotation
    mainMesh.scale.set(1.06, 0.95, 1.06);
    spinGroup.add(mainMesh);

    // Warm golden atmospheric glow
    const atmoGeo = track(new THREE.SphereGeometry(planetRadius * 1.1, 32, 32));
    atmosphereMat = track(
      new THREE.MeshBasicMaterial({
        color: '#f5c451',
        transparent: true,
        opacity: 0,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    atmosphereMesh = new THREE.Mesh(atmoGeo, atmosphereMat);
    spinGroup.add(atmosphereMesh);

    // Dual Saturn-style translucent radial rings (Stage 3-4)
    const ringGeo = track(createRadialRingGeometry(planetRadius * 1.32, planetRadius * 2.08, 96));
    ringMat = track(
      new THREE.MeshStandardMaterial({
        map: tex.ringMap,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        roughness: 0.48,
        metalness: 0.2,
        depthWrite: false,
      }),
    );
    ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2 - 0.12;
    axialTiltGroup.add(ringMesh);
  } else if (world.archetype === 'crystal') {
    const tex = createCrystalTextures(maxAnisotropy);
    track(tex.albedo);
    track(tex.veinEmissive);

    mainMaterial = track(
      new THREE.MeshPhysicalMaterial({
        map: tex.albedo,
        emissiveMap: tex.veinEmissive,
        emissive: new THREE.Color('#f5c451'),
        emissiveIntensity: 0.6,
        roughness: 0.26,
        metalness: 0.15,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
      }),
    );
    mainMesh = new THREE.Mesh(coreSphereGeo, mainMaterial);
    spinGroup.add(mainMesh);

    // Crystal spire clusters emerging from poles & ridges (Stage 3-4)
    const crystalGeo = track(new THREE.ConeGeometry(0.11, 0.42, 6));
    crystalGeo.translate(0, 0.18, 0);
    const crystalMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#fde68a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.48,
        roughness: 0.14,
        metalness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
    );

    const spireDirs: [number, number, number, number][] = [
      [0, 1, 0, 1.25],
      [0.24, 0.95, 0.15, 0.95],
      [-0.22, 0.95, -0.18, 0.85],
      [0.12, 0.92, -0.28, 0.78],
      [-0.18, 0.92, 0.24, 0.82],
      [0.86, 0.32, 0.36, 0.65],
      [-0.82, -0.28, 0.44, 0.62],
      [0.35, -0.88, -0.24, 0.72],
      [-0.32, -0.9, 0.22, 0.66],
      [0.45, 0.3, -0.82, 0.64],
    ];

    const up = new THREE.Vector3(0, 1, 0);
    spireDirs.forEach(([x, y, z, scale]) => {
      const dir = new THREE.Vector3(x, y, z).normalize();
      const mesh = new THREE.Mesh(crystalGeo, crystalMat);
      mesh.position.copy(dir).multiplyScalar(planetRadius * 0.95);
      mesh.quaternion.setFromUnitVectors(up, dir);
      mesh.scale.setScalar(0.001);
      spinGroup.add(mesh);
      crystalSpires.push({ mesh, targetScale: scale });
    });

    // Brass astrolabe ring (Stage 4)
    const ringGeo = track(new THREE.TorusGeometry(planetRadius * 1.62, 0.028, 12, 96));
    ringMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f5c451',
        emissive: '#f5c451',
        emissiveIntensity: 0.22,
        metalness: 0.92,
        roughness: 0.18,
        transparent: true,
        opacity: 0,
      }),
    );
    ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2 - 0.35;
    ringMesh.rotation.y = 0.25;
    axialTiltGroup.add(ringMesh);

    const atmoGeo = track(new THREE.SphereGeometry(planetRadius * 1.09, 32, 32));
    atmosphereMat = track(
      new THREE.MeshBasicMaterial({
        color: '#60a5fa',
        transparent: true,
        opacity: 0,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    atmosphereMesh = new THREE.Mesh(atmoGeo, atmosphereMat);
    spinGroup.add(atmosphereMesh);
  } else if (world.archetype === 'garden') {
    const tex = createGardenTextures(maxAnisotropy);
    track(tex.albedo);
    track(tex.lanternEmissive);
    track(tex.clouds);

    mainMaterial = track(
      new THREE.MeshStandardMaterial({
        map: tex.albedo,
        emissiveMap: tex.lanternEmissive,
        emissive: new THREE.Color('#fde68a'),
        emissiveIntensity: 0,
        roughness: 0.72,
        metalness: 0.06,
      }),
    );
    mainMesh = new THREE.Mesh(coreSphereGeo, mainMaterial);
    spinGroup.add(mainMesh);

    // Independent cloud sphere (Stage 3-4)
    const cloudGeo = track(new THREE.SphereGeometry(planetRadius * 1.035, 36, 36));
    cloudMat = track(
      new THREE.MeshStandardMaterial({
        map: tex.clouds,
        transparent: true,
        opacity: 0,
        roughness: 0.95,
        metalness: 0,
        depthWrite: false,
      }),
    );
    cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    spinGroup.add(cloudMesh);

    const atmoGeo = track(new THREE.SphereGeometry(planetRadius * 1.08, 32, 32));
    atmosphereMat = track(
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    atmosphereMesh = new THREE.Mesh(atmoGeo, atmosphereMat);
    spinGroup.add(atmosphereMesh);

    // Delicate brass pavilion halo ring (Stage 4)
    const ringGeo = track(new THREE.TorusGeometry(planetRadius * 1.54, 0.02, 12, 96));
    ringMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f5c451',
        metalness: 0.88,
        roughness: 0.24,
        transparent: true,
        opacity: 0,
      }),
    );
    ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2 - 0.1;
    axialTiltGroup.add(ringMesh);
  } else {
    // Ocean archetype (Mar Sereno de Vela)
    const tex = createOceanTextures(maxAnisotropy);
    track(tex.albedo);
    track(tex.currentsEmissive);
    track(tex.clouds);
    track(tex.mistRing);

    mainMaterial = track(
      new THREE.MeshPhysicalMaterial({
        map: tex.albedo,
        emissiveMap: tex.currentsEmissive,
        emissive: new THREE.Color('#7dd3fc'),
        emissiveIntensity: 0.25,
        roughness: 0.18,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      }),
    );
    mainMesh = new THREE.Mesh(coreSphereGeo, mainMaterial);
    spinGroup.add(mainMesh);

    // Serene mist clouds
    const cloudGeo = track(new THREE.SphereGeometry(planetRadius * 1.032, 36, 36));
    cloudMat = track(
      new THREE.MeshStandardMaterial({
        map: tex.clouds,
        transparent: true,
        opacity: 0,
        roughness: 0.9,
        depthWrite: false,
      }),
    );
    cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    spinGroup.add(cloudMesh);

    // Shimmering stardust mist ring (Stage 4)
    const ringGeo = track(createRadialRingGeometry(planetRadius * 1.38, planetRadius * 1.85, 84));
    ringMat = track(
      new THREE.MeshStandardMaterial({
        map: tex.mistRing,
        emissive: '#38bdf8',
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2 - 0.22;
    axialTiltGroup.add(ringMesh);

    const atmoGeo = track(new THREE.SphereGeometry(planetRadius * 1.08, 32, 32));
    atmosphereMat = track(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    atmosphereMesh = new THREE.Mesh(atmoGeo, atmosphereMat);
    spinGroup.add(atmosphereMesh);
  }

  // ── 2. PROTOPLANETARY ACCRETION / VORTEX DEBRIS (InstancedMesh) ──────────
  const debrisCount = world.archetype === 'gas' || world.archetype === 'ocean' ? 84 : 68;
  const debrisGeo =
    world.archetype === 'crystal'
      ? track(new THREE.OctahedronGeometry(0.065, 0))
      : world.archetype === 'gas' || world.archetype === 'ocean'
        ? track(new THREE.SphereGeometry(0.055, 8, 8))
        : track(new THREE.DodecahedronGeometry(0.065, 0));

  const debrisMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: world.archetype === 'crystal' ? 0.2 : 0.78,
      metalness: world.archetype === 'crystal' ? 0.45 : 0.12,
      emissive: new THREE.Color(world.auraAccent),
      emissiveIntensity: world.archetype === 'rocky' ? 0.5 : 0.35,
    }),
  );

  const debrisInstanced = new THREE.InstancedMesh(debrisGeo, debrisMat, debrisCount);
  debrisInstanced.frustumCulled = false;

  const debrisData: DebrisParticle[] = [];
  const paletteHex =
    world.archetype === 'gas'
      ? ['#f5c451', '#818cf8', '#fde68a', '#6366f1']
      : world.archetype === 'crystal'
        ? ['#60a5fa', '#fde68a', '#93c5fd', '#f5c451']
        : world.archetype === 'ocean'
          ? ['#bae6fd', '#38bdf8', '#e0f2fe', '#fde68a']
          : ['#64748b', '#94a3b8', '#f59e0b', '#475569'];

  for (let i = 0; i < debrisCount; i++) {
    const t = i / debrisCount;
    const angle = t * Math.PI * 2 * 5 + (i % 7) * 0.4;
    const radius = 0.85 + ((i * 19) % 100) / 100 * 1.15;
    const height =
      world.archetype === 'gas'
        ? (((i * 31) % 100) / 100 - 0.5) * 0.38
        : (((i * 31) % 100) / 100 - 0.5) * 0.95;
    debrisData.push({
      angle,
      radius,
      height,
      speed: 0.45 + ((i * 13) % 100) / 100 * 0.75,
      scale: 0.55 + ((i * 23) % 100) / 100 * 0.95,
      rotSpeed: 0.8 + ((i * 17) % 100) / 100 * 1.4,
    });
    _color.set(paletteHex[i % paletteHex.length]);
    debrisInstanced.setColorAt(i, _color);
  }
  if (debrisInstanced.instanceColor) {
    debrisInstanced.instanceColor.needsUpdate = true;
  }
  axialTiltGroup.add(debrisInstanced);

  // ── 3. ORBITING MOONS (1 or 2 per planet, emerging at Stage 3-4) ─────────
  const moonTex = track(
    createMoonTexture(
      world.archetype === 'garden'
        ? '#f5d07a'
        : world.archetype === 'crystal'
          ? '#93c5fd'
          : '#cbd5e1',
      maxAnisotropy,
    ),
  );

  for (let m = 0; m < world.moonCount; m++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = m === 0 ? 0.24 : -0.34;
    pivot.rotation.x = m === 0 ? 0.16 : -0.2;
    group.add(pivot);

    const moonGeo =
      world.archetype === 'crystal'
        ? track(new THREE.OctahedronGeometry(0.18, 1))
        : track(new THREE.SphereGeometry(m === 0 ? 0.17 : 0.125, 22, 22));

    const moonMat = track(
      new THREE.MeshStandardMaterial({
        map: moonTex,
        roughness: world.archetype === 'crystal' ? 0.22 : 0.78,
        metalness: world.archetype === 'crystal' ? 0.35 : 0.08,
        emissive: new THREE.Color(world.archetype === 'garden' ? '#f5c451' : world.auraAccent),
        emissiveIntensity: world.archetype === 'garden' ? 0.45 : 0.12,
      }),
    );

    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.scale.setScalar(0.001);
    pivot.add(moonMesh);

    // Subtle orbital hairline path for the moon
    const orbitR = m === 0 ? (world.archetype === 'gas' ? 2.28 : 1.78) : 2.02;
    moons.push({
      pivot,
      mesh: moonMesh,
      baseRadius: orbitR,
      orbitSpeed: m === 0 ? 0.62 : -0.88,
      phase: m === 0 ? 0.6 : 3.4,
      unlockStart: m === 0 ? 0.48 : 0.72,
      unlockEnd: m === 0 ? 0.72 : 0.94,
    });
  }

  // Smoothly damped visual progress (0..1) so preview button jumps animate fluidly!
  let visualProgress = 0;

  const update = (targetProgress: number, delta: number, elapsed: number, running: boolean) => {
    const clampedTarget = THREE.MathUtils.clamp(targetProgress, 0, 1);
    visualProgress = THREE.MathUtils.damp(visualProgress, clampedTarget, 4.5, delta);
    const p = visualProgress;

    // 1. Axial spin (gentle zen spin always; slightly livelier when focus is active)
    const spinRate =
      (world.archetype === 'gas' ? 0.44 : 0.28) * (running ? 1.25 : 0.7);
    spinGroup.rotation.y += delta * spinRate;

    // Stage curves:
    // Stage 1 (0.00..0.25): Proto-accretion / spiral vortex
    // Stage 2 (0.25..0.50): Core condensation / magma crust / ocean fill
    // Stage 3 (0.50..0.75): Atmosphere, clouds, crystals, bands, first moon
    // Stage 4 (0.75..1.00): Rings, final details, second moon, full radiance
    const bodyGrowth =
      world.archetype === 'gas'
        ? THREE.MathUtils.lerp(0.28, 1.0, smoothstep(0.05, 0.56, p))
        : THREE.MathUtils.lerp(0.24, 1.0, smoothstep(0.06, 0.52, p));

    if (world.archetype === 'gas') {
      mainMesh.scale.set(1.06 * bodyGrowth, 0.95 * bodyGrowth, 1.06 * bodyGrowth);
    } else {
      mainMesh.scale.setScalar(bodyGrowth);
    }

    // Proto-seed fades as main sphere overtakes it
    const seedFade = 1 - smoothstep(0.2, 0.48, p);
    seedMesh.visible = seedFade > 0.02;
    seedMat.opacity = seedFade * 0.92;
    seedMesh.scale.setScalar(0.55 + Math.sin(elapsed * 2.5) * 0.06 + (1 - seedFade) * 0.5);

    // Debris accretion / vortex convergence (Stage 1 prominent, absorbed cleanly by 55%)
    const debrisPresence = 1 - smoothstep(0.18, 0.58, p);
    debrisInstanced.visible = debrisPresence > 0.015;
    if (debrisInstanced.visible) {
      const pullIn = smoothstep(0.0, 0.56, p);
      for (let i = 0; i < debrisCount; i++) {
        const d = debrisData[i];
        const curRadius = THREE.MathUtils.lerp(d.radius, 0.58, pullIn);
        const curAngle = d.angle + elapsed * d.speed * (1 + pullIn * 1.4);
        const curY = d.height * (1 - pullIn * 0.72);
        const curScale = d.scale * debrisPresence;

        _dummy.position.set(
          Math.cos(curAngle) * curRadius,
          curY,
          Math.sin(curAngle) * curRadius,
        );
        _dummy.rotation.set(elapsed * d.rotSpeed, curAngle, elapsed * 0.5);
        _dummy.scale.setScalar(Math.max(0.001, curScale));
        _dummy.updateMatrix();
        debrisInstanced.setMatrixAt(i, _dummy.matrix);
      }
      debrisInstanced.instanceMatrix.needsUpdate = true;
    }

    // Archetype-specific material & structural stage transitions
    if (world.archetype === 'rocky') {
      // Stage 2: Molten magma fissures peak around 38%, then cool cleanly into basalt crust by 72%
      const magmaHeat = smoothstep(0.16, 0.38, p) * (1 - smoothstep(0.46, 0.74, p));
      mainMaterial.emissiveIntensity = magmaHeat * 1.85 + smoothstep(0.75, 1.0, p) * 0.08;
      if (accentGroup) {
        const domeReveal = smoothstep(0.76, 0.96, p);
        accentGroup.visible = domeReveal > 0.01;
        accentGroup.scale.setScalar(Math.max(0.001, domeReveal));
      }
    } else if (world.archetype === 'gas') {
      // Inner amber glow softens as storm bands clarify
      mainMaterial.emissiveIntensity = THREE.MathUtils.lerp(0.65, 0.16, smoothstep(0.25, 0.75, p));
    } else if (world.archetype === 'crystal') {
      mainMaterial.emissiveIntensity = THREE.MathUtils.lerp(0.2, 0.78, smoothstep(0.24, 0.85, p));
      const spireReveal = smoothstep(0.5, 0.84, p);
      for (let i = 0; i < crystalSpires.length; i++) {
        const sp = crystalSpires[i];
        const s = sp.targetScale * spireReveal;
        sp.mesh.visible = s > 0.01;
        sp.mesh.scale.setScalar(Math.max(0.001, s));
      }
    } else if (world.archetype === 'garden') {
      // Warm garden lanterns light up at Stage 4
      mainMaterial.emissiveIntensity = smoothstep(0.72, 0.98, p) * 1.35;
    } else if (world.archetype === 'ocean') {
      mainMaterial.emissiveIntensity = smoothstep(0.45, 0.95, p) * 0.42;
    }

    // Clouds (Garden & Ocean: Stage 3-4)
    if (cloudMesh && cloudMat) {
      const cloudVis = smoothstep(0.44, 0.78, p);
      cloudMesh.visible = cloudVis > 0.01;
      cloudMat.opacity = cloudVis * 0.72;
      cloudMesh.rotation.y += delta * 0.11;
    }

    // Atmosphere halo (Stage 3-4)
    if (atmosphereMesh && atmosphereMat) {
      const atmoVis = smoothstep(0.48, 0.92, p);
      atmosphereMesh.visible = atmoVis > 0.01;
      atmosphereMat.opacity = atmoVis * (world.archetype === 'gas' ? 0.2 : 0.16);
      atmosphereMesh.scale.setScalar(bodyGrowth);
    }

    // Rings (Gas opens at Stage 3; Rocky/Crystal/Garden/Ocean open at Stage 4)
    if (ringMesh && ringMat) {
      const ringStart = world.archetype === 'gas' ? 0.5 : 0.74;
      const ringEnd = world.archetype === 'gas' ? 0.84 : 0.98;
      const ringReveal = smoothstep(ringStart, ringEnd, p);
      ringMesh.visible = ringReveal > 0.01;
      ringMat.opacity = ringReveal * (world.archetype === 'gas' ? 0.92 : 0.88);
      const rScale = THREE.MathUtils.lerp(0.68, 1.0, ringReveal);
      ringMesh.scale.setScalar(rScale);
      ringMesh.rotation.z += delta * 0.08;
    }

    // Orbiting Moons (slide gracefully into orbit at their unlock stage)
    for (let i = 0; i < moons.length; i++) {
      const m = moons[i];
      const mReveal = smoothstep(m.unlockStart, m.unlockEnd, p);
      m.mesh.visible = mReveal > 0.01;
      if (m.mesh.visible) {
        const angle = m.phase + elapsed * m.orbitSpeed;
        const r = THREE.MathUtils.lerp(m.baseRadius * 1.45, m.baseRadius, mReveal);
        m.mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        m.mesh.scale.setScalar(Math.max(0.001, mReveal));
        m.mesh.rotation.y += delta * 0.6;
      }
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}
