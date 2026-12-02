import { useEffect } from 'react';
import { Award, Sparkles, Star, Timer, X } from 'lucide-react';
import type { Constellation } from '../types';
import { ResilientImage } from './ResilientImage';

interface ConstellationCompleteModalProps {
  constellation: Constellation | null;
  onClose: () => void;
  onEquipAndFocus: (worldId: string) => void;
}

export function ConstellationCompleteModal({
  constellation,
  onClose,
  onEquipAndFocus,
}: ConstellationCompleteModalProps) {
  useEffect(() => {
    if (!constellation) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [constellation, onClose]);

  if (!constellation) return null;

  const { reward } = constellation;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="constellation-complete-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[var(--accent-gold)]/45 bg-[#10182C] shadow-2xl p-6 sm:p-7 text-center space-y-5">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar celebração"
          className="absolute top-3 right-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Orbiting Unlocked Planet Showcase */}
        <div className="relative mx-auto w-44 h-44 flex items-center justify-center pt-1">
          <div
            aria-hidden="true"
            className="absolute inset-1 rounded-full bg-radial from-[#F5C451]/30 via-[#818CF8]/12 to-transparent blur-xl animate-zen-breathe"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-[#F5C451]/35 animate-orbit-medium"
          >
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#F5C451] shadow-[0_0_12px_#F5C451]" />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-5 rounded-full border-2 border-[#FDE68A]/70 animate-ignition-ring pointer-events-none"
          />
          <div className="relative z-10 w-32 h-32 rounded-full overflow-hidden border-2 border-[var(--accent-gold)]/70 shadow-2xl bg-[#0B101E] animate-float-slow">
            <ResilientImage
              src={reward.worldImage}
              alt={reward.worldName}
              fallbackLabel={reward.worldName}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Heading & Reward Details */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--accent-gold)] inline-flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Constelação {constellation.name} completa
          </p>
          <h2
            id="constellation-complete-title"
            className="text-2xl font-semibold text-[var(--text-primary)]"
          >
            {reward.worldName} desbloqueado
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {reward.worldSubtitle}. Agora você pode viajar por este cenário durante suas sessões de
            foco orbital.
          </p>
        </div>

        {/* Clean Unboxed Reward Summary Strip */}
        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-center gap-4 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)] font-medium">
            <Award className="w-4 h-4 text-[var(--accent-indigo)]" aria-hidden="true" />
            {reward.badgeTitle}
          </span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[var(--accent-gold)]">
            <Star className="w-4 h-4 fill-current" aria-hidden="true" />
            +{reward.bonusStars} bônus
          </span>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => onEquipAndFocus(reward.worldId)}
            className="relative overflow-hidden w-full min-h-[50px] px-5 rounded-2xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent skew-x-[-20deg] animate-charge-flow"
            />
            <Timer className="relative z-10 w-4 h-4" aria-hidden="true" />
            <span className="relative z-10">Usar no Modo Foco agora</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Continuar na Galáxia
          </button>
        </div>
      </div>
    </div>
  );
}
