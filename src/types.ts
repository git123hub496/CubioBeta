export type ElementType =
  | 'ground'
  | 'grass'
  | 'platform'
  | 'spike'
  | 'lava'
  | 'spring'
  | 'coin'
  | 'checkpoint'
  | 'flag'
  | 'spawn'
  | 'pumpkin'
  | 'jackolantern';

export type SpikeDirection = 'up' | 'down' | 'left' | 'right';

export interface LevelElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  spikeDir?: SpikeDirection;
  moving?: boolean;
  moveRange?: number;
  moveSpeed?: number;
  moveAxis?: 'horizontal' | 'vertical';
}

export type ThemeType = 'Grassland' | 'Volcano' | 'Cyber' | 'Underground' | 'Halloween';
export type DifficultyType = 'Easy' | 'Normal' | 'Hard' | 'Insane';

export interface GameMap {
  id: string;
  title: string;
  description: string;
  authorName: string;
  authorId: string;
  elements: LevelElement[];
  verified: boolean;
  verifiedTimeMs?: number;
  playCount: number;
  clearCount: number;
  likesCount: number;
  difficulty: DifficultyType;
  theme: ThemeType;
  createdAt: string;
}

export type EyeStyle = 'normal' | 'happy' | 'shades' | 'gamer' | 'cyclops' | 'angry' | 'wink';
export type HatStyle =
  | 'none'
  | 'crown'
  | 'cap'
  | 'tophat'
  | 'horns'
  | 'halo'
  | 'headphones'
  | 'ninja'
  | 'pumpkin'
  | 'bat'
  | 'ghost'
  | 'witch'
  | 'skull'
  | 'spider';
export type TrailStyle = 'none' | 'ghost' | 'sparkle' | 'rainbow' | 'fire';

export interface AvatarConfig {
  name: string;
  color: string;
  eyeStyle: EyeStyle;
  hat: HatStyle;
  trail: TrailStyle;
}

export type AppView = 'title' | 'editor' | 'play' | 'explore';
