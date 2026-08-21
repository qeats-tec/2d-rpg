import React, { useMemo } from 'react';
import { TileDefinition } from '../types';

interface TileRendererProps {
  tile?: TileDefinition | null;
  size?: number;
  className?: string;
  showHitbox?: boolean;
}

export const TileRenderer: React.FC<TileRendererProps> = ({
  tile,
  size = 32,
  className = '',
  showHitbox = false,
}) => {
  if (!tile) {
    return <div style={{ width: size, height: size }} className={`bg-transparent ${className}`} />;
  }

  // If pixel matrix exists (16x16)
  const pixelMatrix = tile.pixelMatrix;

  return (
    <div
      className={`relative select-none overflow-hidden ${className}`}
      style={{ width: size, height: size, backgroundColor: pixelMatrix ? 'transparent' : tile.color || '#334155' }}
    >
      {pixelMatrix ? (
        <svg
          viewBox="0 0 16 16"
          width="100%"
          height="100%"
          style={{ imageRendering: 'pixelated', display: 'block' }}
        >
          {pixelMatrix.map((row, y) =>
            row.map((color, x) => {
              if (!color || color === 'transparent') return null;
              return (
                <rect
                  key={`${x}-${y}`}
                  x={x}
                  y={y}
                  width={1}
                  height={1}
                  fill={color}
                />
              );
            })
          )}
        </svg>
      ) : (
        <div
          className="w-full h-full flex items-center justify-center text-xs font-mono font-bold text-white/80"
          style={{ backgroundColor: tile.color }}
        >
          {tile.name.slice(0, 2)}
        </div>
      )}

      {/* Hitbox indicator overlay if enabled */}
      {showHitbox && (
        <div
          className={`absolute inset-0 pointer-events-none border ${
            tile.isHazard
              ? 'border-red-500 bg-red-500/20'
              : tile.isSolid
              ? 'border-emerald-400 bg-emerald-500/20'
              : tile.isTrigger
              ? 'border-amber-400 bg-amber-400/20'
              : 'border-blue-400/30'
          }`}
        />
      )}
    </div>
  );
};
