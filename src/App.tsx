import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Compass,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AchievementItem,
  AppPreferences,
  AppState,
  Constellation,
  NavTab,
  TaskItem,
  ToastNotice,
} from './types';
import {
  ASSETS,
  INITIAL_STATE,
  STORAGE_KEY,
  computeAchievements,
  loadSavedState,
} from './data/initialData';
import { soundEngine } from './utils/soundEngine';
import { TodayView } from './components/TodayView';
import { FocusView } from './components/FocusView';
import { GalaxyView } from './components/GalaxyView';
import { AchievementsView } from './components/AchievementsView';
import { SettingsView } from './components/SettingsView';
import { TaskSheet } from './components/TaskSheet';
import { ToastBar } from './components/ToastBar';
import { ResilientImage } from './components/ResilientImage';
import { ConstellationCompleteModal } from './components/ConstellationCompleteModal';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof CheckCircle2 }[] = [
  { id: 'hoje', label: 'Hoje', icon: CheckCircle2 },
  { id: 'foco', label: 'Foco', icon: Timer },
  { id: 'galaxia', label: 'Galáxia', icon: Compass },
  { id: 'conquistas', label: 'Jornada', icon: Award },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadSavedState());
  const [activeTab, setActiveTab] = useState<NavTab>('hoje');
  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [celebratingConstellation, setCelebratingConstellation] = useState<Constellation | null>(
    null,
  );
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const achievements = useMemo(() => computeAchievements(state), [state]);
  const unclaimedCount = useMemo(
    () => achievements.filter((a) => a.unlocked && !a.claimed).length,
    [achievements],
  );

  // Persist to localStorage (no login needed)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Sync audio & accessibility classes on root html element
  useEffect(() => {
    soundEngine.setEnabled(state.preferences.soundEnabled);
    document.documentElement.classList.toggle('reduce-motion', state.preferences.reduceMotion);
    document.documentElement.classList.toggle('high-contrast', state.preferences.highContrast);
  }, [state.preferences]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = String(Date.now());
    setToast({ ...notice, id });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 5200);
  }, []);

  // Desktop keyboard shortcuts (1-4 for the 4 core screens, N for new task)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (
        inField ||
        sheetOpen ||
        settingsOpen ||
        celebratingConstellation ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditingTask(null);
        setSheetOpen(true);
      } else if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (NAV_ITEMS[idx]) {
          soundEngine.playSoftClick();
          setActiveTab(NAV_ITEMS[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen, settingsOpen, celebratingConstellation]);

  const handleToggleTask = useCallback(
    (taskId: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;

      const completing = !target.completed;
      if (completing) {
        soundEngine.playTaskComplete();
      } else {
        soundEngine.playUndo();
      }

      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, completed: completing } : t,
        ),
        starsBalance: Math.max(
          0,
          prev.starsBalance + (completing ? target.starsReward : -target.starsReward),
        ),
        totalStarsEarned: Math.max(
          0,
          prev.totalStarsEarned + (completing ? target.starsReward : -target.starsReward),
        ),
      }));

      showToast({
        message: completing
          ? `Concluída! +${target.starsReward} ${
              target.starsReward === 1 ? 'estrela' : 'estrelas'
            }`
          : 'Atividade marcada como pendente',
        detail: target.title,
        tone: completing ? 'gold' : 'neutral',
        undoLabel: 'Desfazer',
        onUndo: () => {
          soundEngine.playUndo();
          setState((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === taskId ? { ...t, completed: !completing } : t,
            ),
            starsBalance: Math.max(
              0,
              prev.starsBalance + (completing ? -target.starsReward : target.starsReward),
            ),
            totalStarsEarned: Math.max(
              0,
              prev.totalStarsEarned + (completing ? -target.starsReward : target.starsReward),
            ),
          }));
          setToast(null);
        },
      });
    },
    [state.tasks, showToast],
  );

  const handleSaveTask = useCallback(
    (payload: Omit<TaskItem, 'id' | 'completed'>, existingId?: string) => {
      soundEngine.playSoftClick();
      if (existingId) {
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === existingId ? { ...t, ...payload } : t)),
        }));
        showToast({
          message: 'Atividade atualizada',
          detail: payload.title,
          tone: 'neutral',
        });
      } else {
        const created: TaskItem = {
          ...payload,
          id: `task-${Date.now()}`,
          completed: false,
        };
        setState((prev) => ({
          ...prev,
          tasks: [created, ...prev.tasks],
          tasksCreatedCount: prev.tasksCreatedCount + 1,
        }));
        showToast({
          message: 'Atividade adicionada',
          detail: payload.title,
          tone: 'success',
          undoLabel: 'Desfazer',
          onUndo: () => {
            soundEngine.playUndo();
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.filter((t) => t.id !== created.id),
            }));
            setToast(null);
          },
        });
      }
    },
    [showToast],
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const removed = state.tasks.find((t) => t.id === taskId);
      if (!removed) return;
      soundEngine.playUndo();
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
      showToast({
        message: 'Atividade removida',
        detail: removed.title,
        tone: 'neutral',
        undoLabel: 'Desfazer',
        onUndo: () => {
          soundEngine.playSoftClick();
          setState((prev) => ({
            ...prev,
            tasks: [removed, ...prev.tasks],
          }));
          setToast(null);
        },
      });
    },
    [state.tasks, showToast],
  );

  const handleCompleteFocusSession = useCallback(
    (minutesEarned: number, starsEarned: number, taskId?: string) => {
      setState((prev) => ({
        ...prev,
        starsBalance: prev.starsBalance + starsEarned,
        totalStarsEarned: prev.totalStarsEarned + starsEarned,
        focusSessionsCompleted: prev.focusSessionsCompleted + 1,
        focusMinutesTotal: prev.focusMinutesTotal + minutesEarned,
      }));
      const linkedTask = taskId ? state.tasks.find((t) => t.id === taskId) : undefined;
      showToast({
        message: `Órbita concluída! +${starsEarned} estrelas`,
        detail: linkedTask ? `Foco em: ${linkedTask.title}` : 'Sessão livre de foco',
        tone: 'gold',
      });
    },
    [state.tasks, showToast],
  );

  const handleLightStar = useCallback(
    (constellationId: string, starId: string) => {
      const constellation = state.constellations.find((c) => c.id === constellationId);
      const star = constellation?.stars.find((s) => s.id === starId);
      if (!constellation || !star || star.lit || state.starsBalance < star.cost) return;

      const updatedStars = constellation.stars.map((s) =>
        s.id === starId ? { ...s, lit: true } : s,
      );
      const justCompleted = updatedStars.every((s) => s.lit);
      const bonus = justCompleted ? constellation.reward.bonusStars : 0;

      if (justCompleted) {
        soundEngine.playConstellationComplete();
      } else {
        soundEngine.playStarLight();
      }

      setState((prev) => ({
        ...prev,
        starsBalance: prev.starsBalance - star.cost + bonus,
        totalStarsEarned: prev.totalStarsEarned + bonus,
        constellations: prev.constellations.map((c) =>
          c.id !== constellationId
            ? c
            : {
                ...c,
                stars: updatedStars,
              },
        ),
      }));

      if (justCompleted) {
        const completedObj: Constellation = { ...constellation, stars: updatedStars };
        window.setTimeout(() => {
          setCelebratingConstellation(completedObj);
        }, 320);
      } else {
        showToast({
          message: `${star.name} iluminada em ${constellation.name}`,
          detail: 'Nova reflexão desbloqueada na sua galáxia.',
          tone: 'gold',
        });
      }
    },
    [state.constellations, state.starsBalance, showToast],
  );

  const handleEquipWorld = useCallback(
    (worldId: string, goToFocus = false) => {
      soundEngine.playSoftClick();
      setState((prev) => ({
        ...prev,
        equippedWorldId: worldId,
      }));
      setCelebratingConstellation(null);
      if (goToFocus) {
        setActiveTab('foco');
      }
      showToast({
        message: 'Cenário orbital atualizado',
        detail: 'Seu novo planeta já está pronto no Modo Foco.',
        tone: 'gold',
      });
    },
    [showToast],
  );

  const handleClaimAchievement = useCallback(
    (achievement: AchievementItem) => {
      if (!achievement.unlocked || achievement.claimed) return;
      soundEngine.playAchievement();
      setState((prev) => ({
        ...prev,
        starsBalance: prev.starsBalance + achievement.rewardStars,
        totalStarsEarned: prev.totalStarsEarned + achievement.rewardStars,
        claimedAchievements: [...prev.claimedAchievements, achievement.id],
      }));
      showToast({
        message: `Conquista "${achievement.title}" resgatada!`,
        detail: `+${achievement.rewardStars} estrelas adicionadas ao seu saldo.`,
        tone: 'gold',
      });
    },
    [showToast],
  );

  const handleToggleRestShield = useCallback(() => {
    setState((prev) => {
      if (prev.restShieldActiveToday) {
        return {
          ...prev,
          restShieldActiveToday: false,
          restShieldsAvailable: prev.restShieldsAvailable + 1,
        };
      }
      if (prev.restShieldsAvailable <= 0) return prev;
      return {
        ...prev,
        restShieldActiveToday: true,
        restShieldsAvailable: prev.restShieldsAvailable - 1,
      };
    });
    showToast({
      message: state.restShieldActiveToday
        ? 'Escudo de Descanso desativado'
        : 'Escudo de Descanso ativado',
      detail: state.restShieldActiveToday
        ? 'Seu escudo foi devolvido para uso futuro.'
        : 'Sua sequência está protegida hoje — descanse sem culpa.',
      tone: 'neutral',
    });
  }, [state.restShieldActiveToday, showToast]);

  const handleUpdatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const handleResetDemoData = useCallback(() => {
    soundEngine.playSoftClick();
    setState(INITIAL_STATE);
    setSelectedDayOffset(0);
    showToast({
      message: 'Dados iniciais restaurados',
      detail: 'Você pode testar o protótipo novamente desde o começo.',
      tone: 'neutral',
    });
  }, [showToast]);

  const openNewTask = () => {
    soundEngine.playSoftClick();
    setEditingTask(null);
    setSheetOpen(true);
  };

  const openSettings = () => {
    soundEngine.playSoftClick();
    setSettingsOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail (Strictly 4 Primary Screens) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--border-subtle)] bg-[#0E1526] p-5 justify-between">
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <Sparkles className="w-5 h-5 text-[var(--accent-gold)] shrink-0" aria-hidden="true" />
            <span className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Órbita
            </span>
          </div>

          {/* 4 Primary Nav Destinations */}
          <nav aria-label="Navegação principal" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    setActiveTab(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-[var(--accent-gold)]' : 'text-[var(--text-muted)]'
                      }`}
                      aria-hidden="true"
                    />
                    {item.label}
                  </span>
                  {item.id === 'conquistas' && unclaimedCount > 0 && (
                    <span className="text-xs font-mono tabular-nums text-[var(--accent-gold)]">
                      +{unclaimedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Primary Desktop Create CTA */}
          <button
            type="button"
            onClick={openNewTask}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nova atividade
          </button>
        </div>

        {/* Desktop Compact Student Footer Summary + Settings Drawer Trigger */}
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 flex items-center gap-3">
            <ResilientImage
              src={ASSETS.companionOwl}
              alt="Companheira Coruja"
              fallbackLabel="Órbita"
              className="w-10 h-10 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                {state.preferences.studentName}
              </p>
              <p className="text-xs font-mono tabular-nums text-[var(--accent-gold)]">
                {state.starsBalance} estrelas · {state.streakDays}d
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openSettings}
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Ajustes e IHC
            </button>
            <button
              type="button"
              onClick={() =>
                handleUpdatePreferences({ soundEnabled: !state.preferences.soundEnabled })
              }
              aria-label={state.preferences.soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              title={state.preferences.soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
            >
              {state.preferences.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (48px height, <= 15% cap with bottom bar) */}
      <header className="lg:hidden sticky top-0 z-30 h-12 px-4 bg-[#0B101E]/90 backdrop-blur-md border-b border-[var(--border-subtle)] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" aria-hidden="true" />
          <span className="font-display text-base font-semibold text-[var(--text-primary)] whitespace-nowrap">
            Órbita
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playSoftClick();
              setActiveTab('galaxia');
            }}
            aria-label={`${state.starsBalance} estrelas disponíveis. Abrir Galáxia`}
            className="min-h-[40px] px-2.5 rounded-xl text-xs font-mono tabular-nums font-semibold text-[var(--accent-gold)] inline-flex items-center gap-1 hover:bg-[var(--bg-surface)] transition-colors whitespace-nowrap"
          >
            <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            {state.starsBalance}
          </button>
          <button
            type="button"
            onClick={() =>
              handleUpdatePreferences({ soundEnabled: !state.preferences.soundEnabled })
            }
            aria-label={state.preferences.soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {state.preferences.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={openSettings}
            aria-label="Abrir ajustes e acessibilidade"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Workspace with Smooth Tab Transitions */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-5 pb-28 lg:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={state.preferences.reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={state.preferences.reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'hoje' && (
              <TodayView
                state={state}
                selectedDayOffset={selectedDayOffset}
                onSelectDayOffset={setSelectedDayOffset}
                onToggleTask={handleToggleTask}
                onOpenNewTask={openNewTask}
                onEditTask={(task) => {
                  setEditingTask(task);
                  setSheetOpen(true);
                }}
                onStartFocusWithTask={(task) => {
                  setFocusTaskId(task.id);
                  setActiveTab('foco');
                }}
                onGoToGalaxy={() => setActiveTab('galaxia')}
              />
            )}

            {activeTab === 'foco' && (
              <FocusView
                tasks={state.tasks}
                constellations={state.constellations}
                equippedWorldId={state.equippedWorldId}
                preselectedTaskId={focusTaskId}
                soundEnabled={state.preferences.soundEnabled}
                reduceMotion={state.preferences.reduceMotion}
                focusSessionsCompleted={state.focusSessionsCompleted}
                focusMinutesTotal={state.focusMinutesTotal}
                onCompleteSession={handleCompleteFocusSession}
                onEquipWorld={(worldId) => handleEquipWorld(worldId, false)}
                onGoToGalaxy={() => setActiveTab('galaxia')}
              />
            )}

            {activeTab === 'galaxia' && (
              <GalaxyView
                constellations={state.constellations}
                starsBalance={state.starsBalance}
                equippedWorldId={state.equippedWorldId}
                onLightStar={handleLightStar}
                onEquipWorld={handleEquipWorld}
              />
            )}

            {activeTab === 'conquistas' && (
              <AchievementsView
                state={state}
                achievements={achievements}
                onClaimAchievement={handleClaimAchievement}
                onToggleRestShield={handleToggleRestShield}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Ergonomic Thumb-Zone Add Button (Hoje screen only) */}
      {activeTab === 'hoje' && (
        <button
          type="button"
          onClick={openNewTask}
          aria-label="Adicionar nova atividade"
          className="lg:hidden fixed right-4 bottom-20 z-30 h-14 px-5 rounded-2xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] shadow-xl shadow-black/40 font-semibold text-sm inline-flex items-center gap-2 active:scale-[0.97] transition-transform whitespace-nowrap"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          Nova
        </button>
      )}

      {/* Mobile Fixed Bottom Tab Bar (Standard 4-Tab Thumb Zone Anchor, 64px height) */}
      <nav
        aria-label="Navegação inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0E1526]/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  setActiveTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  isActive
                    ? 'text-[var(--accent-gold)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium mt-1 whitespace-nowrap">
                  {item.label}
                </span>
                {item.id === 'conquistas' && unclaimedCount > 0 && (
                  <span
                    className="absolute top-1.5 right-4 text-[10px] font-mono font-bold text-[var(--accent-gold)]"
                    aria-label={`${unclaimedCount} conquistas prontas para resgatar`}
                  >
                    +{unclaimedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Constellation Completion Celebration Modal */}
      <ConstellationCompleteModal
        constellation={celebratingConstellation}
        onClose={() => setCelebratingConstellation(null)}
        onEquipAndFocus={(worldId) => handleEquipWorld(worldId, true)}
      />

      {/* Settings & Accessibility Drawer */}
      <SettingsView
        open={settingsOpen}
        preferences={state.preferences}
        onClose={() => setSettingsOpen(false)}
        onUpdatePreferences={handleUpdatePreferences}
        onResetDemoData={handleResetDemoData}
      />

      {/* Create / Edit Task Bottom Sheet */}
      <TaskSheet
        open={sheetOpen}
        defaultDayOffset={selectedDayOffset}
        editingTask={editingTask}
        onClose={() => {
          setSheetOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      {/* Reversible Action Toast */}
      <ToastBar toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
