/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  MapData,
  TileDefinition,
  LayerType,
  EditorTool,
} from './types';
import { DEFAULT_TILES, STARTER_PRESET_MAP } from './data/defaultTiles';
import { HeaderControls } from './components/HeaderControls';
import { GridEditorCanvas } from './components/GridEditorCanvas';
import { TileSelectorBar } from './components/TileSelectorBar';
import { PixelSpriteDrawer } from './components/PixelSpriteDrawer';
import { GamePlaytester } from './components/GamePlaytester';

const STORAGE_KEY = 'rpg_level_editor_map_v1';
const CUSTOM_TILES_KEY = 'rpg_level_editor_custom_tiles_v1';

export default function App() {
  // Custom tiles state
  const [customTiles, setCustomTiles] = useState<TileDefinition[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_TILES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Combine default and custom tiles
  const allTiles = useMemo(() => {
    return [...DEFAULT_TILES, ...customTiles];
  }, [customTiles]);

  // Fast map lookup
  const tileMap = useMemo(() => {
    const map: Record<string, TileDefinition> = {};
    allTiles.forEach(t => {
      map[t.id] = t;
    });
    return map;
  }, [allTiles]);

  // Main Map Data
  const [mapData, setMapData] = useState<MapData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // If parsed is old top-down or small width, use the new starter map
        if (parsed.width >= 40 && parsed.id?.includes('warrior')) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    return STARTER_PRESET_MAP;
  });

  // Editor States
  const [selectedTile, setSelectedTile] = useState<TileDefinition | null>(DEFAULT_TILES[0]);
  const [activeTool, setActiveTool] = useState<EditorTool>('brush');
  const [activeLayer, setActiveLayer] = useState<LayerType>('ground');
  const [showHitbox, setShowHitbox] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [isPlayMode, setIsPlayMode] = useState<boolean>(false);

  // Pixel Sprite Drawer Modal
  const [isSpriteDrawerOpen, setIsSpriteDrawerOpen] = useState(false);
  const [tileToEdit, setTileToEdit] = useState<TileDefinition | null>(null);

  // Undo/Redo History Stack
  const [history, setHistory] = useState<MapData[]>([]);
  const [redoStack, setRedoStack] = useState<MapData[]>([]);

  // Toast notifications
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast(current => (current?.id === id ? null : current));
    }, 2500);
  };

  // Save to LocalStorage on map or custom tiles change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mapData));
    } catch {
      // Ignore
    }
  }, [mapData]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TILES_KEY, JSON.stringify(customTiles));
    } catch {
      // Ignore
    }
  }, [customTiles]);

  // Record History for Undo
  const pushHistoryState = useCallback((currentMap: MapData) => {
    setHistory(prev => [...prev.slice(-20), JSON.parse(JSON.stringify(currentMap))]);
    setRedoStack([]);
  }, []);

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setRedoStack(prev => [...prev, JSON.parse(JSON.stringify(mapData))]);
    setMapData(previous);
    setHistory(prev => prev.slice(0, prev.length - 1));
    showToast('Değişiklik geri alındı', 'info');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory(prev => [...prev, JSON.parse(JSON.stringify(mapData))]);
    setMapData(next);
    setRedoStack(prev => prev.slice(0, prev.length - 1));
    showToast('Değişiklik ileri alındı', 'info');
  };

  // Update single tile on a layer
  const handleUpdateLayer = (layer: LayerType, coordKey: string, tileId: string | null) => {
    pushHistoryState(mapData);
    setMapData(prev => {
      const nextLayer = { ...prev.layers[layer] };
      if (tileId) {
        nextLayer[coordKey] = tileId;
      } else {
        delete nextLayer[coordKey];
      }
      return {
        ...prev,
        layers: {
          ...prev.layers,
          [layer]: nextLayer,
        },
      };
    });
  };

  // Bulk update (for bucket fill)
  const handleBulkUpdateLayer = (layer: LayerType, updates: Record<string, string | null>) => {
    pushHistoryState(mapData);
    setMapData(prev => {
      const nextLayer = { ...prev.layers[layer] };
      Object.entries(updates).forEach(([coordKey, tileId]) => {
        if (tileId) {
          nextLayer[coordKey] = tileId;
        } else {
          delete nextLayer[coordKey];
        }
      });
      return {
        ...prev,
        layers: {
          ...prev.layers,
          [layer]: nextLayer,
        },
      };
    });
  };

  // Set Player Spawn Point
  const handleSetSpawnPoint = (spawn: { x: number; y: number }) => {
    pushHistoryState(mapData);
    setMapData(prev => ({ ...prev, spawnPoint: spawn }));
    showToast(`Başlangıç noktası ayarlandı: X:${spawn.x}, Y:${spawn.y}`);
    setActiveTool('brush');
  };

  // Save new or updated sprite from drawer
  const handleSaveCustomTile = (tile: TileDefinition) => {
    setCustomTiles(prev => {
      const existingIdx = prev.findIndex(t => t.id === tile.id);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = tile;
        return next;
      }
      return [...prev, tile];
    });
    setSelectedTile(tile);
    showToast(`"${tile.name}" bloğu palete eklendi!`);
  };

  // Open Sprite Drawer
  const handleOpenSpriteDrawer = (tile?: TileDefinition | null) => {
    setTileToEdit(tile || null);
    setIsSpriteDrawerOpen(true);
  };

  // Load Preset
  const handleLoadPreset = (type: 'starter' | 'empty' | 'dungeon') => {
    pushHistoryState(mapData);
    if (type === 'starter') {
      setMapData(STARTER_PRESET_MAP);
      showToast('Bölüm 1: Savaşçının Yolu (80 Kare Genişlik) yüklendi');
    } else if (type === 'empty') {
      const solid: Record<string, string> = {};
      for (let x = 0; x < 80; x++) {
        solid[`${x},13`] = 'tile-grass-top';
        solid[`${x},14`] = 'tile-dirt-fill';
        solid[`${x},15`] = 'tile-dirt-fill';
      }
      solid['78,12'] = 'tile-portal';
      setMapData({
        id: `map-${Date.now()}`,
        name: 'Yeni Geniş Platform Haritası',
        width: 80,
        height: 16,
        tileSize: 36,
        spawnPoint: { x: 3, y: 12 },
        customTiles: [],
        layers: {
          ground: {},
          solid,
          decor: { '3,12': 'tile-spawn' },
        },
      });
      showToast('80 Karelik Temiz Platform Haritası oluşturuldu');
    } else if (type === 'dungeon') {
      // Lava & dungeon preset (80 tiles)
      const dungeonSolid: Record<string, string> = {};
      for (let x = 0; x < 80; x++) {
        if (x < 15 || (x > 25 && x < 45) || x > 60) {
          dungeonSolid[`${x},13`] = 'tile-dungeon-slate';
          dungeonSolid[`${x},14`] = 'tile-dungeon-slate';
          dungeonSolid[`${x},15`] = 'tile-dungeon-slate';
        } else {
          dungeonSolid[`${x},15`] = 'tile-lava';
        }
      }
      dungeonSolid['14,13'] = 'tile-spring-pad';
      dungeonSolid['20,10'] = 'tile-stone-platform';
      dungeonSolid['21,10'] = 'tile-stone-platform';
      dungeonSolid['21,9'] = 'tile-gem';
      dungeonSolid['26,12'] = 'tile-checkpoint';
      dungeonSolid['32,12'] = 'tile-skeleton-enemy';
      dungeonSolid['44,13'] = 'tile-spring-pad';
      dungeonSolid['52,9'] = 'tile-stone-platform';
      dungeonSolid['53,9'] = 'tile-stone-platform';
      dungeonSolid['53,8'] = 'tile-potion';
      dungeonSolid['62,12'] = 'tile-checkpoint';
      dungeonSolid['68,12'] = 'tile-wood-box';
      dungeonSolid['69,12'] = 'tile-wood-box';
      dungeonSolid['72,12'] = 'tile-skeleton-enemy';
      dungeonSolid['77,12'] = 'tile-portal';

      setMapData({
        id: `dungeon-${Date.now()}`,
        name: 'Karanlık Lav Zindanı (Bölüm 2)',
        width: 80,
        height: 16,
        tileSize: 36,
        spawnPoint: { x: 3, y: 12 },
        customTiles: [],
        layers: {
          ground: {},
          solid: dungeonSolid,
          decor: { '3,12': 'tile-spawn' },
        },
      });
      showToast('80 Karelik Lav & Zindan Bölümü yüklendi');
    }
  };

  // Map Settings Update
  const handleUpdateMapSettings = (name: string, width: number, height: number) => {
    pushHistoryState(mapData);
    setMapData(prev => ({
      ...prev,
      name,
      width,
      height,
    }));
    showToast('Harita ayarları güncellendi');
  };

  // Export JSON
  const handleExportJson = () => {
    const fullExport = {
      ...mapData,
      customTiles,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(fullExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mapData.name.toLowerCase().replace(/\s+/g, '_')}_level.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Harita dosyası başarıyla indirildi!');
  };

  // Import JSON
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (imported.layers && imported.width && imported.height) {
          pushHistoryState(mapData);
          setMapData(imported);
          if (imported.customTiles && Array.isArray(imported.customTiles)) {
            setCustomTiles(imported.customTiles);
          }
          showToast('Harita başarıyla yüklendi!');
        } else {
          showToast('Geçersiz harita dosyası formatı', 'info');
        }
      } catch {
        showToast('JSON okunurken hata oluştu', 'info');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col w-screen h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      {/* Top Header & Toolbar Controls */}
      <HeaderControls
        mapData={mapData}
        activeTool={activeTool}
        activeLayer={activeLayer}
        showHitbox={showHitbox}
        showGrid={showGrid}
        isPlayMode={isPlayMode}
        canUndo={history.length > 0}
        canRedo={redoStack.length > 0}
        onSelectTool={setActiveTool}
        onSelectLayer={setActiveLayer}
        onToggleHitbox={() => setShowHitbox(h => !h)}
        onToggleGrid={() => setShowGrid(g => !g)}
        onTogglePlayMode={() => setIsPlayMode(p => !p)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClearMap={() => handleLoadPreset('empty')}
        onLoadPreset={handleLoadPreset}
        onUpdateMapSettings={handleUpdateMapSettings}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />

      {/* Main View Area: Editor Canvas OR Live RPG Playtester */}
      <main className="flex-1 relative overflow-hidden flex">
        {isPlayMode ? (
          <GamePlaytester
            mapData={mapData}
            tileMap={tileMap}
            onExitPlay={() => setIsPlayMode(false)}
          />
        ) : (
          <GridEditorCanvas
            mapData={mapData}
            tileMap={tileMap}
            selectedTile={selectedTile}
            activeTool={activeTool}
            activeLayer={activeLayer}
            showHitbox={showHitbox}
            showGrid={showGrid}
            onUpdateLayer={handleUpdateLayer}
            onBulkUpdateLayer={handleBulkUpdateLayer}
            onSetSpawnPoint={handleSetSpawnPoint}
            onPickTile={tile => {
              setSelectedTile(tile);
              setActiveTool('brush');
              showToast(`Blok seçildi: ${tile.name}`);
            }}
          />
        )}
      </main>

      {/* Bottom Geometry Dash Style Tile Bar (Hidden during Playtest) */}
      {!isPlayMode && (
        <TileSelectorBar
          tiles={allTiles}
          selectedTile={selectedTile}
          onSelectTile={tile => {
            setSelectedTile(tile);
            if (activeTool === 'eraser' || activeTool === 'picker' || activeTool === 'spawn') {
              setActiveTool('brush');
            }
          }}
          onOpenSpriteDrawer={handleOpenSpriteDrawer}
          showHitbox={showHitbox}
          onToggleHitbox={() => setShowHitbox(h => !h)}
        />
      )}

      {/* Pixel Sprite Drawer & Hitbox Modal */}
      <PixelSpriteDrawer
        isOpen={isSpriteDrawerOpen}
        onClose={() => setIsSpriteDrawerOpen(false)}
        onSave={handleSaveCustomTile}
        initialTile={tileToEdit}
      />

      {/* Toast Notification Alert */}
      {toast && (
        <div className="fixed bottom-24 right-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="bg-slate-900 border border-indigo-500/50 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
