/**
 * Procedural Cherry Blossom Tree Engine (TypeScript port of cherry_blossom.py).
 *
 * Generates a deterministic blueprint once from SEED = 773931, then computes
 * any developmental stage cleanly from `progress` (0..1) with interleaved
 * stem, branch, leaf, and blossom growth.
 */

// Fixed relationship start: 22 August 2026, 22:33:00 IST (UTC+05:30)
export const RELATIONSHIP_START_MS = Date.UTC(2026, 7, 22, 17, 3, 0); // 22:33 IST = 17:03 UTC
export const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export const TREE_SEED = 773931;
export const ANIMATION_SECONDS = 28.0; // Base relationship replay duration
export const DEFAULT_ANIMATION_SPEED = 4.0; // 4X default playback speed

type RGB = readonly [number, number, number];
type Point = readonly [number, number];

const BARK: readonly RGB[] = [
  [34, 19, 20],
  [86, 48, 37],
  [124, 74, 49],
  [160, 102, 66],
];

const GREEN_STEM: readonly RGB[] = [
  [38, 56, 28],
  [84, 116, 50],
  [112, 146, 62],
  [146, 176, 82],
];

const LEAF_COLORS: readonly RGB[] = [
  [88, 122, 52],
  [112, 146, 60],
  [142, 168, 74],
  [70, 100, 46],
];

// Blossom ramps: dark -> light
const FRONT_PINK: readonly RGB[] = [
  [188, 80, 128],
  [219, 104, 150],
  [240, 133, 170],
  [250, 168, 192],
  [255, 196, 208],
  [255, 224, 226],
];

const BACK_PINK: readonly RGB[] = [
  [104, 48, 88],
  [132, 60, 104],
  [160, 74, 120],
  [184, 90, 136],
  [204, 108, 150],
  [220, 130, 166],
];

const FLOWER_EYE: RGB = [176, 66, 104];

export const STAGES: readonly [number, string][] = [
  [0.0, 'Seed'],
  [0.03, 'Sprout'],
  [0.1, 'Small Plant'],
  [0.22, 'Young Sapling'],
  [0.375, 'Developing Tree'],
  [0.55, 'Early Bloom'],
  [0.75, 'Mature Tree'],
  [0.93, 'Full Bloom'],
];

export function stageName(p: number): string {
  let current = STAGES[0][1];
  for (const [start, name] of STAGES) {
    if (p >= start) current = name;
  }
  return current;
}

export function clamp(v: number, lo = 0.0, hi = 1.0): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function smooth(t: number): number {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
}

function curve(keys: readonly Point[], x: number): number {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [x0, y0] = keys[i];
    const [x1, y1] = keys[i + 1];
    if (x <= x1) {
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return keys[keys.length - 1][1];
}

const VIGOUR: readonly Point[] = [
  [0, 0],
  [0.05, 0.025],
  [0.1, 0.06],
  [0.22, 0.17],
  [0.37, 0.37],
  [0.55, 0.63],
  [0.75, 0.84],
  [0.93, 0.97],
  [1, 1],
];

const TRUNK_LEN: readonly Point[] = [
  [0, 0],
  [0.02, 0],
  [0.07, 0.27],
  [0.1, 0.36],
  [0.17, 0.54],
  [0.3, 0.76],
  [0.45, 0.91],
  [0.65, 1],
  [1, 1],
];

const TRUNK_WIDTH: readonly Point[] = [
  [0, 1],
  [0.07, 1.6],
  [0.17, 3],
  [0.3, 6.5],
  [0.47, 13],
  [0.65, 21],
  [0.85, 29],
  [1, 34],
];

function grown(p: number, birth: number, end: number): number {
  if (p <= birth) return 0.0;
  const a = curve(VIGOUR, birth);
  const b = curve(VIGOUR, end);
  return clamp((curve(VIGOUR, p) - a) / Math.max(1e-6, b - a));
}

// ============================================================================
// RELATIONSHIP CLOCK (IST-aware real time -> 8-stage growth progress)
// ============================================================================

/**
 * Adds calendar months in IST (UTC+05:30), clamping end-of-month dates cleanly.
 */
function addMonthsIST(utcMs: number, monthsToAdd: number): number {
  const ist = new Date(utcMs + IST_OFFSET_MS);
  const startYear = ist.getUTCFullYear();
  const startMonth = ist.getUTCMonth(); // 0..11
  const startDay = ist.getUTCDate();

  const totalMonths = startMonth + monthsToAdd;
  const targetYear = startYear + Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(startDay, daysInTargetMonth);

  const targetIstMs = Date.UTC(
    targetYear,
    targetMonth,
    clampedDay,
    ist.getUTCHours(),
    ist.getUTCMinutes(),
    ist.getUTCSeconds(),
    ist.getUTCMilliseconds()
  );
  return targetIstMs - IST_OFFSET_MS;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const MILESTONES: readonly [number, number][] = [
  [RELATIONSHIP_START_MS, 0.0], // Seed (0-8 weeks)
  [RELATIONSHIP_START_MS + 8 * WEEK_MS, 0.03], // Sprout (8-12 weeks)
  [addMonthsIST(RELATIONSHIP_START_MS, 3), 0.1], // Small Plant (3-6 months)
  [addMonthsIST(RELATIONSHIP_START_MS, 6), 0.22], // Young Sapling (6 months-2 years)
  [addMonthsIST(RELATIONSHIP_START_MS, 24), 0.375], // Developing Tree (2-5 years)
  [addMonthsIST(RELATIONSHIP_START_MS, 60), 0.55], // Early Bloom (5-10 years)
  [addMonthsIST(RELATIONSHIP_START_MS, 120), 0.75], // Mature Tree (10-20 years)
  [addMonthsIST(RELATIONSHIP_START_MS, 240), 0.93], // Full Bloom (20-25+ years)
  [addMonthsIST(RELATIONSHIP_START_MS, 300), 1.0], // Fully grown (25 years)
];

/**
 * Piecewise-linear progress in elapsed real-world seconds from 22 Aug 2026 22:33 IST.
 */
export function progressAt(nowMs: number): number {
  if (nowMs <= RELATIONSHIP_START_MS) return 0.0;
  for (let i = 0; i < MILESTONES.length - 1; i++) {
    const [t0, p0] = MILESTONES[i];
    const [t1, p1] = MILESTONES[i + 1];
    if (nowMs < t1) {
      const k = (nowMs - t0) / (t1 - t0);
      return p0 + (p1 - p0) * k;
    }
  }
  return 1.0;
}

export interface ElapsedTimeBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/**
 * Returns real elapsed days, hours, minutes, seconds since 22 Aug 2026 22:33 IST.
 */
export function getElapsedBreakdown(nowMs: number): ElapsedTimeBreakdown {
  const diffSec = Math.max(0, Math.floor((nowMs - RELATIONSHIP_START_MS) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return { days, hours, minutes, seconds };
}

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

/**
 * Formats current time in IST as `DD Mon YYYY, HH:MM` (e.g. `31 Dec 2026, 20:18`).
 */
export function formatCurrentDateIST(nowMs: number): string {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const mon = MONTH_NAMES_SHORT[ist.getUTCMonth()];
  const yyyy = ist.getUTCFullYear();
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${dd} ${mon} ${yyyy}, ${hh}:${mm}`;
}

// ============================================================================
// DETERMINISTIC PRNG & PROCEDURAL BLUEPRINT (runs once per load)
// ============================================================================

class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0 || 1;
  }

  /** Returns float in [0, 1). */
  random(): number {
    // Mulberry32 deterministic PRNG
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  uniform(a: number, b: number): number {
    return a + (b - a) * this.random();
  }

  randint(a: number, b: number): number {
    return Math.floor(this.random() * (b - a + 1)) + a;
  }

  randrange(stop: number): number;
  randrange(start: number, stop: number): number;
  randrange(a: number, b?: number): number {
    if (b === undefined) {
      return Math.floor(this.random() * a);
    }
    return Math.floor(this.random() * (b - a)) + a;
  }

  choice<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.random() * arr.length)];
  }
}

type BezierPts = readonly [Point, Point, Point, Point];

function bezier(pts: BezierPts, t: number): [number, number, number, number] {
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = pts;
  const m = 1 - t;
  const a = m * m * m;
  const b = 3 * m * m * t;
  const c = 3 * m * t * t;
  const d = t * t * t;
  const x = a * ax + b * bx + c * cx + d * dx;
  const y = a * ay + b * by + c * cy + d * dy;
  const tx = 3 * m * m * (bx - ax) + 6 * m * t * (cx - bx) + 3 * t * t * (dx - cx);
  const ty = 3 * m * m * (by - ay) + 6 * m * t * (cy - by) + 3 * t * t * (dy - cy);
  const n = Math.hypot(tx, ty) || 1.0;
  return [x, y, tx / n, ty / n];
}

interface Segment {
  parent: number | null;
  at: number;
  pts: BezierPts;
  width: number;
  tip: number;
  level: number;
  birth: number;
  end: number;
}

interface Leaf {
  seg: number;
  at: number | null;
  angle: number;
  size: number;
  color: RGB;
  birth: number;
  shed: number | null;
}

interface Flower {
  dx: number;
  dy: number;
  order: number;
  tone: number;
  variant: number;
}

interface Cluster {
  seg: number;
  at: number;
  off: Point;
  radius: number;
  birth: number;
  front: boolean;
  flowers: Flower[];
  lift: number;
}

interface SoilDot {
  u: number;
  v: number;
  c: number;
}

interface GrassBlade {
  u: number;
  dy: number;
  h: number;
  lean: number;
  c: number;
}

interface GroundPetal {
  u: number;
  dy: number;
  tone: number;
  born: number;
}

interface DrifterPetal {
  x0: number;
  y0: number;
  phase: number;
  period: number;
  sway: number;
  tone: number;
}

export class Blueprint {
  private rng: SeededRng;
  segments: Segment[] = [];
  leaves: Leaf[] = [];
  clusters: Cluster[] = [];
  soil: SoilDot[] = [];
  grass: GrassBlade[] = [];
  groundPetals: GroundPetal[] = [];
  drifters: DrifterPetal[] = [];

  constructor(seed = TREE_SEED) {
    this.rng = new SeededRng(seed);
    this._trunkAndLimbs();
    this._subdivide();
    this._foliage();
    this._blossoms();
    this._scenery();
  }

  static lengthFraction(s: Segment, p: number): number {
    if (s.parent === null) return curve(TRUNK_LEN, p);
    return Math.pow(grown(p, s.birth, s.end), s.level === 1 ? 0.6 : 0.75);
  }

  reachTime(segIdx: number, at: number): number {
    let lo = 0.0;
    let hi = 1.0;
    const seg = this.segments[segIdx];
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (Blueprint.lengthFraction(seg, mid) < at) lo = mid;
      else hi = mid;
    }
    return hi;
  }

  private _add(
    parent: number | null,
    at: number,
    pts: BezierPts,
    width: number,
    tip: number,
    level: number,
    birth: number,
    end: number
  ): number {
    this.segments.push({ parent, at, pts, width, tip, level, birth, end });
    return this.segments.length - 1;
  }

  private _trunkAndLimbs() {
    this._add(null, 0, [[0, 0], [10, -34], [-40, -50], [-28, -90]], 34, 23, 0, 0.02, 0.65);
    const fork: Point = [-28, -90];
    const limbs: readonly [number, Point, Point, Point, number, number, number][] = [
      [1.0, [-52, -138], [-30, -176], [-48, -222], 17, 0.085, 0.92],
      [1.0, [-52, -130], [-96, -138], [-124, -180], 16, 0.12, 0.95],
      [1.0, [-10, -122], [28, -154], [48, -204], 17, 0.14, 0.94],
      [0.96, [-66, -116], [-106, -86], [-150, -108], 14, 0.22, 0.97],
      [0.93, [10, -112], [58, -140], [106, -124], 15, 0.19, 0.98],
      [0.7, [8, -82], [36, -66], [78, -92], 8, 0.3, 0.98],
    ];
    for (const [at, c1, c2, end, width, birth, stop] of limbs) {
      const [ox, oy] = at < 1 ? bezier(this.segments[0].pts, at) : fork;
      const pts: BezierPts = [
        [0, 0],
        [c1[0] - ox, c1[1] - oy],
        [c2[0] - ox, c2[1] - oy],
        [end[0] - ox, end[1] - oy],
      ];
      this._add(0, at, pts, width, 3.0, 1, birth, stop);
    }
  }

  private _subdivide() {
    const rng = this.rng;
    const rules: Record<number, [number, Point, number, Point, number]> = {
      2: [5, [36, 58], 7.0, [0.2, 0.46], 0.42],
      3: [3, [18, 30], 3.4, [0.38, 0.62], 0.3],
      4: [2, [8, 14], 1.8, [0.52, 0.76], 0.2],
    };

    for (const level of [2, 3, 4]) {
      const [count, lengths, width, births, span] = rules[level];
      const parents: number[] = [];
      for (let i = 0; i < this.segments.length; i++) {
        if (this.segments[i].level === level - 1) parents.push(i);
      }

      for (const pi of parents) {
        const parent = this.segments[pi];
        let side: number = rng.choice([-1, 1] as const);
        for (let k = 0; k < count; k++) {
          const at = clamp(0.26 + (0.74 * (k + rng.uniform(0.3, 0.9))) / count, 0, 0.98);
          const [, , tx, ty] = bezier(parent.pts, at);
          side = -side;
          const a = Math.atan2(ty, tx) + side * rng.uniform(0.6, 1.2);
          const length = rng.uniform(lengths[0], lengths[1]) * (1.1 - 0.35 * at);
          let dx = Math.cos(a);
          let dy = Math.sin(a) - 0.3;
          const n = Math.hypot(dx, dy) || 1;
          dx = (dx / n) * length;
          dy = (dy / n) * length;
          const bend = rng.uniform(-0.22, 0.22);
          const pts: BezierPts = [
            [0, 0],
            [dx * 0.33 - dy * bend, dy * 0.33 + dx * bend],
            [dx * 0.66 + dy * bend * 0.5, dy * 0.66 - dx * bend * 0.5],
            [dx, dy],
          ];
          const birth = Math.min(0.88, Math.max(rng.uniform(births[0], births[1]), this.reachTime(pi, at)));
          this._add(pi, at, pts, width * rng.uniform(0.8, 1.15), 1.0, level, birth, Math.min(1.0, birth + span));
        }
      }
    }
  }

  private _foliage() {
    const rng = this.rng;
    const leaf = (seg: number, at: number | null, angle: number, size: number, birth: number, shed: number | null = null) => {
      this.leaves.push({
        seg,
        at,
        angle,
        size,
        color: rng.choice(LEAF_COLORS),
        birth,
        shed,
      });
    };

    leaf(0, null, -2.75, 12, 0.035, 0.3);
    leaf(0, null, -0.45, 12, 0.045, 0.3);
    leaf(0, null, -1.45, 7, 0.075, 0.3);

    const stemAts = [0.17, 0.28, 0.4, 0.5, 0.62, 0.74, 0.86];
    stemAts.forEach((at, i) => {
      const side = i % 2 ? -2.8 : -0.35;
      leaf(0, at, side + rng.uniform(-0.3, 0.3), rng.uniform(6, 9), this.reachTime(0, at) + 0.015, 0.3 + i * 0.03);
    });

    const leafCountByLevel: Record<number, number> = { 1: 10, 2: 6, 3: 3, 4: 1 };
    for (let i = 0; i < this.segments.length; i++) {
      const s = this.segments[i];
      if (s.level === 0) continue;
      const count = leafCountByLevel[s.level] || 1;
      for (let k = 0; k < count; k++) {
        const at = rng.uniform(0.2, 1.0);
        const birth = this.reachTime(i, at) + rng.uniform(0.005, 0.04);
        const shed = s.level === 1 ? birth + rng.uniform(0.3, 0.45) : null;
        leaf(i, at, rng.uniform(-Math.PI, Math.PI), rng.uniform(6, 9), Math.min(birth, 0.95), shed);
      }
    }
  }

  private _cluster(seg: number, at: number, radius: number, birth: number, front: boolean, spread = 4) {
    const rng = this.rng;
    const off: Point = [rng.uniform(-spread, spread), rng.uniform(-spread, spread * 0.6)];
    const n = Math.floor((radius * radius) / 6.5) + 3;
    const flowers: Flower[] = [];
    for (let k = 0; k < n; k++) {
      const a = rng.uniform(0, Math.PI * 2);
      const d = Math.sqrt(rng.random());
      const dx = Math.cos(a) * d * 1.08;
      const dy = Math.sin(a) * d * 0.86;
      const light = -dy * 0.85 - dx * 0.4 + rng.uniform(-0.35, 0.35);
      const tone =
        2 +
        (light > -0.25 ? 1 : 0) +
        (light > 0.3 ? 1 : 0) +
        (light > 0.75 ? 1 : 0) -
        (light < -0.65 ? 1 : 0);
      flowers.push({
        dx,
        dy,
        order: (k + rng.random()) / n,
        tone,
        variant: rng.randrange(3),
      });
    }
    flowers.sort((f1, f2) => f2.dy - f1.dy); // lower flowers drawn first
    const adjBirth = Math.min(0.93, Math.max(birth, this.reachTime(seg, at >= 0.9 ? 0.35 : at)));
    const [, y] = this.finalPoint(seg, at);
    const lift = y < -195 ? 1 : y > -125 ? -1 : 0;
    this.clusters.push({ seg, at, off, radius, birth: adjBirth, front, flowers, lift });
  }

  finalPoint(segIdx: number, at: number): [number, number] {
    const s = this.segments[segIdx];
    let [x, y] = bezier(s.pts, at);
    if (s.parent !== null) {
      const [ox, oy] = this.finalPoint(s.parent, s.at);
      x += ox;
      y += oy;
    }
    return [x, y];
  }

  private _blossoms() {
    const rng = this.rng;
    const byLevel: Record<number, number[]> = { 0: [], 1: [], 2: [], 3: [], 4: [] };
    for (let i = 0; i < this.segments.length; i++) {
      byLevel[this.segments[i].level].push(i);
    }

    const exposed = (seg: number) => {
      const [x, y] = this.finalPoint(seg, 1);
      return !(y > -172 && x > -95 && x < 48);
    };

    for (const i of byLevel[1].slice(0, 5)) {
      this._cluster(i, 0.95, 6.5, rng.uniform(0.29, 0.34), true, 2);
      this._cluster(i, rng.uniform(0.6, 0.8), 7, rng.uniform(0.33, 0.4), true, 3);
    }
    for (const i of byLevel[1]) {
      this._cluster(i, 1.0, 17, rng.uniform(0.37, 0.45), true, 3);
    }
    for (const i of byLevel[2]) {
      this._cluster(i, 1.0, rng.uniform(13, 18), rng.uniform(0.37, 0.5), exposed(i) && rng.random() < 0.85);
      this._cluster(i, rng.uniform(0.5, 0.8), rng.uniform(13, 19), rng.uniform(0.43, 0.6), false, 8);
    }
    for (const i of byLevel[3]) {
      this._cluster(i, 1.0, rng.uniform(10, 15), rng.uniform(0.44, 0.66), exposed(i) && rng.random() < 0.65);
      if (rng.random() < 0.55) {
        this._cluster(i, 0.6, rng.uniform(12, 17), rng.uniform(0.52, 0.7), false, 8);
      }
    }
    for (const i of byLevel[4]) {
      if (rng.random() < 0.65) {
        this._cluster(i, 1.0, rng.uniform(7, 11), rng.uniform(0.56, 0.78), exposed(i) && rng.random() < 0.6);
      }
    }
  }

  private _scenery() {
    const rng = this.rng;
    for (let i = 0; i < 520; i++) {
      this.soil.push({ u: rng.uniform(-1, 1), v: rng.uniform(-1, 1), c: rng.randrange(4) });
    }
    for (let i = 0; i < 95; i++) {
      this.grass.push({
        u: rng.uniform(-1, 1),
        dy: rng.uniform(-1, 3),
        h: rng.randint(3, 8),
        lean: rng.randint(-2, 2),
        c: rng.randrange(3),
      });
    }
    for (let i = 0; i < 150; i++) {
      this.groundPetals.push({
        u: rng.uniform(-1.05, 1.05),
        dy: rng.uniform(-1, 7),
        tone: rng.randrange(2, 5),
        born: rng.uniform(0.42, 0.99),
      });
    }
    for (let i = 0; i < 30; i++) {
      this.drifters.push({
        x0: rng.uniform(-165, 120),
        y0: rng.uniform(-190, -90),
        phase: rng.random(),
        period: rng.uniform(5, 9),
        sway: rng.uniform(5, 14),
        tone: rng.randrange(2, 5),
      });
    }
  }
}

// ============================================================================
// DEVELOPMENTAL GEOMETRY
// ============================================================================

class Shape {
  points: [number, number][];
  widths: number[];
  frac: number;
  level: number;

  constructor(points: [number, number][], widths: number[], frac: number, level: number) {
    this.points = points;
    this.widths = widths;
    this.frac = frac;
    this.level = level;
  }

  at(t: number): [number, number] {
    const n = this.points.length - 1;
    const f = clamp(t / this.frac) * n;
    const i = Math.min(Math.floor(f), n - 1);
    const [x0, y0] = this.points[i];
    const [x1, y1] = this.points[i + 1];
    const k = f - i;
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
  }
}

function develop(bp: Blueprint, p: number, baseX: number, groundY: number): (Shape | null)[] {
  const shapes: (Shape | null)[] = new Array(bp.segments.length).fill(null);
  const segCountMap: Record<number, number> = { 0: 18, 1: 12, 2: 7, 3: 4, 4: 3 };

  for (let i = 0; i < bp.segments.length; i++) {
    const s = bp.segments[i];
    const frac = Blueprint.lengthFraction(s, p);
    if (frac <= 0.004) continue;

    let ox: number;
    let oy: number;
    let base: number;
    let tip: number;

    if (s.parent === null) {
      ox = baseX;
      oy = groundY;
      base = curve(TRUNK_WIDTH, p);
      tip = Math.max(1.0, base * (0.9 - 0.22 * smooth((p - 0.1) / 0.7)));
    } else {
      const parent = shapes[s.parent];
      if (!parent || (s.level > 1 && parent.frac < s.at - 0.02)) continue;
      [ox, oy] = parent.at(s.at);
      const age = grown(p, s.birth, 1.0);
      base = Math.max(1.0, s.width * Math.pow(age, 0.95));
      const k = clamp(s.at / parent.frac) * (parent.widths.length - 1);
      base = Math.min(base, Math.max(1.0, parent.widths[Math.floor(k)] * 0.9));
      tip = Math.max(1.0, Math.min(base, s.tip * age));
    }

    const n = segCountMap[s.level] || 4;
    const points: [number, number][] = [];
    const widths: number[] = [];
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      let [x, y, tx, ty] = bezier(s.pts, u * frac);
      if (s.level === 1 || s.level === 2) {
        const v = u * frac;
        const kink = (Math.sin(v * 11 + i) - Math.sin(i)) * (3.2 - s.level) * Math.min(1, base / 6);
        x -= ty * kink;
        y += tx * kink;
      }
      points.push([ox + x, oy + y]);
      let w = base + (tip - base) * Math.pow(u, 0.8);
      if (s.parent === null) {
        w *= 1 + 0.55 * smooth((p - 0.2) / 0.4) * Math.pow(1 - clamp(u / 0.22), 2);
      }
      widths.push(w);
    }
    shapes[i] = new Shape(points, widths, frac, s.level);
  }
  return shapes;
}

// ============================================================================
// CANVAS RENDERING HELPERS
// ============================================================================

function rgbStr(c: RGB, alpha = 1): string {
  return alpha < 1 ? `rgba(${c[0]},${c[1]},${c[2]},${alpha})` : `rgb(${c[0]},${c[1]},${c[2]})`;
}

function ribbon(
  ctx: CanvasRenderingContext2D,
  color: RGB,
  points: [number, number][],
  widths: number[],
  scale = 1.0,
  grow = 0.0,
  shift = 0.0
) {
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [rawX, rawY] = points[i];
    const w = widths[i];
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(n - 1, i + 1)];
    const tx = bx - ax;
    const ty = by - ay;
    const d = Math.hypot(tx, ty) || 1.0;
    let nx = -ty / d;
    let ny = tx / d;
    if (nx + ny * 0.4 > 0) {
      nx = -nx;
      ny = -ny;
    }
    const x = rawX + nx * w * shift;
    const y = rawY + ny * w * shift;
    const h = (w * scale + grow) / 2;
    left.push([x + nx * h, y + ny * h]);
    right.push([x - nx * h, y - ny * h]);
  }
  ctx.fillStyle = rgbStr(color);
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();
}

function strokeThin(ctx: CanvasRenderingContext2D, color: RGB, points: [number, number][], width: number) {
  if (points.length < 2) return;
  ctx.strokeStyle = rgbStr(color);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(Math.round(points[i][0]), Math.round(points[i][1]));
  }
  ctx.stroke();
}

function drawWood(ctx: CanvasRenderingContext2D, shapes: (Shape | null)[], p: number) {
  const live = shapes.filter((s): s is Shape => s !== null);
  const mix = smooth((p - 0.17) / 0.18);
  const pal: RGB[] = GREEN_STEM.map((gc, idx) => {
    const bc = BARK[idx];
    return [
      Math.round(gc[0] + (bc[0] - gc[0]) * mix),
      Math.round(gc[1] + (bc[1] - gc[1]) * mix),
      Math.round(gc[2] + (bc[2] - gc[2]) * mix),
    ] as const;
  });

  const thick = live.filter((s) => s.widths[0] >= 2.6);
  for (const s of thick) {
    ribbon(ctx, pal[0], s.points, s.widths, 1.0, 2.0);
  }
  for (const s of live) {
    if (s.widths[0] < 2.6) {
      strokeThin(ctx, pal[1], s.points, s.widths[0] < 1.8 ? 1 : 2);
    }
  }
  for (const s of thick) {
    ribbon(ctx, pal[1], s.points, s.widths);
    if (s.level) {
      ctx.fillStyle = rgbStr(pal[1]);
      ctx.beginPath();
      ctx.arc(Math.round(s.points[0][0]), Math.round(s.points[0][1]), Math.max(1, Math.floor(s.widths[0] * 0.42)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const s of thick) {
    if (s.widths[0] >= 3.5) {
      ribbon(ctx, pal[2], s.points, s.widths, 0.38, 0.0, 0.2);
    }
    if (s.widths[0] >= 8) {
      const offsets = [-0.3, -0.08, 0.12, 0.31];
      offsets.forEach((offset, k) => {
        const color = offset > 0 ? pal[3] : pal[0];
        let run: [number, number][] = [];
        for (let j = 0; j < s.points.length; j++) {
          const [x, y] = s.points[j];
          const w = s.widths[j];
          const wave = Math.sin(j * 0.75 + k * 1.9) * 0.09;
          run.push([x - (offset + wave) * w, y]);
          if ((j + k * 3) % 7 >= 4) {
            if (run.length > 1) strokeThin(ctx, color, run, 1);
            run = [];
          }
        }
        if (run.length > 1) strokeThin(ctx, color, run, 1);
      });
    }
  }
}

function drawRoots(ctx: CanvasRenderingContext2D, p: number, baseX: number, groundY: number) {
  if (p < 0.05) return;
  const w = curve(TRUNK_WIDTH, p);
  const color: RGB = p > 0.25 ? BARK[1] : [150, 112, 84];
  const rootDefs: readonly [number, number, number][] = [
    [-1.0, 3, 0.34],
    [0.95, 4, 0.32],
    [-0.5, 5, 0.22],
    [0.5, 1, 0.26],
  ];
  for (const [dx, dy, k] of rootDefs) {
    const endX = baseX + w * dx;
    const endY = groundY + Math.min(dy, 1 + w / 5);
    ribbon(
      ctx,
      color,
      [
        [baseX, groundY - w * 0.3],
        [baseX + w * dx * 0.5, groundY - w * 0.07],
        [endX, endY],
      ],
      [Math.max(1, w * k), Math.max(1, w * k * 0.6), 1]
    );
  }
}

function drawLeaves(ctx: CanvasRenderingContext2D, bp: Blueprint, shapes: (Shape | null)[], p: number) {
  for (const leaf of bp.leaves) {
    const shape = shapes[leaf.seg];
    if (!shape || p <= leaf.birth) continue;
    let g = smooth((p - leaf.birth) / 0.045);
    if (leaf.shed !== null) {
      g *= 1 - smooth((p - leaf.shed) / 0.06);
    }
    const size = leaf.size * g;
    if (size < 1) continue;

    let x: number;
    let y: number;
    if (leaf.at === null) {
      [x, y] = shape.points[shape.points.length - 1];
    } else if (shape.frac >= leaf.at) {
      [x, y] = shape.at(leaf.at);
    } else {
      continue;
    }

    const c = Math.cos(leaf.angle);
    const s = Math.sin(leaf.angle);
    const half = size * 0.32;
    const mx = x + c * size * 0.55;
    const my = y + s * size * 0.55;

    ctx.fillStyle = rgbStr(leaf.color);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(mx + s * half, my - c * half);
    ctx.lineTo(x + c * size, y + s * size);
    ctx.lineTo(mx - s * half, my + c * half);
    ctx.closePath();
    ctx.fill();

    if (size > 4) {
      ctx.strokeStyle = 'rgb(60, 88, 40)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(x), Math.round(y));
      ctx.lineTo(Math.round(mx), Math.round(my));
      ctx.stroke();
    }
  }
}

// Pixel flower sprite cache
const FLOWER_ART = [
  ['.o.', 'o*o', '.o.'],
  ['.+o..', '++ooo', '.o*oo', 'ooooo', '.o.o.'],
  ['..++...', '.+++.o.', '++o*ooo', '.oo*oo.', '..ooo..', '.oo.oo.', '.......'],
  ['.++.+o.', '.+++oo.', 'o++*ooo', 'ooo*ooo', '.oo.oo.', '.o...o.', '.......'],
] as const;

type FlowerSprites = Record<'front' | 'back', HTMLCanvasElement[][][]>;

function createFlowerSprites(): FlowerSprites {
  const build = (front: boolean, ramp: readonly RGB[]) => {
    const tones: HTMLCanvasElement[][][] = [];
    for (let t = 0; t < ramp.length; t++) {
      const light = ramp[Math.min(ramp.length - 1, t + 1)];
      const eye = t > 3 ? ramp[Math.max(0, t - 1)] : front ? FLOWER_EYE : ramp[Math.max(0, t - 2)];
      const colors: Record<string, RGB> = { o: ramp[t], '+': light, '*': eye };
      const sizes: HTMLCanvasElement[][] = [];
      const sizeArts = [
        [0, 0, 0],
        [1, 1, 1],
        [2, 3, 1],
      ];
      for (const arts of sizeArts) {
        const variants: HTMLCanvasElement[] = [];
        arts.forEach((artIdx, v) => {
          const art = FLOWER_ART[artIdx];
          const c = document.createElement('canvas');
          c.width = art[0].length;
          c.height = art.length;
          const cctx = c.getContext('2d')!;
          for (let y = 0; y < art.length; y++) {
            const row = art[y];
            for (let x = 0; x < row.length; x++) {
              const ch = row[x];
              if (ch in colors) {
                const mx = v === 2 ? row.length - 1 - x : x;
                cctx.fillStyle = rgbStr(colors[ch]);
                cctx.fillRect(mx, y, 1, 1);
              }
            }
          }
          variants.push(c);
        });
        sizes.push(variants);
      }
      tones.push(sizes);
    }
    return tones;
  };

  return {
    front: build(true, FRONT_PINK),
    back: build(false, BACK_PINK),
  };
}

function drawBlossoms(
  ctx: CanvasRenderingContext2D,
  bp: Blueprint,
  shapes: (Shape | null)[],
  p: number,
  front: boolean,
  sprites: FlowerSprites
) {
  const visible: { cy: number; cx: number; g: number; c: Cluster }[] = [];
  for (const c of bp.clusters) {
    if (c.front !== front || p <= c.birth) continue;
    const shape = shapes[c.seg];
    if (!shape || (c.at < 0.9 && shape.frac < c.at - 0.03)) continue;
    const g = smooth((p - c.birth) / Math.min(0.17, 1.0 - c.birth));
    const [x, y] = shape.at(c.at);
    visible.push({ cy: y + c.off[1] * g, cx: x + c.off[0] * g, g, c });
  }
  visible.sort((a, b) => a.cy - b.cy);

  const sizeCap = curve(
    [
      [0, 0.5],
      [0.3, 0.65],
      [0.55, 0.95],
      [0.75, 1.04],
      [1, 1.08],
    ],
    p
  );
  const ramp = front ? FRONT_PINK : BACK_PINK;
  const tones = front ? sprites.front : sprites.back;

  for (const { cy, cx, g, c } of visible) {
    const r = c.radius * (0.3 + 0.7 * g) * sizeCap;
    if (g > 0.45 && r > 6) {
      const core = r * 0.66 * smooth((g - 0.45) / 0.55);
      const tone = Math.max(0, (front ? 2 : 1) + c.lift);
      ctx.fillStyle = rgbStr(ramp[tone]);
      const lobes: readonly [number, number, number][] = [
        [0, 0.12, 1],
        [-0.5, 0.02, 0.62],
        [0.5, 0.08, 0.6],
        [0.05, -0.4, 0.62],
      ];
      for (const [dx, dy, k] of lobes) {
        if (core * k >= 1) {
          ctx.beginPath();
          ctx.arc(Math.round(cx + dx * r), Math.round(cy + dy * r), Math.floor(core * k), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    for (const f of c.flowers) {
      const age = (g * 1.25 - f.order) * 4;
      if (age <= 0) continue;
      const size = age < 0.5 ? 0 : age < 1.2 || r < 8 ? 1 : 2;
      const tone = Math.floor(clamp(f.tone + c.lift, 0, 5));
      const img = tones[tone][size][f.variant];
      ctx.drawImage(
        img,
        Math.round(cx + f.dx * r) - Math.floor(img.width / 2),
        Math.round(cy + f.dy * r) - Math.floor(img.height / 2)
      );
    }
  }
}

function drawGround(ctx: CanvasRenderingContext2D, bp: Blueprint, p: number, baseX: number, groundY: number) {
  const half = curve(
    [
      [0, 40],
      [0.1, 44],
      [0.3, 58],
      [0.55, 88],
      [0.8, 118],
      [1, 135],
    ],
    p
  );
  const soils: readonly RGB[] = [
    [34, 22, 24],
    [52, 32, 30],
    [70, 44, 36],
    [44, 28, 27],
  ];

  ctx.fillStyle = rgbStr(soils[0]);
  ctx.beginPath();
  ctx.ellipse(Math.round(baseX), groundY + 3, Math.round(half), 7, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const s of bp.soil) {
    if (s.u * s.u + s.v * s.v <= 1.1) {
      ctx.fillStyle = rgbStr(soils[s.c]);
      ctx.fillRect(Math.round(baseX + s.u * half), Math.round(groundY + 3 + s.v * 7), 4, 2);
    }
  }

  const greens: readonly RGB[] = [
    [62, 88, 44],
    [90, 116, 52],
    [122, 138, 66],
  ];
  for (const g of bp.grass) {
    const x = Math.round(baseX + g.u * half * 0.95);
    const y = Math.round(groundY + g.dy);
    const h = Math.max(2, Math.floor(g.h * (0.6 + 0.4 * clamp(p * 1.5)) * (1 - 0.4 * Math.abs(g.u))));
    ctx.strokeStyle = rgbStr(greens[g.c]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + g.lean, y - h);
    ctx.moveTo(x + 1, y);
    ctx.lineTo(x + 1 - g.lean, y - Math.floor(h / 2));
    ctx.stroke();
  }

  for (const gp of bp.groundPetals) {
    if (p > gp.born) {
      ctx.fillStyle = rgbStr(FRONT_PINK[gp.tone]);
      ctx.fillRect(Math.round(baseX + gp.u * half), Math.round(groundY + gp.dy), 3, 2);
    }
  }
}

function drawSeed(ctx: CanvasRenderingContext2D, p: number, baseX: number, groundY: number) {
  if (p >= 0.09) return;
  const k = 1 - smooth((p - 0.05) / 0.04);
  const split = smooth((p - 0.012) / 0.02);
  const w = Math.max(2, Math.floor(15 * k));
  const h = Math.max(2, Math.floor(12 * k));
  const x = baseX;
  const y = groundY - Math.floor(h / 2) + 1;

  ctx.fillStyle = rgbStr(BARK[0]);
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2 + 1, h / 2 + 1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgb(140, 82, 52)';
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (k > 0.6) {
    ctx.fillStyle = 'rgb(200, 134, 88)';
    ctx.fillRect(Math.round(x - w / 4), Math.round(y - h / 4), 4, 2);
  }
  if (split > 0) {
    ctx.strokeStyle = rgbStr(BARK[0]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - h / 2);
    ctx.lineTo(x + 2, y - h / 2 + Math.floor(h * 0.7 * split));
    ctx.stroke();
  }
}

/**
 * Stateful renderer that caches the procedural tree onto an off-screen canvas
 * whenever `progress` changes and draws lightweight drifting canopy petals every frame.
 */
export class LoveTreeRenderer {
  private bp: Blueprint;
  private sprites: FlowerSprites;
  private cacheCanvas: HTMLCanvasElement;
  private cacheCtx: CanvasRenderingContext2D;
  private cachedP: number | null = null;
  private cachedW = 0;
  private cachedH = 0;
  private cachedBaseX = 0;
  private cachedGroundY = 0;
  private lastRebuildMs = 0;

  constructor(seed = TREE_SEED) {
    this.bp = new Blueprint(seed);
    this.sprites = createFlowerSprites();
    this.cacheCanvas = document.createElement('canvas');
    this.cacheCtx = this.cacheCanvas.getContext('2d')!;
  }

  renderTreeAndDrifters(
    targetCtx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    baseX: number,
    groundY: number,
    p: number,
    clockSec: number,
    minRebuildIntervalMs = 33
  ) {
    const sizeChanged =
      this.cachedW !== viewW ||
      this.cachedH !== viewH ||
      this.cachedBaseX !== baseX ||
      this.cachedGroundY !== groundY;
    const progressChanged = this.cachedP === null || Math.abs(this.cachedP - p) >= 0.0012;
    const nowPerf = performance.now();
    const intervalElapsed = nowPerf - this.lastRebuildMs >= minRebuildIntervalMs;

    if (sizeChanged || this.cachedP === null || (progressChanged && (intervalElapsed || p === 0 || p === 1))) {
      if (this.cacheCanvas.width !== viewW || this.cacheCanvas.height !== viewH) {
        this.cacheCanvas.width = viewW;
        this.cacheCanvas.height = viewH;
      }
      const c = this.cacheCtx;
      c.clearRect(0, 0, viewW, viewH);
      c.imageSmoothingEnabled = false;

      const shapes = develop(this.bp, p, baseX, groundY);
      drawGround(c, this.bp, p, baseX, groundY);
      drawBlossoms(c, this.bp, shapes, p, false, this.sprites);
      drawRoots(c, p, baseX, groundY);
      drawWood(c, shapes, p);
      drawLeaves(c, this.bp, shapes, p);
      drawBlossoms(c, this.bp, shapes, p, true, this.sprites);
      drawSeed(c, p, baseX, groundY);

      this.cachedP = p;
      this.cachedW = viewW;
      this.cachedH = viewH;
      this.cachedBaseX = baseX;
      this.cachedGroundY = groundY;
      this.lastRebuildMs = nowPerf;
    }

    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(this.cacheCanvas, 0, 0);

    // Draw drifting canopy petals around the tree
    const count = Math.floor(this.bp.drifters.length * smooth((p - 0.45) / 0.5));
    const reach = curve(
      [
        [0, 0.3],
        [0.5, 0.6],
        [1, 1],
      ],
      p
    );
    for (let i = 0; i < count; i++) {
      const d = this.bp.drifters[i];
      const t = (clockSec / d.period + d.phase) % 1.0;
      const x = baseX + d.x0 * reach + Math.sin(t * 9 + d.phase * 6) * d.sway;
      const y = groundY + d.y0 * reach * (1 - t);
      const flip = Math.floor(t * 30) % 2;
      targetCtx.fillStyle = rgbStr(FRONT_PINK[d.tone]);
      targetCtx.fillRect(Math.round(x), Math.round(y), 3 - flip, 2 + flip);
    }
  }
}
