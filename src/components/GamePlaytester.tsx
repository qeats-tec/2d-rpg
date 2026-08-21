import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapData, TileDefinition, PlayerPhysicsState, DialogueBox } from '../types';
import { TileRenderer } from './TileRenderer';
import {
  Heart,
  Coins,
  Key,
  RotateCcw,
  Edit3,
  Trophy,
  Skull,
  MessageSquare,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Sparkles,
  Zap,
  Sword,
  Flag,
  Diamond
} from 'lucide-react';

interface GamePlaytesterProps {
  mapData: MapData;
  tileMap: Record<string, TileDefinition>;
  onExitPlay: () => void;
}

interface EnemyEntity {
  id: number;
  type: 'slime' | 'skeleton';
  startX: number;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  health: number;
  isDead: boolean;
  facing: 'left' | 'right';
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export const GamePlaytester: React.FC<GamePlaytesterProps> = ({
  mapData,
  tileMap,
  onExitPlay,
}) => {
  const tileSize = mapData.tileSize;
  const mapPixelWidth = mapData.width * tileSize;
  const mapPixelHeight = mapData.height * tileSize;

  const containerRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 900, height: 550 });
  const [camera, setCamera] = useState({ x: 0, y: 0 });

  // Runtime layers for destructible crates, collected gems, open doors
  const [runtimeLayers, setRuntimeLayers] = useState<{
    ground: Record<string, string>;
    solid: Record<string, string>;
    decor: Record<string, string>;
  }>(() => ({
    ground: { ...mapData.layers.ground },
    solid: { ...mapData.layers.solid },
    decor: { ...mapData.layers.decor },
  }));

  // Initial spawn pixel coords
  const initialSpawnPx = {
    x: mapData.spawnPoint.x * tileSize + 4,
    y: (mapData.spawnPoint.y - 1) * tileSize,
  };

  // Checkpoint coordinate
  const activeCheckpointRef = useRef<{ x: number; y: number }>(initialSpawnPx);

  // Player physics state (Ref for zero-lag 60fps mutability)
  const playerRef = useRef<PlayerPhysicsState>({
    x: initialSpawnPx.x,
    y: initialSpawnPx.y,
    vx: 0,
    vy: 0,
    width: tileSize * 0.72,
    height: tileSize * 0.88,
    facing: 'right',
    isGrounded: false,
    isJumping: false,
    isAttacking: false,
    attackTimer: 0,
    isDashing: false,
    dashTimer: 0,
    canDoubleJump: true,
    health: 100,
    maxHealth: 100,
    coins: 0,
    gems: 0,
    keys: 0,
    hasWon: false,
    isDead: false,
    lastCheckpoint: initialSpawnPx,
    inventory: [],
  });

  const [playerUI, setPlayerUI] = useState<PlayerPhysicsState>(playerRef.current);
  const [activeDialogue, setActiveDialogue] = useState<DialogueBox | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<{ id: number; text: string; color: string; x: number; y: number }[]>([]);
  const [isMuted, setIsMuted] = useState(false);

  // Input & Physics helpers
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const coyoteTimer = useRef(0);
  const jumpBufferTimer = useRef(0);
  const isInvulnerableRef = useRef(false);
  const [isInvulnerableUI, setIsInvulnerableUI] = useState(false);

  // Animated Particles (dust, sparks, slash trail)
  const particlesRef = useRef<Particle[]>([]);
  const [particlesUI, setParticlesUI] = useState<Particle[]>([]);

  // Enemies
  const enemiesRef = useRef<EnemyEntity[]>([]);

  // Initialize enemies from map
  useEffect(() => {
    const list: EnemyEntity[] = [];
    let eId = 1;
    Object.entries(mapData.layers.solid).forEach(([coord, tileId]) => {
      const tile = tileMap[String(tileId)];
      if (tile?.id === 'tile-slime-enemy' || tile?.id === 'tile-slime') {
        const [tx, ty] = coord.split(',').map(Number);
        list.push({
          id: eId++,
          type: 'slime',
          startX: tx * tileSize,
          x: tx * tileSize,
          y: ty * tileSize + (tileSize - 24),
          vx: 1.2,
          width: tileSize * 0.8,
          height: tileSize * 0.65,
          health: 20,
          isDead: false,
          facing: 'right',
        });
      } else if (tile?.id === 'tile-skeleton-enemy' || tile?.id === 'tile-skeleton') {
        const [tx, ty] = coord.split(',').map(Number);
        list.push({
          id: eId++,
          type: 'skeleton',
          startX: tx * tileSize,
          x: tx * tileSize,
          y: ty * tileSize + (tileSize - 32),
          vx: 1.5,
          width: tileSize * 0.75,
          height: tileSize * 0.9,
          health: 40,
          isDead: false,
          facing: 'right',
        });
      }
    });
    enemiesRef.current = list;
  }, [mapData, tileMap, tileSize]);

  // Viewport resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Web Audio FX
  const playSound = useCallback((type: 'jump' | 'double_jump' | 'spring' | 'slash' | 'dash' | 'coin' | 'gem' | 'hit' | 'kill' | 'checkpoint' | 'door' | 'win') => {
    if (isMuted) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === 'slash') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'dash') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.18);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === 'jump') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'double_jump') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'spring') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(620, now + 0.24);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (type === 'checkpoint') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.08);
        osc.frequency.setValueAtTime(659.25, now + 0.16);
        osc.frequency.setValueAtTime(880, now + 0.24);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(987.77, now);
        osc.frequency.setValueAtTime(1318.51, now + 0.07);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (type === 'gem') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(783.99, now);
        osc.frequency.setValueAtTime(1046.50, now + 0.08);
        osc.frequency.setValueAtTime(1567.98, now + 0.16);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'kill') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.15);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'hit') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.25);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'door') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.setValueAtTime(440, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'win') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.12);
        osc.frequency.setValueAtTime(783.99, now + 0.24);
        osc.frequency.setValueAtTime(1046.50, now + 0.36);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        osc.start(now);
        osc.stop(now + 0.7);
      }
    } catch {
      // AudioContext not permitted yet
    }
  }, [isMuted]);

  const addFloatingText = (text: string, color: string, px: number, py: number) => {
    const id = Date.now() + Math.random();
    setFloatingTexts(prev => [...prev, { id, text, color, x: px, y: py }]);
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter(item => item.id !== id));
    }, 1200);
  };

  const spawnDust = (x: number, y: number, color = '#cbd5e1', count = 4) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        id: Math.random(),
        x,
        y,
        vx: (Math.random() - 0.5) * 2.5,
        vy: -Math.random() * 2 - 0.5,
        color,
        size: Math.random() * 3 + 2,
        life: 0,
        maxLife: 16,
      });
    }
  };

  // Perform Sword Attack
  const triggerAttack = useCallback(() => {
    const p = playerRef.current;
    if (p.isDead || p.hasWon || p.attackTimer > 0) return;

    p.isAttacking = true;
    p.attackTimer = 18; // 18 frames
    playSound('slash');

    // Attack Hitbox in front of player
    const swordRange = tileSize * 1.3;
    const attackBox = {
      x: p.facing === 'right' ? p.x + p.width - 4 : p.x - swordRange + 4,
      y: p.y - 4,
      width: swordRange,
      height: p.height + 8,
    };

    // 1. Slash Enemies
    enemiesRef.current.forEach(enemy => {
      if (enemy.isDead) return;
      if (
        attackBox.x < enemy.x + enemy.width &&
        attackBox.x + attackBox.width > enemy.x &&
        attackBox.y < enemy.y + enemy.height &&
        attackBox.y + attackBox.height > enemy.y
      ) {
        enemy.health -= 35;
        spawnDust(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ef4444', 8);
        if (enemy.health <= 0) {
          enemy.isDead = true;
          playSound('kill');
          addFloatingText('+50 Puan (Düşman Yok Edildi!)', '#a855f7', enemy.x, enemy.y - 12);
          p.coins += 25;
        } else {
          playSound('hit');
          addFloatingText('-35 Hasar! ⚔️', '#f43f5e', enemy.x, enemy.y - 12);
        }
      }
    });

    // 2. Smash Destructible Crates
    const checkTx = Math.floor((p.facing === 'right' ? p.x + p.width + 12 : p.x - 12) / tileSize);
    const checkTy = Math.floor((p.y + p.height / 2) / tileSize);
    const key = `${checkTx},${checkTy}`;
    const solidId = runtimeLayers.solid[key];

    if (solidId && tileMap[solidId]?.triggerType === 'destructible') {
      playSound('kill');
      spawnDust(checkTx * tileSize + tileSize / 2, checkTy * tileSize + tileSize / 2, '#b45309', 10);
      addFloatingText('+10 Altın (Kutu Kırıldı!) 📦', '#facc15', checkTx * tileSize, checkTy * tileSize - 10);
      p.coins += 10;
      setRuntimeLayers(prev => {
        const next = { ...prev.solid };
        delete next[key];
        return { ...prev, solid: next };
      });
    }
  }, [tileSize, runtimeLayers, tileMap, playSound]);

  // Perform Dash
  const triggerDash = useCallback(() => {
    const p = playerRef.current;
    if (p.isDead || p.hasWon || p.isDashing || p.dashTimer > 0) return;

    p.isDashing = true;
    p.dashTimer = 24; // Cooldown
    p.vx = p.facing === 'right' ? 14 : -14;
    p.vy = 0;
    playSound('dash');
    spawnDust(p.x + p.width / 2, p.y + p.height / 2, '#38bdf8', 10);

    // Invulnerable during dash
    isInvulnerableRef.current = true;
    setIsInvulnerableUI(true);
    setTimeout(() => {
      p.isDashing = false;
      isInvulnerableRef.current = false;
      setIsInvulnerableUI(false);
    }, 200);
  }, [playSound]);

  // Respawn at latest active checkpoint or restart
  const respawnPlayer = (useCheckpoint = true) => {
    const target = useCheckpoint ? activeCheckpointRef.current : initialSpawnPx;

    playerRef.current.x = target.x;
    playerRef.current.y = target.y;
    playerRef.current.vx = 0;
    playerRef.current.vy = 0;
    playerRef.current.health = 100;
    playerRef.current.isDead = false;
    playerRef.current.hasWon = false;
    playerRef.current.isGrounded = false;
    playerRef.current.isAttacking = false;
    playerRef.current.isDashing = false;

    setPlayerUI({ ...playerRef.current });
    setActiveDialogue(null);
    isInvulnerableRef.current = true;
    setIsInvulnerableUI(true);
    setTimeout(() => {
      isInvulnerableRef.current = false;
      setIsInvulnerableUI(false);
    }, 1000);
  };

  const restartFullGame = () => {
    setRuntimeLayers({
      ground: { ...mapData.layers.ground },
      solid: { ...mapData.layers.solid },
      decor: { ...mapData.layers.decor },
    });
    activeCheckpointRef.current = initialSpawnPx;
    playerRef.current.coins = 0;
    playerRef.current.gems = 0;
    playerRef.current.keys = 0;
    respawnPlayer(false);
  };

  // Tile collision helper
  const getSolidTileAt = (px: number, py: number): { tile: TileDefinition; tx: number; ty: number; key: string } | null => {
    const tx = Math.floor(px / tileSize);
    const ty = Math.floor(py / tileSize);
    if (tx < 0 || tx >= mapData.width || ty < 0 || ty >= mapData.height) {
      return null;
    }
    const key = `${tx},${ty}`;
    const solidId = runtimeLayers.solid[key];
    if (solidId && tileMap[solidId] && tileMap[solidId].isSolid) {
      return { tile: tileMap[solidId], tx, ty, key };
    }
    return null;
  };

  // 60FPS Lag-Free Game Loop
  useEffect(() => {
    let animId: number;
    const GRAVITY = 0.62;
    const MOVE_SPEED = 4.6;
    const ACCELERATION = 0.85;
    const JUMP_FORCE = -12.4;
    const SPRING_FORCE = -18.0;

    const gameLoop = () => {
      const p = playerRef.current;

      if (!p.isDead && !p.hasWon && !activeDialogue) {
        // --- 1. HORIZONTAL CONTROLS & SNAPPY ACCEL ---
        let moveInput = 0;
        if (keysPressed.current['ArrowLeft'] || keysPressed.current['a'] || keysPressed.current['A']) {
          moveInput -= 1;
        }
        if (keysPressed.current['ArrowRight'] || keysPressed.current['d'] || keysPressed.current['D']) {
          moveInput += 1;
        }

        if (!p.isDashing) {
          if (moveInput !== 0) {
            p.vx += moveInput * ACCELERATION;
            if (Math.abs(p.vx) > MOVE_SPEED) p.vx = moveInput * MOVE_SPEED;
            p.facing = moveInput > 0 ? 'right' : 'left';
            if (p.isGrounded && Math.random() < 0.18) {
              spawnDust(p.x + (moveInput > 0 ? 2 : p.width - 2), p.y + p.height, '#cbd5e1', 1);
            }
          } else {
            p.vx *= p.isGrounded ? 0.72 : 0.88; // Snappy stopping
            if (Math.abs(p.vx) < 0.15) p.vx = 0;
          }
        }

        // --- 2. COYOTE TIME & JUMP BUFFERING ---
        if (p.isGrounded) {
          coyoteTimer.current = 6; // 6 frames grace
          p.canDoubleJump = true;
        } else {
          if (coyoteTimer.current > 0) coyoteTimer.current--;
        }

        if (
          keysPressed.current['ArrowUp'] ||
          keysPressed.current['w'] ||
          keysPressed.current['W'] ||
          keysPressed.current[' ']
        ) {
          jumpBufferTimer.current = 6;
        } else {
          if (jumpBufferTimer.current > 0) jumpBufferTimer.current--;
          // Variable jump height truncation
          if (p.vy < -3 && !p.isJumping) {
            p.vy *= 0.65;
          }
          p.isJumping = false;
        }

        // Jump Execution
        if (jumpBufferTimer.current > 0) {
          if (coyoteTimer.current > 0) {
            p.vy = JUMP_FORCE;
            p.isGrounded = false;
            p.isJumping = true;
            coyoteTimer.current = 0;
            jumpBufferTimer.current = 0;
            playSound('jump');
            spawnDust(p.x + p.width / 2, p.y + p.height, '#e2e8f0', 5);
          } else if (p.canDoubleJump) {
            // Double Jump!
            p.vy = JUMP_FORCE * 0.92;
            p.canDoubleJump = false;
            p.isJumping = true;
            jumpBufferTimer.current = 0;
            playSound('double_jump');
            spawnDust(p.x + p.width / 2, p.y + p.height, '#38bdf8', 7);
          }
        }

        // --- 3. ATTACK & DASH TIMERS ---
        if (p.attackTimer > 0) {
          p.attackTimer--;
          if (p.attackTimer === 0) p.isAttacking = false;
        }
        if (p.dashTimer > 0) p.dashTimer--;

        // --- 4. GRAVITY ---
        if (!p.isDashing) {
          p.vy += GRAVITY;
          if (p.vy > 14.5) p.vy = 14.5;
        }

        // --- 5. HORIZONTAL AABB COLLISION ---
        const nextX = p.x + p.vx;
        const testYTop = p.y + 4;
        const testYMid = p.y + p.height / 2;
        const testYBottom = p.y + p.height - 4;

        if (p.vx > 0) {
          const checkRight = nextX + p.width;
          const obstacle =
            getSolidTileAt(checkRight, testYTop) ||
            getSolidTileAt(checkRight, testYMid) ||
            getSolidTileAt(checkRight, testYBottom);

          if (obstacle) {
            if (obstacle.tile.triggerType === 'door' && p.keys > 0) {
              playSound('door');
              addFloatingText('Kilitli Kapı Açıldı! (-1 Anahtar)', '#facc15', p.x, p.y - 10);
              setRuntimeLayers(prev => {
                const nextSolid = { ...prev.solid };
                delete nextSolid[obstacle.key];
                return { ...prev, solid: nextSolid };
              });
              p.keys -= 1;
            } else if (obstacle.tile.triggerType === 'npc') {
              setActiveDialogue({
                npcName: obstacle.tile.name,
                text: obstacle.tile.dialogue || 'İlerideki kuleye ulaş!',
              });
              p.vx = 0;
            } else {
              p.x = obstacle.tx * tileSize - p.width - 0.05;
              p.vx = 0;
            }
          } else {
            p.x = Math.max(0, Math.min(mapPixelWidth - p.width, nextX));
          }
        } else if (p.vx < 0) {
          const checkLeft = nextX;
          const obstacle =
            getSolidTileAt(checkLeft, testYTop) ||
            getSolidTileAt(checkLeft, testYMid) ||
            getSolidTileAt(checkLeft, testYBottom);

          if (obstacle) {
            if (obstacle.tile.triggerType === 'door' && p.keys > 0) {
              playSound('door');
              addFloatingText('Kilitli Kapı Açıldı! (-1 Anahtar)', '#facc15', p.x, p.y - 10);
              setRuntimeLayers(prev => {
                const nextSolid = { ...prev.solid };
                delete nextSolid[obstacle.key];
                return { ...prev, solid: nextSolid };
              });
              p.keys -= 1;
            } else if (obstacle.tile.triggerType === 'npc') {
              setActiveDialogue({
                npcName: obstacle.tile.name,
                text: obstacle.tile.dialogue || 'İlerideki kuleye ulaş!',
              });
              p.vx = 0;
            } else {
              p.x = (obstacle.tx + 1) * tileSize + 0.05;
              p.vx = 0;
            }
          } else {
            p.x = Math.max(0, nextX);
          }
        }

        // --- 6. VERTICAL AABB COLLISION ---
        const nextY = p.y + p.vy;
        const testXLeft = p.x + 4;
        const testXRight = p.x + p.width - 4;

        if (p.vy > 0) {
          // Falling
          const checkBottom = nextY + p.height;
          const floor =
            getSolidTileAt(testXLeft, checkBottom) ||
            getSolidTileAt(testXRight, checkBottom);

          if (floor) {
            // Spring Jump Pad
            if (floor.tile.isSpring || floor.tile.triggerType === 'spring') {
              p.vy = floor.tile.springForce ? -floor.tile.springForce : SPRING_FORCE;
              p.isGrounded = false;
              playSound('spring');
              addFloatingText('SÜPER ZIPLAMA! 🚀', '#06b6d4', p.x, p.y - 15);
              spawnDust(p.x + p.width / 2, floor.ty * tileSize, '#06b6d4', 8);
            } else {
              if (!p.isGrounded && p.vy > 6) {
                spawnDust(p.x + p.width / 2, floor.ty * tileSize, '#cbd5e1', 4);
              }
              p.y = floor.ty * tileSize - p.height;
              p.vy = 0;
              p.isGrounded = true;
            }
          } else {
            p.y = nextY;
            p.isGrounded = false;
          }
        } else if (p.vy < 0) {
          // Head Bump
          const checkTop = nextY;
          const ceiling =
            getSolidTileAt(testXLeft, checkTop) ||
            getSolidTileAt(testXRight, checkTop);

          if (ceiling) {
            if (ceiling.tile.triggerType === 'chest') {
              playSound('gem');
              addFloatingText('+100 Altın & Mücevher! 💎', '#c084fc', p.x, p.y - 15);
              p.coins += 100;
              p.gems += 2;
              setRuntimeLayers(prev => {
                const nextSolid = { ...prev.solid };
                delete nextSolid[ceiling.key];
                return { ...prev, solid: nextSolid };
              });
            }
            p.y = (ceiling.ty + 1) * tileSize;
            p.vy = 0;
          } else {
            p.y = nextY;
            p.isGrounded = false;
          }
        }

        // --- 7. BOTTOM PIT DEATH ---
        if (p.y > mapPixelHeight + 30) {
          p.health = 0;
          p.isDead = true;
          playSound('hit');
        }

        // --- 8. TRIGGERS (CHECKPOINT, GEMS, POTIONS, COINS, PORTAL) ---
        const playerCenterX = p.x + p.width / 2;
        const playerCenterY = p.y + p.height / 2;
        const currentTx = Math.floor(playerCenterX / tileSize);
        const currentTy = Math.floor(playerCenterY / tileSize);
        const coordKey = `${currentTx},${currentTy}`;

        ['solid', 'decor'].forEach(layerKey => {
          const tileId = (runtimeLayers as any)[layerKey][coordKey];
          if (tileId && tileMap[tileId]) {
            const t = tileMap[tileId];

            // 1. Checkpoint Flag
            if (t.triggerType === 'checkpoint') {
              if (
                activeCheckpointRef.current.x !== currentTx * tileSize ||
                activeCheckpointRef.current.y !== currentTy * tileSize
              ) {
                activeCheckpointRef.current = {
                  x: currentTx * tileSize + 4,
                  y: (currentTy - 1) * tileSize,
                };
                playSound('checkpoint');
                addFloatingText('KAYIT NOKTASI AKTİF! 🚩', '#38bdf8', p.x, p.y - 15);
                spawnDust(currentTx * tileSize + tileSize / 2, currentTy * tileSize + tileSize / 2, '#38bdf8', 12);
              }
            }
            // 2. Purple Gem
            else if (t.triggerType === 'gem') {
              playSound('gem');
              addFloatingText('+1 KRİSTAL 💎', '#c084fc', p.x, p.y - 12);
              p.gems += 1;
              p.coins += 25;
              setRuntimeLayers(prev => {
                const nextL = { ...(prev as any)[layerKey] };
                delete nextL[coordKey];
                return { ...prev, [layerKey]: nextL };
              });
            }
            // 3. Coin
            else if (t.triggerType === 'coin') {
              playSound('coin');
              addFloatingText('+10 Altın', '#facc15', p.x, p.y - 10);
              p.coins += 10;
              setRuntimeLayers(prev => {
                const nextL = { ...(prev as any)[layerKey] };
                delete nextL[coordKey];
                return { ...prev, [layerKey]: nextL };
              });
            }
            // 4. Key
            else if (t.triggerType === 'key') {
              playSound('gem');
              addFloatingText('Altın Anahtar Alındı! 🗝️', '#fbbf24', p.x, p.y - 12);
              p.keys += 1;
              setRuntimeLayers(prev => {
                const nextL = { ...(prev as any)[layerKey] };
                delete nextL[coordKey];
                return { ...prev, [layerKey]: nextL };
              });
            }
            // 5. Potion
            else if (t.triggerType === 'potion') {
              playSound('checkpoint');
              addFloatingText('+50 CAN! ❤️', '#4ade80', p.x, p.y - 12);
              p.health = Math.min(p.maxHealth, p.health + 50);
              setRuntimeLayers(prev => {
                const nextL = { ...(prev as any)[layerKey] };
                delete nextL[coordKey];
                return { ...prev, [layerKey]: nextL };
              });
            }
            // 6. Goal Flag / Portal
            else if (t.triggerType === 'flag' || t.triggerType === 'portal') {
              p.hasWon = true;
              playSound('win');
            }
            // 7. Hazard / Spikes / Lava
            else if (t.isHazard && !isInvulnerableRef.current) {
              const dmg = t.damage || 35;
              p.health = Math.max(0, p.health - dmg);
              playSound('hit');
              addFloatingText(`-${dmg} CAN! 💥`, '#ef4444', p.x, p.y - 15);
              spawnDust(p.x + p.width / 2, p.y + p.height / 2, '#ef4444', 8);

              isInvulnerableRef.current = true;
              setIsInvulnerableUI(true);
              setTimeout(() => {
                isInvulnerableRef.current = false;
                setIsInvulnerableUI(false);
              }, 750);

              if (p.health <= 0) p.isDead = true;
            }
          }
        });

        // --- 9. PATROLLING ENEMIES (SLIMES & SKELETONS) ---
        enemiesRef.current.forEach(enemy => {
          if (enemy.isDead) return;
          enemy.x += enemy.vx;
          if (Math.abs(enemy.x - enemy.startX) > tileSize * 2.5) {
            enemy.vx *= -1;
            enemy.facing = enemy.vx > 0 ? 'right' : 'left';
          }

          // Collision with player
          if (
            p.x < enemy.x + enemy.width &&
            p.x + p.width > enemy.x &&
            p.y < enemy.y + enemy.height &&
            p.y + p.height > enemy.y
          ) {
            // Jump on top?
            if (p.vy > 0 && p.y + p.height - enemy.y < 14) {
              enemy.isDead = true;
              p.vy = JUMP_FORCE * 0.85; // Bounce off
              playSound('kill');
              addFloatingText('+30 Puan (Ezildi!)', '#84cc16', enemy.x, enemy.y - 10);
              p.coins += 30;
              spawnDust(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#84cc16', 8);
            } else if (!isInvulnerableRef.current) {
              // Hurt player
              p.health = Math.max(0, p.health - 25);
              playSound('hit');
              addFloatingText('-25 CAN! 💥', '#ef4444', p.x, p.y - 15);
              isInvulnerableRef.current = true;
              setIsInvulnerableUI(true);
              setTimeout(() => {
                isInvulnerableRef.current = false;
                setIsInvulnerableUI(false);
              }, 750);
              if (p.health <= 0) p.isDead = true;
            }
          }
        });

        // --- 10. PARTICLE UPDATES ---
        particlesRef.current = particlesRef.current.filter(pt => {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.life++;
          return pt.life < pt.maxLife;
        });

        // --- 11. ULTRA-SMOOTH CAMERA TRACKING WITH LOOKAHEAD ---
        const lookAhead = p.facing === 'right' ? 80 : -80;
        const targetCamX = p.x + lookAhead - viewportSize.width / 2 + p.width / 2;
        const targetCamY = p.y - viewportSize.height / 2 + p.height / 2;

        const maxCamX = Math.max(0, mapPixelWidth - viewportSize.width);
        const maxCamY = Math.max(0, mapPixelHeight - viewportSize.height);

        const clampedCamX = Math.max(0, Math.min(maxCamX, targetCamX));
        const clampedCamY = Math.max(0, Math.min(maxCamY, targetCamY));

        setCamera(prev => ({
          x: prev.x + (clampedCamX - prev.x) * 0.14,
          y: prev.y + (clampedCamY - prev.y) * 0.14,
        }));
      }

      setPlayerUI({ ...p });
      setParticlesUI([...particlesRef.current]);
      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [mapData, tileMap, runtimeLayers, viewportSize, activeDialogue, mapPixelWidth, mapPixelHeight, tileSize, playSound]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeDialogue) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
          setActiveDialogue(null);
        }
        return;
      }

      keysPressed.current[e.key] = true;

      // Attack
      if (e.key === 'j' || e.key === 'J' || e.key === 'f' || e.key === 'F') {
        triggerAttack();
      }
      // Dash
      if (e.key === 'Shift' || e.key === 'k' || e.key === 'K') {
        triggerDash();
      }
      // Restart
      if (e.key === 'r' || e.key === 'R') {
        respawnPlayer(true);
      }
      if (e.key === 'Escape') {
        onExitPlay();
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activeDialogue, onExitPlay, triggerAttack, triggerDash]);

  return (
    <div
      ref={containerRef}
      id="side-scroller-warrior-engine"
      onMouseDown={e => {
        if (e.button === 0 && !activeDialogue) {
          triggerAttack();
        }
      }}
      className="relative flex-1 w-full h-full bg-slate-950 overflow-hidden select-none"
    >
      {/* 1. Dynamic Parallax Sky & Castle Skyline */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, #090d16 0%, #1e1b4b 55%, #311042 100%)',
        }}
      >
        {/* Distant Stars & Moon */}
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: `
              radial-gradient(circle at 80% 20%, rgba(254, 240, 138, 0.9) 24px, rgba(254, 240, 138, 0.2) 36px, transparent 38px),
              radial-gradient(circle at 15% 30%, rgba(255,255,255,0.9) 1.5px, transparent 0),
              radial-gradient(circle at 45% 15%, rgba(255,255,255,0.7) 1.5px, transparent 0),
              radial-gradient(circle at 65% 40%, rgba(255,255,255,0.8) 2px, transparent 0)
            `,
            backgroundSize: '400px 400px',
            transform: `translateX(${-camera.x * 0.04}px)`,
          }}
        />

        {/* Distant Mountain Silhouettes */}
        <div
          className="absolute bottom-0 inset-x-0 h-48 opacity-30 pointer-events-none"
          style={{
            backgroundImage: `
              radial-gradient(ellipse 350px 180px at 200px 180px, #2e1065 100%, transparent 100%),
              radial-gradient(ellipse 450px 220px at 650px 200px, #1e1b4b 100%, transparent 100%),
              radial-gradient(ellipse 380px 190px at 1100px 190px, #2e1065 100%, transparent 100%)
            `,
            backgroundRepeat: 'repeat-x',
            backgroundSize: '1200px 100%',
            transform: `translateX(${-camera.x * 0.15}px)`,
          }}
        />
      </div>

      {/* 2. Top HUD Bar */}
      <div className="absolute top-4 inset-x-4 z-40 flex items-center justify-between max-w-6xl mx-auto pointer-events-none">
        {/* Player Stats */}
        <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 backdrop-blur-md px-4 py-2 rounded-2xl shadow-2xl pointer-events-auto">
          {/* Health Bar */}
          <div className="flex items-center gap-2">
            <Heart className={`w-5 h-5 ${playerUI.health < 35 ? 'text-red-500 animate-bounce' : 'text-rose-500'} fill-current`} />
            <div className="w-32 h-4 bg-slate-950 rounded-full overflow-hidden border border-slate-700 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-rose-600 via-amber-500 to-emerald-500 transition-all duration-150 rounded-full shadow-inner"
                style={{ width: `${(playerUI.health / playerUI.maxHealth) * 100}%` }}
              />
            </div>
            <span className="text-xs font-black text-slate-200 font-mono">
              {playerUI.health}/{playerUI.maxHealth}
            </span>
          </div>

          <div className="w-px h-5 bg-slate-700" />

          {/* Coins */}
          <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs font-mono">
            <Coins className="w-4 h-4 fill-amber-400" />
            <span>{playerUI.coins}</span>
          </div>

          {/* Gems */}
          <div className="flex items-center gap-1.5 text-purple-400 font-bold text-xs font-mono">
            <Diamond className="w-4 h-4 fill-purple-400" />
            <span>{playerUI.gems}</span>
          </div>

          {/* Keys */}
          <div className="flex items-center gap-1.5 text-yellow-300 font-bold text-xs font-mono">
            <Key className="w-4 h-4" />
            <span>{playerUI.keys}</span>
          </div>
        </div>

        {/* Controls Info & Mode Switch */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Attack / Dash Key Reminder */}
          <div className="hidden lg:flex items-center gap-2 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl text-[11px] text-slate-300">
            <span>⚔️ <b>J / Sol Tık:</b> Saldır</span>
            <span>⚡ <b>Shift:</b> Atıl</span>
            <span>🚀 <b>Space:</b> Çift Zıpla</span>
          </div>

          <button
            onClick={() => setIsMuted(m => !m)}
            className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => respawnPlayer(true)}
            className="px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
            title="Kayıt Noktasından Yeniden Başla (R)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Yeniden Doğ</span>
          </button>

          <button
            id="exit-play-mode-btn"
            onClick={onExitPlay}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Düzenleyici</span>
          </button>
        </div>
      </div>

      {/* 3. Camera-Tracked World Canvas Container */}
      <div
        className="absolute transition-none origin-top-left will-change-transform"
        style={{
          transform: `translate3d(${-camera.x}px, ${-camera.y}px, 0)`,
          width: `${mapPixelWidth}px`,
          height: `${mapPixelHeight}px`,
        }}
      >
        {/* Layer 1: Ground */}
        <div className="absolute inset-0 pointer-events-none">
          {Object.entries(runtimeLayers.ground).map(([coord, tileId]) => {
            const id = String(tileId);
            if (!id || !tileMap[id]) return null;
            const [x, y] = coord.split(',').map(Number);
            return (
              <div
                key={`pg-${coord}`}
                className="absolute"
                style={{
                  left: `${x * tileSize}px`,
                  top: `${y * tileSize}px`,
                }}
              >
                <TileRenderer tile={tileMap[id]} size={tileSize} />
              </div>
            );
          })}
        </div>

        {/* Layer 2: Solid */}
        <div className="absolute inset-0 pointer-events-none">
          {Object.entries(runtimeLayers.solid).map(([coord, tileId]) => {
            const id = String(tileId);
            if (!id || !tileMap[id]) return null;
            if (id.includes('slime') || id.includes('skeleton')) return null;

            const [x, y] = coord.split(',').map(Number);
            return (
              <div
                key={`ps-${coord}`}
                className="absolute"
                style={{
                  left: `${x * tileSize}px`,
                  top: `${y * tileSize}px`,
                }}
              >
                <TileRenderer tile={tileMap[id]} size={tileSize} />
              </div>
            );
          })}
        </div>

        {/* Layer 3: Decor */}
        <div className="absolute inset-0 pointer-events-none">
          {Object.entries(runtimeLayers.decor).map(([coord, tileId]) => {
            const id = String(tileId);
            if (!id || !tileMap[id]) return null;
            const [x, y] = coord.split(',').map(Number);
            return (
              <div
                key={`pd-${coord}`}
                className="absolute"
                style={{
                  left: `${x * tileSize}px`,
                  top: `${y * tileSize}px`,
                }}
              >
                <TileRenderer tile={tileMap[id]} size={tileSize} />
              </div>
            );
          })}
        </div>

        {/* Dynamic Enemies (Slimes & Skeletons) */}
        {enemiesRef.current.map(enemy => {
          if (enemy.isDead) return null;
          return (
            <div
              key={`enemy-${enemy.id}`}
              className="absolute z-20 transition-none pointer-events-none"
              style={{
                left: `${enemy.x}px`,
                top: `${enemy.y}px`,
                width: `${enemy.width}px`,
                height: `${enemy.height}px`,
              }}
            >
              {enemy.type === 'slime' ? (
                <div className="w-full h-full bg-lime-500 rounded-t-full shadow-md border-2 border-lime-300 flex items-center justify-center animate-bounce">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-black rounded-full" />
                    <div className="w-1.5 h-1.5 bg-black rounded-full" />
                  </div>
                </div>
              ) : (
                <div
                  className={`w-full h-full transition-transform ${
                    enemy.facing === 'left' ? 'scale-x-[-1]' : 'scale-x-100'
                  }`}
                >
                  <div className="w-full h-full bg-slate-300 rounded-md border-2 border-slate-400 flex flex-col justify-between p-0.5 shadow-lg">
                    {/* Glowing Red Skull Eyes */}
                    <div className="flex justify-around pt-0.5">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping" />
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full" />
                    </div>
                    {/* Skeleton Ribs & Sword */}
                    <div className="w-full h-1 bg-slate-900 rounded-xs" />
                    <div className="w-3 h-1 bg-slate-500 self-end rounded-xs shadow-xs" />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Animated Particles */}
        {particlesUI.map(pt => (
          <div
            key={pt.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: `${pt.x}px`,
              top: `${pt.y}px`,
              width: `${pt.size}px`,
              height: `${pt.size}px`,
              backgroundColor: pt.color,
              opacity: 1 - pt.life / pt.maxLife,
            }}
          />
        ))}

        {/* Epic Animated Pixel Warrior Hero */}
        <div
          id="player-hero-warrior"
          className={`absolute z-30 transition-none will-change-transform ${
            isInvulnerableUI ? 'opacity-50 animate-pulse' : 'opacity-100'
          }`}
          style={{
            left: `${playerUI.x}px`,
            top: `${playerUI.y}px`,
            width: `${playerUI.width}px`,
            height: `${playerUI.height}px`,
          }}
        >
          {/* Warrior Body with Directional Flip */}
          <div
            className={`relative w-full h-full transition-transform ${
              playerUI.facing === 'left' ? 'scale-x-[-1]' : 'scale-x-100'
            }`}
          >
            {/* Warrior Armor & Cape */}
            <div className="relative w-full h-full bg-indigo-600 rounded-t-xl rounded-b-md shadow-xl border-2 border-indigo-300 flex flex-col justify-between p-1 overflow-visible">
              {/* Helmet & Glowing Blue Visor */}
              <div className="w-full flex items-center justify-between">
                <div className="w-2 h-1 bg-amber-400 rounded-xs" />
                <div className="w-3 h-1.5 bg-cyan-300 rounded-xs shadow-sm shadow-cyan-300" />
              </div>

              {/* Gold Chest Emblem */}
              <div className="self-center w-3 h-2 bg-amber-400 rounded-xs shadow-xs" />

              {/* Steel Armored Boots */}
              <div className="flex justify-between w-full px-0.5">
                <div className="w-2.5 h-2 bg-slate-900 rounded-xs" />
                <div className="w-2.5 h-2 bg-slate-900 rounded-xs" />
              </div>

              {/* Red Hero Cape on back */}
              <div className="absolute -left-2 top-2 w-2.5 h-5 bg-rose-600 rounded-l-md transform -skew-y-12 origin-top pointer-events-none opacity-90" />

              {/* Sword in Hand (Swings when attacking!) */}
              <div
                className={`absolute -right-3 top-1 w-6 h-2 origin-left transition-transform duration-100 ${
                  playerUI.isAttacking ? 'rotate-45 scale-125' : 'rotate-[-30deg]'
                }`}
              >
                <div className="w-full h-full bg-gradient-to-r from-amber-400 to-slate-200 rounded-r-sm border border-slate-400 shadow-md flex items-center justify-start pl-0.5">
                  <div className="w-1.5 h-3 bg-amber-500 -ml-1 rounded-xs" />
                </div>
              </div>
            </div>

            {/* Sword Slash Wave Effect */}
            {playerUI.isAttacking && (
              <div className="absolute -right-7 -top-4 w-12 h-12 pointer-events-none animate-ping">
                <div className="w-full h-full rounded-full border-4 border-cyan-400/80 border-t-transparent border-l-transparent transform rotate-45 shadow-lg shadow-cyan-400/50" />
              </div>
            )}
          </div>
        </div>

        {/* Floating Numbers & Text */}
        {floatingTexts.map(item => (
          <div
            key={item.id}
            className="absolute z-40 pointer-events-none font-black text-xs font-mono px-2 py-0.5 rounded shadow-2xl animate-bounce"
            style={{
              left: `${item.x}px`,
              top: `${item.y}px`,
              color: item.color,
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              border: `1px solid ${item.color}`,
            }}
          >
            {item.text}
          </div>
        ))}
      </div>

      {/* 4. NPC Dialogue Modal */}
      {activeDialogue && (
        <div className="absolute inset-x-6 bottom-28 z-50 max-w-lg mx-auto bg-slate-900/95 border-2 border-indigo-500 rounded-3xl p-5 shadow-2xl backdrop-blur-lg">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            <span className="text-sm font-black text-indigo-300">{activeDialogue.npcName}</span>
          </div>
          <p className="text-sm text-slate-100 leading-relaxed mb-4">{activeDialogue.text}</p>
          <button
            onClick={() => setActiveDialogue(null)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl float-right cursor-pointer"
          >
            Tamam [Space/Enter]
          </button>
        </div>
      )}

      {/* 5. Victory Screen */}
      {playerUI.hasWon && (
        <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-amber-400 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
            <div className="w-16 h-16 bg-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-400/40 animate-bounce">
              <Trophy className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-white mb-1">Zafer! Bölüm Tamamlandı!</h2>
            <p className="text-xs text-slate-300 mb-6">Usta bir savaşçı gibi tüm engelleri aştın ve portala ulaştın.</p>

            <div className="grid grid-cols-3 gap-2 mb-6 bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <div className="flex flex-col items-center">
                <span className="text-[11px] text-slate-400">Altın</span>
                <span className="text-base font-bold text-amber-400 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> {playerUI.coins}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[11px] text-slate-400">Kristal</span>
                <span className="text-base font-bold text-purple-400 flex items-center gap-1">
                  <Diamond className="w-3.5 h-3.5" /> {playerUI.gems}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[11px] text-slate-400">Kalan Can</span>
                <span className="text-base font-bold text-rose-400 flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 fill-current" /> {playerUI.health}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={restartFullGame}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Tekrar Oyna
              </button>
              <button
                onClick={onExitPlay}
                className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
              >
                Haritayı Düzenle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Game Over Screen */}
      {playerUI.isDead && (
        <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-red-500 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
            <div className="w-16 h-16 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/40">
              <Skull className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-white mb-1">Yenildin!</h2>
            <p className="text-xs text-slate-300 mb-6">Tuzaklar veya canavarlar seni durdurdu.</p>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => respawnPlayer(true)}
                className="w-full py-3.5 px-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs rounded-xl shadow-lg shadow-cyan-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Flag className="w-4 h-4" />
                <span>Kayıt Noktasından Devam Et (R)</span>
              </button>

              <div className="flex gap-2 mt-1">
                <button
                  onClick={restartFullGame}
                  className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Baştan Başlat
                </button>
                <button
                  onClick={onExitPlay}
                  className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Düzenleyiciye Dön
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Zero-Lag On-Screen Action Controls for Mobile / Easy Play */}
      <div className="absolute bottom-5 inset-x-5 z-40 flex items-center justify-between pointer-events-none">
        {/* Left / Right Movement Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto bg-slate-900/85 p-2 rounded-2xl border border-slate-800 backdrop-blur-md shadow-xl">
          <button
            onPointerDown={() => (keysPressed.current['ArrowLeft'] = true)}
            onPointerUp={() => (keysPressed.current['ArrowLeft'] = false)}
            onPointerLeave={() => (keysPressed.current['ArrowLeft'] = false)}
            className="w-14 h-14 bg-slate-800 active:bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg transition-colors cursor-pointer"
            title="Sola Koş (A / Sol Ok)"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            onPointerDown={() => (keysPressed.current['ArrowRight'] = true)}
            onPointerUp={() => (keysPressed.current['ArrowRight'] = false)}
            onPointerLeave={() => (keysPressed.current['ArrowRight'] = false)}
            className="w-14 h-14 bg-slate-800 active:bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg transition-colors cursor-pointer"
            title="Sağa Koş (D / Sağ Ok)"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        {/* Action Buttons: Attack, Dash, Jump */}
        <div className="flex items-center gap-2 pointer-events-auto bg-slate-900/85 p-2 rounded-2xl border border-slate-800 backdrop-blur-md shadow-xl">
          {/* Attack Button */}
          <button
            onClick={triggerAttack}
            className="w-14 h-14 bg-rose-600 active:bg-rose-500 rounded-xl flex flex-col items-center justify-center text-white font-black text-[10px] gap-0.5 shadow-lg shadow-rose-600/30 transition-all cursor-pointer"
            title="Kılıç Saldırısı (J / Sol Tık)"
          >
            <Sword className="w-5 h-5" />
            <span>SALDIR</span>
          </button>

          {/* Dash Button */}
          <button
            onClick={triggerDash}
            className="w-14 h-14 bg-cyan-600 active:bg-cyan-500 rounded-xl flex flex-col items-center justify-center text-white font-black text-[10px] gap-0.5 shadow-lg shadow-cyan-600/30 transition-all cursor-pointer"
            title="Hızlı Atılma / Dash (Shift / K)"
          >
            <Zap className="w-5 h-5" />
            <span>ATIL</span>
          </button>

          {/* Jump Button */}
          <button
            onPointerDown={() => (keysPressed.current[' '] = true)}
            onPointerUp={() => (keysPressed.current[' '] = false)}
            onPointerLeave={() => (keysPressed.current[' '] = false)}
            className="w-16 h-14 bg-emerald-600 active:bg-emerald-500 rounded-xl flex flex-col items-center justify-center text-white font-black text-[11px] gap-0.5 shadow-lg shadow-emerald-600/40 transition-all cursor-pointer"
            title="Zıpla / Çift Zıpla (Boşluk / W)"
          >
            <ArrowUp className="w-5 h-5" />
            <span>ZIPLA</span>
          </button>
        </div>
      </div>
    </div>
  );
};
