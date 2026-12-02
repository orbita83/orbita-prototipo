import { Award, Check, Flame, Shield, ShieldCheck, Star } from 'lucide-react';
import type { AchievementItem, AppState } from '../types';
import { ASSETS } from '../data/initialData';
import { ResilientImage } from './ResilientImage';
import { soundEngine } from '../utils/soundEngine';

interface AchievementsViewProps {
  state: AppState;
  achievements: AchievementItem[];
  onClaimAchievement: (achievement: AchievementItem) => void;
  onToggleRestShield: () => void;
}

const WEEK_HISTORY = [
  { label: 'Qui', active: true },
  { label: 'Sex', active: true },
  { label: 'Sáb', active: true },
  { label: 'Dom', active: true },
  { label: 'Seg', active: true },
  { label: 'Ter', active: true },
  { label: 'Hoje', active: false, isToday: true },
];

export function AchievementsView({
  state,
  achievements,
  onClaimAchievement,
  onToggleRestShield,
}: AchievementsViewProps) {
  const completedTodayCount = state.tasks.filter(
    (t) => t.dayOffset === 0 && t.completed,
  ).length;
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const readyToClaimCount = achievements.filter((a) => a.unlocked && !a.claimed).length;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Jornada e conquistas
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Acompanhe sua constância com leveza — inclusive usando o Escudo de Descanso nos dias mais
          cansativos.
        </p>
      </header>

      {/* Top Row: Streak Card + Rest Shield (Gentle Student Wellbeing) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-[var(--text-muted)]">Sequência atual</p>
              <div className="flex items-baseline gap-2.5">
                <span className="text-4xl font-semibold font-mono tabular-nums text-[var(--accent-gold)]">
                  {state.streakDays}
                </span>
                <span className="text-base text-[var(--text-primary)] font-medium">
                  dias em órbita
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Total acumulado: <span className="font-mono tabular-nums">{state.totalStarsEarned}</span>{' '}
                estrelas coletadas na jornada
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-gold)]/12 border border-[var(--accent-gold)]/30 flex items-center justify-center text-[var(--accent-gold)] shrink-0">
              <Flame className="w-6 h-6" aria-hidden="true" />
            </div>
          </div>

          {/* 7-Day Rhythm Strip */}
          <div className="grid grid-cols-7 gap-2" aria-label="Últimos 7 dias de atividade">
            {WEEK_HISTORY.map((day) => {
              const isLit = day.isToday
                ? completedTodayCount > 0 || state.restShieldActiveToday
                : day.active;
              const isRest = day.isToday && state.restShieldActiveToday;
              return (
                <div
                  key={day.label}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div
                    className={`w-full aspect-square max-w-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                      isRest
                        ? 'bg-[var(--accent-indigo)]/20 border-[var(--accent-indigo)] text-[var(--accent-indigo)]'
                        : isLit
                          ? 'bg-[var(--accent-gold)]/18 border-[var(--accent-gold)] text-[var(--accent-gold)]'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {isRest ? (
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    ) : isLit ? (
                      <Star className="w-4 h-4 fill-current" aria-hidden="true" />
                    ) : (
                      <span className="text-xs font-mono">·</span>
                    )}
                  </div>
                  <span
                    className={`text-[11px] ${
                      day.isToday ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Guilt-free Rest Shield Card */}
        <section className="lg:col-span-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <ResilientImage
              src={ASSETS.companionOwl}
              alt="Coruja astrônoma cuidando do seu ritmo"
              fallbackLabel="Descanso"
              className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-[var(--border-subtle)]"
            />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Escudo de Descanso
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Precisou pausar hoje? Ative um escudo para proteger sua sequência sem culpa.
              </p>
              <p className="text-xs font-mono tabular-nums text-[var(--accent-indigo)] pt-1">
                {state.restShieldsAvailable} escudos disponíveis este mês
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSoftClick();
              onToggleRestShield();
            }}
            disabled={!state.restShieldActiveToday && state.restShieldsAvailable <= 0}
            className={`w-full min-h-[48px] px-4 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-45 ${
              state.restShieldActiveToday
                ? 'bg-[var(--accent-indigo)]/20 border border-[var(--accent-indigo)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-indigo)]'
            }`}
          >
            {state.restShieldActiveToday ? (
              <>
                <ShieldCheck className="w-4 h-4 text-[var(--accent-indigo)]" aria-hidden="true" />
                Escudo ativo hoje (desativar)
              </>
            ) : (
              <>
                <Shield className="w-4 h-4 text-[var(--accent-indigo)]" aria-hidden="true" />
                Ativar descanso hoje
              </>
            )}
          </button>
        </section>
      </div>

      {/* Achievements List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Conquistas
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-mono tabular-nums">
            {unlockedCount} de {achievements.length} desbloqueadas
            {readyToClaimCount > 0 ? ` · ${readyToClaimCount} para resgatar` : ''}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((item) => {
            const pct = Math.min(100, Math.round((item.current / item.target) * 100));
            const canClaim = item.unlocked && !item.claimed;

            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  canClaim
                    ? 'bg-[var(--bg-surface-elevated)] border-[var(--accent-gold)]/60'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                      item.unlocked
                        ? 'bg-[var(--accent-gold)]/15 border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Award className="w-5 h-5" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                        {item.title}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-[var(--accent-gold)] whitespace-nowrap shrink-0">
                        +{item.rewardStars}★
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {item.category} · {item.current}/{item.target}
                    </p>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed pt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {/* Accessible Progress Bar */}
                  <div
                    className="h-2 w-full rounded-full bg-[var(--bg-canvas)] overflow-hidden"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progresso de ${item.title}: ${pct}%`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.unlocked ? 'bg-[var(--accent-gold)]' : 'bg-[var(--accent-indigo)]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimAchievement(item)}
                      className="relative overflow-hidden w-full min-h-[44px] px-4 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent skew-x-[-20deg] animate-charge-flow"
                      />
                      <Star className="relative z-10 w-4 h-4 fill-current" aria-hidden="true" />
                      <span className="relative z-10">Resgatar +{item.rewardStars} estrelas</span>
                    </button>
                  ) : item.claimed ? (
                    <p className="text-xs font-medium text-[var(--semantic-success)] inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Recompensa resgatada
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      Continue no seu ritmo para desbloquear
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
