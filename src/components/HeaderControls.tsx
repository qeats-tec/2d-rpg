import React, { useState } from 'react';
import { MapData, EditorTool, LayerType } from '../types';
import {
  Play,
  Hammer,
  Paintbrush,
  Eraser,
  PaintBucket,
  Pipette,
  MapPin,
  Move,
  Grid,
  Shield,
  Download,
  Upload,
  Settings,
  RotateCcw,
  Sparkles,
  Layers,
  FolderOpen,
  Save
} from 'lucide-react';

interface HeaderControlsProps {
  mapData: MapData;
  activeTool: EditorTool;
  activeLayer: LayerType;
  showHitbox: boolean;
  showGrid: boolean;
  isPlayMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (tool: EditorTool) => void;
  onSelectLayer: (layer: LayerType) => void;
  onToggleHitbox: () => void;
  onToggleGrid: () => void;
  onTogglePlayMode: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearMap: () => void;
  onLoadPreset: (type: 'starter' | 'empty' | 'dungeon') => void;
  onUpdateMapSettings: (name: string, width: number, height: number) => void;
  onExportJson: () => void;
  onImportJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const HeaderControls: React.FC<HeaderControlsProps> = ({
  mapData,
  activeTool,
  activeLayer,
  showHitbox,
  showGrid,
  isPlayMode,
  canUndo,
  canRedo,
  onSelectTool,
  onSelectLayer,
  onToggleHitbox,
  onToggleGrid,
  onTogglePlayMode,
  onUndo,
  onRedo,
  onClearMap,
  onLoadPreset,
  onUpdateMapSettings,
  onExportJson,
  onImportJson,
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempName, setTempName] = useState(mapData.name);
  const [tempWidth, setTempWidth] = useState(mapData.width);
  const [tempHeight, setTempHeight] = useState(mapData.height);
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);

  const handleSaveSettings = () => {
    onUpdateMapSettings(tempName, Math.max(10, Math.min(120, tempWidth)), Math.max(10, Math.min(40, tempHeight)));
    setIsSettingsOpen(false);
  };

  return (
    <header
      id="editor-main-header"
      className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between gap-4 z-40 select-none"
    >
      {/* Left: App Brand & Map Name */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Hammer className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-tight flex items-center gap-1.5">
              2D RPG Maker & Editor
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30">
                Geometry Dash Mode
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 truncate max-w-[180px] sm:max-w-xs">{mapData.name}</p>
          </div>
        </div>

        {/* Quick Map Settings Trigger */}
        <button
          id="map-settings-btn"
          onClick={() => {
            setTempName(mapData.name);
            setTempWidth(mapData.width);
            setTempHeight(mapData.height);
            setIsSettingsOpen(true);
          }}
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          title="Harita Ayarları (Boyut & İsim)"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Center: Tools Toolbar (When in Editor mode) */}
      {!isPlayMode && (
        <div className="flex items-center gap-1 bg-slate-950/80 p-1 border border-slate-800 rounded-xl">
          {/* Tool: Brush */}
          <button
            id="tool-brush-btn"
            onClick={() => onSelectTool('brush')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              activeTool === 'brush'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
            title="Blok Yerleştir (Fırça)"
          >
            <Paintbrush className="w-4 h-4" />
          </button>

          {/* Tool: Eraser */}
          <button
            id="tool-eraser-btn"
            onClick={() => onSelectTool('eraser')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              activeTool === 'eraser'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
            title="Silgi"
          >
            <Eraser className="w-4 h-4" />
          </button>

          {/* Tool: Bucket Fill */}
          <button
            id="tool-fill-btn"
            onClick={() => onSelectTool('fill')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              activeTool === 'fill'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
            title="Alanı Doldur (Kova)"
          >
            <PaintBucket className="w-4 h-4" />
          </button>

          {/* Tool: Eyedropper */}
          <button
            id="tool-picker-btn"
            onClick={() => onSelectTool('picker')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              activeTool === 'picker'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
            title="Haritadan Blok Seç (Damlalık)"
          >
            <Pipette className="w-4 h-4" />
          </button>

          {/* Tool: Spawn Point */}
          <button
            id="tool-spawn-btn"
            onClick={() => onSelectTool('spawn')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              activeTool === 'spawn'
                ? 'bg-cyan-600 text-white shadow-md ring-1 ring-cyan-400'
                : 'text-cyan-400 hover:text-cyan-300 hover:bg-slate-800'
            }`}
            title="Oyuncu Başlangıç Noktasını Belirle"
          >
            <MapPin className="w-4 h-4" />
          </button>

          {/* Tool: Pan / Move Screen */}
          <button
            id="tool-pan-btn"
            onClick={() => onSelectTool('pan')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              activeTool === 'pan'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
            title="Ekranı Kaydır / Taşı (Pan Modu)"
          >
            <Move className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-800 mx-1" />

          {/* Active Layer Picker Dropdown */}
          <div className="flex items-center gap-1 text-xs">
            {(['ground', 'solid', 'decor'] as LayerType[]).map(l => (
              <button
                key={l}
                onClick={() => onSelectLayer(l)}
                className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                  activeLayer === l
                    ? 'bg-slate-700 text-indigo-300 border border-slate-600'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {l === 'ground' ? 'Zemin' : l === 'solid' ? 'Katı' : 'Süs'}
              </button>
            ))}
          </div>

          <div className="w-px h-5 bg-slate-800 mx-1" />

          {/* Grid Toggle */}
          <button
            id="toggle-grid-btn"
            onClick={onToggleGrid}
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              showGrid ? 'text-indigo-400 bg-indigo-950/40' : 'text-slate-500 hover:text-slate-300'
            }`}
            title={showGrid ? 'Izgarayı Gizle' : 'Izgarayı Göster'}
          >
            <Grid className="w-4 h-4" />
          </button>

          {/* Hitbox Toggle */}
          <button
            id="toggle-hitbox-header-btn"
            onClick={onToggleHitbox}
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              showHitbox ? 'text-emerald-400 bg-emerald-950/40' : 'text-slate-500 hover:text-slate-300'
            }`}
            title={showHitbox ? 'Hitboxları Gizle' : 'Hitboxları Göster'}
          >
            <Shield className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Right: Presets, Export/Import & PLAY Button */}
      <div className="flex items-center gap-2">
        {/* Presets Menu */}
        <div className="relative">
          <button
            onClick={() => setIsPresetsOpen(p => !p)}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Şablonlar</span>
          </button>

          {isPresetsOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1 z-50">
              <button
                onClick={() => {
                  onLoadPreset('starter');
                  setIsPresetsOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-indigo-600 hover:text-white transition-colors"
              >
                🌲 Bölüm 1: Savaşçının Yolu (80 Kare)
              </button>
              <button
                onClick={() => {
                  onLoadPreset('dungeon');
                  setIsPresetsOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-indigo-600 hover:text-white transition-colors"
              >
                🔥 Bölüm 2: Lav & Zindan (80 Kare)
              </button>
              <button
                onClick={() => {
                  onLoadPreset('empty');
                  setIsPresetsOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-indigo-600 hover:text-white transition-colors"
              >
                ⬜ Yeni Boş Platform Haritası (80 Kare)
              </button>
            </div>
          )}
        </div>

        {/* JSON Export / Import */}
        <button
          onClick={onExportJson}
          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
          title="Haritayı JSON Olarak İndir (Kaydet)"
        >
          <Download className="w-4 h-4" />
        </button>

        <label
          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer transition-colors"
          title="JSON Haritası Yükle"
        >
          <Upload className="w-4 h-4" />
          <input type="file" accept=".json" onChange={onImportJson} className="hidden" />
        </label>

        {/* Playtest / Edit Mode Switch Button (Geometry Dash Green Play button) */}
        <button
          id="toggle-play-mode-btn"
          onClick={onTogglePlayMode}
          className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
            isPlayMode
              ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/30 ring-2 ring-amber-400/50'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/40 ring-2 ring-emerald-400/50 hover:scale-105'
          }`}
        >
          {isPlayMode ? (
            <>
              <Hammer className="w-4 h-4 animate-bounce" />
              <span>DÜZENLE</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white" />
              <span>OYNA / TEST ET</span>
            </>
          )}
        </button>
      </div>

      {/* Map Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-indigo-400" /> Harita Boyutu ve Ayarları
            </h3>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Harita İsmi</label>
                <input
                  type="text"
                  value={tempName}
                  onChange={e => setTempName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-hidden focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Genişlik (10-200 Kare)</label>
                  <input
                    type="number"
                    min="10"
                    max="200"
                    value={tempWidth}
                    onChange={e => setTempWidth(parseInt(e.target.value) || 80)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Yükseklik (10-60 Kare)</label>
                  <input
                    type="number"
                    min="10"
                    max="60"
                    value={tempHeight}
                    onChange={e => setTempHeight(parseInt(e.target.value) || 16)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
              >
                İptal
              </button>
              <button
                onClick={handleSaveSettings}
                className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-indigo-600/30"
              >
                Uygula
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
