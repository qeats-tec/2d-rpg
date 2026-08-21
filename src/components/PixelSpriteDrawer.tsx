import React, { useState, useRef, useEffect } from 'react';
import { TileDefinition, TileCategory, LayerType } from '../types';
import {
  Paintbrush,
  Eraser,
  PaintBucket,
  Pipette,
  Trash2,
  Undo2,
  Save,
  X,
  Sparkles,
  Shield,
  Flame,
  Key,
  MessageSquare
} from 'lucide-react';

interface PixelSpriteDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tile: TileDefinition) => void;
  initialTile?: TileDefinition | null;
}

const PALETTE_PRESETS = [
  '#000000', '#ffffff', '#64748b', '#334155',
  '#dc2626', '#ea580c', '#d97706', '#eab308',
  '#16a34a', '#10b981', '#06b6d4', '#2563eb',
  '#7c3aed', '#c026d3', '#db2777', '#78350f',
  '#fcd34d', '#86efac', '#93c5fd', '#f472b6',
  'transparent'
];

export const PixelSpriteDrawer: React.FC<PixelSpriteDrawerProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTile
}) => {
  const [grid, setGrid] = useState<string[][]>(() => {
    if (initialTile?.pixelMatrix) {
      return initialTile.pixelMatrix.map(row => [...row]);
    }
    return Array(16).fill(null).map(() => Array(16).fill('transparent'));
  });

  const [history, setHistory] = useState<string[][][]>([]);
  const [selectedColor, setSelectedColor] = useState<string>('#16a34a');
  const [activeTool, setActiveTool] = useState<'pencil' | 'eraser' | 'bucket' | 'picker'>('pencil');
  const [isDrawing, setIsDrawing] = useState(false);

  // Tile Properties
  const [name, setName] = useState(initialTile?.name || 'Yeni Blok');
  const [category, setCategory] = useState<TileCategory>(initialTile?.category || 'custom');
  const [layer, setLayer] = useState<LayerType>(initialTile?.layer || 'solid');
  const [isSolid, setIsSolid] = useState(initialTile?.isSolid ?? true);
  const [isHazard, setIsHazard] = useState(initialTile?.isHazard ?? false);
  const [damage, setDamage] = useState(initialTile?.damage ?? 20);
  const [isTrigger, setIsTrigger] = useState(initialTile?.isTrigger ?? false);
  const [triggerType, setTriggerType] = useState(initialTile?.triggerType || 'coin');
  const [dialogue, setDialogue] = useState(initialTile?.dialogue || '');

  useEffect(() => {
    if (initialTile) {
      setName(initialTile.name);
      setCategory(initialTile.category);
      setLayer(initialTile.layer);
      setIsSolid(initialTile.isSolid);
      setIsHazard(initialTile.isHazard ?? false);
      setDamage(initialTile.damage ?? 20);
      setIsTrigger(initialTile.isTrigger ?? false);
      setTriggerType(initialTile.triggerType || 'coin');
      setDialogue(initialTile.dialogue || '');
      if (initialTile.pixelMatrix) {
        setGrid(initialTile.pixelMatrix.map(row => [...row]));
      }
    } else {
      setName('Özel Blok ' + Math.floor(Math.random() * 1000));
      setGrid(Array(16).fill(null).map(() => Array(16).fill('transparent')));
    }
    setHistory([]);
  }, [initialTile, isOpen]);

  if (!isOpen) return null;

  const pushHistory = () => {
    setHistory(prev => [...prev.slice(-15), grid.map(row => [...row])]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setGrid(last);
    setHistory(prev => prev.slice(0, prev.length - 1));
  };

  const setPixel = (x: number, y: number) => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return;

    if (activeTool === 'picker') {
      const color = grid[y][x];
      if (color && color !== 'transparent') {
        setSelectedColor(color);
        setActiveTool('pencil');
      }
      return;
    }

    if (activeTool === 'bucket') {
      pushHistory();
      const targetColor = grid[y][x];
      const fillColor = selectedColor;
      if (targetColor === fillColor) return;

      const newGrid = grid.map(row => [...row]);
      const queue: [number, number][] = [[x, y]];
      const visited = new Set<string>();

      while (queue.length > 0) {
        const [cx, cy] = queue.pop()!;
        const key = `${cx},${cy}`;
        if (visited.has(key)) continue;
        visited.add(key);

        if (cx < 0 || cx >= 16 || cy < 0 || cy >= 16) continue;
        if (newGrid[cy][cx] !== targetColor) continue;

        newGrid[cy][cx] = fillColor;
        queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
      setGrid(newGrid);
      return;
    }

    const color = activeTool === 'eraser' ? 'transparent' : selectedColor;
    if (grid[y][x] === color) return;

    const newGrid = grid.map(row => [...row]);
    newGrid[y][x] = color;
    setGrid(newGrid);
  };

  const handleMouseDown = (x: number, y: number) => {
    pushHistory();
    setIsDrawing(true);
    setPixel(x, y);
  };

  const handleMouseEnter = (x: number, y: number) => {
    if (isDrawing && activeTool !== 'bucket' && activeTool !== 'picker') {
      setPixel(x, y);
    }
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const handleClear = () => {
    pushHistory();
    setGrid(Array(16).fill(null).map(() => Array(16).fill('transparent')));
  };

  const handleSaveTile = () => {
    const tileDef: TileDefinition = {
      id: initialTile?.id || `custom-tile-${Date.now()}`,
      name: name.trim() || 'Özel Blok',
      category,
      layer,
      isSolid,
      isHazard,
      damage: isHazard ? Number(damage) : undefined,
      isTrigger,
      triggerType: isTrigger ? triggerType : undefined,
      dialogue: isTrigger && triggerType === 'npc' ? dialogue : undefined,
      pixelMatrix: grid
    };
    onSave(tileDef);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto"
      onMouseUp={handleMouseUp}
    >
      <div
        id="sprite-editor-modal"
        className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[95vh] flex flex-col shadow-2xl overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Piksel Blok & Sprite Tasarımcısı</h2>
              <p className="text-xs text-slate-400">16x16 piksel formatında kendi RPG bloğunu çiz ve hitbox özelliklerini ayarla</p>
            </div>
          </div>
          <button
            id="close-sprite-drawer"
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 p-6 overflow-y-auto">
          {/* Left / Center: Pixel Canvas & Tools */}
          <div className="md:col-span-7 flex flex-col items-center gap-4">
            {/* Tool Bar */}
            <div className="flex items-center gap-2 p-1.5 bg-slate-800/80 border border-slate-700 rounded-xl w-full justify-center">
              <button
                id="tool-pencil"
                onClick={() => setActiveTool('pencil')}
                className={`p-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all ${
                  activeTool === 'pencil' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:bg-slate-700'
                }`}
                title="Kalem"
              >
                <Paintbrush className="w-4 h-4" /> Kalem
              </button>
              <button
                id="tool-eraser"
                onClick={() => setActiveTool('eraser')}
                className={`p-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all ${
                  activeTool === 'eraser' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:bg-slate-700'
                }`}
                title="Silgi"
              >
                <Eraser className="w-4 h-4" /> Silgi
              </button>
              <button
                id="tool-bucket"
                onClick={() => setActiveTool('bucket')}
                className={`p-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all ${
                  activeTool === 'bucket' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:bg-slate-700'
                }`}
                title="Boya Kovası"
              >
                <PaintBucket className="w-4 h-4" /> Kova
              </button>
              <button
                id="tool-picker"
                onClick={() => setActiveTool('picker')}
                className={`p-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all ${
                  activeTool === 'picker' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:bg-slate-700'
                }`}
                title="Renk Seçici"
              >
                <Pipette className="w-4 h-4" /> Damlalık
              </button>
              <div className="w-px h-6 bg-slate-700 mx-1" />
              <button
                id="tool-undo"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="p-2.5 rounded-lg text-slate-300 hover:bg-slate-700 disabled:opacity-40 transition-colors"
                title="Geri Al"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                id="tool-clear"
                onClick={handleClear}
                className="p-2.5 rounded-lg text-rose-400 hover:bg-rose-500/20 transition-colors"
                title="Temizle"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* 16x16 Pixel Art Grid */}
            <div className="relative p-3 bg-slate-950 border-2 border-slate-700 rounded-xl shadow-inner select-none">
              <div
                className="grid grid-cols-16 gap-[1px] bg-slate-800 p-[1px] border border-slate-700"
                style={{ width: '320px', height: '320px' }}
              >
                {grid.map((row, y) =>
                  row.map((color, x) => (
                    <div
                      key={`${x}-${y}`}
                      onMouseDown={() => handleMouseDown(x, y)}
                      onMouseEnter={() => handleMouseEnter(x, y)}
                      className="cursor-crosshair transition-none relative"
                      style={{
                        backgroundColor: color === 'transparent' ? '#1e293b' : color,
                        backgroundImage:
                          color === 'transparent'
                            ? 'radial-gradient(#334155 1px, transparent 1px)'
                            : undefined,
                        backgroundSize: '4px 4px'
                      }}
                    />
                  ))
                )}
              </div>

              {/* Live Hitbox Overlay Preview on Canvas */}
              {isHazard && (
                <div className="absolute inset-3 border-2 border-red-500 bg-red-500/15 pointer-events-none flex items-center justify-center">
                  <span className="bg-red-950/80 text-red-300 text-[10px] px-1 rounded font-mono">HITBOX: HASAR ({damage})</span>
                </div>
              )}
              {!isHazard && isSolid && (
                <div className="absolute inset-3 border-2 border-emerald-500 bg-emerald-500/10 pointer-events-none flex items-center justify-center">
                  <span className="bg-emerald-950/80 text-emerald-300 text-[10px] px-1 rounded font-mono">HITBOX: KATI ENGEL</span>
                </div>
              )}
              {!isHazard && !isSolid && isTrigger && (
                <div className="absolute inset-3 border-2 border-amber-400 bg-amber-400/15 pointer-events-none flex items-center justify-center">
                  <span className="bg-amber-950/80 text-amber-300 text-[10px] px-1 rounded font-mono">HITBOX: TETİKLEYİCİ ({triggerType})</span>
                </div>
              )}
            </div>

            {/* Color Palette */}
            <div className="w-full flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Renk Paleti</span>
                <div className="flex items-center gap-2">
                  <span>Seçili Renk:</span>
                  <div
                    className="w-5 h-5 rounded border border-slate-500"
                    style={{ backgroundColor: selectedColor === 'transparent' ? '#1e293b' : selectedColor }}
                  />
                  <input
                    type="color"
                    value={selectedColor === 'transparent' ? '#000000' : selectedColor}
                    onChange={e => setSelectedColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                    title="Özel Renk Seç"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2 bg-slate-950/60 border border-slate-800 rounded-xl">
                {PALETTE_PRESETS.map((col, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedColor(col);
                      if (activeTool === 'eraser' && col !== 'transparent') setActiveTool('pencil');
                    }}
                    className={`w-6 h-6 rounded-md border transition-transform hover:scale-110 ${
                      selectedColor === col ? 'border-white scale-110 shadow-md ring-2 ring-indigo-500' : 'border-slate-700'
                    }`}
                    style={{
                      backgroundColor: col === 'transparent' ? '#1e293b' : col,
                      backgroundImage: col === 'transparent' ? 'linear-gradient(45deg, #475569 25%, transparent 25%), linear-gradient(-45deg, #475569 25%, transparent 25%)' : undefined,
                      backgroundSize: '6px 6px'
                    }}
                    title={col}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right: Block Properties & Hitbox Logic */}
          <div className="md:col-span-5 flex flex-col gap-4 border-t md:border-t-0 md:border-l border-slate-800 md:pl-6">
            <h3 className="text-sm font-bold text-slate-300 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" /> Blok ve Hitbox Ayarları
            </h3>

            {/* Block Name */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Blok Adı</label>
              <input
                id="block-name-input"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-hidden focus:border-indigo-500"
                placeholder="Örn: Lav Tuzağı, Sihirli Kapı"
              />
            </div>

            {/* Category & Layer */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Kategori</label>
                <select
                  id="block-category-select"
                  value={category}
                  onChange={e => setCategory(e.target.value as TileCategory)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-hidden focus:border-indigo-500"
                >
                  <option value="ground">Zemin (Ground)</option>
                  <option value="wall">Duvar / Engel</option>
                  <option value="item">Eşya / Ödül</option>
                  <option value="hazard">Tuzak / Düşman</option>
                  <option value="npc">Karakter / NPC</option>
                  <option value="custom">Özel</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Harita Katmanı</label>
                <select
                  id="block-layer-select"
                  value={layer}
                  onChange={e => setLayer(e.target.value as LayerType)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-hidden focus:border-indigo-500"
                >
                  <option value="ground">Alt Zemin (Ground)</option>
                  <option value="solid">Katı / Nesne (Solid)</option>
                  <option value="decor">Ön Plan / Süs (Decor)</option>
                </select>
              </div>
            </div>

            {/* Collision / Hitbox Checkboxes */}
            <div className="space-y-3 bg-slate-950/50 p-4 border border-slate-800 rounded-xl">
              {/* Solid Hitbox */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  id="checkbox-is-solid"
                  type="checkbox"
                  checked={isSolid}
                  onChange={e => setIsSolid(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-700 text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> Katı Hitbox (Geçilemez)
                  </span>
                  <p className="text-[11px] text-slate-400">Karakter bu bloğun içinden geçemez, duvara çarpar gibi durur.</p>
                </div>
              </label>

              {/* Hazard / Damage Hitbox */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  id="checkbox-is-hazard"
                  type="checkbox"
                  checked={isHazard}
                  onChange={e => setIsHazard(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-700 text-rose-600 focus:ring-rose-500"
                />
                <div>
                  <span className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" /> Tehlikeli Hitbox (Can Azaltır)
                  </span>
                  <p className="text-[11px] text-slate-400">Oyuncu bastığında veya çarptığında can kaybeder.</p>
                </div>
              </label>

              {isHazard && (
                <div className="pl-7">
                  <label className="block text-[11px] text-rose-300 mb-1">Hasar Miktarı (HP)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={damage}
                    onChange={e => setDamage(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-24 px-2.5 py-1 bg-slate-900 border border-rose-800 rounded text-xs text-white"
                  />
                </div>
              )}

              {/* Trigger / Interactive */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  id="checkbox-is-trigger"
                  type="checkbox"
                  checked={isTrigger}
                  onChange={e => setIsTrigger(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-700 text-amber-500 focus:ring-amber-400"
                />
                <div>
                  <span className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5" /> İnteraktif / Tetikleyici
                  </span>
                  <p className="text-[11px] text-slate-400">Altın toplama, kapı açma, sandık veya NPC konuşması.</p>
                </div>
              </label>

              {isTrigger && (
                <div className="pl-7 space-y-2">
                  <div>
                    <label className="block text-[11px] text-amber-300 mb-1">Tetikleyici Türü</label>
                    <select
                      value={triggerType}
                      onChange={e => setTriggerType(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-amber-800/80 rounded text-xs text-white"
                    >
                      <option value="coin">Altın (Toplanabilir +10 Altın)</option>
                      <option value="key">Anahtar (Toplanabilir Anahtar)</option>
                      <option value="door">Kilitli Kapı (Anahtar İster)</option>
                      <option value="chest">Hazine Sandığı (+50 Altın)</option>
                      <option value="potion">Can İksiri (+30 Can Yeniler)</option>
                      <option value="portal">Bitiş Portalı (Oyunu Kazandırır)</option>
                      <option value="npc">NPC Karakter (Diyalog Metni Gösterir)</option>
                    </select>
                  </div>

                  {triggerType === 'npc' && (
                    <div>
                      <label className="block text-[11px] text-indigo-300 mb-1 flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> Konuşma Metni
                      </label>
                      <textarea
                        rows={2}
                        value={dialogue}
                        onChange={e => setDialogue(e.target.value)}
                        placeholder="NPC oyuncuya ne desin?"
                        className="w-full p-2 bg-slate-900 border border-indigo-800 rounded text-xs text-white resize-none"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Save Button */}
            <div className="mt-auto pt-4">
              <button
                id="save-sprite-btn"
                onClick={handleSaveTile}
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Sprite'ı Kaydet ve Palete Ekle
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
