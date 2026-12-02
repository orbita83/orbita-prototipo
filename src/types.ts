export type NavTab = 'hoje' | 'foco' | 'galaxia' | 'conquistas';

export type TaskKind = 'tarefa' | 'rotina';
export type TaskSubject = 'Estudos' | 'Rotina' | 'Leitura' | 'Bem-estar';
export type EnergyLevel = 'Leve' | 'Moderada' | 'Profunda';

export interface TaskItem {
  id: string;
  title: string;
  kind: TaskKind;
  subject: TaskSubject;
  energy: EnergyLevel;
  starsReward: number;
  estimatedMinutes: number;
  completed: boolean;
  dayOffset: number; // -2..+2 relative to today (0)
  notes?: string;
}

export interface StarNode {
  id: string;
  name: string;
  x: number; // 0..100 SVG coordinate
  y: number; // 0..100 SVG coordinate
  cost: number;
  lit: boolean;
  reflection: string;
}

export type PlanetArchetype = 'rocky' | 'gas' | 'crystal' | 'garden' | 'ocean';

export interface FocusWorld {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  archetype: PlanetArchetype;
  archetypeLabel: string;
  moonCount: number;
  axialTilt: number; // radians
  formationStages: [string, string, string, string];
  constellationId?: string;
  constellationName?: string;
  auraAccent: string;
  chargeGradient: string;
}

export interface ConstellationReward {
  worldId: string;
  worldName: string;
  worldSubtitle: string;
  worldImage: string;
  badgeTitle: string;
  bonusStars: number;
}

export interface Constellation {
  id: string;
  name: string;
  theme: string;
  description: string;
  reward: ConstellationReward;
  stars: StarNode[];
  edges: [number, number][];
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: string;
  current: number;
  target: number;
  unlocked: boolean;
  rewardStars: number;
  claimed: boolean;
}

export interface DayActivity {
  label: string;
  dayNumber: number;
  dayOffset: number;
  completedCount: number;
  status: 'done' | 'today' | 'rest' | 'upcoming';
}

export interface AppPreferences {
  studentName: string;
  soundEnabled: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
}

export interface AppState {
  tasks: TaskItem[];
  constellations: Constellation[];
  equippedWorldId: string;
  starsBalance: number;
  totalStarsEarned: number;
  streakDays: number;
  restShieldsAvailable: number;
  restShieldActiveToday: boolean;
  focusSessionsCompleted: number;
  focusMinutesTotal: number;
  tasksCreatedCount: number;
  claimedAchievements: string[];
  preferences: AppPreferences;
}

export interface ToastNotice {
  id: string;
  message: string;
  detail?: string;
  tone: 'gold' | 'success' | 'neutral';
  undoLabel?: string;
  onUndo?: () => void;
}
