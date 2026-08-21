export type TileCategory = 'ground' | 'wall' | 'item' | 'hazard' | 'npc' | 'custom';

export type LayerType = 'ground' | 'solid' | 'decor';

export interface TileDefinition {
  id: string;
  name: string;
  category: TileCategory;
  layer: LayerType;
  color?: string; // fallback color
  spriteSvg?: string; // SVG data or path
  pixelMatrix?: string[][]; // 16x16 color array for custom pixel sprites
  isSolid: boolean;
  isHazard?: boolean;
  damage?: number;
  isTrigger?: boolean;
  triggerType?: 'coin' | 'gem' | 'key' | 'door' | 'chest' | 'portal' | 'npc' | 'potion' | 'spawn' | 'spring' | 'flag' | 'checkpoint' | 'destructible';
  isSpring?: boolean;
  springForce?: number;
  dialogue?: string;
  requiredKey?: boolean;
  isOpened?: boolean;
}

export interface MapLayerData {
  [coordKey: string]: string; // "x,y" => tileId
}

export interface MapData {
  id: string;
  name: string;
  width: number;
  height: number;
  tileSize: number;
  spawnPoint: { x: number; y: number };
  layers: {
    ground: MapLayerData;
    solid: MapLayerData;
    decor: MapLayerData;
  };
  customTiles: TileDefinition[];
}

export type EditorTool = 'brush' | 'eraser' | 'fill' | 'picker' | 'spawn' | 'pan';

export interface PlayerPhysicsState {
  x: number; // in pixels
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 'left' | 'right';
  isGrounded: boolean;
  isJumping: boolean;
  isAttacking: boolean;
  attackTimer: number;
  isDashing: boolean;
  dashTimer: number;
  canDoubleJump: boolean;
  health: number;
  maxHealth: number;
  coins: number;
  gems: number;
  keys: number;
  hasWon: boolean;
  isDead: boolean;
  lastCheckpoint: { x: number; y: number };
  inventory: string[];
}

export interface DialogueBox {
  npcName: string;
  text: string;
}
