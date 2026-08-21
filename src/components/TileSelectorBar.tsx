import React, { useState } from 'react';
import { TileDefinition, TileCategory } from '../types';
import { TileRenderer } from './TileRenderer';
import {
  Layers,
  Sparkles,
  Plus,
  Edit2,
  TreePine,
  BrickWall,
  KeyRound,
  Skull,
  User,
  Palette
} from 'lucide-react';

interface TileSelectorBarProps {
  tiles: TileDefinition[];
  selectedTile: TileDefinition | null;
  onSelectTile: (tile: TileDefinition) => void;
  onOpenSpriteDrawer: (tileToEdit?: TileDefinition | null) => void;
  showHitbox: boolean;
  onToggleHitbox: () => void;
}

const CATEGORIES: { id: TileCategory | 'all'; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'Tümü', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'ground', label: 'Zemin', icon: <TreePine className="w-3.5 h-3.5" /> },
  { id: 'wall', label: 'Duvar/Engel', icon: <BrickWall className="w-3.5 h-3.5" /> },
  { id: 'item', label: 'Eşyalar', icon: <KeyRound className="w-3.5 h-3.5" /> },
  { id: 'hazard', label: 'Tuzak/Düşman', icon: <Skull className="w-3.5 h-3.5" /> },
  { id: 'npc', label: 'Karakter/Bitiş', icon: <User className="w-3.5 h-3.5" /> },
  { id: 'custom', label: 'Çizimlerim', icon: <Palette className="w-3.5 h-3.5 text-indigo-400" /> },
];

export const TileSelectorBar: React.FC<TileSelectorBarProps> = ({
  tiles,
  selectedTile,
  onSelectTile,
  onOpenSpriteDrawer,
  showHitbox,
  onToggleHitbox,
}) => {
  const [activeCategory, setActiveCategory] = useState<TileCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTiles = tiles.filter(t => {
    const matchesCat = activeCategory === 'all' ? true : t.category === activeCategory;
    const matchesSearch = searchQuery.trim() === '' || t.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div
      id="geometry-dash-dock"
      className="bg-slate-900/95 border-t border-slate-700/80 backdrop-blur-md flex flex-col shadow-2xl z-30 select-none"
    >
      {/* Category Tabs & Quick Action Ribbon */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-950/60 overflow-x-auto gap-2">
        {/* Category Tabs (Geometry Dash Style) */}
        <div className="flex items-center gap-1">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap ${
                activeCategory === cat.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Right side shortcuts */}
        <div className="flex items-center gap-2">
          {/* Hitbox switch */}
          <button
            id="toggle-hitbox-btn"
            onClick={onToggleHitbox}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-all ${
              showHitbox
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Hitbox Çarpışma Kutularını Göster / Gizle"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                showHitbox ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
            Hitbox {showHitbox ? 'AÇIK' : 'KAPALI'}
          </button>

          {/* New Sprite Button */}
          <button
            id="create-new-sprite-btn"
            onClick={() => onOpenSpriteDrawer(null)}
            className="px-3 py-1 rounded-lg text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white flex items-center gap-1.5 shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <Sparkles className="w-3.5 h-3.5" />
            <span>Yeni Blok Çiz</span>
          </button>
        </div>
      </div>

      {/* Tiles Carousel Tray */}
      <div className="px-4 py-3 flex items-center gap-3 overflow-x-auto min-h-[90px] scrollbar-thin scrollbar-thumb-slate-700">
        {filteredTiles.length === 0 ? (
          <div className="text-xs text-slate-500 py-4 px-2">Bu kategoride blok bulunamadı.</div>
        ) : (
          filteredTiles.map(tile => {
            const isSelected = selectedTile?.id === tile.id;
            const isCustom = tile.category === 'custom' || tile.id.startsWith('custom-');

            return (
              <div key={tile.id} className="relative group shrink-0">
                <button
                  id={`tile-btn-${tile.id}`}
                  onClick={() => onSelectTile(tile)}
                  className={`w-14 h-14 p-1.5 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? 'border-indigo-400 bg-indigo-950/60 shadow-lg shadow-indigo-500/30 scale-105 ring-2 ring-indigo-400/50'
                      : 'border-slate-700 bg-slate-800/80 hover:border-slate-500 hover:bg-slate-750'
                  }`}
                  title={`${tile.name} (${tile.isSolid ? 'Katı' : 'Geçilebilir'}, ${
                    tile.isHazard ? 'Tehlike' : 'Güvenli'
                  })`}
                >
                  <TileRenderer tile={tile} size={36} showHitbox={showHitbox} />
                </button>

                {/* Edit Button for custom drawn tiles */}
                {isCustom && (
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      onOpenSpriteDrawer(tile);
                    }}
                    className="absolute -top-1 -right-1 p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-md transition-transform hover:scale-110"
                    title="Bu bloğu düzenle"
                  >
                    <Edit2 className="w-2.5 h-2.5" />
                  </button>
                )}

                {/* Label Tooltip */}
                <div className="text-[10px] text-center text-slate-300 font-medium truncate max-w-[56px] mt-1">
                  {tile.name}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
