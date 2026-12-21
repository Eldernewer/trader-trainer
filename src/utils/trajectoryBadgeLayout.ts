export interface CandleObstacle {
  x: number;
  halfW: number;
  yTop: number; // smaller screen Y (candle high)
  yBottom: number; // larger screen Y (candle low)
}

export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TrajectoryBadgeInput {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  badgeW: number;
  badgeH: number;
}

export interface TrajectoryBadgeLayoutBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  avoidRects?: ScreenRect[];
}

export interface PlacedTrajectoryBadge {
  id: string;
  visible: boolean;
  badgeX: number;
  badgeY: number;
  badgeW: number;
  badgeH: number;
  anchorX: number;
  anchorY: number;
  leaderX: number;
  leaderY: number;
  showLeader: boolean;
  overlapsCandle: boolean;
}

const CANDLE_PAD_X = 3;
const CANDLE_PAD_Y = 6;
const MARKER_HALO_X = 2;
const MARKER_HALO_Y = 22;
const BADGE_GAP_X = 5;
const BADGE_GAP_Y = 4;

function clamp(v: number, lo: number, hi: number): number {
  if (hi < lo) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function rectOverlapArea(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): number {
  const ox = Math.min(ax + aw, bx + bw) - Math.max(ax, bx);
  if (ox <= 0) return 0;
  const oy = Math.min(ay + ah, by + bh) - Math.max(ay, by);
  if (oy <= 0) return 0;
  return ox * oy;
}

function coversPoint(
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  px: number,
  py: number,
  pad: number
): boolean {
  return px >= rx - pad && px <= rx + rw + pad && py >= ry - pad && py <= ry + rh + pad;
}

/**
 * Finds the slice [start, end) of sorted candles whose padded X range may intersect [leftX, rightX].
 */
function findCandleIndexRange(
  candles: CandleObstacle[],
  leftX: number,
  rightX: number,
  maxHalfW: number
): [number, number] {
  const n = candles.length;
  if (n === 0) return [0, 0];
  const minCenter = leftX - maxHalfW - CANDLE_PAD_X;
  const maxCenter = rightX + maxHalfW + CANDLE_PAD_X;

  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (candles[mid].x < minCenter) lo = mid + 1;
    else hi = mid;
  }
  const start = lo;

  hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (candles[mid].x <= maxCenter) lo = mid + 1;
    else hi = mid;
  }
  return [start, lo];
}

export interface ClippedSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  clippedStart: boolean;
  clippedEnd: boolean;
}

/**
 * Liang-Barsky 2D segment clipping against an axis-aligned rectangle [minX, maxX] x [minY, maxY].
 * Returns null if the segment never intersects the viewport.
 */
export function clipSegmentToRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
): ClippedSegment | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;

  const p = [-dx, dx, -dy, dy];
  const q = [x1 - minX, maxX - x1, y1 - minY, maxY - y1];

  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-9) {
      if (q[i] < 0) return null;
    } else {
      const r = q[i] / p[i];
      if (p[i] < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }

  return {
    x1: x1 + t0 * dx,
    y1: y1 + t0 * dy,
    x2: x1 + t1 * dx,
    y2: y1 + t1 * dy,
    clippedStart: t0 > 1e-6,
    clippedEnd: t1 < 1 - 1e-6,
  };
}

function dedupeValues(values: number[], tolerance: number): number[] {
  const out: number[] = [];
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    let exists = false;
    for (let i = 0; i < out.length; i++) {
      if (Math.abs(out[i] - v) < tolerance) {
        exists = true;
        break;
      }
    }
    if (!exists) out.push(v);
  }
  return out;
}

/**
 * Automatically places post-trade PnL badges in candle-free space near each
 * trajectory, avoiding candlestick wicks/bodies, B/S marker zones, other PnL
 * badges, and UI overlays (OHLC legend, right-side order pills).
 */
export function layoutTrajectoryBadges(
  items: TrajectoryBadgeInput[],
  rawCandles: CandleObstacle[],
  bounds: TrajectoryBadgeLayoutBounds
): PlacedTrajectoryBadge[] {
  if (items.length === 0) return [];

  const { minX, maxX, minY, maxY, avoidRects = [] } = bounds;
  const candles =
    rawCandles.length <= 1 || rawCandles.every((c, i) => i === 0 || c.x >= rawCandles[i - 1].x)
      ? rawCandles
      : [...rawCandles].sort((a, b) => a.x - b.x);

  let maxHalfW = 4;
  for (let i = 0; i < candles.length; i++) {
    if (candles[i].halfW > maxHalfW) maxHalfW = candles[i].halfW;
  }

  // Keep deterministic chronological placement order (by exit X, entry X, then id)
  const indexed = items.map((item, idx) => ({ item, idx }));
  indexed.sort((a, b) => {
    if (Math.abs(a.item.x2 - b.item.x2) > 0.5) return a.item.x2 - b.item.x2;
    if (Math.abs(a.item.x1 - b.item.x1) > 0.5) return a.item.x1 - b.item.x1;
    return a.item.id.localeCompare(b.item.id);
  });

  const placedRects: ScreenRect[] = [];
  const results: PlacedTrajectoryBadge[] = new Array(items.length);

  for (const { item, idx } of indexed) {
    const { id, x1, y1, x2, y2, badgeW, badgeH } = item;

    // Clip trajectory in 2D (both X and Y) so off-screen trades never dump floating badges or ceiling leaders
    const clipped = clipSegmentToRect(
      x1,
      y1,
      x2,
      y2,
      minX,
      maxX,
      minY,
      maxY
    );
    if (!clipped) {
      results[idx] = {
        id,
        visible: false,
        badgeX: minX,
        badgeY: minY,
        badgeW,
        badgeH,
        anchorX: clamp((x1 + x2) / 2, minX, maxX),
        anchorY: clamp((y1 + y2) / 2, minY, maxY),
        leaderX: minX,
        leaderY: minY,
        showLeader: false,
        overlapsCandle: false,
      };
      continue;
    }

    // If entry is scrolled/zoomed off-screen vertically or horizontally while exit is visible,
    // anchor the PnL badge right at the visible exit point instead of floating near the top/edge.
    const entryVerticallyOffscreen = y1 < minY || y1 > maxY;
    const anchorToExit = clipped.clippedStart && !clipped.clippedEnd && entryVerticallyOffscreen;
    const anchorX = anchorToExit ? clipped.x2 : (clipped.x1 + clipped.x2) / 2;
    const anchorY = anchorToExit ? clipped.y2 : (clipped.y1 + clipped.y2) / 2;
    const targetY = clamp(anchorY, minY, maxY);

    const xLo = minX;
    const xHi = Math.max(minX, maxX - badgeW);
    const yLo = minY;
    const yHi = Math.max(minY, maxY - badgeH);

    // Candidate horizontal positions: prioritize staying aligned with the trade, then gentle side shifts
    const rawXs = [
      anchorX - badgeW / 2,
      x2 - badgeW / 2,
      x1 - badgeW / 2,
      anchorX + 12,
      anchorX - badgeW - 12,
      x2 + 12,
      x1 - badgeW - 12,
      anchorX - badgeW / 2 - 56,
      anchorX - badgeW / 2 + 56,
      anchorX - badgeW / 2 - 112,
      anchorX - badgeW / 2 + 112,
    ].map((x) => clamp(x, xLo, xHi));

    const candXs = dedupeValues(rawXs, 6);

    // Precompute evenly spaced Y scan lanes to discover interior pockets / sky lanes
    const spanY = Math.max(0, yHi - yLo);
    const gridYs: number[] = [yLo, clamp(yLo + 24, yLo, yHi), yHi, clamp(yHi - 24, yLo, yHi)];
    if (spanY > 40) {
      const steps = 6;
      for (let s = 1; s < steps; s++) {
        gridYs.push(yLo + (spanY * s) / steps);
      }
    }

    let bestX = clamp(anchorX - badgeW / 2, xLo, xHi);
    let bestY = clamp(targetY - badgeH - 14, yLo, yHi);
    let bestScore = Number.POSITIVE_INFINITY;
    let bestCandleOverlap = Number.POSITIVE_INFINITY;

    for (let xi = 0; xi < candXs.length; xi++) {
      const cx = candXs[xi];
      const [cStart, cEnd] = findCandleIndexRange(candles, cx, cx + badgeW, maxHalfW);

      let hasLocalCandles = false;
      let localTop = Number.POSITIVE_INFINITY;
      let localBottom = Number.NEGATIVE_INFINITY;

      for (let ci = cStart; ci < cEnd; ci++) {
        const c = candles[ci];
        if (c.x + c.halfW + CANDLE_PAD_X < cx || c.x - c.halfW - CANDLE_PAD_X > cx + badgeW) {
          continue;
        }
        hasLocalCandles = true;
        if (c.yTop < localTop) localTop = c.yTop;
        if (c.yBottom > localBottom) localBottom = c.yBottom;
      }

      const rawYs: number[] = [];
      if (hasLocalCandles) {
        // Above local candles (clear of marker halo first, then tighter, then stepped higher)
        rawYs.push(
          localTop - badgeH - 24,
          localTop - badgeH - 12,
          localTop - badgeH - 46,
          localTop - badgeH - 72
        );
        // Below local candles
        rawYs.push(
          localBottom + 24,
          localBottom + 12,
          localBottom + 46,
          localBottom + 72
        );
      } else {
        rawYs.push(targetY - badgeH / 2, targetY - badgeH - 12, targetY + 12);
      }

      rawYs.push(targetY - badgeH - 16, targetY + 16);
      // Add full vertical scan lanes for primary alignments (or all when needed)
      if (xi < 5 || !hasLocalCandles) {
        for (let gi = 0; gi < gridYs.length; gi++) {
          rawYs.push(gridYs[gi]);
        }
      } else {
        rawYs.push(yLo, yHi);
      }

      const candYs = dedupeValues(
        rawYs.map((y) => clamp(y, yLo, yHi)),
        4
      );

      for (let yi = 0; yi < candYs.length; yi++) {
        const cy = candYs[yi];

        // 1. Exact candle body/wick occlusion + soft B/S marker halo
        let candleOverlap = 0;
        let markerHaloOverlap = 0;
        for (let ci = cStart; ci < cEnd; ci++) {
          const c = candles[ci];
          const hardArea = rectOverlapArea(
            cx,
            cy,
            badgeW,
            badgeH,
            c.x - c.halfW - CANDLE_PAD_X,
            c.yTop - CANDLE_PAD_Y,
            (c.halfW + CANDLE_PAD_X) * 2,
            c.yBottom - c.yTop + CANDLE_PAD_Y * 2
          );
          if (hardArea > 0) candleOverlap += hardArea;

          const haloArea = rectOverlapArea(
            cx,
            cy,
            badgeW,
            badgeH,
            c.x - c.halfW - MARKER_HALO_X,
            c.yTop - MARKER_HALO_Y,
            (c.halfW + MARKER_HALO_X) * 2,
            c.yBottom - c.yTop + MARKER_HALO_Y * 2
          );
          if (haloArea > 0) markerHaloOverlap += haloArea;
        }

        // 2. Overlap against already-placed PnL badges
        let badgeOverlap = 0;
        for (let pi = 0; pi < placedRects.length; pi++) {
          const p = placedRects[pi];
          const area = rectOverlapArea(
            cx,
            cy,
            badgeW,
            badgeH,
            p.x - BADGE_GAP_X,
            p.y - BADGE_GAP_Y,
            p.w + BADGE_GAP_X * 2,
            p.h + BADGE_GAP_Y * 2
          );
          if (area > 0) badgeOverlap += area;
        }

        // 3. Overlap against UI overlays (top-left legend, right-side order pills)
        let avoidOverlap = 0;
        for (let ai = 0; ai < avoidRects.length; ai++) {
          const r = avoidRects[ai];
          const area = rectOverlapArea(
            cx,
            cy,
            badgeW,
            badgeH,
            r.x - 4,
            r.y - 4,
            r.w + 8,
            r.h + 8
          );
          if (area > 0) avoidOverlap += area;
        }

        // 4. Composite deterministic cost:
        //    0-candle-overlap ALWAYS beats any candle-overlapping spot;
        //    0-badge-overlap ALWAYS beats badge stacking;
        //    among clean spots, pick the closest vertically aligned sky near the trade.
        let score = 0;
        if (candleOverlap > 0) score += 500_000 + candleOverlap * 12_000;
        if (badgeOverlap > 0) score += 300_000 + badgeOverlap * 10_000;
        if (avoidOverlap > 0) score += 120_000 + avoidOverlap * 4_000;
        score += markerHaloOverlap * 0.9;

        if (coversPoint(cx, cy, badgeW, badgeH, x1, y1, 6)) score += 4_000;
        if (coversPoint(cx, cy, badgeW, badgeH, x2, y2, 6)) score += 4_000;

        const dx = Math.abs(cx + badgeW / 2 - anchorX);
        const dy = Math.abs(cy + badgeH / 2 - targetY);
        score += Math.hypot(dx * 1.45, dy);

        if (score < bestScore) {
          bestScore = score;
          bestX = cx;
          bestY = cy;
          bestCandleOverlap = candleOverlap;
        }
      }
    }

    placedRects.push({ x: bestX, y: bestY, w: badgeW, h: badgeH });

    const leaderX = clamp(anchorX, bestX, bestX + badgeW);
    const leaderY = clamp(anchorY, bestY, bestY + badgeH);
    const leaderDist = Math.hypot(leaderX - anchorX, leaderY - anchorY);

    results[idx] = {
      id,
      visible: true,
      badgeX: bestX,
      badgeY: bestY,
      badgeW,
      badgeH,
      anchorX,
      anchorY,
      leaderX,
      leaderY,
      showLeader: leaderDist >= 6,
      overlapsCandle: bestCandleOverlap > 0,
    };
  }

  return results;
}

/**
 * Checks whether a screen-space UI rect (e.g. an on-chart position/TP/SL order pill)
 * overlaps any visible candlestick body or wick, allowing the UI to auto-fade cleanly.
 */
export function rectOverlapsCandles(
  rect: ScreenRect,
  candles: CandleObstacle[],
  padX = 3,
  padY = 3
): boolean {
  if (candles.length === 0) return false;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const area = rectOverlapArea(
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      c.x - c.halfW - padX,
      c.yTop - padY,
      (c.halfW + padX) * 2,
      c.yBottom - c.yTop + padY * 2
    );
    if (area > 0) return true;
  }
  return false;
}
