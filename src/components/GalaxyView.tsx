import { useMemo, useState } from 'react';
import { Award, Check, Lock, Sparkles, Star, Timer } from 'lucide-react';
import type { Constellation, StarNode } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { ResilientImage } from './ResilientImage';

interface GalaxyViewProps {
  constellations: Constellation[];
  starsBalance: number;
  equippedWorldId: string;
  onLightStar: (constellationId: string, starId: string) => void;
  onEquipWorld: (worldId: string, goToFocus?: boolean) => void;
}

const BACKGROUND_STARS = [
  { x: 8, y: 12, r: 0.45 },
  { x: 18, y: 65, r: 0.35 },
  { x: 31, y: 10, r: 0.4 },
  { x: 56, y: 15, r: 0.5 },
  { x: 84, y: 18, r: 0.4 },
  { x: 92, y: 38, r: 0.35 },
  { x: 14, y: 86, r: 0.45 },
  { x: 42, y: 88, r: 0.35 },
  { x: 66, y: 90, r: 0.4 },
  { x: 88, y: 84, r: 0.5 },
  { x: 6, y: 48, r: 0.35 },
  { x: 94, y: 64, r: 0.4 },
];

export function GalaxyView({
  constellations,
  starsBalance,
  equippedWorldId,
  onLightStar,
  onEquipWorld,
}: GalaxyViewProps) {
  // Default to Cygnus (3/5 lit) or first incomplete so users immediately see how close they are to unlocking a planet
  const [selectedConstellationId, setSelectedConstellationId] = useState(
    constellations.find((c) => c.id === 'cygnus')?.id ?? constellations[0].id,
  );

  const activeConstellation = useMemo(
    () => constellations.find((c) => c.id === selectedConstellationId) ?? constellations[0],
    [constellations, selectedConstellationId],
  );

  const [selectedStarId, setSelectedStarId] = useState<string>(
    activeConstellation.stars.find((s) => !s.lit)?.id ?? activeConstellation.stars[0].id,
  );
  const [ignitingStarId, setIgnitingStarId] = useState<string | null>(null);

  const activeStar: StarNode = useMemo(() => {
    const match = activeConstellation.stars.find((s) => s.id === selectedStarId);
    if (match) return match;
    return activeConstellation.stars.find((s) => !s.lit) ?? activeConstellation.stars[0];
  }, [activeConstellation, selectedStarId]);

  const totalStars = constellations.reduce((sum, c) => sum + c.stars.length, 0);
  const totalLit = constellations.reduce(
    (sum, c) => sum + c.stars.filter((s) => s.lit).length,
    0,
  );

  const litInCurrent = activeConstellation.stars.filter((s) => s.lit).length;
  const remainingInCurrent = activeConstellation.stars.length - litInCurrent;
  const isConstellationComplete = remainingInCurrent === 0;
  const completionPct = Math.round((litInCurrent / activeConstellation.stars.length) * 100);
  const isRewardEquipped = equippedWorldId === activeConstellation.reward.worldId;
  const canAfford = starsBalance >= activeStar.cost;

  const handleSelectConstellation = (c: Constellation) => {
    soundEngine.playSoftClick();
    setSelectedConstellationId(c.id);
    const nextUnlit = c.stars.find((s) => !s.lit) ?? c.stars[0];
    setSelectedStarId(nextUnlit.id);
  };

  const handleTriggerLightStar = (constellationId: string, starId: string) => {
    setIgnitingStarId(starId);
    onLightStar(constellationId, starId);
    window.setTimeout(() => {
      setIgnitingStarId((curr) => (curr === starId ? null : curr));
    }, 900);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Mapa da Galáxia
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Complete constelações para desbloquear novos planetas exclusivos para o Modo Foco e
            ganhar estrelas bônus.
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm font-mono tabular-nums">
          <span className="text-[var(--text-secondary)]">
            {totalLit}/{totalStars} acesas
          </span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--accent-gold)] font-semibold">
            <Star className="w-4 h-4 fill-current" aria-hidden="true" />
            {starsBalance} disponíveis
          </span>
        </div>
      </header>

      {/* Constellation Selector Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Constelações"
      >
        {constellations.map((c) => {
          const lit = c.stars.filter((s) => s.lit).length;
          const done = lit === c.stars.length;
          const isSelected = c.id === activeConstellation.id;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectConstellation(c)}
              className={`min-h-[50px] px-4 rounded-2xl border text-left transition-all active:scale-[0.98] whitespace-nowrap shrink-0 flex items-center gap-3 ${
                isSelected
                  ? 'bg-[var(--bg-surface-elevated)] border-[var(--accent-gold)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div>
                <p className="text-sm font-semibold leading-tight inline-flex items-center gap-1.5">
                  {c.name}
                  {done && (
                    <Check
                      className="w-3.5 h-3.5 text-[var(--semantic-success)]"
                      aria-label="Completa"
                    />
                  )}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{c.theme}</p>
              </div>
              <span
                className={`text-xs font-mono tabular-nums ${
                  done ? 'text-[var(--semantic-success)]' : 'text-[var(--accent-gold)]'
                }`}
              >
                {lit}/{c.stars.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Constellation Map + Star Inspector & Reward Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Interactive SVG Star Field + Completion Reward Banner */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <section
            aria-label={`Constelação ${activeConstellation.name}`}
            className={`relative rounded-3xl border bg-[#080D1A] overflow-hidden min-h-[340px] sm:min-h-[400px] flex flex-col justify-between transition-colors ${
              isConstellationComplete
                ? 'border-[var(--accent-gold)]/55'
                : 'border-[var(--border-subtle)]'
            }`}
          >
            {/* Subtle golden radial bloom when constellation is complete */}
            {isConstellationComplete && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-radial from-[#F5C451]/14 via-transparent to-transparent animate-zen-breathe"
              />
            )}

            <div className="relative z-10 px-5 pt-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {activeConstellation.name}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {activeConstellation.theme} · {litInCurrent} de {activeConstellation.stars.length}{' '}
                  estrelas iluminadas
                </p>
              </div>
              {isConstellationComplete && (
                <span className="text-xs font-medium text-[var(--semantic-success)] inline-flex items-center gap-1 whitespace-nowrap">
                  <Award className="w-4 h-4" aria-hidden="true" />
                  {activeConstellation.reward.badgeTitle}
                </span>
              )}
            </div>

            <div className="relative flex-1 w-full px-3 py-2">
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full max-h-[350px] mx-auto select-none"
                role="group"
                aria-label={`Estrelas da constelação ${activeConstellation.name}`}
              >
                <defs>
                  <filter id="starGlow" x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="1.4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Ambient twinkling background stars */}
                {BACKGROUND_STARS.map((bg, i) => (
                  <circle
                    key={i}
                    cx={bg.x}
                    cy={bg.y}
                    r={bg.r}
                    fill="#94A3B8"
                    opacity={0.45}
                    style={{ animationDelay: `${(i % 5) * 0.8}s` }}
                    className="animate-twinkle"
                  />
                ))}

                {/* Constellation Edges */}
                {activeConstellation.edges.map(([fromIdx, toIdx], idx) => {
                  const a = activeConstellation.stars[fromIdx];
                  const b = activeConstellation.stars[toIdx];
                  if (!a || !b) return null;
                  const bothLit = a.lit && b.lit;
                  return (
                    <line
                      key={idx}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={bothLit ? '#F5C451' : '#64748B'}
                      strokeWidth={bothLit ? (isConstellationComplete ? 1.15 : 0.95) : 0.45}
                      strokeDasharray={bothLit ? undefined : '1.8 1.8'}
                      opacity={bothLit ? 0.95 : 0.45}
                      filter={bothLit ? 'url(#starGlow)' : undefined}
                      className="transition-all duration-700"
                    />
                  );
                })}

                {/* Interactive Star Nodes */}
                {activeConstellation.stars.map((star) => {
                  const isSelected = star.id === activeStar.id;
                  const isIgniting = star.id === ignitingStarId;
                  return (
                    <g
                      key={star.id}
                      transform={`translate(${star.x}, ${star.y})`}
                      onClick={() => {
                        soundEngine.playSoftClick();
                        setSelectedStarId(star.id);
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Estrela ${star.name}, ${
                        star.lit ? 'iluminada' : `custa ${star.cost} estrelas`
                      }`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          soundEngine.playSoftClick();
                          setSelectedStarId(star.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {/* Generous invisible hit circle for mobile touch */}
                      <circle r="9" fill="transparent" />

                      {/* Expanding shockwave ring when star is just ignited */}
                      {isIgniting && (
                        <circle
                          r="4.5"
                          fill="none"
                          stroke="#FDE68A"
                          strokeWidth="1"
                          className="animate-ignition-ring"
                        />
                      )}

                      {/* Selection Halo */}
                      {isSelected && (
                        <circle
                          r="5.8"
                          fill="none"
                          stroke={star.lit ? '#F5C451' : '#818CF8'}
                          strokeWidth="0.7"
                          opacity="0.92"
                          className="animate-charge-pulse"
                        />
                      )}

                      {/* Outer soft glow for lit stars */}
                      {star.lit && (
                        <circle r="4.6" fill="#F5C451" opacity="0.25" className="animate-twinkle" />
                      )}

                      {/* Star Core */}
                      <circle
                        r={star.lit ? 2.6 : 2.0}
                        fill={star.lit ? '#F5C451' : '#1E293B'}
                        stroke={star.lit ? '#FEF3C7' : '#94A3B8'}
                        strokeWidth="0.6"
                        filter={star.lit ? 'url(#starGlow)' : undefined}
                        className="transition-all duration-300"
                      />

                      {/* Star Label */}
                      <text
                        y="7.8"
                        textAnchor="middle"
                        fill={isSelected || star.lit ? '#F1F5F9' : '#94A3B8'}
                        fontSize="3.2"
                        fontWeight={isSelected ? '600' : '500'}
                      >
                        {star.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          {/* Constellation Completion Reward Showcase Card */}
          <section
            aria-label="Recompensa ao completar constelação"
            className={`rounded-3xl border p-5 transition-colors ${
              isConstellationComplete
                ? 'bg-[var(--bg-surface-elevated)] border-[var(--accent-gold)]/55'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {/* Unlockable Planet Preview */}
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[#0B101E] shrink-0">
                <ResilientImage
                  src={activeConstellation.reward.worldImage}
                  alt={activeConstellation.reward.worldName}
                  fallbackLabel={activeConstellation.reward.worldName}
                  className={`w-full h-full object-cover transition-all duration-500 ${
                    isConstellationComplete ? 'opacity-100 scale-100' : 'opacity-45 grayscale-[35%]'
                  }`}
                />
                {!isConstellationComplete && (
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-[#0B101E]/45"
                    aria-hidden="true"
                  >
                    <Lock className="w-5 h-5 text-[var(--accent-gold)]" />
                  </div>
                )}
              </div>

              {/* Reward Details & Progress */}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-[var(--accent-gold)] font-medium">
                      {isConstellationComplete
                        ? 'Recompensa desbloqueada'
                        : 'Recompensa ao completar'}
                    </p>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {activeConstellation.reward.worldName}
                    </h3>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                    +{activeConstellation.reward.bonusStars}★ bônus ·{' '}
                    {activeConstellation.reward.badgeTitle}
                  </span>
                </div>

                {!isConstellationComplete ? (
                  <div className="space-y-1.5">
                    <div
                      className="h-2 w-full rounded-full bg-[var(--bg-canvas)] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={completionPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progresso de ${activeConstellation.name}: ${completionPct}%`}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#818CF8] to-[#F5C451] transition-all duration-500"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Faltam{' '}
                      <strong className="text-[var(--text-primary)] font-mono tabular-nums">
                        {remainingInCurrent}{' '}
                        {remainingInCurrent === 1 ? 'estrela' : 'estrelas'}
                      </strong>{' '}
                      para desbloquear este cenário no Modo Foco.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onEquipWorld(activeConstellation.reward.worldId, true)}
                      className="min-h-[42px] px-4 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      <Timer className="w-4 h-4" aria-hidden="true" />
                      {isRewardEquipped ? 'Abrir no Modo Foco' : 'Equipar no Modo Foco'}
                    </button>
                    {isRewardEquipped && (
                      <span className="text-xs font-medium text-[var(--semantic-success)] inline-flex items-center gap-1">
                        <Check className="w-4 h-4" aria-hidden="true" />
                        Cenário ativo no Foco
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Selected Star Inspector & Action Panel */}
        <aside className="lg:col-span-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  Constelação {activeConstellation.name}
                </p>
                <h3 className="text-xl font-semibold text-[var(--text-primary)] mt-0.5">
                  {activeStar.name}
                </h3>
              </div>

              <span
                className={`text-xs font-medium inline-flex items-center gap-1 ${
                  activeStar.lit ? 'text-[var(--semantic-success)]' : 'text-[var(--accent-gold)]'
                }`}
              >
                {activeStar.lit ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Iluminada
                  </>
                ) : (
                  <>
                    <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    {activeStar.cost} estrelas
                  </>
                )}
              </span>
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {activeConstellation.description}
            </p>

            {/* Reflection Box */}
            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 space-y-1.5">
              <p className="text-xs font-medium text-[var(--accent-indigo)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Mensagem desta estrela
              </p>
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                {activeStar.lit
                  ? `“${activeStar.reflection}”`
                  : 'Acenda esta estrela para revelar a reflexão guardada neste ponto da constelação.'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {activeStar.lit ? (
              <div className="min-h-[48px] px-4 rounded-2xl bg-[var(--semantic-success)]/10 border border-[var(--semantic-success)]/30 text-[var(--semantic-success)] text-sm font-medium flex items-center justify-center gap-2">
                <Check className="w-4 h-4" aria-hidden="true" />
                Esta estrela já brilha no seu céu
              </div>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleTriggerLightStar(activeConstellation.id, activeStar.id)}
                  className="w-full min-h-[50px] px-5 rounded-2xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shadow-lg shadow-[#F5C451]/15"
                >
                  {canAfford ? (
                    <>
                      <Star className="w-4 h-4 fill-current" aria-hidden="true" />
                      {remainingInCurrent === 1
                        ? `Acender última estrela (${activeStar.cost}★)`
                        : `Acender estrela (${activeStar.cost}★)`}
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      Faltam {activeStar.cost - starsBalance} estrela(s)
                    </>
                  )}
                </button>
                {!canAfford && (
                  <p className="text-xs text-center text-[var(--text-muted)]">
                    Conclua uma tarefa em Hoje ou uma sessão em Foco para coletar mais estrelas.
                  </p>
                )}
              </>
            )}

            {/* Quick Star List inside active constellation for keyboard/accessibility */}
            <div className="pt-3 border-t border-[var(--border-subtle)]">
              <p className="text-xs text-[var(--text-muted)] mb-2">
                Estrelas de {activeConstellation.name}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeConstellation.stars.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSoftClick();
                      setSelectedStarId(s.id);
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                      s.id === activeStar.id
                        ? 'bg-[var(--bg-surface-elevated)] border-[var(--accent-gold)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {s.name} {s.lit ? '★' : `(${s.cost}★)`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
