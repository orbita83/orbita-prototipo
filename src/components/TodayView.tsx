import { useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { AppState, TaskItem, TaskKind } from '../types';
import { ASSETS, getCompanionMessage } from '../data/initialData';
import { ResilientImage } from './ResilientImage';
import { soundEngine } from '../utils/soundEngine';

interface TodayViewProps {
  state: AppState;
  selectedDayOffset: number;
  onSelectDayOffset: (offset: number) => void;
  onToggleTask: (taskId: string) => void;
  onOpenNewTask: () => void;
  onEditTask: (task: TaskItem) => void;
  onStartFocusWithTask: (task: TaskItem) => void;
  onGoToGalaxy: () => void;
}

const DAY_BUTTONS = [
  { offset: -2, short: 'Seg', num: 30, label: 'Anteontem' },
  { offset: -1, short: 'Ter', num: 1, label: 'Ontem' },
  { offset: 0, short: 'Qua', num: 2, label: 'Hoje' },
  { offset: 1, short: 'Qui', num: 3, label: 'Amanhã' },
  { offset: 2, short: 'Sex', num: 4, label: 'Sexta' },
];

const BURST_VECTORS = [
  { tx: '-30px', ty: '-26px' },
  { tx: '28px', ty: '-24px' },
  { tx: '-34px', ty: '12px' },
  { tx: '34px', ty: '14px' },
  { tx: '0px', ty: '-36px' },
  { tx: '0px', ty: '28px' },
];

export function TodayView({
  state,
  selectedDayOffset,
  onSelectDayOffset,
  onToggleTask,
  onOpenNewTask,
  onEditTask,
  onStartFocusWithTask,
  onGoToGalaxy,
}: TodayViewProps) {
  const [filter, setFilter] = useState<'todas' | TaskKind>('todas');
  const [burstTaskId, setBurstTaskId] = useState<string | null>(null);

  const dayTasks = useMemo(
    () => state.tasks.filter((t) => t.dayOffset === selectedDayOffset),
    [state.tasks, selectedDayOffset],
  );

  const filteredTasks = useMemo(() => {
    const list = filter === 'todas' ? dayTasks : dayTasks.filter((t) => t.kind === filter);
    return [...list].sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [dayTasks, filter]);

  const todayTasks = useMemo(
    () => state.tasks.filter((t) => t.dayOffset === 0),
    [state.tasks],
  );
  const completedToday = todayTasks.filter((t) => t.completed).length;
  const totalToday = todayTasks.length;
  const progressPct = totalToday === 0 ? 0 : Math.round((completedToday / totalToday) * 100);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const companionMessage = getCompanionMessage(
    completedToday,
    totalToday,
    state.restShieldActiveToday,
  );

  const activeDayMeta = DAY_BUTTONS.find((d) => d.offset === selectedDayOffset) ?? DAY_BUTTONS[2];

  const handleCheck = (task: TaskItem) => {
    if (!task.completed && !state.preferences.reduceMotion) {
      setBurstTaskId(task.id);
      setTimeout(() => {
        setBurstTaskId((curr) => (curr === task.id ? null : curr));
      }, 650);
    }
    onToggleTask(task.id);
  };

  return (
    <div className="space-y-6">
      {/* Focal Hero Banner + Daily Progress */}
      <section
        aria-label="Resumo do dia"
        className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <ResilientImage
          src={ASSETS.nebulaHero}
          alt="Céu noturno tranquilo com linhas de constelação"
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B101E]/95 via-[#0B101E]/75 to-[#0B101E]/45 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative p-5 sm:p-7 flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="text-sm text-[var(--text-secondary)]">
                Olá, {state.preferences.studentName}
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                Seu céu de hoje
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[var(--text-secondary)] pt-1">
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[var(--accent-gold)]">
                  <Flame className="w-4 h-4" aria-hidden="true" />
                  {state.streakDays} dias de sequência
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Star className="w-4 h-4 text-[var(--accent-gold)] fill-current" aria-hidden="true" />
                  {state.starsBalance} estrelas disponíveis
                </span>
                {state.restShieldActiveToday && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[var(--semantic-success)]">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      Descanso protegido
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* SVG Daily Progress Ring */}
            <div
              className="shrink-0 relative w-20 h-20 flex items-center justify-center"
              aria-label={`Progresso de hoje: ${progressPct}%`}
            >
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="rgba(226, 232, 240, 0.14)"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="var(--accent-gold)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                  {completedToday}/{totalToday}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">feitas</span>
              </div>
            </div>
          </div>

          {/* Gentle Companion Row */}
          <div className="flex items-center gap-4 pt-4 border-t border-white/10">
            <ResilientImage
              src={ASSETS.companionOwl}
              alt="Coruja astrônoma companheira de estudos"
              fallbackLabel="Guia"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover shrink-0 border border-white/10"
            />
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed flex-1">
              {companionMessage}
            </p>
            {state.starsBalance >= 2 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  onGoToGalaxy();
                }}
                className="hidden sm:inline-flex min-h-[44px] px-4 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] text-sm font-semibold items-center gap-1.5 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <Star className="w-4 h-4 fill-current" aria-hidden="true" />
                Acender estrela
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Grid (Single column on mobile, clean 2-column split on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Horizontal Date Scroller */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            <div className="flex items-center gap-2" role="tablist" aria-label="Selecionar dia">
              {DAY_BUTTONS.map((day) => {
                const isSelected = day.offset === selectedDayOffset;
                const count = state.tasks.filter(
                  (t) => t.dayOffset === day.offset && !t.completed,
                ).length;
                return (
                  <button
                    key={day.offset}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      soundEngine.playSoftClick();
                      onSelectDayOffset(day.offset);
                    }}
                    className={`min-h-[56px] min-w-[58px] px-3 py-2 rounded-2xl flex flex-col items-center justify-center transition-all whitespace-nowrap shrink-0 border ${
                      isSelected
                        ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] border-[var(--accent-gold)] font-semibold'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="text-[11px]">{day.short}</span>
                    <span className="text-base font-mono tabular-nums leading-tight">
                      {day.num}
                    </span>
                    <span
                      className={`text-[10px] leading-none mt-0.5 ${
                        isSelected ? 'text-[var(--accent-gold-ink)]/80' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {count === 0 ? 'livre' : `${count} rest.`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Bar + Section Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Atividades · {activeDayMeta.label}
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'tarefa', label: 'Tarefas' },
                  { id: 'rotina', label: 'Rotinas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    setFilter(tab.id);
                  }}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.id
                      ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Task List (Clean unboxed metadata, generous 44px+ hit targets) */}
          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
              <p className="text-base font-medium text-[var(--text-primary)]">
                Nenhuma atividade neste filtro
              </p>
              <p className="text-sm text-[var(--text-secondary)] max-w-sm mx-auto">
                Adicione uma tarefa pequena ou rotina leve para ganhar estrelas ao longo do dia.
              </p>
              <button
                type="button"
                onClick={onOpenNewTask}
                className="min-h-[44px] px-5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] text-sm font-semibold inline-flex items-center gap-2 hover:brightness-105 transition-all"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Nova atividade
              </button>
            </div>
          ) : (
            <ul className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
              {filteredTasks.map((task) => {
                const isBursting = burstTaskId === task.id;
                return (
                  <li
                    key={task.id}
                    className={`group flex items-center gap-3 px-4 py-3.5 transition-colors ${
                      task.completed ? 'bg-[var(--bg-canvas)]/35' : 'hover:bg-[var(--bg-surface-elevated)]/60'
                    }`}
                  >
                    {/* Tactile Checkbox Button (>= 44x44 hitbox) */}
                    <button
                      type="button"
                      onClick={() => handleCheck(task)}
                      aria-label={
                        task.completed
                          ? `Desmarcar "${task.title}"`
                          : `Concluir "${task.title}" e ganhar ${task.starsReward} estrelas`
                      }
                      aria-pressed={task.completed}
                      className="relative min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center shrink-0 rounded-xl focus-visible:outline-[var(--accent-gold)]"
                    >
                      <span
                        className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-150 ${
                          task.completed
                            ? 'bg-[var(--semantic-success)] border-[var(--semantic-success)] text-[#06241B]'
                            : 'border-[var(--text-muted)] group-hover:border-[var(--accent-gold)]'
                        }`}
                      >
                        {task.completed && <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />}
                      </span>

                      {/* Star-burst micro-particles + floating +★ reward on completion */}
                      {isBursting && (
                        <>
                          <span
                            className="pointer-events-none absolute inset-0 flex items-center justify-center"
                            aria-hidden="true"
                          >
                            {BURST_VECTORS.map((vec, idx) => (
                              <span
                                key={idx}
                                style={
                                  {
                                    '--tx': vec.tx,
                                    '--ty': vec.ty,
                                  } as React.CSSProperties
                                }
                                className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full bg-[var(--accent-gold)] animate-star-burst"
                              />
                            ))}
                          </span>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1/2 -top-1 z-20 font-mono text-xs font-bold text-[var(--accent-gold)] whitespace-nowrap animate-float-reward drop-shadow"
                          >
                            +{task.starsReward}★
                          </span>
                        </>
                      )}
                    </button>

                    {/* Task Details (Zero-Pill unboxed metadata) */}
                    <div className="min-w-0 flex-1 py-0.5">
                      <p
                        className={`text-[15px] font-medium leading-snug transition-colors ${
                          task.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
                        <span>{task.kind === 'rotina' ? 'Rotina' : 'Tarefa'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{task.estimatedMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono tabular-nums ${
                            task.completed ? 'text-[var(--semantic-success)]' : 'text-[var(--accent-gold)]'
                          }`}
                        >
                          {task.completed ? 'Concluída' : `+${task.starsReward}★`}
                        </span>
                      </div>
                      {task.notes && !task.completed && (
                        <p className="mt-1 text-xs text-[var(--text-secondary)] truncate">
                          {task.notes}
                        </p>
                      )}
                    </div>

                    {/* Row Actions: Quick Focus + Edit */}
                    <div className="flex items-center gap-1 shrink-0">
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playSoftClick();
                            onStartFocusWithTask(task);
                          }}
                          title="Focar nesta atividade"
                          aria-label={`Iniciar foco em ${task.title}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-canvas)]/70 transition-colors"
                        >
                          <Play className="w-4 h-4 fill-current" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          onEditTask(task);
                        }}
                        title="Editar atividade"
                        aria-label={`Editar ${task.title}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]/70 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Side Column: Next Constellation Milestone & Quick Add */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Próximo passo na Galáxia
              </h2>
              <span className="text-xs font-mono tabular-nums text-[var(--accent-gold)]">
                {state.starsBalance}★ no bolso
              </span>
            </div>

            <div className="flex items-center gap-4">
              <ResilientImage
                src={ASSETS.astrolabeCrest}
                alt="Astrolábio dourado de constelação"
                fallbackLabel="Galáxia"
                className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[var(--border-subtle)]"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {state.starsBalance >= 2
                    ? 'Você já pode acender uma nova estrela'
                    : 'Faltam poucas estrelas'}
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {state.starsBalance >= 2
                    ? 'Use suas estrelas coletadas para iluminar constelações no mapa estelar.'
                    : 'Conclua qualquer atividade ou rotina para coletar mais estrelas.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playSoftClick();
                onGoToGalaxy();
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--accent-indigo)]/20 border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              Explorar constelações
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Ritmo sem pressão
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              O Órbita organiza apenas o que cabe no seu dia. Prefira 3 a 5 itens claros em vez de
              listas extensas que cansam a mente.
            </p>
            <button
              type="button"
              onClick={onOpenNewTask}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Nova atividade
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
