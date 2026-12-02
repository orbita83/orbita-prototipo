import type { AchievementItem, AppState, Constellation, FocusWorld, TaskItem } from '../types';

export const ASSETS = {
  nebulaHero: '/src/assets/images/nebula_hero_backdrop_1796169987054.jpg',
  companionOwl: '/src/assets/images/companion_owl_astronaut_1796169987791.jpg',
  astrolabeCrest: '/src/assets/images/constellation_crest_focus_1796169988801.jpg',
  focusPlanet: '/src/assets/images/planet_focus_world_1796169989122.jpg',
  planetLyra: '/src/assets/images/planet_lyra_crystal_1796172139923.jpg',
  planetCygnus: '/src/assets/images/planet_cygnus_garden_1796172140915.jpg',
  planetOrion: '/src/assets/images/planet_orion_lighthouse_1796172139016.jpg',
  planetVela: '/src/assets/images/planet_vela_ocean_1796172141489.jpg',
} as const;

export const FOCUS_WORLDS: FocusWorld[] = [
  {
    id: 'default-observatory',
    name: 'Observatório de Índigo',
    subtitle: 'Planeta rochoso inicial do seu observatório',
    image: ASSETS.focusPlanet,
    archetype: 'rocky',
    archetypeLabel: 'Rochoso clássico',
    moonCount: 1,
    axialTilt: 0.28,
    formationStages: [
      'Aglomeração de asteroides em órbita',
      'Núcleo de magma e crosta basáltica',
      'Atmosfera índigo e captura da lua',
      'Anel dourado e observatório completo',
    ],
    auraAccent: '#818CF8',
    chargeGradient: 'from-[#6366F1] via-[#F5C451] to-[#FDE68A]',
  },
  {
    id: 'world-lyra',
    name: 'Cristais de Lyra',
    subtitle: 'Desbloqueado ao completar Lyra',
    image: ASSETS.planetLyra,
    archetype: 'crystal',
    archetypeLabel: 'Mundo cristalino',
    moonCount: 1,
    axialTilt: 0.24,
    formationStages: [
      'Semente luminosa e fragmentos prismáticos',
      'Esfera safira com veios dourados',
      'Crescimento dos cristais e lua de quartzo',
      'Anel astrolábio e halo cristalino pleno',
    ],
    constellationId: 'lyra',
    constellationName: 'Lyra',
    auraAccent: '#60A5FA',
    chargeGradient: 'from-[#3B82F6] via-[#F5C451] to-[#FEF08A]',
  },
  {
    id: 'world-cygnus',
    name: 'Jardim Orbital de Cygnus',
    subtitle: 'Desbloqueado ao completar Cygnus',
    image: ASSETS.planetCygnus,
    archetype: 'garden',
    archetypeLabel: 'Rochoso vivo',
    moonCount: 1,
    axialTilt: 0.32,
    formationStages: [
      'Poeira mineral e rochas se aglutinando',
      'Solo estável com primeiros mares',
      'Bioma esmeralda, nuvens e lua lanterna',
      'Luzes do jardim e anel orbital completo',
    ],
    constellationId: 'cygnus',
    constellationName: 'Cygnus',
    auraAccent: '#34D399',
    chargeGradient: 'from-[#10B981] via-[#F5C451] to-[#FEF08A]',
  },
  {
    id: 'world-orion',
    name: 'Farol de Orion',
    subtitle: 'Desbloqueado ao completar Orion',
    image: ASSETS.planetOrion,
    archetype: 'gas',
    archetypeLabel: 'Gigante gasoso',
    moonCount: 2,
    axialTilt: 0.38,
    formationStages: [
      'Vórtice espiral de gás e poeira cósmica',
      'Condensação do núcleo gasoso âmbar',
      'Faixas turbulentas e anéis duplos',
      'Sistema completo com 2 luas pastoras',
    ],
    constellationId: 'orion',
    constellationName: 'Orion',
    auraAccent: '#F5C451',
    chargeGradient: 'from-[#818CF8] via-[#F59E0B] to-[#FEF3C7]',
  },
  {
    id: 'world-vela',
    name: 'Mar Sereno de Vela',
    subtitle: 'Desbloqueado ao completar Vela',
    image: ASSETS.planetVela,
    archetype: 'ocean',
    archetypeLabel: 'Mundo oceânico',
    moonCount: 2,
    axialTilt: 0.22,
    formationStages: [
      'Vapor estelar e gelo condensando',
      'Oceano primitivo cobrindo o núcleo',
      'Correntes luminosas e 2 luas de maré',
      'Oceano espelhado e anel de névoa estelar',
    ],
    constellationId: 'vela',
    constellationName: 'Vela',
    auraAccent: '#38BDF8',
    chargeGradient: 'from-[#0EA5E9] via-[#34D399] to-[#FDE68A]',
  },
];

export const INITIAL_TASKS: TaskItem[] = [
  {
    id: 't-1',
    title: 'Revisar resumo de Biologia Celular',
    kind: 'tarefa',
    subject: 'Estudos',
    energy: 'Moderada',
    starsReward: 2,
    estimatedMinutes: 25,
    completed: true,
    dayOffset: 0,
    notes: 'Focar em mitocôndrias e respiração celular antes da aula.',
  },
  {
    id: 't-2',
    title: 'Resolver 5 exercícios de Cálculo I',
    kind: 'tarefa',
    subject: 'Estudos',
    energy: 'Profunda',
    starsReward: 3,
    estimatedMinutes: 35,
    completed: false,
    dayOffset: 0,
    notes: 'Lista da semana 4 — limites e continuidade.',
  },
  {
    id: 't-3',
    title: 'Ler 15 páginas de História Contemporânea',
    kind: 'tarefa',
    subject: 'Leitura',
    energy: 'Leve',
    starsReward: 2,
    estimatedMinutes: 20,
    completed: false,
    dayOffset: 0,
  },
  {
    id: 'r-1',
    title: 'Organizar mesa e cadernos por 5 minutos',
    kind: 'rotina',
    subject: 'Rotina',
    energy: 'Leve',
    starsReward: 1,
    estimatedMinutes: 5,
    completed: true,
    dayOffset: 0,
  },
  {
    id: 'r-2',
    title: 'Pausa sem telas e hidratação à tarde',
    kind: 'rotina',
    subject: 'Bem-estar',
    energy: 'Leve',
    starsReward: 1,
    estimatedMinutes: 10,
    completed: false,
    dayOffset: 0,
  },
  {
    id: 'r-3',
    title: 'Revisar flashcards de Inglês',
    kind: 'rotina',
    subject: 'Estudos',
    energy: 'Leve',
    starsReward: 2,
    estimatedMinutes: 15,
    completed: false,
    dayOffset: 0,
  },
  // Ontem (dayOffset: -1)
  {
    id: 't-prev-1',
    title: 'Entregar fichamento de Sociologia',
    kind: 'tarefa',
    subject: 'Estudos',
    energy: 'Moderada',
    starsReward: 2,
    estimatedMinutes: 30,
    completed: true,
    dayOffset: -1,
  },
  {
    id: 'r-prev-1',
    title: 'Alongamento após o bloco de estudos',
    kind: 'rotina',
    subject: 'Bem-estar',
    energy: 'Leve',
    starsReward: 1,
    estimatedMinutes: 10,
    completed: true,
    dayOffset: -1,
  },
  // Amanhã (dayOffset: 1)
  {
    id: 't-next-1',
    title: 'Montar slides do seminário em grupo',
    kind: 'tarefa',
    subject: 'Estudos',
    energy: 'Profunda',
    starsReward: 3,
    estimatedMinutes: 40,
    completed: false,
    dayOffset: 1,
  },
  {
    id: 'r-next-1',
    title: 'Preparar mochila e anotações cedo',
    kind: 'rotina',
    subject: 'Rotina',
    energy: 'Leve',
    starsReward: 1,
    estimatedMinutes: 5,
    completed: false,
    dayOffset: 1,
  },
];

export const INITIAL_CONSTELLATIONS: Constellation[] = [
  {
    id: 'lyra',
    name: 'Lyra',
    theme: 'Clareza nos Estudos',
    description: 'Cada estrela acesa representa pequenos blocos de aprendizagem contínua.',
    reward: {
      worldId: 'world-lyra',
      worldName: 'Cristais de Lyra',
      worldSubtitle: 'Planeta cristalino para suas sessões de foco',
      worldImage: ASSETS.planetLyra,
      badgeTitle: 'Guardião da Clareza',
      bonusStars: 4,
    },
    stars: [
      {
        id: 'lyra-1',
        name: 'Vega',
        x: 24,
        y: 30,
        cost: 2,
        lit: true,
        reflection: 'Começar por uma tarefa pequena já coloca sua mente em órbita.',
      },
      {
        id: 'lyra-2',
        name: 'Epsilon Lyrae',
        x: 42,
        y: 22,
        cost: 2,
        lit: true,
        reflection: 'Revisar um pouco hoje economiza horas de pressa amanhã.',
      },
      {
        id: 'lyra-3',
        name: 'Zeta Lyrae',
        x: 48,
        y: 44,
        cost: 2,
        lit: false,
        reflection: 'Anotar com suas próprias palavras transforma leitura em memória.',
      },
      {
        id: 'lyra-4',
        name: 'Sheliak',
        x: 68,
        y: 72,
        cost: 3,
        lit: false,
        reflection: 'Dúvidas não são atraso — são o mapa do que merece atenção.',
      },
      {
        id: 'lyra-5',
        name: 'Sulafat',
        x: 78,
        y: 52,
        cost: 3,
        lit: false,
        reflection: 'Clareza nasce quando você escolhe uma coisa por vez.',
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 2],
    ],
  },
  {
    id: 'cygnus',
    name: 'Cygnus',
    theme: 'Ritmo Diário',
    description: 'Constelação dedicada aos hábitos leves que sustentam sua semana.',
    reward: {
      worldId: 'world-cygnus',
      worldName: 'Jardim Orbital de Cygnus',
      worldSubtitle: 'Jardim zen com lanternas douradas para o modo foco',
      worldImage: ASSETS.planetCygnus,
      badgeTitle: 'Mestre do Ritmo',
      bonusStars: 4,
    },
    stars: [
      {
        id: 'cyg-1',
        name: 'Deneb',
        x: 20,
        y: 25,
        cost: 2,
        lit: true,
        reflection: 'Consistência gentil vence qualquer maratona de última hora.',
      },
      {
        id: 'cyg-2',
        name: 'Sadr',
        x: 48,
        y: 48,
        cost: 2,
        lit: true,
        reflection: 'Uma rotina curta nos dias difíceis mantém seu ritmo vivo.',
      },
      {
        id: 'cyg-3',
        name: 'Gienah',
        x: 30,
        y: 74,
        cost: 2,
        lit: true,
        reflection: 'Preparar o espaço reduz o atrito antes mesmo de estudar.',
      },
      {
        id: 'cyg-4',
        name: 'Fawaris',
        x: 68,
        y: 26,
        cost: 3,
        lit: false,
        reflection: 'Celebrar pequenas entregas treina seu cérebro a gostar do processo.',
      },
      {
        id: 'cyg-5',
        name: 'Albireo',
        x: 82,
        y: 72,
        cost: 3,
        lit: false,
        reflection: 'Seu ritmo é único — compare-se apenas com seu passo de ontem.',
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
  },
  {
    id: 'orion',
    name: 'Orion',
    theme: 'Foco Profundo',
    description: 'Ilumine esta constelação durante sessões tranquilas de concentração.',
    reward: {
      worldId: 'world-orion',
      worldName: 'Farol de Orion',
      worldSubtitle: 'Farol celeste que guia blocos de estudo profundo',
      worldImage: ASSETS.planetOrion,
      badgeTitle: 'Farol da Atenção',
      bonusStars: 5,
    },
    stars: [
      {
        id: 'ori-1',
        name: 'Betelgeuse',
        x: 28,
        y: 22,
        cost: 2,
        lit: true,
        reflection: 'Silenciar distrações por 25 minutos vale mais que duas horas fragmentadas.',
      },
      {
        id: 'ori-2',
        name: 'Bellatrix',
        x: 68,
        y: 26,
        cost: 2,
        lit: false,
        reflection: 'Atenção plena é um músculo que se fortalece com leveza.',
      },
      {
        id: 'ori-3',
        name: 'Alnitak',
        x: 38,
        y: 50,
        cost: 2,
        lit: false,
        reflection: 'Um objetivo claro antes do cronômetro traz serenidade.',
      },
      {
        id: 'ori-4',
        name: 'Alnilam',
        x: 50,
        y: 48,
        cost: 3,
        lit: false,
        reflection: 'Se a mente vagar, traga-a de volta sem cobrança.',
      },
      {
        id: 'ori-5',
        name: 'Mintaka',
        x: 62,
        y: 46,
        cost: 3,
        lit: false,
        reflection: 'Respirar fundo entre ciclos renova a disposição.',
      },
      {
        id: 'ori-6',
        name: 'Rigel',
        x: 72,
        y: 78,
        cost: 4,
        lit: false,
        reflection: 'Grandes projetos são apenas pequenas órbitas somadas.',
      },
    ],
    edges: [
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [4, 5],
      [0, 1],
    ],
  },
  {
    id: 'vela',
    name: 'Vela',
    theme: 'Equilíbrio e Calma',
    description: 'Lembrete de que descanso e cuidado pessoal fazem parte de aprender bem.',
    reward: {
      worldId: 'world-vela',
      worldName: 'Mar Sereno de Vela',
      worldSubtitle: 'Oceano calmo sob estrelas para estudar sem pressa',
      worldImage: ASSETS.planetVela,
      badgeTitle: 'Navegador Sereno',
      bonusStars: 4,
    },
    stars: [
      {
        id: 'vel-1',
        name: 'Suhail',
        x: 24,
        y: 38,
        cost: 2,
        lit: true,
        reflection: 'Descansar não interrompe o progresso — consolida o que você aprendeu.',
      },
      {
        id: 'vel-2',
        name: 'Alsephina',
        x: 52,
        y: 26,
        cost: 2,
        lit: false,
        reflection: 'Água, sono e pausas são parte do plano de estudos.',
      },
      {
        id: 'vel-3',
        name: 'Markeb',
        x: 76,
        y: 46,
        cost: 2,
        lit: false,
        reflection: 'Dias mais leves também contam na sua trajetória.',
      },
      {
        id: 'vel-4',
        name: 'Regor',
        x: 54,
        y: 74,
        cost: 3,
        lit: false,
        reflection: 'Você não precisa fazer tudo hoje para avançar de verdade.',
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  },
];

export const INITIAL_STATE: AppState = {
  tasks: INITIAL_TASKS,
  constellations: INITIAL_CONSTELLATIONS,
  equippedWorldId: 'default-observatory',
  starsBalance: 7,
  totalStarsEarned: 18,
  streakDays: 6,
  restShieldsAvailable: 2,
  restShieldActiveToday: false,
  focusSessionsCompleted: 2,
  focusMinutesTotal: 50,
  tasksCreatedCount: 0,
  claimedAchievements: ['primeira-luz'],
  preferences: {
    studentName: 'Luna',
    soundEnabled: true,
    reduceMotion: false,
    highContrast: false,
  },
};

export function computeAchievements(state: AppState): AchievementItem[] {
  const completedToday = state.tasks.filter((t) => t.dayOffset === 0 && t.completed).length;
  const totalLitStars = state.constellations.reduce(
    (acc, c) => acc + c.stars.filter((s) => s.lit).length,
    0,
  );
  const completedWellbeing = state.tasks.filter(
    (t) => t.subject === 'Bem-estar' && t.completed,
  ).length;
  const anyCompleteConstellation = state.constellations.some((c) =>
    c.stars.every((s) => s.lit),
  );

  const defs: Omit<AchievementItem, 'unlocked' | 'claimed'>[] = [
    {
      id: 'primeira-luz',
      title: 'Primeira Luz',
      description: 'Conclua pelo menos 1 atividade do seu dia.',
      category: 'Início',
      current: Math.min(completedToday, 1),
      target: 1,
      rewardStars: 2,
    },
    {
      id: 'ritmo-constante',
      title: 'Ritmo Constante',
      description: 'Mantenha 5 dias na sua sequência de estudos ou rotina.',
      category: 'Sequência',
      current: Math.min(state.streakDays, 5),
      target: 5,
      rewardStars: 3,
    },
    {
      id: 'cartografo-celeste',
      title: 'Cartógrafo Celeste',
      description: 'Ilumine 9 estrelas no mapa de constelações.',
      category: 'Galáxia',
      current: Math.min(totalLitStars, 9),
      target: 9,
      rewardStars: 4,
    },
    {
      id: 'viajante-orbital',
      title: 'Viajante Orbital',
      description: 'Conclua 3 sessões de foco no cronômetro orbital.',
      category: 'Foco',
      current: Math.min(state.focusSessionsCompleted, 3),
      target: 3,
      rewardStars: 3,
    },
    {
      id: 'mente-organizada',
      title: 'Mente Organizada',
      description: 'Crie uma nova tarefa ou rotina personalizada.',
      category: 'Organização',
      current: Math.min(state.tasksCreatedCount, 1),
      target: 1,
      rewardStars: 2,
    },
    {
      id: 'guardiao-equilibrio',
      title: 'Guardião do Equilíbrio',
      description: 'Conclua uma rotina de Bem-estar ou ative o Escudo de Descanso.',
      category: 'Bem-estar',
      current: Math.min(completedWellbeing + (state.restShieldActiveToday ? 1 : 0), 1),
      target: 1,
      rewardStars: 2,
    },
    {
      id: 'constelacao-plena',
      title: 'Constelação Plena',
      description: 'Acenda todas as estrelas de qualquer constelação.',
      category: 'Galáxia',
      current: anyCompleteConstellation ? 1 : 0,
      target: 1,
      rewardStars: 5,
    },
  ];

  return defs.map((item) => ({
    ...item,
    unlocked: item.current >= item.target,
    claimed: state.claimedAchievements.includes(item.id),
  }));
}

export function getCompanionMessage(completedToday: number, totalToday: number, restActive: boolean): string {
  if (restActive) {
    return 'Escudo de Descanso ativo hoje. Recarregue suas energias sem perder sua sequência.';
  }
  if (totalToday === 0) {
    return 'Dia livre por aqui. Que tal adicionar apenas uma pequena atividade leve?';
  }
  const ratio = completedToday / totalToday;
  if (ratio === 0) {
    return 'Escolha a tarefa mais leve para dar o primeiro passo — o ritmo vem depois.';
  }
  if (ratio < 0.5) {
    return 'Bom começo! Cada entrega acende novas estrelas no seu observatório.';
  }
  if (ratio < 1) {
    return 'Você já passou da metade do dia. Faça uma pequena pausa se precisar.';
  }
  return 'Todas as atividades de hoje concluídas! Seu céu está brilhando.';
}

export const STORAGE_KEY = 'orbita_student_prototype_v1';

export function loadSavedState(): AppState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const mergedConstellations = (parsed.constellations ?? INITIAL_CONSTELLATIONS).map((c) => {
      const template = INITIAL_CONSTELLATIONS.find((t) => t.id === c.id);
      return {
        ...template,
        ...c,
        reward: c.reward ?? template?.reward ?? INITIAL_CONSTELLATIONS[0].reward,
      } as Constellation;
    });
    return {
      ...INITIAL_STATE,
      ...parsed,
      constellations: mergedConstellations,
      equippedWorldId: parsed.equippedWorldId ?? INITIAL_STATE.equippedWorldId,
      preferences: {
        ...INITIAL_STATE.preferences,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return INITIAL_STATE;
  }
}
