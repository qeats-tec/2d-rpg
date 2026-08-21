import { TileDefinition, MapData } from '../types';

export const DEFAULT_TILES: TileDefinition[] = [
  // --- ZEMİN & PLATFORMLAR ---
  {
    id: 'tile-grass-top',
    name: 'Çimen Zemin (Üst)',
    category: 'ground',
    layer: 'solid',
    color: '#16a34a',
    isSolid: true,
    pixelMatrix: createGrassTopPattern()
  },
  {
    id: 'tile-dirt-fill',
    name: 'Toprak Dolgu',
    category: 'ground',
    layer: 'solid',
    color: '#78350f',
    isSolid: true,
    pixelMatrix: createDirtFillPattern()
  },
  {
    id: 'tile-stone-platform',
    name: 'Taş Platform',
    category: 'ground',
    layer: 'solid',
    color: '#64748b',
    isSolid: true,
    pixelMatrix: createStonePlatformPattern()
  },
  {
    id: 'tile-brick-block',
    name: 'Tuğla Blok',
    category: 'wall',
    layer: 'solid',
    color: '#b91c1c',
    isSolid: true,
    pixelMatrix: createBrickBlockPattern()
  },
  {
    id: 'tile-wood-box',
    name: 'Kırılabilir Kutu (Kılıçla Kes)',
    category: 'item',
    layer: 'solid',
    color: '#b45309',
    isSolid: true,
    isTrigger: true,
    triggerType: 'destructible',
    pixelMatrix: createWoodBoxPattern()
  },
  {
    id: 'tile-dungeon-slate',
    name: 'Zindan Taşı',
    category: 'ground',
    layer: 'solid',
    color: '#334155',
    isSolid: true,
    pixelMatrix: createDungeonSlatePattern()
  },

  // --- ZIPLAMA YAYI / TRAMBOLİN ---
  {
    id: 'tile-spring-pad',
    name: 'Zıplama Yayı (Süper Zıpla)',
    category: 'item',
    layer: 'solid',
    color: '#06b6d4',
    isSolid: true,
    isTrigger: true,
    triggerType: 'spring',
    isSpring: true,
    springForce: 17.5,
    pixelMatrix: createSpringPattern()
  },

  // --- TEHLİKE & DÜŞMANLAR ---
  {
    id: 'tile-gd-spike',
    name: 'Üçgen Diken (GD Tarzı)',
    category: 'hazard',
    layer: 'solid',
    color: '#f43f5e',
    isSolid: false,
    isHazard: true,
    damage: 35,
    pixelMatrix: createGdSpikePattern()
  },
  {
    id: 'tile-ceiling-spike',
    name: 'Tavan Dikeni (Sarkan)',
    category: 'hazard',
    layer: 'solid',
    color: '#e11d48',
    isSolid: false,
    isHazard: true,
    damage: 35,
    pixelMatrix: createCeilingSpikePattern()
  },
  {
    id: 'tile-lava',
    name: 'Lav Havuzu (Ölümcül)',
    category: 'hazard',
    layer: 'solid',
    color: '#ea580c',
    isSolid: false,
    isHazard: true,
    damage: 100,
    pixelMatrix: createLavaPattern()
  },
  {
    id: 'tile-slime-enemy',
    name: 'Yeşil Balçık (Canavar)',
    category: 'hazard',
    layer: 'solid',
    color: '#84cc16',
    isSolid: false,
    isHazard: true,
    damage: 20,
    pixelMatrix: createSlimePattern()
  },
  {
    id: 'tile-skeleton-enemy',
    name: 'İskelet Savaşçı',
    category: 'hazard',
    layer: 'solid',
    color: '#e2e8f0',
    isSolid: false,
    isHazard: true,
    damage: 30,
    pixelMatrix: createSkeletonPattern()
  },

  // --- KAYIT & KONTROL NOKTASI (CHECKPOINT) ---
  {
    id: 'tile-checkpoint',
    name: 'Kayıt Bayrağı (Checkpoint)',
    category: 'item',
    layer: 'solid',
    color: '#38bdf8',
    isSolid: false,
    isTrigger: true,
    triggerType: 'checkpoint',
    pixelMatrix: createCheckpointPattern()
  },

  // --- EŞYA & İNTERAKTİF ---
  {
    id: 'tile-coin',
    name: 'Altın Sikke',
    category: 'item',
    layer: 'decor',
    color: '#eab308',
    isSolid: false,
    isTrigger: true,
    triggerType: 'coin',
    pixelMatrix: createCoinPattern()
  },
  {
    id: 'tile-gem',
    name: 'Mor Kristal / Elmas',
    category: 'item',
    layer: 'decor',
    color: '#c084fc',
    isSolid: false,
    isTrigger: true,
    triggerType: 'gem',
    pixelMatrix: createGemPattern()
  },
  {
    id: 'tile-key',
    name: 'Altın Anahtar',
    category: 'item',
    layer: 'decor',
    color: '#f59e0b',
    isSolid: false,
    isTrigger: true,
    triggerType: 'key',
    pixelMatrix: createKeyPattern()
  },
  {
    id: 'tile-chest',
    name: 'Hazine Sandığı',
    category: 'item',
    layer: 'solid',
    color: '#b45309',
    isSolid: true,
    isTrigger: true,
    triggerType: 'chest',
    pixelMatrix: createChestPattern()
  },
  {
    id: 'tile-door',
    name: 'Kilitli Kapı',
    category: 'item',
    layer: 'solid',
    color: '#78350f',
    isSolid: true,
    isTrigger: true,
    triggerType: 'door',
    requiredKey: true,
    pixelMatrix: createDoorPattern()
  },
  {
    id: 'tile-potion',
    name: 'Can İksiri (+50 HP)',
    category: 'item',
    layer: 'decor',
    color: '#ec4899',
    isSolid: false,
    isTrigger: true,
    triggerType: 'potion',
    pixelMatrix: createPotionPattern()
  },

  // --- BİTİŞ & NPC ---
  {
    id: 'tile-flag-goal',
    name: 'Bitiş Bayrağı (Zafer)',
    category: 'item',
    layer: 'solid',
    color: '#10b981',
    isSolid: false,
    isTrigger: true,
    triggerType: 'flag',
    pixelMatrix: createFlagPattern()
  },
  {
    id: 'tile-portal',
    name: 'Sihirli Portal (Bitiş)',
    category: 'item',
    layer: 'solid',
    color: '#a855f7',
    isSolid: false,
    isTrigger: true,
    triggerType: 'portal',
    pixelMatrix: createPortalPattern()
  },
  {
    id: 'tile-spawn',
    name: 'Oyuncu Başlangıcı',
    category: 'npc',
    layer: 'decor',
    color: '#3b82f6',
    isSolid: false,
    isTrigger: true,
    triggerType: 'spawn',
    pixelMatrix: createSpawnPattern()
  },
  {
    id: 'tile-npc-mentor',
    name: 'Usta Savaşçı NPC',
    category: 'npc',
    layer: 'solid',
    color: '#8b5cf6',
    isSolid: true,
    isTrigger: true,
    triggerType: 'npc',
    dialogue: 'Selam Savaşçı! [J] veya Fare Sol Tık ile kılıç salla, [Shift] ile atıl (dash), [Space] ile çift zıpla! Yol üzerindeki mavi bayraklar kayıt noktandır.',
    pixelMatrix: createSagePattern()
  },
  {
    id: 'tile-bush',
    name: 'Çalı & Sarmaşık (Süs)',
    category: 'wall',
    layer: 'decor',
    color: '#15803d',
    isSolid: false,
    pixelMatrix: createBushPattern()
  }
];

function createBlank16(bg = 'transparent'): string[][] {
  return Array(16).fill(null).map(() => Array(16).fill(bg));
}

function createGrassTopPattern(): string[][] {
  const g = createBlank16('#78350f');
  const grass = '#16a34a';
  const lightGrass = '#22c55e';
  const darkGrass = '#14532d';
  for (let x = 0; x < 16; x++) {
    g[0][x] = lightGrass;
    g[1][x] = grass;
    g[2][x] = (x % 3 === 0) ? darkGrass : grass;
    if (x % 2 === 0) g[3][x] = grass;
    if (x % 4 === 1) g[4][x] = darkGrass;
  }
  g[7][3] = '#92400e';
  g[8][10] = '#92400e';
  g[12][6] = '#92400e';
  g[13][13] = '#92400e';
  return g;
}

function createDirtFillPattern(): string[][] {
  const g = createBlank16('#78350f');
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if ((x * 7 + y * 13) % 6 === 0) g[y][x] = '#92400e';
      if ((x * 11 + y * 5) % 8 === 0) g[y][x] = '#542307';
    }
  }
  return g;
}

function createStonePlatformPattern(): string[][] {
  const g = createBlank16('#64748b');
  const top = '#94a3b8';
  const dark = '#334155';
  for (let x = 0; x < 16; x++) {
    g[0][x] = top;
    g[1][x] = top;
    g[15][x] = dark;
  }
  for (let y = 0; y < 16; y++) {
    g[y][0] = dark;
    g[y][15] = dark;
    if (y > 1 && y < 15 && y % 5 === 0) {
      for (let x = 0; x < 16; x++) g[y][x] = dark;
    }
  }
  return g;
}

function createBrickBlockPattern(): string[][] {
  const g = createBlank16('#b91c1c');
  const dark = '#450a0a';
  const light = '#ef4444';
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (y % 4 === 0 || y === 15) g[y][x] = dark;
      if (y < 4 && x === 8) g[y][x] = dark;
      if (y >= 4 && y < 8 && (x === 4 || x === 12)) g[y][x] = dark;
      if (y >= 8 && y < 12 && x === 8) g[y][x] = dark;
      if (y >= 12 && (x === 4 || x === 12)) g[y][x] = dark;
      if (y % 4 === 1 && g[y][x] !== dark) g[y][x] = light;
    }
  }
  return g;
}

function createWoodBoxPattern(): string[][] {
  const g = createBlank16('#b45309');
  const dark = '#451a03';
  const light = '#d97706';
  for (let i = 0; i < 16; i++) {
    g[0][i] = dark;
    g[15][i] = dark;
    g[i][0] = dark;
    g[i][15] = dark;
    g[i][i] = dark;
    g[i][15 - i] = dark;
  }
  g[1][2] = light;
  g[2][1] = light;
  return g;
}

function createDungeonSlatePattern(): string[][] {
  const g = createBlank16('#334155');
  const dark = '#1e293b';
  const light = '#475569';
  for (let i = 0; i < 16; i++) {
    g[0][i] = dark;
    g[15][i] = dark;
    g[i][0] = dark;
    g[i][15] = dark;
  }
  g[1][1] = light;
  g[2][2] = light;
  return g;
}

function createSpringPattern(): string[][] {
  const g = createBlank16('transparent');
  const pad = '#06b6d4';
  const highlight = '#67e8f9';
  const metal = '#e2e8f0';
  const base = '#1e293b';
  for (let x = 2; x < 14; x++) {
    g[3][x] = highlight;
    g[4][x] = pad;
    g[5][x] = pad;
  }
  for (let y = 6; y < 13; y++) {
    const isOdd = y % 2 === 1;
    for (let x = 4; x < 12; x++) {
      if (isOdd && (x === 4 || x === 5 || x === 10 || x === 11)) g[y][x] = metal;
      if (!isOdd && (x >= 6 && x <= 9)) g[y][x] = metal;
    }
  }
  for (let x = 1; x < 15; x++) {
    g[13][x] = base;
    g[14][x] = base;
    g[15][x] = '#0f172a';
  }
  return g;
}

function createGdSpikePattern(): string[][] {
  const g = createBlank16('transparent');
  const fill = '#f43f5e';
  const dark = '#881337';
  const shine = '#fda4af';
  for (let y = 0; y < 16; y++) {
    const halfWidth = Math.floor((y / 15) * 7.5);
    const left = 7 - halfWidth;
    const right = 8 + halfWidth;
    for (let x = left; x <= right; x++) {
      if (x === left || x === right || y === 15) {
        g[y][x] = dark;
      } else if (x === left + 1) {
        g[y][x] = shine;
      } else {
        g[y][x] = fill;
      }
    }
  }
  return g;
}

function createCeilingSpikePattern(): string[][] {
  const g = createBlank16('transparent');
  const fill = '#e11d48';
  const dark = '#4c0519';
  const shine = '#fda4af';
  for (let y = 0; y < 16; y++) {
    const halfWidth = Math.floor(((15 - y) / 15) * 7.5);
    const left = 7 - halfWidth;
    const right = 8 + halfWidth;
    for (let x = left; x <= right; x++) {
      if (x === left || x === right || y === 0) {
        g[y][x] = dark;
      } else if (x === left + 1) {
        g[y][x] = shine;
      } else {
        g[y][x] = fill;
      }
    }
  }
  return g;
}

function createLavaPattern(): string[][] {
  const g = createBlank16('#ea580c');
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if ((x * 3 + y * 5) % 4 === 0) g[y][x] = '#dc2626';
      if ((x + y * 2) % 6 === 0) g[y][x] = '#facc15';
    }
  }
  return g;
}

function createSlimePattern(): string[][] {
  const g = createBlank16('transparent');
  const green = '#84cc16';
  const eye = '#000000';
  const shine = '#d9f99d';
  for (let y = 6; y < 15; y++) {
    for (let x = 3; x < 13; x++) {
      if (Math.hypot(x - 7.5, y - 10) <= 4.5) {
        g[y][x] = green;
      }
    }
  }
  g[9][5] = eye;
  g[9][9] = eye;
  g[8][5] = shine;
  g[8][9] = shine;
  return g;
}

function createSkeletonPattern(): string[][] {
  const g = createBlank16('transparent');
  const bone = '#f1f5f9';
  const dark = '#0f172a';
  const red = '#ef4444';
  // Skull
  for (let y = 2; y < 7; y++) {
    for (let x = 5; x < 11; x++) g[y][x] = bone;
  }
  g[4][6] = red; // Glowing eyes
  g[4][9] = red;
  // Ribcage & Sword
  g[7][7] = bone;
  g[7][8] = bone;
  g[8][5] = bone;
  g[8][6] = bone;
  g[8][9] = bone;
  g[8][10] = bone;
  g[9][7] = bone;
  g[9][8] = bone;
  // Legs
  g[11][6] = bone;
  g[12][6] = bone;
  g[13][6] = bone;
  g[14][5] = bone;
  g[11][9] = bone;
  g[12][9] = bone;
  g[13][9] = bone;
  g[14][10] = bone;
  // Sword
  for (let y = 3; y < 13; y++) g[y][13] = '#94a3b8';
  g[10][12] = '#eab308';
  g[10][14] = '#eab308';
  return g;
}

function createCheckpointPattern(): string[][] {
  const g = createBlank16('transparent');
  const pole = '#94a3b8';
  const flag = '#06b6d4';
  for (let y = 2; y < 16; y++) g[y][4] = pole;
  g[1][4] = '#fde047';
  for (let y = 2; y < 8; y++) {
    for (let x = 5; x < 12; x++) {
      if (x - 5 <= (7 - y) * 1.4) g[y][x] = flag;
    }
  }
  return g;
}

function createGemPattern(): string[][] {
  const g = createBlank16('transparent');
  const gem = '#c084fc';
  const bright = '#f3e8ff';
  const dark = '#7e22ce';
  for (let y = 3; y < 13; y++) {
    for (let x = 3; x < 13; x++) {
      const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
      if (d <= 4.5) {
        if (x < 7 && y < 7) g[y][x] = bright;
        else if (x > 8 || y > 8) g[y][x] = dark;
        else g[y][x] = gem;
      }
    }
  }
  return g;
}

function createCoinPattern(): string[][] {
  const g = createBlank16('transparent');
  const gold = '#eab308';
  const bright = '#fef08a';
  const dark = '#a16207';
  for (let y = 3; y < 13; y++) {
    for (let x = 3; x < 13; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d <= 4.5) {
        if (d <= 2) g[y][x] = bright;
        else if (x < 7) g[y][x] = gold;
        else g[y][x] = dark;
      }
    }
  }
  return g;
}

function createKeyPattern(): string[][] {
  const g = createBlank16('transparent');
  const gold = '#f59e0b';
  const shine = '#fde047';
  for (let y = 2; y < 7; y++) {
    for (let x = 2; x < 7; x++) {
      if (x === 2 || x === 6 || y === 2 || y === 6) g[y][x] = gold;
    }
  }
  g[3][3] = shine;
  for (let x = 6; x < 14; x++) g[4][x] = gold;
  g[5][11] = gold;
  g[6][11] = gold;
  g[5][13] = gold;
  g[6][13] = gold;
  return g;
}

function createChestPattern(): string[][] {
  const g = createBlank16('transparent');
  const wood = '#92400e';
  const gold = '#eab308';
  const dark = '#451a03';
  for (let y = 4; y < 14; y++) {
    for (let x = 2; x < 14; x++) {
      g[y][x] = wood;
      if (x === 2 || x === 13 || y === 4 || y === 13 || y === 8) g[y][x] = dark;
      if (y === 8 && (x === 7 || x === 8)) g[y][x] = gold;
      if (y === 9 && (x === 7 || x === 8)) g[y][x] = gold;
    }
  }
  return g;
}

function createDoorPattern(): string[][] {
  const g = createBlank16('transparent');
  const wood = '#78350f';
  const dark = '#451a03';
  const gold = '#fbbf24';
  for (let y = 1; y < 16; y++) {
    for (let x = 2; x < 14; x++) {
      g[y][x] = wood;
      if (x === 2 || x === 13 || y === 1) g[y][x] = dark;
      if (x === 7 || x === 8) g[y][x] = dark;
    }
  }
  g[8][5] = gold;
  g[8][10] = gold;
  return g;
}

function createPotionPattern(): string[][] {
  const g = createBlank16('transparent');
  const liquid = '#f43f5e';
  const bottle = '#cbd5e1';
  g[2][7] = '#78350f';
  g[2][8] = '#78350f';
  g[3][7] = bottle;
  g[3][8] = bottle;
  for (let y = 5; y < 14; y++) {
    for (let x = 4; x < 12; x++) {
      if (Math.hypot(x - 7.5, y - 9) <= 3.8) {
        g[y][x] = liquid;
      }
    }
  }
  return g;
}

function createFlagPattern(): string[][] {
  const g = createBlank16('transparent');
  const pole = '#94a3b8';
  const flag = '#10b981';
  const gold = '#fbbf24';
  for (let y = 2; y < 16; y++) g[y][4] = pole;
  g[1][4] = gold;
  for (let y = 2; y < 9; y++) {
    for (let x = 5; x < 13; x++) {
      if (x - 5 <= (8 - y) * 1.5) g[y][x] = flag;
    }
  }
  return g;
}

function createPortalPattern(): string[][] {
  const g = createBlank16('transparent');
  const p1 = '#c084fc';
  const p2 = '#7e22ce';
  const p3 = '#f3e8ff';
  for (let y = 1; y < 15; y++) {
    for (let x = 1; x < 15; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d <= 6.5 && d >= 1) {
        const ring = Math.floor(d) % 3;
        g[y][x] = ring === 0 ? p1 : ring === 1 ? p2 : p3;
      }
    }
  }
  return g;
}

function createSpawnPattern(): string[][] {
  const g = createBlank16('transparent');
  const blue = '#3b82f6';
  for (let y = 2; y < 14; y++) g[y][4] = '#1e293b';
  for (let y = 2; y < 7; y++) {
    for (let x = 5; x < 12; x++) {
      if (x - 5 <= (7 - y) * 2) g[y][x] = blue;
    }
  }
  return g;
}

function createSagePattern(): string[][] {
  const g = createBlank16('transparent');
  const skin = '#fcd34d';
  const robe = '#8b5cf6';
  const beard = '#f8fafc';
  for (let y = 4; y < 7; y++) {
    for (let x = 6; x < 10; x++) g[y][x] = skin;
  }
  g[5][6] = '#000';
  g[5][9] = '#000';
  for (let y = 7; y < 11; y++) {
    for (let x = 6; x < 10; x++) g[y][x] = beard;
  }
  for (let y = 8; y < 15; y++) {
    for (let x = 4; x < 12; x++) {
      if (g[y][x] !== beard) g[y][x] = robe;
    }
  }
  return g;
}

function createBushPattern(): string[][] {
  const g = createBlank16('transparent');
  const green = '#16a34a';
  for (let y = 6; y < 15; y++) {
    for (let x = 2; x < 14; x++) {
      if (Math.hypot(x - 7.5, y - 10) <= 5.5) g[y][x] = green;
    }
  }
  return g;
}

// 80-Tile Long Side-Scroller Warrior Adventure Preset
export const STARTER_PRESET_MAP: MapData = {
  id: 'warrior-adventure-epic-1',
  name: 'Bölüm 1: Savaşçının Yolu',
  width: 80,
  height: 16,
  tileSize: 36,
  spawnPoint: { x: 3, y: 11 },
  customTiles: [],
  layers: {
    ground: {},
    solid: {
      // 1. GÜVENLİ BAŞLANGIÇ ALANI (0-16): Sağlam Zemin, NPC Usta, Kırılabilir Eğitim Kutuları
      ...generateHorizFloor(0, 16, 12, 15, 'tile-grass-top', 'tile-dirt-fill'),
      '4,11': 'tile-npc-mentor',
      '7,11': 'tile-wood-box',
      '8,11': 'tile-wood-box',
      '8,10': 'tile-wood-box',
      '11,11': 'tile-slime-enemy',
      '13,11': 'tile-coin',
      '14,11': 'tile-coin',

      // 2. İLK ZIPLAMA & PLATFORM ALANI (17-25): Diken çukuru ve Zıplama Yayı
      '17,15': 'tile-gd-spike',
      '18,15': 'tile-gd-spike',
      '19,15': 'tile-gd-spike',
      '20,15': 'tile-gd-spike',

      // Yay ve Asma Taş Platform
      '16,11': 'tile-spring-pad',
      '19,8': 'tile-stone-platform',
      '20,8': 'tile-stone-platform',
      '21,8': 'tile-stone-platform',
      '20,7': 'tile-gem',

      // 3. CHECKPOINT 1 (22-35)
      ...generateHorizFloor(23, 35, 12, 15, 'tile-grass-top', 'tile-dirt-fill'),
      '24,11': 'tile-checkpoint',
      '27,11': 'tile-wood-box',
      '28,11': 'tile-slime-enemy',
      '31,11': 'tile-skeleton-enemy',
      '33,11': 'tile-key',

      // Yüksek Tuğla Duvar & Kutu Basamakları
      '30,9': 'tile-brick-block',
      '31,9': 'tile-brick-block',
      '31,8': 'tile-chest',

      // 4. BÜYÜK LAV VADİSİ & TAŞ ADALAR (36-47)
      ...generateHorizFloor(36, 47, 15, 15, 'tile-lava', 'tile-lava'),
      '38,11': 'tile-stone-platform',
      '40,9': 'tile-stone-platform',
      '42,8': 'tile-stone-platform',
      '44,10': 'tile-spring-pad',
      '40,8': 'tile-potion',
      '42,7': 'tile-gem',

      // Tavan Dikenleri
      '39,0': 'tile-ceiling-spike',
      '40,0': 'tile-ceiling-spike',
      '41,0': 'tile-ceiling-spike',

      // 5. CHECKPOINT 2 & KALE GİRİŞİ (48-62)
      ...generateHorizFloor(48, 62, 12, 15, 'tile-dungeon-slate', 'tile-dungeon-slate'),
      '49,11': 'tile-checkpoint',
      '53,11': 'tile-skeleton-enemy',
      '56,11': 'tile-skeleton-enemy',

      // Kilitli Kapı ve Kale Duvarı
      '58,11': 'tile-door',
      '58,10': 'tile-brick-block',
      '58,9': 'tile-brick-block',
      '58,8': 'tile-brick-block',
      '58,7': 'tile-brick-block',
      '58,6': 'tile-brick-block',

      // 6. ZİNDAN HAZİNE KULESİ & ÇIKIŞ (63-79)
      ...generateHorizFloor(63, 79, 12, 15, 'tile-dungeon-slate', 'tile-dungeon-slate'),
      '65,11': 'tile-wood-box',
      '66,11': 'tile-wood-box',
      '67,11': 'tile-potion',

      // Basamaklı Kule
      '70,11': 'tile-brick-block',
      '71,11': 'tile-brick-block',
      '71,10': 'tile-brick-block',
      '72,11': 'tile-brick-block',
      '72,10': 'tile-brick-block',
      '72,9': 'tile-brick-block',

      // Hazine & Bitiş Portalı
      '72,8': 'tile-chest',
      '76,11': 'tile-flag-goal',
      '77,11': 'tile-portal',
    },
    decor: {
      '3,11': 'tile-spawn',
      '10,11': 'tile-bush',
      '26,11': 'tile-bush',
      '50,11': 'tile-bush',
      '64,11': 'tile-bush',
    }
  }
};

function generateHorizFloor(
  x1: number,
  x2: number,
  topY: number,
  bottomY: number,
  topTileId: string,
  fillTileId: string
): Record<string, string> {
  const res: Record<string, string> = {};
  for (let x = x1; x <= x2; x++) {
    res[`${x},${topY}`] = topTileId;
    for (let y = topY + 1; y <= bottomY; y++) {
      res[`${x},${y}`] = fillTileId;
    }
  }
  return res;
}
