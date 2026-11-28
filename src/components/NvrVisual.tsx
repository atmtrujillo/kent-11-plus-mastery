import React, { useId } from 'react';
import { NvrGlyph, NvrPromptVisual } from '../types/domain';

interface GlyphProps {
  glyph: NvrGlyph;
  size?: number;
  className?: string;
}

export const NvrGlyphSvg: React.FC<GlyphProps> = ({ glyph, size = 84, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const stripeId = `stripe-${uid}`;
  const dotId = `dot-${uid}`;
  const halfId = `half-${uid}`;

  const getFillAttr = (): string => {
    switch (glyph.fill) {
      case 'solid':
        return glyph.color;
      case 'outline':
        return '#ffffff';
      case 'striped':
        return `url(#${stripeId})`;
      case 'dotted':
        return `url(#${dotId})`;
      case 'half':
        return `url(#${halfId})`;
    }
  };

  const renderShapePath = () => {
    const common = {
      fill: getFillAttr(),
      stroke: glyph.color,
      strokeWidth: 4.5,
      strokeLinejoin: 'round' as const,
      strokeLinecap: 'round' as const,
    };

    switch (glyph.shape) {
      case 'circle':
        return <circle cx="50" cy="50" r="28" {...common} />;
      case 'square':
        return <rect x="23" y="23" width="54" height="54" rx="4" {...common} />;
      case 'triangle':
        return <polygon points="50,18 82,76 18,76" {...common} />;
      case 'pentagon':
        return <polygon points="50,17 81,39 69,77 31,77 19,39" {...common} />;
      case 'hexagon':
        return <polygon points="50,17 78,33 78,67 50,83 22,67 22,33" {...common} />;
      case 'diamond':
        return <polygon points="50,15 78,50 50,85 22,50" {...common} />;
      case 'star':
        return (
          <polygon
            points="50,15 60,37 84,40 66,56 71,80 50,68 29,80 34,56 16,40 40,37"
            {...common}
          />
        );
      case 'arrow':
        return (
          <polygon
            points="50,15 78,46 62,46 62,83 38,83 38,46 22,46"
            {...common}
          />
        );
      case 'L_shape':
        return (
          <polygon
            points="28,18 47,18 47,63 76,63 76,82 28,82"
            {...common}
          />
        );
      case 'cross':
        return (
          <polygon
            points="40,18 60,18 60,40 82,40 82,60 60,60 60,82 40,82 40,60 18,60 18,40 40,40"
            {...common}
          />
        );
    }
  };

  const sx = glyph.flipX ? -1 : 1;
  const sy = glyph.flipY ? -1 : 1;
  const scale = glyph.scale ?? 1;
  const transform = `translate(50 50) scale(${sx * scale} ${sy * scale}) rotate(${glyph.rotation}) translate(-50 -50)`;

  const cornerPos = {
    tl: { cx: 14, cy: 14 },
    tr: { cx: 86, cy: 14 },
    bl: { cx: 14, cy: 86 },
    br: { cx: 86, cy: 86 },
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`select-none ${className}`}
      role="img"
      aria-label={`${glyph.fill} ${glyph.shape} rotated ${glyph.rotation} degrees`}
    >
      <defs>
        <pattern
          id={stripeId}
          width="10"
          height="10"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="10" height="10" fill="#ffffff" />
          <line x1="0" y1="0" x2="0" y2="10" stroke={glyph.color} strokeWidth="5" />
        </pattern>
        <pattern id={dotId} width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="#ffffff" />
          <circle cx="6" cy="6" r="2.7" fill={glyph.color} />
        </pattern>
        <linearGradient id={halfId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="50%" stopColor={glyph.color} />
          <stop offset="50%" stopColor="#ffffff" />
        </linearGradient>
      </defs>

      {/* Subtle frame */}
      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="12"
        fill="#f8fafc"
        stroke="#cbd5e1"
        strokeWidth="2"
      />

      {/* Corner marker (outside shape rotation so corner position rule is crystal clear) */}
      {glyph.markerCorner && glyph.markerCorner !== 'none' && (
        <circle
          cx={cornerPos[glyph.markerCorner].cx}
          cy={cornerPos[glyph.markerCorner].cy}
          r="6"
          fill="#f59e0b"
          stroke="#78350f"
          strokeWidth="2"
        />
      )}

      {/* Main transformed shape */}
      <g transform={transform}>{renderShapePath()}</g>

      {/* Optional centre dot */}
      {glyph.innerDot && (
        <circle
          cx="50"
          cy="52"
          r="6.5"
          fill={glyph.fill === 'solid' ? '#ffffff' : glyph.color}
          stroke={glyph.color}
          strokeWidth="2"
        />
      )}
    </svg>
  );
};

interface PromptVisualProps {
  visual: NvrPromptVisual;
}

export const NvrPromptBoard: React.FC<PromptVisualProps> = ({ visual }) => {
  if (visual.kind === 'odd_one_out_prompt') {
    return (
      <div className="rounded-2xl bg-indigo-50/70 border border-indigo-100 px-4 py-3 text-center text-sm font-medium text-indigo-800">
        {visual.caption ?? 'Inspect all five shapes below and tap the odd one out.'}
      </div>
    );
  }

  if (visual.kind === 'transform_pair' && visual.cells[0]) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center gap-4">
          <NvrGlyphSvg glyph={visual.cells[0]} size={104} />
          <div className="flex flex-col items-center text-indigo-600">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200">
              {visual.caption ?? 'Transform'}
            </span>
            <span className="text-2xl font-bold mt-1">→</span>
          </div>
          <div className="w-[104px] h-[104px] rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/50 flex items-center justify-center text-3xl font-extrabold text-indigo-500">
            ?
          </div>
        </div>
      </div>
    );
  }

  if (visual.kind === 'sequence') {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-3 sm:p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {visual.cells.map((cell, idx) => (
            <React.Fragment key={idx}>
              {cell ? (
                <div className="flex flex-col items-center gap-1">
                  <NvrGlyphSvg glyph={cell} size={76} className="sm:w-[86px] sm:h-[86px]" />
                  <span className="text-[11px] font-semibold text-slate-400">{idx + 1}</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <div className="w-[76px] h-[76px] sm:w-[86px] sm:h-[86px] rounded-xl border-2 border-dashed border-indigo-400 bg-indigo-50/70 flex items-center justify-center text-2xl font-extrabold text-indigo-600">
                    ?
                  </div>
                  <span className="text-[11px] font-bold text-indigo-500">Next</span>
                </div>
              )}
              {idx < visual.cells.length - 1 && (
                <span className="text-slate-300 font-bold text-lg hidden sm:inline">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  const cols = visual.kind === 'matrix_3x3' ? 3 : 2;
  const cellSize = cols === 3 ? 74 : 92;

  return (
    <div className="flex justify-center rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
      <div
        className="grid gap-2.5 p-2.5 rounded-2xl bg-slate-100/80 border border-slate-200"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {visual.cells.map((cell, idx) =>
          cell ? (
            <NvrGlyphSvg key={idx} glyph={cell} size={cellSize} />
          ) : (
            <div
              key={idx}
              style={{ width: cellSize, height: cellSize }}
              className="rounded-xl border-2 border-dashed border-indigo-400 bg-indigo-50 flex items-center justify-center text-2xl font-extrabold text-indigo-600"
            >
              ?
            </div>
          )
        )}
      </div>
    </div>
  );
};
