export type GameState = 'START' | 'PLAYING' | 'GAMEOVER' | 'PAUSED';

export type SensitivityLevel = 'low' | 'medium' | 'high';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface GameConfig {
  gravity: number;
  jumpForce: number;
  pipeSpeed: number;
  pipeSpawnInterval: number;
  pipeGap: number;
  groundHeight: number;
}

export interface Bird {
  x: number;
  y: number;
  width: number;
  height: number;
  velocity: number;
  rotation: number;
  wingAngle: number; // For wing flap animation
  wingDirection: number;
}

export interface Pipe {
  x: number;
  topHeight: number;
  bottomY: number;
  passed: boolean;
  width: number;
}

export interface Cloud {
  x: number;
  y: number;
  speed: number;
  scale: number;
  opacity: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export type BirdCharacterId = 'classic' | 'falcon' | 'phoenix' | 'emerald' | 'amethyst';

export interface BirdCharacter {
  id: BirdCharacterId;
  name: string;
  title: string;
  themeColor: string;
  auraColor: string;
  bulletColor: string;
  avatarBg: string;
  desc: string;
}

export interface FloatingTextFX {
  id: number;
  x: number;
  y: number;
  text: string;
  alpha: number;
  scale: number;
  vy: number;
  color: string;
}

export interface Monster {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  speedX: number;
  speedY: number;
  initialY: number;
  type: 'goblin' | 'dwarf' | 'orc';
  hp: number;
  maxHp: number;
  wingAngle: number;
  swordAngle: number;
  attackCooldown: number;
  positionOnPipe?: 'bottomPipe' | 'topPipe';
  minY?: number;
  maxY?: number;
  flySpeedY?: number;
  flyDirection?: number;
}

export interface DailyMission {
  id: string;
  title: string;
  target: number;
  progress: number;
  completed: boolean;
  reward: string;
  type: 'distance' | 'monsters' | 'score' | 'fly_time';
  tier?: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

export interface SwordSlash {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  color: string;
}

