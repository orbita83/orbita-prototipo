import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Lock,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Constellation, TaskItem } from '../types';
import { FOCUS_WORLDS } from '../data/initialData';
import { ResilientImage } from './ResilientImage';
import { PlanetStage3D } from './PlanetStage3D';
import { soundEngine } from '../utils/soundEngine';

interface FocusViewProps {
  tasks: TaskItem[];
  constellations: Constellation[];
  equippedWorldId: string;
  preselectedTaskId: string | null;
  soundEnabled: boolean;
  reduceMotion: boolean;
  focusSessionsCompleted: number;
  focusMinutesTotal: number;
  onCompleteSession: (minutesEarned: number, starsEarned: number, taskId?: string) => void;
  onEquipWorld: (worldId: string) => void;
  onGoToGalaxy: () => void;
}

interface DurationOption {
  id: string;
  label: string;
  seconds: number;
  minutesCount: number;
  stars: number;
}

const DURATIONS: DurationOption[] = [
  { id: 'demo', label: '10 seg (Demo)', seconds: 10, minutesCount: 15, stars: 2 },
  { id: '15m', label: '15 min', seconds: 15 * 60, minutesCount: 15, stars: 2 },
  { id: '25m', label: '25 min', seconds: 25 * 60, minutesCount: 25, stars: 3 },
  { id: '45m', label: '45 min', seconds: 45 * 60, minutesCount: 45, stars: 5 },
];

type AmbientMode = 'silencio' | 'brisa' | 'nebulosa';

const CHARGE_CHECKPOINTS = [25, 50, 75, 100];
const STAGE_PREVIEW_POINTS = [
  { pct: 0, label: '0%' },
  { pct: 25, label: '25%' },
  { pct: 50, label: '50%' },
  { pct: 75, label: '75%' },
  { pct: 100, label: '100%' },
];

function getStageIndex(progress: number): 0 | 1 | 2 | 3 {
  if (progress >= 0.75) return 3;
  if (progress >= 0.5) return 2;
  if (progress >= 0.25) return 1;
  return 0;
}

export function FocusView({
  tasks,
  constellations,
  equippedWorldId,
  preselectedTaskId,
  soundEnabled,
  reduceMotion,
  focusSessionsCompleted,
  focusMinutesTotal,
  onCompleteSession,
  onEquipWorld,
  onGoToGalaxy,
}: FocusViewProps) {
  const unlockedWorldIds = useMemo(() => {
    const ids = new Set<string>(['default-observatory']);
    constellations.forEach((c) => {
      if (c.stars.every((s) => s.lit)) {
        ids.add(c.reward.worldId);
      }
    });
    return ids;
  }, [constellations]);

  const activeWorld = useMemo(
    () =>
      FOCUS_WORLDS.find((w) => w.id === equippedWorldId && unlockedWorldIds.has(w.id)) ??
      FOCUS_WORLDS[0],
    [equippedWorldId, unlockedWorldIds],
  );

  const pendingTasks = tasks.filter((t) => !t.completed);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    preselectedTaskId ?? pendingTasks[0]?.id ?? '',
  );
  const [duration, setDuration] = useState<DurationOption>(DURATIONS[0]); // 10s Demo ready for immediate 4-stage inspection
  const [remainingMs, setRemainingMs] = useState<number>(DURATIONS[0].seconds * 1000);
  const [running, setRunning] = useState(false);
  const [ambient, setAmbient] = useState<AmbientMode>('silencio');
  const [showCompletePulse, setShowCompletePulse] = useState(false);
  const [finishedBanner, setFinishedBanner] = useState<{
    stars: number;
    taskTitle?: string;
  } | null>(null);

  const lastTickRef = useRef<number | null>(null);
  const completedLockRef = useRef(false);
  const lastMilestoneStageRef = useRef<number>(0);

  useEffect(() => {
    if (preselectedTaskId) {
      setSelectedTaskId(preselectedTaskId);
    }
  }, [preselectedTaskId]);

  // Smooth high-frequency timer (50ms delta) driving the 3D planet formation & Charge bar
  useEffect(() => {
    if (!running) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();
    completedLockRef.current = false;

    const interval = window.setInterval(() => {
      const now = performance.now();
      const delta = lastTickRef.current ? now - lastTickRef.current : 50;
      lastTickRef.current = now;

      setRemainingMs((prev) => {
        const next = Math.max(0, prev - delta);
        const total = duration.seconds * 1000;
        const pct = total > 0 ? (total - next) / total : 1;
        const currentStage = getStageIndex(pct);

        // Play a subtle harmonic chime when crossing 25%, 50%, or 75% live
        if (currentStage > lastMilestoneStageRef.current && next > 0) {
          lastMilestoneStageRef.current = currentStage;
          soundEngine.playStageMilestone(currentStage);
        }

        if (next === 0 && !completedLockRef.current) {
          completedLockRef.current = true;
          window.clearInterval(interval);
          setRunning(false);
          soundEngine.stopAmbient();
          soundEngine.playFocusComplete();
          setShowCompletePulse(true);
          window.setTimeout(() => setShowCompletePulse(false), 1100);
          const chosenTask = tasks.find((t) => t.id === selectedTaskId);
          setFinishedBanner({
            stars: duration.stars,
            taskTitle: chosenTask?.title,
          });
          onCompleteSession(duration.minutesCount, duration.stars, selectedTaskId || undefined);
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [running, duration, selectedTaskId, tasks, onCompleteSession]);

  // Keep ambient audio synced with timer running state
  useEffect(() => {
    if (running && ambient !== 'silencio' && soundEnabled) {
      soundEngine.startAmbient(ambient);
    } else {
      soundEngine.stopAmbient();
    }
    return () => {
      soundEngine.stopAmbient();
    };
  }, [running, ambient, soundEnabled]);

  const handleSelectDuration = (opt: DurationOption) => {
    if (running) return;
    soundEngine.playSoftClick();
    setDuration(opt);
    setRemainingMs(opt.seconds * 1000);
    lastMilestoneStageRef.current = 0;
    setFinishedBanner(null);
  };

  const handlePreviewStage = (pct: number) => {
    if (running) return;
    const demoOpt = DURATIONS[0];
    setDuration(demoOpt);
    const total = demoOpt.seconds * 1000;
    const targetRemaining = Math.round(total * (1 - pct / 100));
    setRemainingMs(targetRemaining);
    setFinishedBanner(null);
    const stageIdx = getStageIndex(pct / 100);
    lastMilestoneStageRef.current = stageIdx;
    if (pct === 0) {
      soundEngine.playSoftClick();
    } else if (pct === 100) {
      soundEngine.playStarLight();
    } else {
      soundEngine.playStageMilestone(stageIdx);
    }
  };

  const handleToggleRun = () => {
    soundEngine.playSoftClick();
    if (remainingMs === 0) {
      setRemainingMs(duration.seconds * 1000);
      lastMilestoneStageRef.current = 0;
      setFinishedBanner(null);
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    soundEngine.playUndo();
    setRunning(false);
    setRemainingMs(duration.seconds * 1000);
    lastMilestoneStageRef.current = 0;
    setFinishedBanner(null);
  };

  const totalMs = duration.seconds * 1000;
  const progress = totalMs === 0 ? 0 : Math.min(1, Math.max(0, (totalMs - remainingMs) / totalMs));
  const progressPct = Math.round(progress * 100);
  const stageIndex = getStageIndex(progress);
  const currentStageDescription = activeWorld.formationStages[stageIndex];

  const remainingSecDisplay = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(remainingSecDisplay / 60);
  const secs = remainingSecDisplay % 60;
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Foco orbital 3D
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          A cada 25% do tempo concluído, seu planeta evolui em uma nova etapa de formação cósmica.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Zen 3D Planet & Charge Stage */}
        <section className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[#0A1020] p-5 sm:p-7 flex flex-col items-center text-center space-y-5">
          {/* Closure Celebration Banner */}
          {finishedBanner && (
            <div
              role="status"
              className="relative z-10 w-full rounded-2xl bg-[var(--semantic-success)]/12 border border-[var(--semantic-success)]/40 p-4 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle2
                  className="w-6 h-6 text-[var(--semantic-success)] shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Planeta formado! +{finishedBanner.stars} estrelas coletadas
                  </p>
                  {finishedBanner.taskTitle && (
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      Foco dedicado a: {finishedBanner.taskTitle}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface-elevated)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0"
              >
                Nova órbita
              </button>
            </div>
          )}

          {/* Unobstructed 3D Planet Viewport (Zero overlapping text or backdrop-blur over WebGL) */}
          <div className="relative w-full max-w-[360px] h-[270px] sm:h-[310px] flex items-center justify-center">
            {/* Soft radial zen aura behind the canvas */}
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle, ${activeWorld.auraAccent}28 0%, transparent 68%)`,
              }}
              className={`pointer-events-none absolute inset-4 rounded-full transition-opacity duration-700 ${
                running ? 'opacity-100 animate-zen-breathe' : 'opacity-65'
              }`}
            />

            {/* Completion Shockwave Halo */}
            {showCompletePulse && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-12 rounded-full border-2 border-[#F5C451] animate-ignition-ring"
              />
            )}

            {/* Live Three.js 3D Rotating Planet + Moons */}
            <div className="relative z-10 w-full h-full">
              <PlanetStage3D
                world={activeWorld}
                progress={progress}
                running={running}
                reduceMotion={reduceMotion}
              />
            </div>
          </div>

          {/* Crisp Numeric Timer & Current Planet Formation Stage */}
          <div className="w-full space-y-1.5">
            <div className="flex items-baseline justify-center gap-3">
              <span
                aria-live="off"
                className="text-4xl sm:text-[42px] leading-none font-semibold font-mono tabular-nums tracking-tight text-[var(--text-primary)]"
              >
                {timeFormatted}
              </span>
              <span className="text-xs font-medium text-[var(--accent-gold)] font-mono tabular-nums inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                +{duration.stars}★
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">{activeWorld.name}</strong>
              <span aria-hidden="true"> · </span>
              <span>{activeWorld.archetypeLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>
                {activeWorld.moonCount} {activeWorld.moonCount === 1 ? 'lua' : 'luas'}
              </span>
            </p>
          </div>

          {/* CHARGE-STYLE ENERGY PROGRESS BAR + LIVE STAGE LABEL */}
          <div className="w-full max-w-md space-y-2.5 text-left">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] min-w-0">
                <Zap
                  className={`w-3.5 h-3.5 shrink-0 ${
                    running || progressPct >= 100
                      ? 'text-[var(--accent-gold)] fill-current'
                      : 'text-[var(--accent-indigo)]'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">
                  Etapa {stageIndex + 1}/4 · {currentStageDescription}
                </span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-[var(--accent-gold)] shrink-0">
                {progressPct}%
              </span>
            </div>

            {/* Energy Track Container */}
            <div
              role="progressbar"
              aria-label="Barra de carga e formação do planeta"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="relative h-5 w-full rounded-full bg-[#060914] border border-[var(--border-strong)]/60 p-0.5 overflow-hidden shadow-inner"
            >
              {/* 4-Stage Divider Ticks */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 flex justify-between px-[25%] opacity-35"
              >
                <span className="w-px h-full bg-white/40" />
                <span className="w-px h-full bg-white/40" />
                <span className="w-px h-full bg-white/40" />
              </div>

              {/* Liquid Charge Fill */}
              <div
                style={{ width: `${Math.max(progressPct > 0 ? 3 : 0, progressPct)}%` }}
                className={`relative h-full rounded-full overflow-hidden transition-[width] duration-100 ease-linear bg-gradient-to-r ${
                  progressPct >= 100
                    ? 'from-[#34D399] via-[#F5C451] to-[#FEF08A]'
                    : activeWorld.chargeGradient
                }`}
              >
                {running && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-[-20deg] animate-charge-flow"
                  />
                )}

                {progressPct > 1 && progressPct < 100 && (
                  <span
                    aria-hidden="true"
                    className={`absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_12px_#FEF08A,0_0_20px_#F5C451] ${
                      running ? 'animate-charge-pulse' : ''
                    }`}
                  />
                )}
              </div>
            </div>

            {/* Energy Checkpoints (0% / 25% / 50% / 75% / 100%) */}
            <div className="flex items-center justify-between px-1 text-[11px] font-mono tabular-nums">
              <span className="text-[var(--text-muted)]">0%</span>
              {CHARGE_CHECKPOINTS.map((cp) => {
                const reached = progressPct >= cp;
                return (
                  <span
                    key={cp}
                    className={`inline-flex items-center gap-0.5 transition-colors duration-300 ${
                      reached ? 'text-[var(--accent-gold)] font-semibold' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {reached && <Star className="w-2.5 h-2.5 fill-current" aria-hidden="true" />}
                    {cp}%
                  </span>
                );
              })}
            </div>
          </div>

          {/* Primary Play/Pause & Reset Controls */}
          <div className="flex items-center justify-center gap-3 w-full max-w-xs">
            <button
              type="button"
              onClick={handleToggleRun}
              className="flex-1 min-h-[50px] px-6 rounded-2xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap shadow-lg shadow-[#F5C451]/15"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                  Pausar foco
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  {remainingMs < totalMs && remainingMs > 0 ? 'Continuar' : 'Iniciar foco'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reiniciar cronômetro"
              title="Reiniciar"
              className="min-h-[50px] min-w-[50px] flex items-center justify-center rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.96] transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Duration Selector + Quick 4-Stage Demo Preview */}
          <div className="w-full pt-2 space-y-4 border-t border-[var(--border-subtle)]">
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-2">
                Duração da sessão {running ? '(pause para trocar)' : ''}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DURATIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={running}
                    onClick={() => handleSelectDuration(opt)}
                    className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                      duration.id === opt.id
                        ? 'bg-[var(--bg-surface-elevated)] border-[var(--accent-gold)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Formation Stage Inspector (paired with 10s Demo) */}
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Orbit className="w-3.5 h-3.5 text-[var(--accent-indigo)]" aria-hidden="true" />
                  Inspecionar etapas de formação (Demo)
                </span>
                <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                  4 fases
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {STAGE_PREVIEW_POINTS.map((pt) => {
                  const isNear = Math.abs(progressPct - pt.pct) <= 3;
                  return (
                    <button
                      key={pt.pct}
                      type="button"
                      disabled={running}
                      onClick={() => handlePreviewStage(pt.pct)}
                      aria-label={`Prévia da formação em ${pt.label}`}
                      className={`min-h-[40px] rounded-xl text-xs font-mono tabular-nums font-medium border transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                        isNear
                          ? 'bg-[var(--accent-indigo)]/20 border-[var(--accent-indigo)] text-[var(--text-primary)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {pt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Planet Selector + 4-Stage Guide + Task + Ambient Audio */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Focus World Selector (Unlocked via Constellations) */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Planeta 3D em órbita
              </h2>
              <span className="text-xs font-mono tabular-nums text-[var(--accent-gold)]">
                {unlockedWorldIds.size}/{FOCUS_WORLDS.length} desbloqueados
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {FOCUS_WORLDS.map((world) => {
                const isUnlocked = unlockedWorldIds.has(world.id);
                const isEquipped = activeWorld.id === world.id;
                return (
                  <button
                    key={world.id}
                    type="button"
                    onClick={() => {
                      if (isUnlocked) {
                        onEquipWorld(world.id);
                      } else {
                        soundEngine.playSoftClick();
                        onGoToGalaxy();
                      }
                    }}
                    title={
                      isUnlocked
                        ? `${world.name} (${world.archetypeLabel})`
                        : `Complete ${world.constellationName} na Galáxia para desbloquear`
                    }
                    aria-label={
                      isUnlocked
                        ? `Selecionar planeta 3D ${world.name}`
                        : `${world.name} bloqueado. Complete ${world.constellationName} na Galáxia`
                    }
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all active:scale-95 ${
                      isEquipped
                        ? 'border-[var(--accent-gold)] ring-2 ring-[var(--accent-gold)]/30'
                        : isUnlocked
                          ? 'border-[var(--border-subtle)] hover:border-[var(--text-secondary)]'
                          : 'border-[var(--border-subtle)] opacity-60 hover:opacity-85'
                    }`}
                  >
                    <ResilientImage
                      src={world.image}
                      alt={world.name}
                      fallbackLabel={world.name}
                      className={`w-full h-full object-cover ${
                        isUnlocked ? '' : 'grayscale-[50%] brightness-75'
                      }`}
                    />
                    {isEquipped && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[var(--accent-gold)] text-[#0B101E] flex items-center justify-center"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    {!isUnlocked && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center bg-black/40"
                      >
                        <Lock className="w-3.5 h-3.5 text-white/90" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 4-Stage Roadmap of the Equipped Planet */}
            <ol className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-xs">
              {activeWorld.formationStages.map((desc, idx) => {
                const threshold = idx * 25;
                const isReached = progressPct >= threshold && (idx === 0 || progressPct > 0);
                const isCurrent = idx === stageIndex;
                return (
                  <li
                    key={idx}
                    className={`flex items-baseline gap-2 ${
                      isCurrent
                        ? 'text-[var(--text-primary)] font-medium'
                        : isReached
                          ? 'text-[var(--text-secondary)]'
                          : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <span
                      className={`font-mono tabular-nums w-9 shrink-0 ${
                        isCurrent ? 'text-[var(--accent-gold)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {threshold}%
                    </span>
                    <span className="leading-snug">{desc}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Task Selector */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <label
              htmlFor="focus-task-select"
              className="block text-base font-semibold text-[var(--text-primary)]"
            >
              Atividade em foco
            </label>
            <select
              id="focus-task-select"
              value={selectedTaskId}
              onChange={(e) => {
                soundEngine.playSoftClick();
                setSelectedTaskId(e.target.value);
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            >
              <option value="">Sessão livre de estudo</option>
              {pendingTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.estimatedMinutes} min)
                </option>
              ))}
            </select>
          </div>

          {/* Ambient Cosmic Soundscapes (Web Audio API) */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Som ambiente zen
              </h2>
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[var(--accent-indigo)]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'silencio', label: 'Silêncio' },
                  { id: 'brisa', label: 'Brisa Estelar' },
                  { id: 'nebulosa', label: 'Nebulosa' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!soundEnabled && opt.id !== 'silencio'}
                  onClick={() => {
                    soundEngine.playSoftClick();
                    setAmbient(opt.id);
                  }}
                  className={`min-h-[44px] px-2.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap disabled:opacity-45 ${
                    ambient === opt.id
                      ? 'bg-[var(--accent-indigo)]/20 border-[var(--accent-indigo)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Focus Summary Metrics */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Órbitas concluídas</p>
              <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                {focusSessionsCompleted}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Tempo em foco</p>
              <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[var(--accent-gold)]">
                {focusMinutesTotal} min
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
