import { describe, expect, it } from 'vitest';
import {
  CandleObstacle,
  PlacedTrajectoryBadge,
  ScreenRect,
  clipSegmentToRect,
  layoutTrajectoryBadges,
  rectOverlapsCandles,
} from '../trajectoryBadgeLayout';

function overlaps(a: ScreenRect, b: ScreenRect): boolean {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0;
}

function assertNoCandleOverlap(badge: PlacedTrajectoryBadge, candles: CandleObstacle[]) {
  const rect: ScreenRect = {
    x: badge.badgeX,
    y: badge.badgeY,
    w: badge.badgeW,
    h: badge.badgeH,
  };
  for (const c of candles) {
    const cRect: ScreenRect = {
      x: c.x - c.halfW,
      y: c.yTop,
      w: c.halfW * 2,
      h: c.yBottom - c.yTop,
    };
    expect(overlaps(rect, cRect)).toBe(false);
  }
}

describe('layoutTrajectoryBadges (auto K-line occlusion avoidance)', () => {
  const bounds = { minX: 6, maxX: 800, minY: 10, maxY: 460 };

  it('moves PnL badge clear of candlesticks around the trade midpoint and attaches a leader line', () => {
    const candles: CandleObstacle[] = [];
    for (let x = 100; x <= 420; x += 12) {
      candles.push({ x, halfW: 4, yTop: 190, yBottom: 270 });
    }

    const [placed] = layoutTrajectoryBadges(
      [{ id: 't1', x1: 180, y1: 240, x2: 260, y2: 215, badgeW: 96, badgeH: 19 }],
      candles,
      bounds
    );

    expect(placed.visible).toBe(true);
    expect(placed.overlapsCandle).toBe(false);
    expect(placed.showLeader).toBe(true);
    assertNoCandleOverlap(placed, candles);
    // Must stay inside viewport bounds
    expect(placed.badgeX).toBeGreaterThanOrEqual(bounds.minX);
    expect(placed.badgeX + placed.badgeW).toBeLessThanOrEqual(bounds.maxX);
    expect(placed.badgeY).toBeGreaterThanOrEqual(bounds.minY);
    expect(placed.badgeY + placed.badgeH).toBeLessThanOrEqual(bounds.maxY);
  });

  it('dodges subsequent tall candles that rally right above a completed trade', () => {
    const candles: CandleObstacle[] = [];
    // Trade region candles around mid-height
    for (let x = 160; x <= 230; x += 10) {
      candles.push({ x, halfW: 3.5, yTop: 220, yBottom: 265 });
    }
    // Later candles immediately to the right surge all the way to the top edge
    for (let x = 240; x <= 340; x += 10) {
      candles.push({ x, halfW: 3.5, yTop: 12, yBottom: 260 });
    }

    const [placed] = layoutTrajectoryBadges(
      [{ id: 't-rally', x1: 200, y1: 250, x2: 220, y2: 230, badgeW: 104, badgeH: 19 }],
      candles,
      bounds
    );

    expect(placed.visible).toBe(true);
    expect(placed.overlapsCandle).toBe(false);
    assertNoCandleOverlap(placed, candles);
    // Should dodge cleanly below the candles since the upper sky to the right is blocked
    expect(placed.badgeY).toBeGreaterThanOrEqual(265);
  });

  it('prevents multiple nearby trade badges from overlapping candles or each other', () => {
    const candles: CandleObstacle[] = [];
    for (let x = 80; x <= 520; x += 10) {
      candles.push({ x, halfW: 3.5, yTop: 185, yBottom: 285 });
    }

    const placed = layoutTrajectoryBadges(
      [
        { id: 't1', x1: 200, y1: 245, x2: 225, y2: 220, badgeW: 96, badgeH: 19 },
        { id: 't2', x1: 235, y1: 230, x2: 260, y2: 255, badgeW: 96, badgeH: 19 },
        { id: 't3', x1: 270, y1: 240, x2: 295, y2: 210, badgeW: 96, badgeH: 19 },
      ],
      candles,
      bounds
    );

    expect(placed).toHaveLength(3);
    for (let i = 0; i < placed.length; i++) {
      expect(placed[i].visible).toBe(true);
      expect(placed[i].overlapsCandle).toBe(false);
      assertNoCandleOverlap(placed[i], candles);
      for (let j = i + 1; j < placed.length; j++) {
        const a: ScreenRect = {
          x: placed[i].badgeX,
          y: placed[i].badgeY,
          w: placed[i].badgeW,
          h: placed[i].badgeH,
        };
        const b: ScreenRect = {
          x: placed[j].badgeX,
          y: placed[j].badgeY,
          w: placed[j].badgeW,
          h: placed[j].badgeH,
        };
        expect(overlaps(a, b)).toBe(false);
      }
    }
  });

  it('avoids top-left OHLC legend and right-side order pills', () => {
    const candles: CandleObstacle[] = [];
    for (let x = 40; x <= 260; x += 10) {
      candles.push({ x, halfW: 3.5, yTop: 60, yBottom: 150 });
    }
    const legendRect: ScreenRect = { x: 0, y: 0, w: 360, h: 46 };

    const [placed] = layoutTrajectoryBadges(
      [{ id: 't-top', x1: 80, y1: 95, x2: 140, y2: 80, badgeW: 96, badgeH: 19 }],
      candles,
      { ...bounds, avoidRects: [legendRect] }
    );

    expect(placed.visible).toBe(true);
    expect(placed.overlapsCandle).toBe(false);
    assertNoCandleOverlap(placed, candles);
    expect(
      overlaps(
        { x: placed.badgeX, y: placed.badgeY, w: placed.badgeW, h: placed.badgeH },
        legendRect
      )
    ).toBe(false);
  });

  it('hides badges for completely offscreen trajectories and clips partially visible ones', () => {
    const candles: CandleObstacle[] = [
      { x: 120, halfW: 4, yTop: 180, yBottom: 240 },
      { x: 180, halfW: 4, yTop: 170, yBottom: 250 },
    ];

    const [offLeft, offRight, partial] = layoutTrajectoryBadges(
      [
        { id: 'off-l', x1: -240, y1: 200, x2: -80, y2: 210, badgeW: 90, badgeH: 19 },
        { id: 'off-r', x1: 860, y1: 200, x2: 960, y2: 210, badgeW: 90, badgeH: 19 },
        { id: 'partial', x1: -180, y1: 220, x2: 180, y2: 200, badgeW: 90, badgeH: 19 },
      ],
      candles,
      bounds
    );

    expect(offLeft.visible).toBe(false);
    expect(offRight.visible).toBe(false);
    expect(partial.visible).toBe(true);
    expect(partial.overlapsCandle).toBe(false);
    expect(partial.anchorX).toBeGreaterThanOrEqual(bounds.minX);
    expect(partial.anchorX).toBeLessThanOrEqual(180);
    assertNoCandleOverlap(partial, candles);
  });

  it('detects when a right-side order pill collides with visible candles for auto-fade', () => {
    const candles: CandleObstacle[] = [
      { x: 640, halfW: 4, yTop: 180, yBottom: 240 },
      { x: 652, halfW: 4, yTop: 195, yBottom: 255 },
    ];
    expect(rectOverlapsCandles({ x: 620, y: 205, w: 130, h: 20 }, candles)).toBe(true);
    expect(rectOverlapsCandles({ x: 670, y: 205, w: 120, h: 20 }, candles)).toBe(false);
    expect(rectOverlapsCandles({ x: 620, y: 120, w: 130, h: 20 }, candles)).toBe(false);
  });

  it('anchors badge to the visible exit when entry is far above the viewport (e.g. 1m zoom)', () => {
    const candles: CandleObstacle[] = [
      { x: 640, halfW: 4, yTop: 310, yBottom: 370 },
    ];
    const [placed, offTop] = layoutTrajectoryBadges(
      [
        // Short entry far above the 1m viewport (y1 = -3000), closed at bottom-right (640, 360)
        { id: 'swing-1m', x1: 200, y1: -3000, x2: 640, y2: 360, badgeW: 78, badgeH: 17 },
        // Trade completely above the viewport
        { id: 'above-all', x1: 120, y1: -600, x2: 320, y2: -200, badgeW: 78, badgeH: 17 },
      ],
      candles,
      bounds
    );

    expect(offTop.visible).toBe(false);
    expect(placed.visible).toBe(true);
    expect(placed.anchorX).toBe(640);
    expect(placed.anchorY).toBe(360);
    expect(placed.anchorY).toBeGreaterThanOrEqual(bounds.minY);
    expect(placed.anchorY).toBeLessThanOrEqual(bounds.maxY);
    expect(clipSegmentToRect(120, -600, 320, -200, 8, 760, 12, 420)).toBeNull();
  });
});
