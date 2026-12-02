import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  bgColor?: string;
  fgColor?: string;
}

/**
 * Deterministic 21x21 QR-style verification matrix SVG with standard finder patterns
 * and data modules seeded from the certificate verification string.
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 96,
  bgColor = '#FFFFFF',
  fgColor = '#0F172A',
}) => {
  const grid = 21;
  const cells: boolean[][] = Array.from({ length: grid }, () => Array(grid).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        cells[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, grid - 7);
  drawFinder(grid - 7, 0);

  // Timing patterns
  for (let i = 8; i < grid - 8; i++) {
    cells[6][i] = i % 2 === 0;
    cells[i][6] = i % 2 === 0;
  }

  // Seeded hash for deterministic data modules
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isReserved = (r: number, c: number) =>
    (r < 8 && c < 8) ||
    (r < 8 && c >= grid - 8) ||
    (r >= grid - 8 && c < 8) ||
    r === 6 ||
    c === 6;

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      if (isReserved(r, c)) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      cells[r][c] = (hash >>> 0) % 2 === 0;
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid + 2} ${grid + 2}`}
      role="img"
      aria-label={`QR Code for ${value}`}
      style={{ borderRadius: '8px', background: bgColor, display: 'block' }}
    >
      <rect x={0} y={0} width={grid + 2} height={grid + 2} fill={bgColor} />
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill={fgColor} /> : null
        )
      )}
    </svg>
  );
};
