import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MapData, TileDefinition, LayerType, EditorTool } from '../types';
import { TileRenderer } from './TileRenderer';
import {
  ZoomIn,
  ZoomOut,
  Grid,
  Maximize2,
  MapPin,
  Layers,
  Eye,
  EyeOff,
  Move,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';

interface GridEditorCanvasProps {
  mapData: MapData;
  tileMap: Record<string, TileDefinition>;
  selectedTile: TileDefinition | null;
  activeTool: EditorTool;
  activeLayer: LayerType;
  showHitbox: boolean;
  showGrid: boolean;
  onUpdateLayer: (layer: LayerType, coordKey: string, tileId: string | null) => void;
  onBulkUpdateLayer: (layer: LayerType, updates: Record<string, string | null>) => void;
  onSetSpawnPoint: (spawn: { x: number; y: number }) => void;
  onPickTile: (tile: TileDefinition) => void;
}

export const GridEditorCanvas: React.FC<GridEditorCanvasProps> = ({
  mapData,
  tileMap,
  selectedTile,
  activeTool,
  activeLayer,
  showHitbox,
  showGrid,
  onUpdateLayer,
  onBulkUpdateLayer,
  onSetSpawnPoint,
  onPickTile,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 30, y: 40 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);

  // Layer visibility toggles
  const [layerVisibility, setLayerVisibility] = useState<Record<LayerType, boolean>>({
    ground: true,
    solid: true,
    decor: true,
  });

  const tileSize = mapData.tileSize;
  const gridWidth = mapData.width * tileSize;
  const gridHeight = mapData.height * tileSize;

  // Center or align to spawn on mount
  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setPan({
        x: 40,
        y: Math.max(20, (rect.height - gridHeight) / 2),
      });
    }
  }, [mapData.width, mapData.height, gridHeight]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.shiftKey) {
      // Horizontal scroll with wheel
      setPan(prev => ({ ...prev, x: prev.x - e.deltaY }));
      return;
    }
    // Zoom
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom(prev => Math.min(2.5, Math.max(0.35, prev * zoomFactor)));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Pan trigger: Pan tool, Middle Click, Right Click, or holding Space / Alt / Shift
    if (activeTool === 'pan' || e.button === 1 || e.button === 2 || e.shiftKey || e.altKey) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    if (e.button === 0) {
      setIsMouseDown(true);
      if (hoverCoord) {
        applyTool(hoverCoord.x, hoverCoord.y);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left - pan.x) / zoom;
    const mouseY = (e.clientY - rect.top - pan.y) / zoom;

    const cellX = Math.floor(mouseX / tileSize);
    const cellY = Math.floor(mouseY / tileSize);

    if (cellX >= 0 && cellX < mapData.width && cellY >= 0 && cellY < mapData.height) {
      setHoverCoord({ x: cellX, y: cellY });
      if (isMouseDown && activeTool !== 'fill' && activeTool !== 'picker' && activeTool !== 'spawn' && activeTool !== 'pan') {
        applyTool(cellX, cellY);
      }
    } else {
      setHoverCoord(null);
    }
  };

  const handleMouseUp = () => {
    setIsMouseDown(false);
    setIsPanning(false);
  };

  const applyTool = (x: number, y: number) => {
    const key = `${x},${y}`;

    if (activeTool === 'spawn') {
      onSetSpawnPoint({ x, y });
      return;
    }

    if (activeTool === 'picker') {
      const tileId =
        mapData.layers.decor[key] ||
        mapData.layers.solid[key] ||
        mapData.layers.ground[key];
      if (tileId && tileMap[tileId]) {
        onPickTile(tileMap[tileId]);
      }
      return;
    }

    if (activeTool === 'eraser') {
      onUpdateLayer(activeLayer, key, null);
      return;
    }

    if (activeTool === 'brush') {
      if (!selectedTile) return;
      onUpdateLayer(activeLayer, key, selectedTile.id);
      return;
    }

    if (activeTool === 'fill') {
      if (!selectedTile) return;
      const targetLayer = mapData.layers[activeLayer];
      const targetTileId = targetLayer[key] || null;
      if (targetTileId === selectedTile.id) return;

      const updates: Record<string, string | null> = {};
      const queue: [number, number][] = [[x, y]];
      const visited = new Set<string>();

      while (queue.length > 0) {
        const [cx, cy] = queue.pop()!;
        const cKey = `${cx},${cy}`;
        if (visited.has(cKey)) continue;
        visited.add(cKey);

        if (cx < 0 || cx >= mapData.width || cy < 0 || cy >= mapData.height) continue;

        const currentTile = targetLayer[cKey] || null;
        if (currentTile !== targetTileId) continue;

        updates[cKey] = selectedTile.id;
        queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }

      onBulkUpdateLayer(activeLayer, updates);
    }
  };

  const toggleLayerVisibility = (layer: LayerType) => {
    setLayerVisibility(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  // Quick pan jump helpers
  const jumpToTileX = (targetTileX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const targetPx = targetTileX * tileSize * zoom;
    setPan(prev => ({
      ...prev,
      x: rect.width / 2 - targetPx,
    }));
  };

  return (
    <div
      ref={containerRef}
      id="grid-canvas-container"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={e => e.preventDefault()}
      onMouseLeave={() => {
        setIsMouseDown(false);
        setIsPanning(false);
        setHoverCoord(null);
      }}
      className={`relative flex-1 w-full h-full bg-slate-950 overflow-hidden select-none ${
        activeTool === 'pan' || isPanning ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
      }`}
      style={{
        backgroundImage: `
          radial-gradient(circle at 1px 1px, #1e293b 1px, transparent 0)
        `,
        backgroundSize: '24px 24px'
      }}
    >
      {/* Top Left: Layers Panel */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-2 pointer-events-auto">
        <div className="bg-slate-900/90 border border-slate-800 backdrop-blur-md p-2 rounded-xl shadow-lg flex flex-col gap-1 text-xs">
          <div className="text-[10px] font-semibold text-slate-400 px-2 py-0.5 uppercase tracking-wider flex items-center gap-1">
            <Layers className="w-3 h-3" /> Katmanlar
          </div>
          {(['decor', 'solid', 'ground'] as LayerType[]).map(l => (
            <div
              key={l}
              className={`flex items-center justify-between px-2 py-1 rounded-lg transition-colors ${
                activeLayer === l ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40' : 'text-slate-300'
              }`}
            >
              <span className="capitalize text-xs">
                {l === 'ground' ? '🌿 Arka Zemin' : l === 'solid' ? '🧱 Katı Platform' : '✨ Süs & Eşya'}
              </span>
              <button
                onClick={() => toggleLayerVisibility(l)}
                className="p-1 hover:text-white text-slate-400 ml-2"
                title={layerVisibility[l] ? 'Katmanı Gizle' : 'Katmanı Göster'}
              >
                {layerVisibility[l] ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Top Right: Zoom & Coordinates HUD */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2 pointer-events-auto">
        {hoverCoord && (
          <div className="bg-slate-900/90 border border-slate-800 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-mono text-indigo-300 shadow-md">
            X: {hoverCoord.x} | Y: {hoverCoord.y} / Max: {mapData.width}
          </div>
        )}

        <div className="bg-slate-900/90 border border-slate-800 backdrop-blur-md p-1 rounded-lg flex items-center gap-1 shadow-md">
          <button
            onClick={() => setZoom(prev => Math.min(2.5, prev * 1.2))}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Yakınlaştır"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-400 px-1">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom(prev => Math.max(0.35, prev * 0.8))}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Uzaklaştır"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setPan({ x: 40, y: 40 });
            }}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Sıfırla"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Horizontal Quick-Scroller / Camera Navigator Bar */}
      <div className="absolute bottom-4 inset-x-4 z-20 flex items-center justify-center pointer-events-none">
        <div className="bg-slate-900/95 border border-slate-800 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-xl flex items-center gap-2 pointer-events-auto text-xs">
          <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1 mr-1">
            <Move className="w-3.5 h-3.5 text-indigo-400" /> Ekranı Kaydır:
          </span>

          <button
            onClick={() => jumpToTileX(0)}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center gap-1 font-semibold transition-colors cursor-pointer"
            title="Haritanın Başına Git"
          >
            <ChevronsLeft className="w-3.5 h-3.5" /> Başa Git
          </button>

          <button
            onClick={() => setPan(p => ({ ...p, x: p.x + 300 }))}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors cursor-pointer"
            title="Sola Kaydır"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={() => jumpToTileX(Math.floor(mapData.width / 2))}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-semibold transition-colors cursor-pointer"
            title="Haritanın Ortasına Git"
          >
            Ortaya Git
          </button>

          <button
            onClick={() => setPan(p => ({ ...p, x: p.x - 300 }))}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors cursor-pointer"
            title="Sağa Kaydır"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => jumpToTileX(mapData.width - 8)}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center gap-1 font-semibold transition-colors cursor-pointer"
            title="Haritanın Sonuna Git"
          >
            Bitişe Git <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid Viewport (Movable World Canvas) */}
      <div
        className="absolute transition-transform duration-75 origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          width: `${gridWidth}px`,
          height: `${gridHeight}px`,
        }}
      >
        {/* Sky gradient inside the platformer canvas */}
        <div
          className="relative w-full h-full shadow-2xl border-4 border-indigo-500/40 rounded-sm overflow-hidden"
          style={{
            width: `${gridWidth}px`,
            height: `${gridHeight}px`,
            background: 'linear-gradient(180deg, #0f172a 0%, #1e1b4b 70%, #2e1065 100%)',
          }}
        >
          {/* 1. Ground Layer */}
          {layerVisibility.ground && (
            <div className="absolute inset-0 pointer-events-none">
              {Object.entries(mapData.layers.ground).map(([coord, tileId]) => {
                const id = String(tileId);
                if (!id || !tileMap[id]) return null;
                const [x, y] = coord.split(',').map(Number);
                return (
                  <div
                    key={`g-${coord}`}
                    className="absolute"
                    style={{
                      left: `${x * tileSize}px`,
                      top: `${y * tileSize}px`,
                    }}
                  >
                    <TileRenderer
                      tile={tileMap[id]}
                      size={tileSize}
                      showHitbox={showHitbox}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* 2. Solid & Platform Layer */}
          {layerVisibility.solid && (
            <div className="absolute inset-0 pointer-events-none">
              {Object.entries(mapData.layers.solid).map(([coord, tileId]) => {
                const id = String(tileId);
                if (!id || !tileMap[id]) return null;
                const [x, y] = coord.split(',').map(Number);
                return (
                  <div
                    key={`s-${coord}`}
                    className="absolute"
                    style={{
                      left: `${x * tileSize}px`,
                      top: `${y * tileSize}px`,
                    }}
                  >
                    <TileRenderer
                      tile={tileMap[id]}
                      size={tileSize}
                      showHitbox={showHitbox}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. Decor & Foreground Layer */}
          {layerVisibility.decor && (
            <div className="absolute inset-0 pointer-events-none">
              {Object.entries(mapData.layers.decor).map(([coord, tileId]) => {
                const id = String(tileId);
                if (!id || !tileMap[id]) return null;
                const [x, y] = coord.split(',').map(Number);
                return (
                  <div
                    key={`d-${coord}`}
                    className="absolute"
                    style={{
                      left: `${x * tileSize}px`,
                      top: `${y * tileSize}px`,
                    }}
                  >
                    <TileRenderer
                      tile={tileMap[id]}
                      size={tileSize}
                      showHitbox={showHitbox}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Spawn Point Marker */}
          <div
            className="absolute z-10 pointer-events-none transition-all"
            style={{
              left: `${mapData.spawnPoint.x * tileSize}px`,
              top: `${mapData.spawnPoint.y * tileSize}px`,
              width: `${tileSize}px`,
              height: `${tileSize}px`,
            }}
          >
            <div className="w-full h-full border-2 border-cyan-400 bg-cyan-400/30 rounded flex items-center justify-center animate-pulse">
              <MapPin className="w-5 h-5 text-cyan-300 drop-shadow-md" />
            </div>
          </div>

          {/* Grid Lines (Geometry Dash Blueprint Style) */}
          {showGrid && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `
                  linear-gradient(to right, rgba(255,255,255,0.09) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(255,255,255,0.09) 1px, transparent 1px)
                `,
                backgroundSize: `${tileSize}px ${tileSize}px`,
              }}
            />
          )}

          {/* Hover Cell Cursor Indicator */}
          {hoverCoord && activeTool !== 'pan' && (
            <div
              className="absolute pointer-events-none border-2 border-indigo-400 bg-indigo-500/20 transition-none z-20"
              style={{
                left: `${hoverCoord.x * tileSize}px`,
                top: `${hoverCoord.y * tileSize}px`,
                width: `${tileSize}px`,
                height: `${tileSize}px`,
              }}
            >
              {selectedTile && activeTool === 'brush' && (
                <div className="opacity-60">
                  <TileRenderer tile={selectedTile} size={tileSize} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
