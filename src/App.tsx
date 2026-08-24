import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Trophy, 
  Pause, 
  Feather, 
  Sparkles,
  Target,
  Crosshair,
  Zap,
  Compass,
  Award,
  CheckCircle2,
  ShieldAlert,
  Sword,
  Flame,
  FileSpreadsheet,
  Send,
  Check
} from 'lucide-react';
import { GameState, SensitivityLevel, DifficultyLevel, Bird, Pipe, Cloud, Particle, Monster, Bullet, DailyMission, SwordSlash, BirdCharacterId, BirdCharacter, FloatingTextFX } from './types';
import { soundFX } from './utils/audio';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import { sendGameRecordToGSheet } from './utils/googleSheets';

// Bird Characters & Skins list
const BIRD_CHARACTERS: BirdCharacter[] = [
  {
    id: 'classic',
    name: 'Canary Yellow',
    title: 'Burung Kuning Klasik',
    themeColor: '#facc15',
    auraColor: '#facc15',
    bulletColor: '#fde047',
    avatarBg: 'bg-yellow-950/90 border-yellow-500/80',
    desc: 'Burung kuning legendaris dengan tembakan laser plasma kuning berdaya tinggi.'
  },
  {
    id: 'falcon',
    name: 'Sky Falcon',
    title: 'Elang Biru Cepat',
    themeColor: '#38bdf8',
    auraColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    avatarBg: 'bg-sky-950/90 border-sky-500/80',
    desc: 'Elang biru langit aerodinamis dengan tembakan ion biru berkecepatan tinggi.'
  },
  {
    id: 'phoenix',
    name: 'Ember Phoenix',
    title: 'Burung Api Merah',
    themeColor: '#ef4444',
    auraColor: '#ef4444',
    bulletColor: '#f87171',
    avatarBg: 'bg-red-950/90 border-red-500/80',
    desc: 'Burung phoenix merah membara dengan tembakan api laser plasma merah.'
  },
  {
    id: 'emerald',
    name: 'Forest Emerald',
    title: 'Burung Zamrud Hijau',
    themeColor: '#22c55e',
    auraColor: '#22c55e',
    bulletColor: '#4ade80',
    avatarBg: 'bg-emerald-950/90 border-emerald-500/80',
    desc: 'Burung rimba hijau zamrud dengan tembakan bio-laser hijau terkonsentrasi.'
  },
  {
    id: 'amethyst',
    name: 'Shadow Raven',
    title: 'Gagak Amethyst Ungu',
    themeColor: '#a855f7',
    auraColor: '#a855f7',
    bulletColor: '#c084fc',
    avatarBg: 'bg-purple-950/90 border-purple-500/80',
    desc: 'Burung malam misterius berbulu violet dengan tembakan energi kosmik ungu.'
  }
];

// Default Daily Missions list
const DEFAULT_DAILY_MISSIONS: DailyMission[] = [
  {
    id: 'm_dist_1',
    title: 'Penjelajah Udara 200m (Tingkat 1)',
    target: 200,
    progress: 0,
    completed: false,
    reward: '🏅 Pilot Handal 200m',
    type: 'distance',
    tier: 1
  },
  {
    id: 'm_monster_1',
    title: 'Pembasmi Monster (Tingkat 1)',
    target: 6,
    progress: 0,
    completed: false,
    reward: '⚔️ Gelar Pemburu Lv.1',
    type: 'monsters',
    tier: 1
  },
  {
    id: 'm_score_1',
    title: 'Penakluk Rintangan (Tingkat 1)',
    target: 10,
    progress: 0,
    completed: false,
    reward: '⭐ Mahkota Flappy Lv.1',
    type: 'score',
    tier: 1
  }
];

// Endless Mission Scaler Helper: Creates next tier mission automatically
const createNextTierMission = (m: DailyMission): DailyMission => {
  const currentTier = m.tier || 1;
  const nextTier = currentTier + 1;

  if (m.type === 'distance') {
    let nextTarget = Math.floor(m.target * 2.2);
    if (m.target <= 200) nextTarget = 500;
    else if (m.target <= 500) nextTarget = 1200;
    else if (m.target <= 1200) nextTarget = 2500;
    else if (m.target <= 2500) nextTarget = 5000;

    return {
      id: `m_dist_t${nextTier}_${Date.now()}`,
      title: `Terbang Sejauh ${nextTarget}m (Tingkat ${nextTier})`,
      target: nextTarget,
      progress: 0,
      completed: false,
      reward: `🚀 Lencana Pengembara ${nextTarget}m (Lv.${nextTier})`,
      type: 'distance',
      tier: nextTier
    };
  } else if (m.type === 'monsters') {
    let nextTarget = Math.floor(m.target * 2.2);
    if (m.target <= 6) nextTarget = 15;
    else if (m.target <= 15) nextTarget = 30;
    else if (m.target <= 30) nextTarget = 60;
    else if (m.target <= 60) nextTarget = 120;

    return {
      id: `m_monster_t${nextTier}_${Date.now()}`,
      title: `Basmi ${nextTarget} Monster (Tingkat ${nextTier})`,
      target: nextTarget,
      progress: 0,
      completed: false,
      reward: `⚔️ Gelar Pemburu Legendaris Lv.${nextTier}`,
      type: 'monsters',
      tier: nextTier
    };
  } else {
    // score
    let nextTarget = Math.floor(m.target * 2.2);
    if (m.target <= 10) nextTarget = 25;
    else if (m.target <= 25) nextTarget = 50;
    else if (m.target <= 50) nextTarget = 100;
    else if (m.target <= 100) nextTarget = 200;

    return {
      id: `m_score_t${nextTier}_${Date.now()}`,
      title: `Penakluk ${nextTarget} Rintangan (Tingkat ${nextTier})`,
      target: nextTarget,
      progress: 0,
      completed: false,
      reward: `⭐ Mahkota Flappy Master Lv.${nextTier}`,
      type: 'score',
      tier: nextTier
    };
  }
};

// Sensitivity physics profiles (Low = stabilized flight)
const SENSITIVITY_CONFIGS: Record<SensitivityLevel, { 
  gravity: number; 
  jumpForce: number; 
  maxFall: number; 
  name: string; 
  latency: string; 
  drag: string; 
  lift: string; 
  desc: string 
}> = {
  low: {
    gravity: 0.22,
    jumpForce: -4.6,
    maxFall: 5.5,
    name: 'Level 1 (Stabil)',
    latency: '2.4ms',
    drag: '0.82',
    lift: '1.25',
    desc: 'Dorongan halus & gravitasi ringan. Sangat stabil saat terbang.'
  },
  medium: {
    gravity: 0.30,
    jumpForce: -5.6,
    maxFall: 7.5,
    name: 'Level 2',
    latency: '3.8ms',
    drag: '0.94',
    lift: '1.10',
    desc: 'Kontrol standar. Seimbang antara kecepatan dan respon.'
  },
  high: {
    gravity: 0.38,
    jumpForce: -6.8,
    maxFall: 9.5,
    name: 'Level 3 (Sensitif)',
    latency: '5.2ms',
    drag: '1.12',
    lift: '0.95',
    desc: 'Respon instan. Membutuhkan refleks cepat.'
  }
};

// Difficulty Configurations with Monster HP & Spawn rates
const DIFFICULTY_CONFIGS: Record<DifficultyLevel, {
  name: string;
  pipeSpeed: number;
  pipeGap: number;
  spawnInterval: number;
  monsterSpawnInterval: number;
  monsterHpMap: { goblin: number; dwarf: number; orc: number };
  badgeClass: string;
  desc: string;
}> = {
  easy: {
    name: 'Mudah',
    pipeSpeed: 1.8,
    pipeGap: 152,
    spawnInterval: 115,
    monsterSpawnInterval: 180,
    monsterHpMap: { goblin: 1, dwarf: 1, orc: 2 },
    badgeClass: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30',
    desc: 'Celah luas. Monster berdiri di pipa & menyerang dengan tebasan pedang.'
  },
  medium: {
    name: 'Sedang',
    pipeSpeed: 2.2,
    pipeGap: 136,
    spawnInterval: 100,
    monsterSpawnInterval: 130,
    monsterHpMap: { goblin: 1, dwarf: 2, orc: 3 },
    badgeClass: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/30',
    desc: 'Kecepatan seimbang. Monster di pipa menebas pedang & meluncurkan tebasan!'
  },
  hard: {
    name: 'Sulit',
    pipeSpeed: 2.7,
    pipeGap: 120,
    spawnInterval: 85,
    monsterSpawnInterval: 80,
    monsterHpMap: { goblin: 2, dwarf: 3, orc: 5 },
    badgeClass: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30',
    desc: 'Tantangan ekstrem! Monster tangguh di pipa menebas pedang secara agresif!'
  }
};

export default function App() {
  // Game Configuration & State
  const [gameState, setGameState] = useState<GameState>('START');
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>('low');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('easy');
  const [autoShootRate, setAutoShootRate] = useState<'normal' | 'fast' | 'rapid'>('fast');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showWing, setShowWing] = useState<boolean>(true);
  const [isAerodynamic, setIsAerodynamic] = useState<boolean>(true);
  const [selectedCharacter, setSelectedCharacter] = useState<BirdCharacterId>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('flappy_selected_character');
      if (saved && ['classic', 'falcon', 'phoenix', 'emerald', 'amethyst'].includes(saved)) {
        return saved as BirdCharacterId;
      }
    }
    return 'classic';
  });
  const [score, setScore] = useState<number>(0);
  const [distanceMeters, setDistanceMeters] = useState<number>(0);
  const [maxDistance, setMaxDistance] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('flappy_max_distance');
      return saved ? parseInt(saved, 10) : 0;
    }
    return 0;
  });
  const [highScore, setHighScore] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('flappy_high_score');
      return saved ? parseInt(saved, 10) : 0;
    }
    return 0;
  });
  const [dailyMissions, setDailyMissions] = useState<DailyMission[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('flappy_daily_missions');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }
    return DEFAULT_DAILY_MISSIONS;
  });
  const [missionToast, setMissionToast] = useState<string | null>(null);
  const [theme, setTheme] = useState<'day' | 'night'>('day');

  // Google Sheets Integration State
  const [isGSheetModalOpen, setIsGSheetModalOpen] = useState<boolean>(false);
  const [webAppUrl, setWebAppUrl] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('flappy_gsheet_url') || '';
    }
    return '';
  });
  const [playerName, setPlayerName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('flappy_player_name') || 'Flappy_Pilot';
    }
    return 'Flappy_Pilot';
  });
  const [autoSyncGSheet, setAutoSyncGSheet] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('flappy_gsheet_autosync') === 'true';
    }
    return false;
  });
  const [isSavingGSheet, setIsSavingGSheet] = useState<boolean>(false);
  const [gsheetSavedSuccess, setGSheetSavedSuccess] = useState<boolean>(false);

  // Save Daily Missions & Selected Character when changed
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('flappy_daily_missions', JSON.stringify(dailyMissions));
    }
  }, [dailyMissions]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('flappy_selected_character', selectedCharacter);
    }
  }, [selectedCharacter]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('flappy_gsheet_url', webAppUrl);
    }
  }, [webAppUrl]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('flappy_player_name', playerName);
    }
  }, [playerName]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('flappy_gsheet_autosync', autoSyncGSheet ? 'true' : 'false');
    }
  }, [autoSyncGSheet]);

  // Canvas Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Game Engine Mutable Refs
  const engineRef = useRef<{
    bird: Bird;
    pipes: Pipe[];
    clouds: Cloud[];
    particles: Particle[];
    monsters: Monster[];
    bullets: Bullet[];
    swordSlashes: SwordSlash[];
    floatingTexts: FloatingTextFX[];
    selectedCharacter: BirdCharacterId;
    nextMonsterId: number;
    frameCount: number;
    score: number;
    distanceMeters: number;
    monstersKilled: number;
    gameState: GameState;
    sensitivity: SensitivityLevel;
    difficulty: DifficultyLevel;
    autoShootRate: 'normal' | 'fast' | 'rapid';
    showWing: boolean;
    isAerodynamic: boolean;
  }>({
    bird: {
      x: 80,
      y: 240,
      width: 38,
      height: 24,
      velocity: 0,
      rotation: 0,
      wingAngle: 0,
      wingDirection: 1
    },
    pipes: [],
    clouds: [
      { x: 50, y: 70, speed: 0.3, scale: 1, opacity: 0.8 },
      { x: 200, y: 120, speed: 0.2, scale: 1.3, opacity: 0.6 },
      { x: 340, y: 50, speed: 0.4, scale: 0.9, opacity: 0.7 }
    ],
    particles: [],
    monsters: [],
    bullets: [],
    swordSlashes: [],
    floatingTexts: [],
    selectedCharacter: 'classic',
    nextMonsterId: 1,
    frameCount: 0,
    score: 0,
    distanceMeters: 0,
    monstersKilled: 0,
    gameState: 'START',
    sensitivity: 'low',
    difficulty: 'easy',
    autoShootRate: 'fast',
    showWing: true,
    isAerodynamic: true
  });

  // Keep engine ref synced with React state
  useEffect(() => {
    engineRef.current.gameState = gameState;
  }, [gameState]);

  useEffect(() => {
    engineRef.current.selectedCharacter = selectedCharacter;
  }, [selectedCharacter]);

  useEffect(() => {
    engineRef.current.sensitivity = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    engineRef.current.difficulty = difficulty;
  }, [difficulty]);

  useEffect(() => {
    engineRef.current.autoShootRate = autoShootRate;
  }, [autoShootRate]);

  useEffect(() => {
    engineRef.current.showWing = showWing;
  }, [showWing]);

  useEffect(() => {
    engineRef.current.isAerodynamic = isAerodynamic;
  }, [isAerodynamic]);

  useEffect(() => {
    soundFX.enabled = soundEnabled;
  }, [soundEnabled]);

  // Create feather particles on jump or impact
  const createFeatherParticles = useCallback((x: number, y: number, count: number = 5, isBurst: boolean = false) => {
    const colors = ['#fde047', '#facc15', '#38bdf8', '#ffffff', '#c084fc', '#f472b6'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * 2);
      const speed = isBurst ? Math.random() * 4 + 1 : Math.random() * 2 + 0.5;
      engineRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed - (isBurst ? 0 : 1),
        vy: Math.sin(angle) * speed + (isBurst ? 0 : 0.5),
        radius: Math.random() * 3 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: 0,
        maxLife: Math.floor(Math.random() * 20 + 20)
      });
    }
  }, []);

  // Jump trigger logic
  const handleJump = useCallback(() => {
    if (engineRef.current.gameState === 'PLAYING') {
      const physics = SENSITIVITY_CONFIGS[engineRef.current.sensitivity];
      engineRef.current.bird.velocity = physics.jumpForce;
      engineRef.current.bird.wingAngle = -Math.PI / 3;
      
      createFeatherParticles(
        engineRef.current.bird.x - 10, 
        engineRef.current.bird.y + 5, 
        3
      );

      soundFX.playJump();
    }
  }, [createFeatherParticles]);

  // Shoot laser bullet logic with character theme
  const handleShoot = useCallback(() => {
    if (engineRef.current.gameState === 'PLAYING') {
      const bird = engineRef.current.bird;
      const charId = engineRef.current.selectedCharacter;
      const charObj = BIRD_CHARACTERS.find(c => c.id === charId) || BIRD_CHARACTERS[0];

      const bulletWords: Record<BirdCharacterId, string[]> = {
        classic: ['PIW!', 'ZAP!'],
        falcon: ['SWOOSH!', 'PEW!'],
        phoenix: ['BURN!', 'FIRE!'],
        emerald: ['BAM!', 'ZAP!'],
        amethyst: ['VOID!', 'ZING!']
      };
      const words = bulletWords[charId] || ['PEW!'];
      const randomWord = words[Math.floor(Math.random() * words.length)];

      engineRef.current.bullets.push({
        x: bird.x + 18,
        y: bird.y + 1,
        vx: 8.5,
        vy: bird.velocity * 0.1,
        radius: 4.5,
        color: charObj.bulletColor
      });

      // Character Iconic Shot Word
      engineRef.current.floatingTexts.push({
        id: Math.random(),
        x: bird.x + 20,
        y: bird.y - 12 + (Math.random() - 0.5) * 8,
        text: randomWord,
        alpha: 1,
        scale: 0.9 + Math.random() * 0.2,
        vy: -1.2,
        color: charObj.bulletColor
      });

      // Muzzle flash particles
      for (let i = 0; i < 5; i++) {
        engineRef.current.particles.push({
          x: bird.x + 22,
          y: bird.y + 1,
          vx: Math.random() * 3 + 3,
          vy: (Math.random() - 0.5) * 3,
          radius: Math.random() * 2 + 1,
          color: charObj.bulletColor,
          alpha: 1,
          life: 0,
          maxLife: 10
        });
      }

      soundFX.playShoot();
    }
  }, []);

  // Helper to update mission progress & trigger endless higher tier replacement
  const updateMissionProgress = useCallback((type: 'monsters' | 'score', amount: number) => {
    setDailyMissions(prevMissions => {
      let newlyCompletedToast: string | null = null;
      const nextMissions = prevMissions.map(m => {
        if (m.type === type && !m.completed) {
          const newProg = m.progress + amount;
          if (newProg >= m.target) {
            const upgradedMission = createNextTierMission({ ...m, progress: newProg });
            newlyCompletedToast = `🎉 MISI SELESAI: ${m.title}! Misi Baru: ${upgradedMission.title}!`;
            return upgradedMission;
          } else {
            return { ...m, progress: newProg };
          }
        }
        return m;
      });

      if (newlyCompletedToast) {
        soundFX.playScore();
        setMissionToast(newlyCompletedToast);
        setTimeout(() => setMissionToast(null), 4500);
      }
      return nextMissions;
    });
  }, []);

  // Game Start handler
  const startGame = useCallback(() => {
    const physics = SENSITIVITY_CONFIGS[sensitivity];
    engineRef.current.bird = {
      x: 80,
      y: 200,
      width: 38,
      height: 24,
      velocity: physics.jumpForce * 0.8,
      rotation: -0.2,
      wingAngle: -Math.PI / 4,
      wingDirection: 1
    };
    engineRef.current.pipes = [];
    engineRef.current.particles = [];
    engineRef.current.monsters = [];
    engineRef.current.bullets = [];
    engineRef.current.swordSlashes = [];
    engineRef.current.floatingTexts = [];
    engineRef.current.nextMonsterId = 1;
    engineRef.current.frameCount = 0;
    engineRef.current.score = 0;
    engineRef.current.distanceMeters = 0;
    engineRef.current.monstersKilled = 0;

    setScore(0);
    setDistanceMeters(0);
    setGameState('PLAYING');
    soundFX.playJump();
  }, [sensitivity]);

  // Save Score to Google Sheets Handler
  const handleSaveToGSheet = useCallback(async () => {
    if (!webAppUrl || !webAppUrl.trim()) {
      setIsGSheetModalOpen(true);
      setMissionToast('⚠️ Masukkan URL Google Apps Script terlebih dahulu!');
      setTimeout(() => setMissionToast(null), 3500);
      return;
    }

    setIsSavingGSheet(true);
    setGSheetSavedSuccess(false);

    const activeCharObj = BIRD_CHARACTERS.find(c => c.id === selectedCharacter) || BIRD_CHARACTERS[0];

    const result = await sendGameRecordToGSheet(webAppUrl, {
      playerName: playerName || 'Flappy_Pilot',
      character: activeCharObj.name,
      score: engineRef.current.score || score,
      distance: Math.floor(engineRef.current.distanceMeters || distanceMeters),
      difficulty,
      monstersDefeated: engineRef.current.monstersKilled || 0
    });

    setIsSavingGSheet(false);
    if (result.success) {
      setGSheetSavedSuccess(true);
    }
    setMissionToast(result.message);
    setTimeout(() => setMissionToast(null), 4000);
  }, [webAppUrl, playerName, selectedCharacter, score, distanceMeters, difficulty]);

  // Game Over handler
  const gameOver = useCallback(() => {
    setGameState('GAMEOVER');
    soundFX.playHit();
    setGSheetSavedSuccess(false);

    createFeatherParticles(
      engineRef.current.bird.x, 
      engineRef.current.bird.y, 
      18, 
      true
    );

    const currentScore = engineRef.current.score;
    if (currentScore > highScore) {
      setHighScore(currentScore);
      localStorage.setItem('flappy_high_score', currentScore.toString());
    }

    const currentDist = Math.floor(engineRef.current.distanceMeters);
    if (currentDist > maxDistance) {
      setMaxDistance(currentDist);
      localStorage.setItem('flappy_max_distance', currentDist.toString());
    }

    // Auto-sync to Google Sheets if enabled
    if (autoSyncGSheet && webAppUrl && webAppUrl.trim()) {
      const activeCharObj = BIRD_CHARACTERS.find(c => c.id === selectedCharacter) || BIRD_CHARACTERS[0];
      sendGameRecordToGSheet(webAppUrl, {
        playerName: playerName || 'Flappy_Pilot',
        character: activeCharObj.name,
        score: currentScore,
        distance: currentDist,
        difficulty,
        monstersDefeated: engineRef.current.monstersKilled || 0
      }).then(res => {
        if (res.success) setGSheetSavedSuccess(true);
        setMissionToast(`[Auto-Sync Sheet] ${res.message}`);
        setTimeout(() => setMissionToast(null), 3500);
      });
    }
  }, [highScore, maxDistance, createFeatherParticles, autoSyncGSheet, webAppUrl, selectedCharacter, playerName, difficulty]);

  // Pause / Resume handler
  const togglePause = useCallback(() => {
    if (gameState === 'PLAYING') {
      setGameState('PAUSED');
    } else if (gameState === 'PAUSED') {
      setGameState('PLAYING');
    }
  }, [gameState]);

  // Pipe generator helper (Spawns pipe + monster FLYING UP & DOWN in the GAP)
  const spawnPipe = useCallback((canvasHeight: number) => {
    const diff = engineRef.current.difficulty;
    const diffCfg = DIFFICULTY_CONFIGS[diff];
    const groundHeight = 50;
    const pipeGap = diffCfg.pipeGap;
    const minHeight = 50;
    const maxHeight = canvasHeight - groundHeight - pipeGap - minHeight;
    const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;
    const pipeX = 360;
    const pipeWidth = 52;
    const bottomY = topHeight + pipeGap;

    engineRef.current.pipes.push({
      x: pipeX,
      topHeight,
      bottomY,
      passed: false,
      width: pipeWidth
    });

    // Spawn Monster FLYING UP & DOWN in the GAP between top pipe and bottom pipe!
    let monsterTypes: ('goblin' | 'dwarf' | 'orc')[] = ['goblin', 'dwarf'];
    if (diff === 'medium') {
      monsterTypes = ['goblin', 'dwarf', 'orc'];
    } else if (diff === 'hard') {
      monsterTypes = ['goblin', 'dwarf', 'orc', 'orc'];
    }

    const selectedType = monsterTypes[Math.floor(Math.random() * monsterTypes.length)];
    const hp = diffCfg.monsterHpMap[selectedType];
    const id = engineRef.current.nextMonsterId++;

    const mHeight = selectedType === 'orc' ? 32 : selectedType === 'dwarf' ? 28 : 28;
    const mWidth = selectedType === 'orc' ? 36 : selectedType === 'dwarf' ? 32 : 28;

    const minY = topHeight + 22;
    const maxY = bottomY - 22;
    const monsterY = (minY + maxY) / 2;
    const flySpeedY = 1.6 + Math.random() * 1.2;
    const flyDirection = Math.random() > 0.5 ? 1 : -1;

    engineRef.current.monsters.push({
      id,
      x: pipeX + pipeWidth / 2,
      y: monsterY,
      initialY: monsterY,
      width: mWidth,
      height: mHeight,
      speedX: diffCfg.pipeSpeed,
      speedY: flySpeedY,
      type: selectedType,
      hp,
      maxHp: hp,
      wingAngle: 0,
      swordAngle: 0,
      attackCooldown: Math.floor(Math.random() * 25) + 20,
      minY,
      maxY,
      flySpeedY,
      flyDirection
    });
  }, []);

  // Monster generator helper
  const spawnMonster = useCallback((canvasHeight: number) => {
    // Pipe monsters auto-spawn with pipes
  }, []);

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (gameState === 'START' || gameState === 'GAMEOVER') {
          startGame();
        } else if (gameState === 'PLAYING') {
          handleJump();
        }
      } else if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'KeyZ' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyJ' || e.code === 'KeyK') {
        e.preventDefault();
        if (gameState === 'PLAYING') {
          handleShoot();
        }
      } else if (e.code === 'KeyP') {
        togglePause();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, startGame, handleJump, handleShoot, togglePause]);

  // Main Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      const state = engineRef.current.gameState;
      const physics = SENSITIVITY_CONFIGS[engineRef.current.sensitivity];
      const diffCfg = DIFFICULTY_CONFIGS[engineRef.current.difficulty];
      const width = canvas.width;
      const height = canvas.height;
      const groundHeight = 50;

      // -------------------------------------------------------------
      // 1. UPDATE PHYSICS
      // -------------------------------------------------------------
      if (state === 'PLAYING') {
        engineRef.current.frameCount++;

        const bird = engineRef.current.bird;

        bird.velocity += physics.gravity;
        if (bird.velocity > physics.maxFall) {
          bird.velocity = physics.maxFall;
        }
        bird.y += bird.velocity;

        // Rotation Lerp for high stability
        const targetRotation = Math.min(
          Math.PI / 3, 
          Math.max(-Math.PI / 5, bird.velocity * 0.07)
        );
        bird.rotation += (targetRotation - bird.rotation) * 0.14;

        // Wing Flap Animation
        bird.wingAngle += 0.18 * bird.wingDirection;
        if (bird.wingAngle > Math.PI / 4) {
          bird.wingDirection = -1;
        } else if (bird.wingAngle < -Math.PI / 4) {
          bird.wingDirection = 1;
        }

        // Ground Collision
        if (bird.y + bird.height / 2 >= height - groundHeight) {
          bird.y = height - groundHeight - bird.height / 2;
          gameOver();
        }

        // Ceiling Cap
        if (bird.y - bird.height / 2 <= 0) {
          bird.y = bird.height / 2;
          bird.velocity = 0;
        }

        // Continuous Auto-Shooting Laser (fires automatically without manual shoot button)
        const shootInterval = engineRef.current.autoShootRate === 'rapid' ? 8 : engineRef.current.autoShootRate === 'fast' ? 12 : 16;
        if (engineRef.current.frameCount % shootInterval === 0) {
          handleShoot();
        }

        // Distance Meter Increment (0.15m per speed unit)
        engineRef.current.distanceMeters += diffCfg.pipeSpeed * 0.08;
        const currentMeters = Math.floor(engineRef.current.distanceMeters);

        // Sync distance state for React UI every 3 frames
        if (engineRef.current.frameCount % 3 === 0) {
          setDistanceMeters(currentMeters);
        }

        // Update Distance Daily Missions Progress (Endless scaling)
        if (engineRef.current.frameCount % 30 === 0) {
          setDailyMissions(prevMissions => {
            let newlyCompletedToast: string | null = null;
            const nextMissions = prevMissions.map(m => {
              if (m.type === 'distance' && !m.completed) {
                if (currentMeters >= m.target) {
                  const upgradedMission = createNextTierMission({ ...m, progress: currentMeters });
                  newlyCompletedToast = `🎉 MISI SELESAI: ${m.title}! Misi Baru: ${upgradedMission.title}!`;
                  return upgradedMission;
                } else {
                  return { ...m, progress: Math.max(m.progress, currentMeters) };
                }
              }
              return m;
            });
            if (newlyCompletedToast) {
              soundFX.playScore();
              setMissionToast(newlyCompletedToast);
              setTimeout(() => setMissionToast(null), 4500);
            }
            return nextMissions;
          });
        }

        // Spawn Pipes
        if (engineRef.current.frameCount % diffCfg.spawnInterval === 0) {
          spawnPipe(height);
        }

        // Spawn Monsters in ALL difficulties per difficulty monsterSpawnInterval
        if (engineRef.current.frameCount % diffCfg.monsterSpawnInterval === 0) {
          spawnMonster(height);
        }

        // Update Pipes
        for (let i = engineRef.current.pipes.length - 1; i >= 0; i--) {
          const pipe = engineRef.current.pipes[i];
          pipe.x -= diffCfg.pipeSpeed;

          const marginX = 4;
          const marginY = 3;
          const birdLeft = bird.x - bird.width / 2 + marginX;
          const birdRight = bird.x + bird.width / 2 - marginX;
          const birdTop = bird.y - bird.height / 2 + marginY;
          const birdBottom = bird.y + bird.height / 2 - marginY;

          if (birdRight > pipe.x && birdLeft < pipe.x + pipe.width) {
            if (birdTop < pipe.topHeight || birdBottom > pipe.bottomY) {
              gameOver();
            }
          }

          if (!pipe.passed && bird.x > pipe.x + pipe.width) {
            pipe.passed = true;
            engineRef.current.score += 1;
            setScore(engineRef.current.score);
            soundFX.playScore();
            updateMissionProgress('score', 1);

            for (let s = 0; s < 6; s++) {
              engineRef.current.particles.push({
                x: pipe.x + pipe.width,
                y: pipe.topHeight + (pipe.bottomY - pipe.topHeight) / 2 + (Math.random() * 40 - 20),
                vx: Math.random() * 2 - 1,
                vy: Math.random() * 2 - 1,
                radius: Math.random() * 3 + 2,
                color: '#38bdf8',
                alpha: 1,
                life: 0,
                maxLife: 25
              });
            }
          }

          if (pipe.x + pipe.width < -10) {
            engineRef.current.pipes.splice(i, 1);
          }
        }

        // Update Monsters FLYING UP & DOWN between pipes
        for (let i = engineRef.current.monsters.length - 1; i >= 0; i--) {
          const m = engineRef.current.monsters[i];
          m.x -= diffCfg.pipeSpeed; // Moves along horizontally with pipe

          // Fly up and down between top pipe bottom rim and bottom pipe top rim!
          const flySpeed = m.flySpeedY || 2;
          const flyDir = m.flyDirection || 1;
          m.y += flySpeed * flyDir;

          if (m.minY && m.y <= m.minY) {
            m.y = m.minY;
            m.flyDirection = 1;
          } else if (m.maxY && m.y >= m.maxY) {
            m.y = m.maxY;
            m.flyDirection = -1;
          }

          m.wingAngle += 0.3; // Rapid wing flap
          m.swordAngle = Math.sin(engineRef.current.frameCount * 0.22 + m.id) * 1.2;

          // Monster Sword Attack logic
          m.attackCooldown -= 1;
          if (m.attackCooldown <= 0 && m.x > 30 && m.x < 370) {
            const baseCooldown = engineRef.current.difficulty === 'hard' ? 45 : engineRef.current.difficulty === 'medium' ? 65 : 85;
            m.attackCooldown = baseCooldown + Math.floor(Math.random() * 20);

            // Fire Sword Slash Projectile (Tebasan Pedang) towards bird
            const targetAngle = Math.atan2(bird.y - m.y, bird.x - m.x);
            engineRef.current.swordSlashes.push({
              id: Math.random(),
              x: m.x - 16,
              y: m.y,
              vx: -3.5,
              vy: Math.sin(targetAngle) * 1.5,
              radius: 11,
              angle: targetAngle,
              color: m.type === 'orc' ? '#ef4444' : m.type === 'dwarf' ? '#f59e0b' : '#22c55e'
            });
            soundFX.playHit();
          }

          // Check collision with bird
          const dx = bird.x - m.x;
          const dy = bird.y - m.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < (bird.width / 2 + m.width / 2 - 2)) {
            gameOver();
          }

          if (m.x < -40) {
            engineRef.current.monsters.splice(i, 1);
          }
        }

        // Update Sword Slashes (Monster Projectiles)
        for (let sIndex = engineRef.current.swordSlashes.length - 1; sIndex >= 0; sIndex--) {
          const slash = engineRef.current.swordSlashes[sIndex];
          slash.x += slash.vx;
          slash.y += slash.vy;

          // Check collision with bird
          const dx = bird.x - slash.x;
          const dy = bird.y - slash.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < bird.width / 2 + slash.radius - 2) {
            gameOver();
          }

          // Check collision with laser bullets (Player can shoot down sword slashes!)
          for (let bIndex = engineRef.current.bullets.length - 1; bIndex >= 0; bIndex--) {
            const b = engineRef.current.bullets[bIndex];
            const bDx = b.x - slash.x;
            const bDy = b.y - slash.y;
            if (Math.sqrt(bDx * bDx + bDy * bDy) < slash.radius + b.radius) {
              // Destroy both slash and bullet with spark particles
              for (let p = 0; p < 6; p++) {
                engineRef.current.particles.push({
                  x: slash.x,
                  y: slash.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: (Math.random() - 0.5) * 4,
                  radius: Math.random() * 2 + 1,
                  color: '#fde047',
                  alpha: 1,
                  life: 0,
                  maxLife: 15
                });
              }
              engineRef.current.bullets.splice(bIndex, 1);
              engineRef.current.swordSlashes.splice(sIndex, 1);
              break;
            }
          }

          if (slash.x < -30) {
            engineRef.current.swordSlashes.splice(sIndex, 1);
          }
        }

        // Update Bullets & Collisions
        for (let bIndex = engineRef.current.bullets.length - 1; bIndex >= 0; bIndex--) {
          const bullet = engineRef.current.bullets[bIndex];
          bullet.x += bullet.vx;
          bullet.y += bullet.vy;

          let bulletHit = false;

          // Out of screen
          if (bullet.x > width + 20) {
            engineRef.current.bullets.splice(bIndex, 1);
            continue;
          }

          // Bullet vs Pipe
          for (const pipe of engineRef.current.pipes) {
            if (bullet.x > pipe.x && bullet.x < pipe.x + pipe.width) {
              if (bullet.y < pipe.topHeight || bullet.y > pipe.bottomY) {
                // Impact spark
                for (let p = 0; p < 4; p++) {
                  engineRef.current.particles.push({
                    x: bullet.x,
                    y: bullet.y,
                    vx: (Math.random() - 0.5) * 3,
                    vy: (Math.random() - 0.5) * 3,
                    radius: Math.random() * 2 + 1,
                    color: '#fde047',
                    alpha: 1,
                    life: 0,
                    maxLife: 12
                  });
                }
                engineRef.current.bullets.splice(bIndex, 1);
                bulletHit = true;
                break;
              }
            }
          }

          if (bulletHit) continue;

          // Bullet vs Monster
          for (let mIndex = engineRef.current.monsters.length - 1; mIndex >= 0; mIndex--) {
            const m = engineRef.current.monsters[mIndex];
            const mDx = bullet.x - m.x;
            const mDy = bullet.y - m.y;
            const mDist = Math.sqrt(mDx * mDx + mDy * mDy);

            if (mDist < m.width / 2 + bullet.radius) {
              m.hp -= 1;

              // Spark particles
              for (let p = 0; p < 6; p++) {
                engineRef.current.particles.push({
                  x: bullet.x,
                  y: bullet.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: (Math.random() - 0.5) * 4,
                  radius: Math.random() * 3 + 1,
                  color: m.type === 'goblin' ? '#22c55e' : m.type === 'dwarf' ? '#f59e0b' : '#ef4444',
                  alpha: 1,
                  life: 0,
                  maxLife: 15
                });
              }

              if (m.hp <= 0) {
                // Monster eliminated!
                soundFX.playExplosion();
                const bonusPts = m.type === 'orc' ? 4 : m.type === 'dwarf' ? 3 : 2;
                engineRef.current.floatingTexts.push({
                  id: Math.random(),
                  x: m.x,
                  y: m.y - 16,
                  text: `+${bonusPts} PTS`,
                  alpha: 1,
                  scale: 1.2,
                  vy: -1.4,
                  color: '#facc15'
                });
                for (let p = 0; p < 16; p++) {
                  engineRef.current.particles.push({
                    x: m.x,
                    y: m.y,
                    vx: (Math.random() - 0.5) * 6,
                    vy: (Math.random() - 0.5) * 6,
                    radius: Math.random() * 4 + 2,
                    color: m.type === 'goblin' ? '#22c55e' : m.type === 'dwarf' ? '#d97706' : '#ef4444',
                    alpha: 1,
                    life: 0,
                    maxLife: 25
                  });
                }
                engineRef.current.monsters.splice(mIndex, 1);
                engineRef.current.score += bonusPts;
                engineRef.current.monstersKilled += 1;
                setScore(engineRef.current.score);
                updateMissionProgress('monsters', 1);
              } else {
                soundFX.playHit();
                engineRef.current.floatingTexts.push({
                  id: Math.random(),
                  x: m.x,
                  y: m.y - 12,
                  text: 'HIT!',
                  alpha: 1,
                  scale: 0.95,
                  vy: -1,
                  color: '#38bdf8'
                });
              }

              engineRef.current.bullets.splice(bIndex, 1);
              break;
            }
          }
        }

        // Update Particles
        for (let i = engineRef.current.particles.length - 1; i >= 0; i--) {
          const p = engineRef.current.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life++;
          p.alpha = 1 - p.life / p.maxLife;
          if (p.life >= p.maxLife) {
            engineRef.current.particles.splice(i, 1);
          }
        }

        // Update Floating Text FX
        for (let kIndex = engineRef.current.floatingTexts.length - 1; kIndex >= 0; kIndex--) {
          const k = engineRef.current.floatingTexts[kIndex];
          k.y += k.vy;
          k.x -= 0.6;
          k.alpha -= 0.024;
          if (k.alpha <= 0) {
            engineRef.current.floatingTexts.splice(kIndex, 1);
          }
        }
      }

      // Update Clouds
      engineRef.current.clouds.forEach(cloud => {
        cloud.x -= cloud.speed;
        if (cloud.x < -60) {
          cloud.x = width + 60;
          cloud.y = Math.random() * 120 + 30;
        }
      });

      // -------------------------------------------------------------
      // 2. DRAWING SCENE (GEOMETRIC SKYLINE THEME)
      // -------------------------------------------------------------
      const skyGradient = ctx.createLinearGradient(0, 0, 0, height);
      if (theme === 'day') {
        skyGradient.addColorStop(0, '#0284c7'); 
        skyGradient.addColorStop(0.7, '#38bdf8');
        skyGradient.addColorStop(1, '#7dd3fc');
      } else {
        skyGradient.addColorStop(0, '#0f172a');
        skyGradient.addColorStop(0.7, '#1e293b');
        skyGradient.addColorStop(1, '#334155');
      }
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, width, height);

      // Night Stars / Grid Geometry
      if (theme === 'night') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
        const starPositions = [[40, 30], [120, 80], [220, 45], [300, 90], [180, 20], [80, 140]];
        starPositions.forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, (Math.sin(Date.now() * 0.003 + sx) + 1.5), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Clouds
      engineRef.current.clouds.forEach(c => {
        ctx.save();
        ctx.fillStyle = theme === 'day' 
          ? `rgba(255, 255, 255, ${c.opacity})` 
          : `rgba(148, 163, 184, ${c.opacity * 0.4})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 18 * c.scale, 0, Math.PI * 2);
        ctx.arc(c.x + 14 * c.scale, c.y - 8 * c.scale, 14 * c.scale, 0, Math.PI * 2);
        ctx.arc(c.x + 28 * c.scale, c.y, 16 * c.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Geometric Distance Grid / Skyline
      ctx.fillStyle = theme === 'day' ? '#0369a1' : '#1e293b';
      ctx.beginPath();
      ctx.moveTo(0, height - groundHeight);
      ctx.lineTo(0, height - groundHeight - 25);
      ctx.lineTo(40, height - groundHeight - 40);
      ctx.lineTo(90, height - groundHeight - 20);
      ctx.lineTo(150, height - groundHeight - 50);
      ctx.lineTo(210, height - groundHeight - 30);
      ctx.lineTo(280, height - groundHeight - 45);
      ctx.lineTo(360, height - groundHeight - 25);
      ctx.lineTo(360, height - groundHeight);
      ctx.closePath();
      ctx.globalAlpha = 0.35;
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Draw Pipes
      engineRef.current.pipes.forEach(p => {
        const pipeGrad = ctx.createLinearGradient(p.x, 0, p.x + p.width, 0);
        pipeGrad.addColorStop(0, '#16a34a');
        pipeGrad.addColorStop(0.3, '#4ade80');
        pipeGrad.addColorStop(0.8, '#22c55e');
        pipeGrad.addColorStop(1, '#15803d');

        ctx.fillStyle = pipeGrad;
        ctx.fillRect(p.x, 0, p.width, p.topHeight);
        ctx.fillStyle = '#166534';
        ctx.fillRect(p.x - 3, p.topHeight - 22, p.width + 6, 22);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(p.x - 2, p.topHeight - 20, 2, 18);

        ctx.fillStyle = pipeGrad;
        ctx.fillRect(p.x, p.bottomY, p.width, height - groundHeight - p.bottomY);
        ctx.fillStyle = '#166534';
        ctx.fillRect(p.x - 3, p.bottomY, p.width + 6, 22);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(p.x - 2, p.bottomY + 2, 2, 18);
      });

      // Draw Monsters (Goblin, Dwarf, Orc)
      engineRef.current.monsters.forEach(m => {
        ctx.save();
        ctx.translate(m.x, m.y);

        // Flying Bat Wings behind Monster
        ctx.save();
        ctx.fillStyle = m.type === 'orc' ? '#7f1d1d' : m.type === 'dwarf' ? '#78350f' : '#14532d';
        ctx.beginPath();
        ctx.ellipse(-12, -4, 11, 5, Math.sin(m.wingAngle) * 0.4 - 0.2, 0, Math.PI * 2);
        ctx.ellipse(12, -4, 11, 5, -Math.sin(m.wingAngle) * 0.4 + 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (m.type === 'goblin') {
          // --- GOBLIN SCAVENGER (Top Right Reference Character) ---
          // Scavenger Backpack & Hanging Trophy Staff
          ctx.fillStyle = '#543618';
          ctx.fillRect(4, -8, 10, 14); // Backpack
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(8, 6); ctx.lineTo(-14, -18); // Wooden staff on shoulder
          ctx.stroke();

          // Hanging Dried Fish / Game on Staff
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.ellipse(-12, -12, 3, 5, 0.4, 0, Math.PI * 2);
          ctx.ellipse(-6, -15, 2.5, 4, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-12, -17); ctx.lineTo(-12, -12);
          ctx.moveTo(-6, -19); ctx.lineTo(-6, -15);
          ctx.stroke();

          // Pointed Goblin Ears sticking out
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.moveTo(-6, -2); ctx.lineTo(-18, -10); ctx.lineTo(-8, 3); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(6, -2); ctx.lineTo(18, -10); ctx.lineTo(8, 3); ctx.fill();

          // Green Head / Face
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.fill();

          // Hood / Cowl Covering Head & Shoulders
          ctx.fillStyle = '#3f6212';
          ctx.beginPath();
          ctx.arc(0, -3, 11.5, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-11.5, -3, 23, 7);

          // Glowing Devious Yellow Eyes with Red Pupil
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(-4, -1, 3, 0, Math.PI * 2);
          ctx.arc(4, -1, 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(-4, -1, 1.2, 0, Math.PI * 2);
          ctx.arc(4, -1, 1.2, 0, Math.PI * 2);
          ctx.fill();

          // Sharp Tooth / Smirk
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 3, 4, 0.2, Math.PI - 0.2);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(-1, 3); ctx.lineTo(0, 6); ctx.lineTo(1, 3); ctx.fill();

        } else if (m.type === 'dwarf') {
          // --- DWARF SLAYER (Bottom Center Reference Character) ---
          // Muscular Bare Torso with Tattoos
          ctx.fillStyle = '#fdba74';
          ctx.beginPath();
          ctx.ellipse(0, 5, 13, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          // Blue War Paint / Tattoos
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-8, 3); ctx.lineTo(-2, 8);
          ctx.moveTo(2, 8); ctx.lineTo(8, 3);
          ctx.stroke();

          // Belt & Kilt
          ctx.fillStyle = '#1e3a8a';
          ctx.fillRect(-11, 10, 22, 6);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-3, 10, 6, 6); // Belt Buckle

          // Muscular Face
          ctx.fillStyle = '#fed7aa';
          ctx.beginPath();
          ctx.arc(0, -1, 10, 0, Math.PI * 2);
          ctx.fill();

          // Fierce Eyes
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(-3, -3, 1.5, 0, Math.PI * 2);
          ctx.arc(3, -3, 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Long Braided Orange Beard with Rings
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.moveTo(-10, -1);
          ctx.quadraticCurveTo(-14, 15, 0, 20);
          ctx.quadraticCurveTo(14, 15, 10, -1);
          ctx.quadraticCurveTo(0, 4, -10, -1);
          ctx.closePath();
          ctx.fill();

          // Gold Beard Braid Rings
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-4, 12, 8, 3);

          // TALL BRIGHT ORANGE MOHAWK / CREST
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.moveTo(-4, -8);
          ctx.lineTo(-2, -22);
          ctx.lineTo(0, -24); // Tall crest tip
          ctx.lineTo(2, -22);
          ctx.lineTo(4, -8);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(-2, -8);
          ctx.lineTo(0, -21);
          ctx.lineTo(2, -8);
          ctx.fill();

          // Warhammer in Off-Hand
          ctx.fillStyle = '#64748b';
          ctx.fillRect(9, 2, 3, 14);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(6, -2, 9, 7);

        } else if (m.type === 'orc') {
          // --- WITCH HUNTER (Top Left Reference Character) ---
          // Dark Long Coat & Collar
          ctx.fillStyle = '#020617';
          ctx.fillRect(-12, 0, 24, 16);
          ctx.fillStyle = '#581c87'; // Purple/Burgundy lining
          ctx.fillRect(-10, 1, 20, 5);

          // Silver Buttons
          ctx.fillStyle = '#e2e8f0';
          [-8, -2, 4, 10].forEach(by => {
            ctx.beginPath();
            ctx.arc(0, by, 1.2, 0, Math.PI * 2);
            ctx.fill();
          });

          // Face under hat shadow
          ctx.fillStyle = '#fbcfe8';
          ctx.beginPath();
          ctx.arc(0, -3, 9, 0, Math.PI * 2);
          ctx.fill();

          // Dark Shadowing under Brim
          ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
          ctx.fillRect(-9, -8, 18, 6);

          // Glowing Red Eyes under hat brim
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(-3.5, -4, 1.8, 0, Math.PI * 2);
          ctx.arc(3.5, -4, 1.8, 0, Math.PI * 2);
          ctx.fill();

          // TALL WITCH HUNTER HAT WITH FEATHER & BUCKLE
          // Wide Brim
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.ellipse(0, -8, 17, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          // Tall Crown
          ctx.beginPath();
          ctx.moveTo(-8, -8);
          ctx.lineTo(-6, -22);
          ctx.lineTo(6, -22);
          ctx.lineTo(8, -8);
          ctx.closePath();
          ctx.fill();

          // Gold Buckle
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-4, -12, 8, 4);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-2, -11, 4, 2);

          // Plume / Feather in Hat
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(5, -12);
          ctx.quadraticCurveTo(14, -20, 11, -26);
          ctx.quadraticCurveTo(6, -18, 5, -12);
          ctx.fill();
        }

        // Draw Animated Swinging Weapon in Hand (Dagger for Goblin, Battleaxe for Dwarf, Rapier for Witch Hunter)
        ctx.save();
        ctx.translate(-8, 2); // Hand position facing left towards bird
        ctx.rotate(m.swordAngle);

        if (m.type === 'dwarf') {
          // --- DWARF GIANT BATTLEAXE ---
          ctx.fillStyle = '#475569';
          ctx.fillRect(0, -2, 22, 4); // Handle
          ctx.fillStyle = '#94a3b8';
          // Double Axe Blades
          ctx.beginPath();
          ctx.moveTo(-16, -14);
          ctx.quadraticCurveTo(-22, 0, -16, 14);
          ctx.lineTo(-6, 4);
          ctx.lineTo(-6, -4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Glowing Blue Rune Core on Axe
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(-11, 0, 3, 0, Math.PI * 2);
          ctx.fill();

        } else if (m.type === 'goblin') {
          // --- GOBLIN JAGGED DAGGER ---
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(-18, -4);
          ctx.lineTo(-24, 0); // Hooked tip
          ctx.lineTo(-16, 3);
          ctx.lineTo(0, 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#3f6212';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#713f12';
          ctx.fillRect(0, -2, 5, 4); // Handle

        } else {
          // --- WITCH HUNTER LONG RAPIER ---
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(-26, -1);
          ctx.lineTo(-32, 0); // Razor sharp tip
          ctx.lineTo(-26, 1);
          ctx.lineTo(0, 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Crossguard & Cup Hilt
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(-2, 0, 6, -Math.PI / 2, Math.PI / 2);
          ctx.fill();
          ctx.fillRect(0, -2, 6, 4); // Handle
        }

        // Slash Arc Glow when swinging aggressively
        if (Math.abs(m.swordAngle) > 0.3) {
          ctx.strokeStyle = m.type === 'orc' ? 'rgba(239, 68, 68, 0.7)' : m.type === 'dwarf' ? 'rgba(245, 158, 11, 0.7)' : 'rgba(34, 197, 94, 0.7)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 26, Math.PI - 0.7, Math.PI + 0.7);
          ctx.stroke();
        }

        ctx.restore();

        // HP Bar & Name Badge
        const barWidth = 28;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(-barWidth / 2, -22, barWidth, 4);
        const hpRatio = m.hp / m.maxHp;
        ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
        ctx.fillRect(-barWidth / 2, -22, barWidth * hpRatio, 4);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-barWidth / 2, -22, barWidth, 4);

        // Monster Name Label above HP bar
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 8px sans-serif';
        ctx.textAlign = 'center';
        const nameText = m.type === 'goblin' ? 'PENYAMUN HOOD' : m.type === 'dwarf' ? 'DWARF SLAYER' : 'WITCH HUNTER';
        ctx.fillText(nameText, 0, -25);

        ctx.restore();
      });

      // Draw Sword Slashes (Monster Projectile Waves)
      engineRef.current.swordSlashes.forEach(slash => {
        ctx.save();
        ctx.translate(slash.x, slash.y);
        ctx.rotate(slash.angle);

        // Outer Glow
        ctx.shadowColor = slash.color;
        ctx.shadowBlur = 12;

        // Crescent Slash Outer Arc
        ctx.fillStyle = slash.color;
        ctx.beginPath();
        ctx.arc(0, 0, 14, -Math.PI / 2.2, Math.PI / 2.2, false);
        ctx.quadraticCurveTo(6, 0, 0, -Math.PI / 2.2);
        ctx.fill();

        // Sharp White Core Arc
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2, 0, 10, -Math.PI / 2.2, Math.PI / 2.2, false);
        ctx.quadraticCurveTo(3, 0, -2, -Math.PI / 2.2);
        ctx.fill();

        ctx.restore();
      });

      // Draw Bullets (Laser Shots)
      engineRef.current.bullets.forEach(b => {
        ctx.save();
        // Laser trail
        const trailGrad = ctx.createLinearGradient(b.x - 14, b.y, b.x, b.y);
        trailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        trailGrad.addColorStop(1, b.color || '#38bdf8');
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.x - 14, b.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Laser core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius - 1, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });

      // Draw Particles
      engineRef.current.particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw Ground
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(0, height - groundHeight, width, 14);
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(0, height - groundHeight + 14, width, 3);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, height - groundHeight + 17, width, groundHeight - 17);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      const groundOffset = (engineRef.current.frameCount * diffCfg.pipeSpeed) % 20;
      for (let x = -groundOffset - 20; x < width + 20; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, height - groundHeight + 18);
        ctx.lineTo(x + 10, height);
        ctx.stroke();
      }

      // Draw Floating Text FX ("+4 PTS", "HIT!", etc.)
      engineRef.current.floatingTexts.forEach(k => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, k.alpha);
        ctx.font = `900 ${Math.floor(15 * k.scale)}px sans-serif`;
        ctx.fillStyle = k.color;
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3;
        ctx.textAlign = 'center';
        ctx.strokeText(k.text, k.x, k.y);
        ctx.fillText(k.text, k.x, k.y);
        ctx.restore();
      });

      // -------------------------------------------------------------
      // 3. DRAW THE BIRD (CUSTOM BIRD CHARACTER SKINS)
      // -------------------------------------------------------------
      const bird = engineRef.current.bird;
      const drawsWing = engineRef.current.showWing;
      const isAero = engineRef.current.isAerodynamic;
      const charId = engineRef.current.selectedCharacter;
      const charObj = BIRD_CHARACTERS.find(c => c.id === charId) || BIRD_CHARACTERS[0];

      ctx.save();
      ctx.translate(bird.x, bird.y);
      ctx.rotate(bird.rotation);

      // --- 1. AMBIENT FLIGHT GLOW AURA ---
      ctx.save();
      ctx.shadowColor = charObj.auraColor;
      ctx.shadowBlur = 12 + Math.sin(engineRef.current.frameCount * 0.15) * 4;
      ctx.strokeStyle = charObj.auraColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // --- 2. TAIL FEATHERS ---
      ctx.fillStyle = charId === 'falcon' 
        ? '#0369a1' 
        : charId === 'phoenix' 
        ? '#991b1b' 
        : charId === 'emerald' 
        ? '#166534' 
        : charId === 'amethyst' 
        ? '#6b21a8' 
        : '#b45309';
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-26, -7);
      ctx.lineTo(-19, 0);
      ctx.lineTo(-25, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // --- 3. MAIN BODY GRADIENT ---
      const bodyGrad = ctx.createRadialGradient(2, -3, 2, 0, 0, 18);
      if (charId === 'falcon') {
        bodyGrad.addColorStop(0, '#bae6fd');
        bodyGrad.addColorStop(0.5, '#38bdf8');
        bodyGrad.addColorStop(1, '#0284c7');
      } else if (charId === 'phoenix') {
        bodyGrad.addColorStop(0, '#fecaca');
        bodyGrad.addColorStop(0.5, '#ef4444');
        bodyGrad.addColorStop(1, '#b91c1c');
      } else if (charId === 'emerald') {
        bodyGrad.addColorStop(0, '#bbf7d0');
        bodyGrad.addColorStop(0.5, '#22c55e');
        bodyGrad.addColorStop(1, '#15803d');
      } else if (charId === 'amethyst') {
        bodyGrad.addColorStop(0, '#e9d5ff');
        bodyGrad.addColorStop(0.5, '#a855f7');
        bodyGrad.addColorStop(1, '#7e22ce');
      } else {
        bodyGrad.addColorStop(0, '#fef08a');
        bodyGrad.addColorStop(0.5, '#facc15');
        bodyGrad.addColorStop(1, '#ca8a04');
      }

      ctx.beginPath();
      if (isAero) {
        ctx.moveTo(18, 0);
        ctx.bezierCurveTo(18, -12, -4, -14, -16, -2);
        ctx.bezierCurveTo(-20, 4, -12, 14, 4, 13);
        ctx.bezierCurveTo(14, 12, 18, 6, 18, 0);
      } else {
        ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
      }
      ctx.closePath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // --- 4. BELLY CREST HIGHLIGHT ---
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-2, 5, 9, 5, Math.PI / 8, 0, Math.PI * 2);
      ctx.fill();

      // --- 5. HEAD CREST FEATHER ---
      ctx.fillStyle = charObj.auraColor;
      ctx.beginPath();
      ctx.moveTo(-2, -12);
      ctx.quadraticCurveTo(-6, -20, 0, -22);
      ctx.quadraticCurveTo(4, -18, 4, -12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.stroke();

      // --- 6. EYE & BEAK ---
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(8, -4, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(9.5, -4, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(10.5, -5.5, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Sharp Aerodynamic Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(14, -3);
      ctx.quadraticCurveTo(25, -1, 26, 3);
      ctx.lineTo(14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(14, 2);
      ctx.lineTo(23, 3);
      ctx.quadraticCurveTo(20, 8, 14, 7);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(14, 2);
      ctx.lineTo(24, 3);
      ctx.stroke();

      // --- 7. WING ---
      if (drawsWing) {
        ctx.save();
        ctx.translate(-4, 1);
        ctx.rotate(bird.wingAngle);

        ctx.fillStyle = charObj.auraColor;
        ctx.beginPath();
        ctx.ellipse(-2, 1, 11, 7, -Math.PI / 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.moveTo(6, -2);
        ctx.bezierCurveTo(-2, -10, -14, -6, -12, 5);
        ctx.bezierCurveTo(-8, 10, 2, 7, 6, -2);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();

        ctx.restore();
      }

      ctx.restore(); // End Bird

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme, spawnPipe, spawnMonster, gameOver, handleShoot]);

  return (
    <div className="min-h-[100dvh] h-[100dvh] bg-[#0F172A] text-[#F1F5F9] font-sans flex flex-col justify-between selection:bg-[#38BDF8] selection:text-[#0F172A] overflow-hidden">
      
      {/* HEADER BAR (Geometric Balance Studio) - Only show on start screen */}
      {gameState === 'START' && (
      <header className="h-16 bg-[#1E293B] border-b border-[#334155] px-4 md:px-6 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#38BDF8] rounded-lg flex items-center justify-center text-[#0F172A] font-bold shadow-md shadow-[#38BDF8]/20">
            <Feather className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <span className="font-bold text-base md:text-lg tracking-tight text-[#F1F5F9] flex items-center gap-2">
              AeroCraft Studio <span className="text-[#38BDF8] text-sm font-semibold">v2.5</span>
            </span>
          </div>
        </div>

        {/* Quick Action Badges */}
        <div className="flex items-center gap-2 md:gap-3 text-xs">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-[#334155]/60 border border-[#334155] rounded-lg text-[#94A3B8]">
            <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
            <span>Mode: {DIFFICULTY_CONFIGS[difficulty].name}</span>
          </div>

          <button
            onClick={() => setIsGSheetModalOpen(true)}
            className="px-2.5 py-1.5 bg-[#166534]/60 hover:bg-[#166534] border border-[#22C55E]/40 text-[#22C55E] font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm relative text-xs"
            title="Pengaturan Google Sheets API"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden md:inline">Google Sheets API</span>
            {webAppUrl ? (
              <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
            )}
          </button>

          <button
            onClick={() => setTheme(t => t === 'day' ? 'night' : 'day')}
            className="p-2 bg-[#334155] hover:bg-[#334155]/80 text-[#F1F5F9] rounded-lg transition-colors border border-[#334155]"
            title="Ubah Tema"
          >
            {theme === 'day' ? '☀️' : '🌙'}
          </button>

          <button
            onClick={() => setSoundEnabled(s => !s)}
            className="p-2 bg-[#334155] hover:bg-[#334155]/80 text-[#F1F5F9] rounded-lg transition-colors border border-[#334155]"
            title={soundEnabled ? 'Suara Aktif' : 'Suara Mati'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#38BDF8]" /> : <VolumeX className="w-4 h-4 text-[#94A3B8]" />}
          </button>

          <button
            onClick={startGame}
            className="px-3.5 py-1.5 bg-[#38BDF8] hover:bg-[#38BDF8]/90 text-[#0F172A] font-semibold rounded-lg transition-colors shadow-sm shadow-[#38BDF8]/30 flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">Mainkan</span>
          </button>
        </div>
      </header>
      )}

      {/* MAIN APP CONTAINER */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* VIEWPORT CANVAS AREA (GEOMETRIC GRID BACKGROUND) */}
        <main className="bg-[#0F172A] w-full h-full relative flex flex-col items-center justify-center p-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:32px_32px] overflow-hidden">
          
          {/* Canvas Box Frame */}
          <div className="absolute inset-0 w-full h-full overflow-hidden bg-[#1E293B]">
            
            {/* Game Canvas */}
            <canvas
              ref={canvasRef}
              width={360}
              height={520}
              onClick={() => {
                if (gameState === 'PLAYING') handleJump();
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                if (gameState === 'PLAYING') handleJump();
              }}
              className="w-full h-full object-cover cursor-pointer block touch-none"
            />

            {/* MISSION COMPLETED TOAST BANNER */}
            {missionToast && (
              <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-[#22C55E] text-[#0F172A] font-extrabold text-xs px-4 py-2 rounded-full shadow-2xl border-2 border-white animate-bounce flex items-center gap-2 whitespace-nowrap">
                <Award className="w-4 h-4 text-[#0F172A]" />
                <span>{missionToast}</span>
              </div>
            )}

            {/* LIVE SCORE & DISTANCE METER HUD */}
            {gameState === 'PLAYING' && (
              <>
                <div className="absolute top-4 left-0 right-0 px-3 flex items-center justify-between pointer-events-none z-10">
                  <div className="flex items-center gap-1.5">
                    <div className="bg-[#0F172A]/85 backdrop-blur-md border border-[#334155] text-[#FACC15] px-3 py-1 rounded-lg font-black text-lg shadow-lg tracking-wider flex items-center gap-1">
                      <Trophy className="w-4 h-4 text-[#FACC15]" />
                      <span>{score}</span>
                    </div>

                    <div className="bg-[#0F172A]/85 backdrop-blur-md border border-[#38BDF8]/60 text-[#38BDF8] px-2.5 py-1 rounded-lg font-extrabold text-xs shadow-lg tracking-wider flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5 text-[#38BDF8] animate-spin" style={{ animationDuration: '6s' }} />
                      <span>{distanceMeters}m</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-1 rounded border backdrop-blur-md ${DIFFICULTY_CONFIGS[difficulty].badgeClass}`}>
                      {DIFFICULTY_CONFIGS[difficulty].name}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePause();
                      }}
                      className="pointer-events-auto p-2 bg-[#0F172A]/80 hover:bg-[#1E293B] backdrop-blur-md border border-[#334155] rounded-lg text-[#F1F5F9] transition-all shadow-lg active:scale-95"
                    >
                      <Pause className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>

                {/* MISSIONS LIST OVERLAY (Top Left) */}
                <div className="absolute top-14 left-2 z-10 flex flex-col gap-0.5 pointer-events-none w-[100px] md:w-[110px]">
                  {dailyMissions.map((m) => {
                    const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                    const tier = m.tier || 1;
                    return (
                      <div 
                        key={m.id} 
                        className={`px-1 py-0.5 rounded-[4px] border flex flex-col gap-[1px] transition-all shadow-sm backdrop-blur-md ${
                          m.completed 
                            ? 'bg-[#22C55E]/20 border-[#22C55E]/40 text-[#F1F5F9]' 
                            : 'bg-[#0F172A]/85 border-[#334155] text-[#94A3B8]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold gap-0.5">
                          <span className={`flex items-center gap-0.5 text-[6px] md:text-[7px] leading-none ${m.completed ? 'text-[#22C55E]' : 'text-[#F1F5F9]'}`}>
                            {m.completed ? <CheckCircle2 className="w-2 h-2 text-[#22C55E] shrink-0" /> : <Flame className="w-2 h-2 text-[#F59E0B] shrink-0" />}
                            <span className="line-clamp-1">{m.title}</span>
                          </span>
                          <span className="text-[5px] md:text-[6px] bg-[#38BDF8]/20 text-[#38BDF8] px-0.5 rounded-[2px] font-black border border-[#38BDF8]/30 shrink-0 leading-none">
                            Lv.{tier}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[5px] md:text-[6px] font-mono text-[#38BDF8] leading-none">
                          <span>Prog:{m.progress}/{m.target}</span>
                          <span className={m.completed ? 'text-[#22C55E]' : ''}>{m.completed ? 'DONE' : `${pct}%`}</span>
                        </div>
                        <div className="w-full h-[1px] bg-[#0F172A] rounded-full overflow-hidden border border-[#334155]">
                          <div 
                            className={`h-full transition-all duration-300 ${m.completed ? 'bg-[#22C55E]' : 'bg-[#38BDF8]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div className="px-1 py-0.5 bg-[#0F172A]/85 backdrop-blur-md rounded-[4px] border border-[#334155] text-[6px] md:text-[7px] flex items-center justify-between shadow-sm">
                    <span className="text-[#94A3B8] font-medium flex items-center gap-0.5 leading-none">
                      <Compass className="w-2 h-2 text-[#38BDF8]" /> Rekor:
                    </span>
                    <span className="font-bold text-[#38BDF8] leading-none">{maxDistance}m</span>
                  </div>
                </div>

                {/* AUTO LASER STATUS BADGE & EXTRA BURST BUTTON */}
                <div className="absolute bottom-16 right-4 z-20 flex flex-col items-end gap-1.5 pointer-events-auto">
                  <div className="bg-[#0F172A]/85 backdrop-blur-md border border-[#EF4444]/60 px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-lg shadow-[#EF4444]/20">
                    <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-ping" />
                    <span className="text-[10px] font-bold text-[#F87171] uppercase tracking-wider">AUTO LASER ON</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShoot();
                    }}
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleShoot();
                    }}
                    className="w-12 h-12 bg-[#EF4444] hover:bg-[#DC2626] active:scale-90 text-white rounded-full flex flex-col items-center justify-center shadow-lg shadow-[#EF4444]/40 border-2 border-white/40 transition-all"
                    title="Tembakan Ekstra Boost"
                  >
                    <Zap className="w-5 h-5 fill-current" />
                  </button>
                </div>
              </>
            )}

            {/* OVERLAY: START SCREEN */}
            {gameState === 'START' && (
              <div className="fixed inset-0 z-50 bg-[#0F172A]/95 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
                
                <div className="w-full max-w-[420px] flex flex-col items-center">
                  {/* Bird Graphic Preview Box */}
                  <div className="w-20 h-16 bg-[#FACC15] border-4 border-[#0F172A] rounded-[45%_65%_55%_45%] relative flex items-center justify-end mb-3 shadow-xl">
                    {showWing && (
                      <div className="w-8 h-5 bg-[#EAB308] absolute top-2 left-2 rounded-[50%_50%_0_50%] border-2 border-[#0F172A] -rotate-12 animate-bounce" />
                    )}
                    <div className="w-2.5 h-2.5 bg-[#0F172A] rounded-full mr-4 mb-2" />
                    <div className="w-4 h-3 bg-[#FB923C] absolute -right-2.5 top-4 border border-[#0F172A] [clip-path:polygon(0_0,100%_50%,0_100%)]" />
                  </div>

                  <h2 className="text-3xl font-black tracking-tighter text-[#38BDF8] mb-1">
                    AERO STRIKE
                  </h2>
                  <p className="text-xs text-[#94A3B8] max-w-[280px] mb-6 leading-snug">
                    Pilih karakter burungmu dan bersiaplah untuk terbang sejauh mungkin.
                  </p>

                  {/* Bird Character Selector at Start */}
                <div className="w-full mb-3 bg-[#1E293B]/90 p-3 rounded-xl border border-[#38BDF8]/40 shadow-inner">
                  <div className="text-[11px] font-bold text-[#38BDF8] uppercase tracking-wider mb-2 flex items-center justify-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>PILIH KARAKTER BURUNG</span>
                  </div>

                  <div className="grid grid-cols-5 gap-1">
                    {BIRD_CHARACTERS.map((char) => {
                      const active = selectedCharacter === char.id;
                      return (
                        <button
                          key={char.id}
                          onClick={() => setSelectedCharacter(char.id)}
                          className={`p-1.5 rounded-lg border flex flex-col items-center justify-center transition-all ${
                            active
                              ? `${char.avatarBg} text-white shadow-lg scale-105 ring-2 ring-white/60`
                              : 'bg-[#0F172A] text-[#94A3B8] border-[#334155] hover:border-[#38BDF8]/50'
                          }`}
                          title={char.name}
                        >
                          <span className="text-sm">{char.id === 'falcon' ? '🦅' : char.id === 'phoenix' ? '🔥' : char.id === 'emerald' ? '🌲' : char.id === 'amethyst' ? '💎' : '🐥'}</span>
                          <span className="text-[8px] font-extrabold truncate max-w-full">
                            {char.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const activeChar = BIRD_CHARACTERS.find(c => c.id === selectedCharacter) || BIRD_CHARACTERS[0];
                    return (
                      <p className="text-[10px] text-[#94A3B8] mt-1.5 font-medium text-center">
                        <span className="font-bold text-[#38BDF8]">{activeChar.name}</span> ({activeChar.title}) — {activeChar.desc}
                      </p>
                    );
                  })()}
                </div>

                {/* Difficulty Selector at Start */}
                <div className="w-full mb-3 bg-[#1E293B]/90 p-3 rounded-xl border border-[#334155] shadow-inner">
                  <div className="text-[11px] font-bold text-[#38BDF8] uppercase tracking-wider mb-2 flex items-center justify-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>PILIH TINGKAT KESULITAN</span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(DIFFICULTY_CONFIGS) as DifficultyLevel[]).map((lvl) => {
                      const cfg = DIFFICULTY_CONFIGS[lvl];
                      const active = difficulty === lvl;
                      return (
                        <button
                          key={lvl}
                          onClick={() => setDifficulty(lvl)}
                          className={`py-2 px-1 rounded-lg border text-xs font-bold transition-all text-center ${
                            active
                              ? 'bg-[#38BDF8] text-[#0F172A] border-[#38BDF8] shadow-md shadow-[#38BDF8]/20 scale-[1.03]'
                              : 'bg-[#0F172A] text-[#94A3B8] border-[#334155] hover:border-[#38BDF8]/50 hover:text-[#F1F5F9]'
                          }`}
                        >
                          {cfg.name}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-[#94A3B8] mt-2 text-center leading-tight">
                    {DIFFICULTY_CONFIGS[difficulty].desc}
                  </p>
                </div>

                {/* Auto Shoot Selector at Start */}
                <div className="w-full mb-4 bg-[#1E293B]/90 p-3 rounded-xl border border-[#334155] shadow-inner">
                  <div className="text-[11px] font-bold text-[#EF4444] uppercase tracking-wider mb-2 flex items-center justify-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#EF4444]" />
                    <span>KECEPATAN AUTO-LASER</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'normal', name: 'Sedang' },
                      { id: 'fast', name: 'Cepat' },
                      { id: 'rapid', name: 'Super' }
                    ].map((rate) => {
                      const active = autoShootRate === rate.id;
                      return (
                        <button
                          key={rate.id}
                          onClick={() => setAutoShootRate(rate.id as 'normal' | 'fast' | 'rapid')}
                          className={`py-1.5 px-1 rounded-lg border text-xs font-bold transition-all text-center ${
                            active
                              ? 'bg-[#EF4444] text-white border-[#EF4444] shadow-md shadow-[#EF4444]/20 scale-[1.03]'
                              : 'bg-[#0F172A] text-[#94A3B8] border-[#334155] hover:border-[#EF4444]/50 hover:text-[#F1F5F9]'
                          }`}
                        >
                          {rate.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={startGame}
                  className="w-full py-3 bg-[#38BDF8] hover:bg-[#38BDF8]/90 text-[#0F172A] font-bold text-xs rounded-lg shadow-lg shadow-[#38BDF8]/20 transition-all flex items-center justify-center gap-2 active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  MULAI TERBANG ({DIFFICULTY_CONFIGS[difficulty].name.toUpperCase()})
                </button>

                <div className="mt-4 text-[10px] text-[#64748B] leading-tight space-y-0.5">
                  <div>Lompat: <b>Spasi</b> / <b>Klik Layar</b></div>
                  <div className="text-[#38BDF8] font-semibold">⚡ Laser: <b>Otomatis keluar terus-menerus!</b></div>
                </div>
                </div>
              </div>
            )}

            {/* OVERLAY: PAUSED */}
            {gameState === 'PAUSED' && (
              <div className="fixed inset-0 z-50 bg-[#0F172A]/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                <h3 className="text-lg font-bold text-[#F1F5F9] mb-1">SIMULASI DIHENTIKAN</h3>
                <p className="text-xs text-[#94A3B8] mb-6">Istirahat sejenak sebelum melanjutkan.</p>

                <div className="flex flex-col gap-3 w-48">
                  <button
                    onClick={togglePause}
                    className="py-2.5 bg-[#38BDF8] hover:bg-[#38BDF8]/90 text-[#0F172A] font-bold text-xs rounded-lg shadow-lg shadow-[#38BDF8]/20 transition-all flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    LANJUTKAN
                  </button>

                  <button
                    onClick={startGame}
                    className="py-2.5 bg-[#1E293B] hover:bg-[#334155] text-[#F1F5F9] font-bold text-xs rounded-lg border border-[#334155] transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    ULANGI GAME
                  </button>
                </div>
              </div>
            )}

            {/* OVERLAY: GAME OVER */}
            {gameState === 'GAMEOVER' && (
              <div className="fixed inset-0 z-50 bg-[#0F172A]/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                
                <h2 className="text-xl font-bold text-[#EF4444] tracking-tight mb-4">
                  GAME OVER
                </h2>

                <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-4 w-full max-w-[240px] mb-5 shadow-xl">
                  <div className="grid grid-cols-2 gap-3 mb-3 pb-3 border-b border-[#334155]">
                    <div>
                      <div className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase mb-1">
                        SKOR ANDA
                      </div>
                      <div className="text-2xl font-bold text-[#FACC15]">
                        {score}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase mb-1">
                        TERTINGGI
                      </div>
                      <div className="text-2xl font-bold text-[#22C55E]">
                        {highScore}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-[#94A3B8] flex items-center justify-between mb-1">
                    <span>Jarak Terbang:</span>
                    <span className="text-[#38BDF8] font-bold">{distanceMeters}m</span>
                  </div>

                  <div className="text-xs text-[#94A3B8] flex items-center justify-between mb-1">
                    <span>Jarak Terjauh:</span>
                    <span className="text-[#38BDF8] font-bold">{maxDistance}m</span>
                  </div>

                  <div className="text-xs text-[#94A3B8] flex items-center justify-between mb-1">
                    <span>Kesulitan:</span>
                    <span className={`font-bold px-2 py-0.5 rounded border text-[10px] ${DIFFICULTY_CONFIGS[difficulty].badgeClass}`}>
                      {DIFFICULTY_CONFIGS[difficulty].name}
                    </span>
                  </div>

                  <div className="text-xs text-[#94A3B8] flex items-center justify-between">
                    <span>Sensitivitas:</span>
                    <span className="text-[#38BDF8] font-bold">{SENSITIVITY_CONFIGS[sensitivity].name}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 w-full max-w-[240px]">
                  <button
                    onClick={startGame}
                    className="w-full py-2.5 bg-[#FACC15] hover:bg-[#FACC15]/90 text-[#0F172A] font-bold text-xs rounded-lg shadow-lg shadow-[#FACC15]/20 transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    MAIN LAGI
                  </button>

                  <button
                    onClick={handleSaveToGSheet}
                    disabled={isSavingGSheet}
                    className={`w-full py-2 border font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-2 shadow-md ${
                      gsheetSavedSuccess
                        ? 'bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]'
                        : 'bg-[#166534] hover:bg-[#15803d] border-[#22C55E]/50 text-[#22C55E]'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>
                      {isSavingGSheet
                        ? 'Menyimpan ke Sheets...'
                        : gsheetSavedSuccess
                        ? 'Tersimpan di Sheet ✓'
                        : 'Simpan ke Google Sheets'}
                    </span>
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* Bottom Telemetry Metrics Overlay */}
          <div className="w-full max-w-[360px] flex justify-between items-center mt-3 text-xs text-[#94A3B8]">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-[#64748B] font-bold">Stabilitas</div>
              <div className="text-lg font-light text-[#F1F5F9]">98.4%</div>
            </div>

            <div className="text-right">
              <div className="text-[10px] uppercase tracking-widest text-[#64748B] font-bold">Kesulitan</div>
              <div className="text-lg font-light text-[#38BDF8]">{DIFFICULTY_CONFIGS[difficulty].name}</div>
            </div>
          </div>

        </main>

      </div>

      {/* FOOTER BAR */}
      <footer className="h-10 bg-[#0F172A] border-t border-[#334155] px-6 flex items-center text-xs text-[#94A3B8] gap-6 shrink-0 z-10 overflow-x-auto">
        <div>SISTEM: <span className="text-[#F1F5F9]">READY</span></div>
        <div>ENGINE: <span className="text-[#F1F5F9]">AERO-V2.5</span></div>
        <div className="hidden sm:block">KESULITAN: <span className="text-[#38BDF8] uppercase">{DIFFICULTY_CONFIGS[difficulty].name}</span></div>
        <div className="hidden sm:block">SENSITIVITAS: <span className="text-[#38BDF8] uppercase">{sensitivity}</span></div>
        <div className="ml-auto text-[11px] text-[#64748B] hidden md:block">Coordinate: X: 360, Y: 520</div>
      </footer>

      {/* GOOGLE SHEETS SETUP & CONFIG MODAL */}
      <GoogleSheetsModal
        isOpen={isGSheetModalOpen}
        onClose={() => setIsGSheetModalOpen(false)}
        webAppUrl={webAppUrl}
        setWebAppUrl={setWebAppUrl}
        playerName={playerName}
        setPlayerName={setPlayerName}
        autoSync={autoSyncGSheet}
        setAutoSync={setAutoSyncGSheet}
        onShowToast={(msg) => {
          setMissionToast(msg);
          setTimeout(() => setMissionToast(null), 4000);
        }}
      />

    </div>
  );
}
