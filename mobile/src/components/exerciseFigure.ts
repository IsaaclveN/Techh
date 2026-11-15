export type Pt = { x: number; y: number };

export type Prim =
  | { k: 'line'; a: Pt; b: Pt; w: number; c: string; o?: number }
  | { k: 'dot'; p: Pt; r: number; c: string; o?: number }
  | { k: 'path'; d: string; c?: string; s?: string; w?: number; o?: number }
  | { k: 'rect'; x: number; y: number; w: number; h: number; r: number; c: string; o?: number }
  | { k: 'oval'; p: Pt; rx: number; ry: number; c: string; o?: number };

export type Theme = { color: string; line: string; accent?: string; bg?: string };

export type Variant =
  | 'birddog'
  | 'bounce'
  | 'bridge'
  | 'buttkick'
  | 'crunch'
  | 'highknees'
  | 'march'
  | 'plank'
  | 'rest'
  | 'spin'
  | 'squat'
  | 'stretch'
  | 'sway'
  | 'wallpush';

type FootMode = 'auto' | 'flat' | 'point';

type SidePose = {
  hx: number;
  torso: number;
  bend: number;
  neck: number;
  aN: number;
  fN: number;
  hN: number;
  aF: number;
  fF: number;
  hF: number;
  tN: number;
  sN: number;
  tF: number;
  sF: number;
  lift: number;
  breath: number;
  footX?: number;
  plant?: number;
  reach?: [number, number];
  spread?: number;
  elbow?: number;
  flare?: number;
  foot?: FootMode;
};

type FrontPose = {
  hx: number;
  torso: number;
  aL: number;
  fL: number;
  xL: number;
  aR: number;
  fR: number;
  xR: number;
  tL: number;
  sL: number;
  kL: number;
  tR: number;
  sR: number;
  kR: number;
  lift: number;
};

type Rhythm = [number, number, number];

type Config = { ms: number; rhythm?: Rhythm; mat?: boolean; wall?: boolean } & (
  | { kind: 'side'; a: SidePose; b: SidePose; alt?: SidePose; gait?: { duty: number; hop: number } }
  | { kind: 'front'; a: FrontPose; b: FrontPose; hop?: number; circles?: boolean; step?: boolean }
);

export const WIDTH = 220;
export const HEIGHT = 200;
const GROUND = 176;

const LEN = { torso: 42, lumbar: 19, upper: 25, fore: 23, hand: 6, thigh: 34, shin: 33, foot: 10, neck: 15.5 };
const LEG = LEN.thigh + LEN.shin;
const ARM = LEN.upper + LEN.fore + LEN.hand;
const EDGE = 2.6;
const SOLE = 3.2;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (x: number) => x * x * (3 - 2 * x);
const dir = (a: number): Pt => ({ x: Math.sin(rad(a)), y: Math.cos(rad(a)) });
const along = (p: Pt, v: Pt, k: number): Pt => ({ x: p.x + v.x * k, y: p.y + v.y * k });
const quarter = (v: Pt): Pt => ({ x: -v.y, y: v.x });
const unit = (v: Pt): Pt => {
  const l = Math.hypot(v.x, v.y);
  return l < 0.001 ? { x: 1, y: 0 } : { x: v.x / l, y: v.y / l };
};
const between = (a: Pt, b: Pt): Pt => unit({ x: b.x - a.x, y: b.y - a.y });
const pt = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

function channels(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());

  if (!m) {
    return null;
  }

  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];

  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function tone(color: string, bg: string, k: number): string {
  const a = channels(color);
  const b = channels(bg);

  if (!a || !b) {
    return color;
  }

  return `#${a.map((v, i) => Math.round(mix(v, b[i], k)).toString(16).padStart(2, '0')).join('')}`;
}

function cap(a: Pt, b: Pt, ra: number, rb: number): string {
  const n = quarter(between(a, b));

  return (
    `M ${pt(along(a, n, ra))} L ${pt(along(b, n, rb))} A ${rb} ${rb} 0 0 0 ${pt(along(b, n, -rb))} ` +
    `L ${pt(along(a, n, -ra))} A ${ra} ${ra} 0 0 0 ${pt(along(a, n, ra))} Z `
  );
}

function ring(c: Pt, rx: number, ry = rx): string {
  const right = { x: c.x + rx, y: c.y };
  const left = { x: c.x - rx, y: c.y };

  return `M ${pt(right)} A ${rx} ${ry} 0 1 0 ${pt(left)} A ${rx} ${ry} 0 1 0 ${pt(right)} Z `;
}

const fill = (d: string, c: string): Prim => ({ k: 'path', d, c });
const cut = (d: string, bg: string): Prim => ({ k: 'path', d, c: bg, s: bg, w: EDGE });

function blend<T extends object>(a: T, b: T, t: number): T {
  const out: Record<string, unknown> = {};
  const from = a as Record<string, unknown>;
  const to = b as Record<string, unknown>;

  for (const key of Object.keys(from)) {
    const x = from[key];
    const y = to[key];

    if (Array.isArray(x) && Array.isArray(y)) {
      out[key] = x.map((v: number, i) => mix(v, y[i], t));
    } else if (typeof x === 'number' && typeof y === 'number') {
      out[key] = mix(x, y, t);
    } else {
      out[key] = x;
    }
  }

  return out as T;
}

function footAngle(shin: number, mode: FootMode) {
  if (mode === 'flat') {
    return 90;
  }
  if (mode === 'point') {
    return shin;
  }

  const w = smooth(clamp((Math.abs(shin) - 30) / 30, 0, 1));

  return 90 * (1 - w) + (shin + 90) * w;
}

function sideLeg(hip: Pt, thigh: number, shin: number, mode: FootMode) {
  const knee = along(hip, dir(thigh), LEN.thigh);
  const ankle = along(knee, dir(shin), LEN.shin);
  const toe = dir(footAngle(shin, mode));

  return { knee, ankle, heel: along(ankle, toe, -2.5), tip: along(ankle, toe, LEN.foot) };
}

function sideArm(origin: Pt, upper: number, fore: number, wrist = 0, k = 1) {
  const elbow = along(origin, dir(upper), LEN.upper * k);
  const hand = along(elbow, dir(fore), LEN.fore * k);

  return { elbow, hand, tip: along(hand, dir(fore + wrist), LEN.hand * k) };
}

function twoBone(origin: Pt, target: Pt, first: number, second: number, flip: number) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const d = clamp(Math.hypot(dx, dy), 4, first + second - 0.5);
  const cos = (first ** 2 + d * d - second ** 2) / (2 * first * d);
  const a = Math.atan2(dy, dx) + flip * Math.acos(clamp(cos, -1, 1));
  const joint = { x: origin.x + Math.cos(a) * first, y: origin.y + Math.sin(a) * first };
  const v = between(joint, target);

  return { joint, end: along(joint, v, second), v };
}

function reachArm(origin: Pt, target: Pt, flip = 1) {
  const { joint, end, v } = twoBone(origin, target, LEN.upper, LEN.fore, flip);

  return { elbow: joint, hand: end, tip: along(end, v, LEN.hand) };
}

function plantLeg(hip: Pt, target: Pt) {
  const { joint, end } = twoBone(hip, target, LEN.thigh, LEN.shin, -1);
  const toe = dir(90);

  return { knee: joint, ankle: end, heel: along(end, toe, -2.5), tip: along(end, toe, LEN.foot) };
}

type SideLeg = ReturnType<typeof sideLeg>;
type Arm = ReturnType<typeof sideArm>;

function armShape(origin: Pt, arm: Arm): string {
  return (
    ring(origin, 5.6) +
    cap(origin, arm.elbow, 5.4, 4.2) +
    cap(arm.elbow, arm.hand, 4.2, 3.1) +
    cap(arm.hand, arm.tip, 3.4, 2.7)
  );
}

function sideLegShape(hip: Pt, leg: SideLeg): string {
  const down = between(leg.knee, leg.ankle);
  const back = quarter(down);

  return (
    cap(hip, leg.knee, 8.3, 5.6) +
    cap(leg.knee, leg.ankle, 5.5, 3.4) +
    cap(along(along(leg.knee, down, 5), back, 1.6), along(along(leg.knee, down, 19), back, 0.9), 5.3, 3.7) +
    cap(leg.heel, leg.tip, SOLE, 2.3)
  );
}

function headShape(c: Pt, up: Pt, face: Pt): string {
  return cap(along(c, up, 2.4), along(along(c, up, -3.8), face, 1.8), 8.3, 6.1);
}

function solveSide(p: SidePose) {
  const mode = p.foot ?? 'auto';
  const u = dir(p.torso);
  const u2 = dir(p.torso + p.bend);
  const uh = dir(p.torso + p.bend + p.neck);
  const hip0 = { x: p.hx, y: 0 };
  const mid0 = along(hip0, u, LEN.lumbar);
  const sh0 = along(mid0, u2, LEN.torso - LEN.lumbar);
  const head0 = along(sh0, uh, LEN.neck);
  const nl0 = sideLeg(hip0, p.tN, p.sN, mode);
  const fl0 = sideLeg(hip0, p.tF, p.sF, mode);
  const na0 = sideArm(sh0, p.aN, p.fN, p.hN, p.flare);
  const fa0 = sideArm(sh0, p.aF, p.fF, p.hF, p.flare);
  const plant = p.plant;

  const bearing: [Pt, number][] = [
    [hip0, 9.6],
    [mid0, 7.8],
    [sh0, 7.8],
    [head0, 8.3],
  ];

  if (plant === undefined) {
    for (const leg of [nl0, fl0]) {
      bearing.push([leg.tip, 2.4], [leg.heel, SOLE], [leg.knee, 5.1]);
    }
  }
  if (!p.reach) {
    for (const arm of [na0, fa0]) {
      bearing.push([arm.elbow, 3.8], [arm.hand, 3.1], [arm.tip, 2.6]);
    }
  }

  const dy = GROUND - Math.max(...bearing.map(([q, r]) => q.y + r)) - p.lift;
  const dx = p.footX === undefined || plant !== undefined ? 0 : p.footX - nl0.ankle.x;
  const mv = (q: Pt): Pt => ({ x: q.x + dx, y: q.y + dy });
  const mvLeg = (l: SideLeg): SideLeg => ({ knee: mv(l.knee), ankle: mv(l.ankle), heel: mv(l.heel), tip: mv(l.tip) });
  const mvArm = (a: Arm): Arm => ({ elbow: mv(a.elbow), hand: mv(a.hand), tip: mv(a.tip) });

  const hip = mv(hip0);
  const mid = mv(mid0);
  const sh = mv(sh0);
  const skull = mv(head0);
  let nl = mvLeg(nl0);
  let fl = mvLeg(fl0);
  let na = mvArm(na0);
  let fa = mvArm(fa0);

  if (plant !== undefined) {
    nl = plantLeg(hip, { x: plant, y: GROUND - SOLE });
    fl = nl;
  }

  if (p.reach) {
    const target = { x: nl.ankle.x + p.reach[0], y: nl.ankle.y + p.reach[1] };

    na = reachArm(sh, target, p.elbow ?? 1);
    fa = reachArm(sh, { x: target.x, y: target.y + (p.spread ?? 4) }, p.elbow ?? 1);
  }

  return { u, u2, uh, hip, mid, sh, skull, nl, fl, na, fa };
}

function buildSide(p: SidePose, theme: Required<Theme>): Prim[] {
  const { u, u2, uh, hip, mid, sh, skull, nl, fl, na, fa } = solveSide(p);
  const front = quarter(u);
  const front2 = quarter(u2);
  const far = tone(theme.color, theme.bg, 0.55);
  const trunk =
    ring(along(hip, front, -1.4), 8.6) +
    cap(hip, mid, 8, 7.2 + 0.4 * p.breath) +
    cap(mid, along(along(mid, u2, 15.5), front2, 1.8), 7.4 + 0.4 * p.breath, 9.4 + 0.9 * p.breath) +
    cap(along(sh, u2, -1), along(skull, uh, -5), 4.3, 3.8) +
    headShape(skull, uh, quarter(uh));
  const body = trunk + sideLegShape(hip, nl);
  const nearArm = armShape(sh, na);

  return [
    fill(armShape(sh, fa), far),
    fill(sideLegShape(hip, fl), far),
    cut(body, theme.bg),
    fill(body, theme.color),
    cut(nearArm, theme.bg),
    fill(nearArm, theme.color),
  ];
}

function frontLeg(hip: Pt, thigh: number, shin: number, side: number, k: number) {
  const knee = along(hip, dir(thigh), LEN.thigh * k);
  const ankle = along(knee, dir(shin), LEN.shin * k);

  return { knee, ankle, tip: { x: ankle.x + side * 5, y: ankle.y + 1 } };
}

type FrontLeg = ReturnType<typeof frontLeg>;

function frontLegShape(hip: Pt, leg: FrontLeg): string {
  return cap(hip, leg.knee, 8.2, 5.6) + cap(leg.knee, leg.ankle, 5.5, 3.5) + cap(leg.ankle, leg.tip, 3.5, 3);
}

function solveFront(p: FrontPose) {
  const u = dir(p.torso);
  const r = quarter(u);
  const hl0 = { x: p.hx - 8, y: 0 };
  const hr0 = { x: p.hx + 8, y: 0 };
  const ll0 = frontLeg(hl0, p.tL, p.sL, -1, p.kL);
  const lr0 = frontLeg(hr0, p.tR, p.sR, 1, p.kR);
  const dy = GROUND - Math.max(ll0.ankle.y, lr0.ankle.y) - 3.9 - p.lift;
  const mv = (q: Pt): Pt => ({ x: q.x, y: q.y + dy });
  const mvLeg = (l: FrontLeg): FrontLeg => ({ knee: mv(l.knee), ankle: mv(l.ankle), tip: mv(l.tip) });

  const hl = mv(hl0);
  const hr = mv(hr0);
  const hip = { x: p.hx, y: hl.y };
  const at = (side: number, up: number) => along(along(hip, u, up), r, side);
  const sm = along(hip, u, LEN.torso);
  const shoulderL = at(-16.5, LEN.torso - 1);
  const shoulderR = at(16.5, LEN.torso - 1);

  return {
    u,
    at,
    hl,
    hr,
    sm,
    shoulderL,
    shoulderR,
    skull: along(sm, u, LEN.neck),
    legL: mvLeg(ll0),
    legR: mvLeg(lr0),
    armL: sideArm(shoulderL, p.aL, p.fL, 0, p.xL),
    armR: sideArm(shoulderR, p.aR, p.fR, 0, p.xR),
  };
}

function buildFront(p: FrontPose, theme: Required<Theme>): Prim[] {
  const { u, at, hl, hr, sm, shoulderL, shoulderR, skull, legL, legR, armL, armR } = solveFront(p);
  const outline = [at(-11, -2), at(-10.4, 14), at(-13.8, 30), at(-16, 41), at(16, 41), at(13.8, 30), at(10.4, 14), at(11, -2)];
  const chest = `M ${outline.map(pt).join(' L ')} Z`;
  const body =
    cap(hl, hr, 8.3, 8.3) +
    cap(sm, along(skull, u, -5), 4.3, 3.9) +
    cap(along(skull, u, 2.4), along(skull, u, -3.8), 8.1, 6.4) +
    frontLegShape(hl, legL) +
    frontLegShape(hr, legR);
  const left = armShape(shoulderL, armL);
  const right = armShape(shoulderR, armR);

  return [
    cut(chest, theme.bg),
    cut(body, theme.bg),
    { k: 'path', d: chest, c: theme.color, s: theme.color, w: 1.2 },
    fill(body, theme.color),
    cut(left, theme.bg),
    fill(left, theme.color),
    cut(right, theme.bg),
    fill(right, theme.color),
  ];
}

const side = (o: Partial<SidePose>): SidePose => ({
  hx: 110,
  torso: 180,
  bend: 0,
  neck: 0,
  aN: 2,
  fN: 12,
  hN: 0,
  aF: 2,
  fF: 12,
  hF: 0,
  tN: 0,
  sN: 0,
  tF: 0,
  sF: 0,
  lift: 0,
  breath: 0,
  ...o,
});

const front = (o: Partial<FrontPose>): FrontPose => ({
  hx: 110,
  torso: 180,
  aL: -7,
  fL: -4,
  xL: 1,
  aR: 7,
  fR: 4,
  xR: 1,
  tL: -3,
  sL: -1,
  kL: 1,
  tR: 3,
  sR: 1,
  kR: 1,
  lift: 0,
  ...o,
});

const HOLD: Rhythm = [0.4, 0.5, 0.9];

const lying = { hx: 128, torso: -87.5, neck: -4, plant: 166 };
const temples = { flare: 0.6, aN: -154, fN: -32, aF: -174, fF: -42 };
const floorArms = { reach: [-33.5, -2.2] as [number, number], spread: 0, elbow: -1 };
const allFours = { hx: 96, torso: 107, neck: 10, sN: -90, sF: -90, aN: 0, fN: 0, hN: 90, aF: 0, fF: 0, hF: 90, foot: 'point' as const };
const prone = { hx: 98, torso: 98.8, neck: 12, tN: -81.2, sN: -81.2, tF: -81.2, sF: -81.2, aN: 0, fN: 90, aF: 0, fF: 90 };

export const VARIANTS: Record<Variant, Config> = {
  march: {
    kind: 'side',
    ms: 1300,
    gait: { duty: 0.44, hop: 0 },
    a: side({}),
    b: side({ tN: 80, sN: 4, aN: -30, fN: -6, aF: 40, fF: 98 }),
  },
  highknees: {
    kind: 'side',
    ms: 700,
    gait: { duty: 0.56, hop: 5 },
    a: side({ torso: 177 }),
    b: side({ torso: 177, tN: 100, sN: -2, aN: -44, fN: 28, aF: 46, fF: 130 }),
  },
  buttkick: {
    kind: 'side',
    ms: 760,
    gait: { duty: 0.56, hop: 4 },
    a: side({ torso: 174 }),
    b: side({ torso: 174, tN: 6, sN: -136, aN: -36, fN: 26, aF: 38, fF: 114 }),
  },
  squat: {
    kind: 'side',
    ms: 3000,
    rhythm: [0.42, 0.52, 0.92],
    a: side({ footX: 104, aN: 8, fN: 20, aF: 8, fF: 20 }),
    b: side({
      footX: 104,
      torso: 147,
      bend: 6,
      neck: 22,
      tN: 84,
      sN: -30,
      tF: 84,
      sF: -30,
      aN: 88,
      fN: 94,
      aF: 88,
      fF: 94,
    }),
  },
  spin: {
    kind: 'front',
    ms: 1800,
    circles: true,
    a: front({ aL: -90, fL: -90, aR: 90, fR: 90, tL: -5, sL: -3, tR: 5, sR: 3 }),
    b: front({ aL: -90, fL: -90, aR: 90, fR: 90, tL: -5, sL: -3, tR: 5, sR: 3 }),
  },
  wallpush: {
    kind: 'side',
    ms: 2600,
    rhythm: [0.42, 0.5, 0.9],
    wall: true,
    a: side({ torso: 168, neck: 8, tN: -12, sN: -12, tF: -12, sF: -12, footX: 70, reach: [68, -98] }),
    b: side({ torso: 156, neck: 8, tN: -24, sN: -24, tF: -24, sF: -24, footX: 70, reach: [68, -98] }),
  },
  plank: {
    kind: 'side',
    ms: 3600,
    mat: true,
    a: side({ ...prone }),
    b: side({ ...prone, breath: 1 }),
  },
  crunch: {
    kind: 'side',
    ms: 3200,
    rhythm: [0.36, 0.5, 0.88],
    mat: true,
    a: side({ ...lying, ...temples }),
    b: side({ ...lying, ...temples, bend: -32, aN: -186, fN: -64, aF: -206, fF: -74 }),
  },
  bridge: {
    kind: 'side',
    ms: 3200,
    rhythm: [0.34, 0.56, 0.9],
    mat: true,
    a: side({ ...lying, ...floorArms }),
    b: side({ ...lying, ...floorArms, hx: 124.8, torso: -64, bend: -6, neck: -21 }),
  },
  birddog: {
    kind: 'side',
    ms: 6400,
    rhythm: [0.34, 0.66, 0.96],
    mat: true,
    a: side({ ...allFours }),
    b: side({ ...allFours, tF: -92, sF: -92, aN: 96, fN: 96, hN: 0 }),
    alt: side({ ...allFours, tN: -92, sN: -92, aF: 96, fF: 96, hF: 0 }),
  },
  bounce: {
    kind: 'front',
    ms: 1000,
    hop: 7,
    a: front({ aL: -14, fL: -10, aR: 14, fR: 10 }),
    b: front({ aL: -158, fL: -168, aR: 158, fR: 168, tL: -22, sL: -22, tR: 22, sR: 22 }),
  },
  stretch: {
    kind: 'front',
    ms: 6000,
    rhythm: [0.3, 0.5, 0.8],
    a: front({ torso: 167, aL: 176, fL: 148, aR: 32, fR: -48, tL: -7, sL: -5, tR: 7, sR: 5 }),
    b: front({ torso: 193, aL: 328, fL: 408, aR: 184, fR: 212, tL: -7, sL: -5, tR: 7, sR: 5 }),
  },
  sway: {
    kind: 'front',
    ms: 2200,
    step: true,
    a: front({}),
    b: front({}),
  },
  rest: {
    kind: 'front',
    ms: 3600,
    a: front({}),
    b: front({ aL: -12, fL: -8, aR: 12, fR: 8, lift: 1.5 }),
  },
};

function ease(t: number, rhythm?: Rhythm) {
  if (!rhythm) {
    return (1 - Math.cos(2 * Math.PI * t)) / 2;
  }

  const [rise, top, fall] = rhythm;

  if (t < rise) {
    return smooth(t / rise);
  }
  if (t < top) {
    return 1;
  }
  if (t < fall) {
    return 1 - smooth((t - top) / (fall - top));
  }

  return 0;
}

function stride(t: number, duty: number) {
  const phase = ((((t - 0.25) % 1) + 1.5) % 1) - 0.5;
  const x = Math.abs(phase) / (duty / 2);

  return x >= 1 ? 0 : Math.cos((Math.PI / 2) * x) ** 1.5;
}

export function stillAt(variant: Variant): number {
  const cfg = VARIANTS[variant];

  if (cfg.kind === 'side' && cfg.gait) {
    return 0.25;
  }
  if (cfg.kind === 'front' && cfg.step) {
    return 0.25;
  }
  if (cfg.kind === 'front' && cfg.circles) {
    return 0;
  }

  const peak = cfg.rhythm ? (cfg.rhythm[0] + cfg.rhythm[1]) / 2 : 0.5;

  return cfg.kind === 'side' && cfg.alt ? peak / 2 : peak;
}

function sidePose(cfg: Extract<Config, { kind: 'side' }>, t: number): SidePose {
  if (cfg.gait) {
    const pose = blend(cfg.a, cfg.b, 0);
    const near = stride(t, cfg.gait.duty);
    const away = stride(t + 0.5, cfg.gait.duty);
    const k = (Math.sin(2 * Math.PI * t) + 1) / 2;

    pose.tN = mix(cfg.a.tN, cfg.b.tN, near);
    pose.sN = mix(cfg.a.sN, cfg.b.sN, near);
    pose.tF = mix(cfg.a.tN, cfg.b.tN, away);
    pose.sF = mix(cfg.a.sN, cfg.b.sN, away);
    pose.aN = mix(cfg.b.aF, cfg.b.aN, k);
    pose.fN = mix(cfg.b.fF, cfg.b.fN, k);
    pose.aF = mix(cfg.b.aN, cfg.b.aF, k);
    pose.fF = mix(cfg.b.fN, cfg.b.fF, k);
    pose.lift = cfg.gait.hop * Math.cos(2 * Math.PI * t) ** 2;

    return pose;
  }

  if (cfg.alt) {
    return blend(cfg.a, t < 0.5 ? cfg.b : cfg.alt, ease((t * 2) % 1, cfg.rhythm ?? HOLD));
  }

  return blend(cfg.a, cfg.b, ease(t, cfg.rhythm));
}

const STEP = { left: 85, right: 135, gap: 16, travel: 0.82, out: 4.5, close: 3 };

function stepPose(pose: FrontPose, t: number) {
  const q = (((t % 1) + 1) % 1) * 4;
  const phase = Math.floor(q) % 4;
  const u = Math.min(1, (q - phase) / STEP.travel);
  const s = smooth(u);
  const arc = Math.sin(Math.PI * u) ** 2;
  const sway = Math.sin(2 * Math.PI * t);
  let lx = STEP.left;
  let rx = STEP.right;
  let lUp = 0;
  let rUp = 0;

  if (phase === 0) {
    rx = mix(STEP.left + STEP.gap, STEP.right, s);
    rUp = STEP.out * arc;
  } else if (phase === 1) {
    lx = mix(STEP.left, STEP.right - STEP.gap, s);
    lUp = STEP.close * arc;
  } else if (phase === 2) {
    lx = mix(STEP.right - STEP.gap, STEP.left, s);
    lUp = STEP.out * arc;
  } else {
    rx = mix(STEP.right, STEP.left + STEP.gap, s);
    rUp = STEP.close * arc;
  }

  const hx = (STEP.left + STEP.right) / 2 - ((STEP.right - STEP.left - STEP.gap) / 2) * Math.cos(2 * Math.PI * t);
  const dl = lx - (hx - STEP.gap / 2);
  const dr = rx - (hx + STEP.gap / 2);
  const height = Math.sqrt(LEG ** 2 - Math.max(Math.abs(dl), Math.abs(dr)) ** 2) - 0.6;

  pose.hx = hx;
  pose.torso = 180 - 2.5 * sway;
  pose.tL = pose.sL = deg(Math.atan2(dl, height - lUp));
  pose.kL = Math.hypot(dl, height - lUp) / LEG;
  pose.tR = pose.sR = deg(Math.atan2(dr, height - rUp));
  pose.kR = Math.hypot(dr, height - rUp) / LEG;
  pose.aL = -10 - 8 * sway;
  pose.fL = pose.aL + 14;
  pose.aR = 10 - 8 * sway;
  pose.fR = pose.aR - 14;
  pose.lift = 0;
}

const ORBIT = { rx: 6, ry: 12 };

function circlePose(pose: FrontPose, t: number, accent: string): Prim[] {
  const still = solveFront(pose);
  const turn = 2 * Math.PI * t;
  const guides: Prim[] = [];

  for (const flip of [-1, 1]) {
    const shoulder = flip < 0 ? still.shoulderL : still.shoulderR;
    const rest = flip < 0 ? still.armL.tip : still.armR.tip;
    const c = { x: rest.x - flip * ORBIT.rx, y: rest.y };
    const tip = { x: c.x + flip * ORBIT.rx * Math.cos(turn), y: c.y - ORBIT.ry * Math.sin(turn) };
    const angle = deg(Math.atan2(tip.x - shoulder.x, tip.y - shoulder.y));
    const scale = Math.hypot(tip.x - shoulder.x, tip.y - shoulder.y) / ARM;

    if (flip < 0) {
      pose.aL = pose.fL = angle;
      pose.xL = scale;
    } else {
      pose.aR = pose.fR = angle;
      pose.xR = scale;
    }

    guides.push(
      { k: 'path', d: ring(c, ORBIT.rx, ORBIT.ry), s: accent, w: 1.5, o: 0.55 },
      { k: 'dot', p: tip, r: 2.4, c: accent },
    );
  }

  return guides;
}

function shadow(x: number, lift: number, theme: Theme): Prim[] {
  const grow = Math.max(0.6, 1 - lift / 30);

  return [{ k: 'oval', p: { x, y: GROUND + 2 }, rx: 32 * grow, ry: 3, c: theme.line, o: 0.22 }];
}

export function scene(variant: Variant, t: number, theme: Theme): Prim[] {
  const cfg = VARIANTS[variant];
  const full: Required<Theme> = { ...theme, accent: theme.accent ?? theme.color, bg: theme.bg ?? '#FFFFFF' };
  const backdrop: Prim[] = [
    { k: 'line', a: { x: 22, y: GROUND + 1 }, b: { x: 198, y: GROUND + 1 }, w: 1.5, c: full.line, o: 0.4 },
  ];

  if (cfg.mat) {
    backdrop.push({ k: 'rect', x: 20, y: GROUND, w: 180, h: 5, r: 2.5, c: full.accent });
  }

  if (cfg.kind === 'front') {
    const e = ease(t, cfg.rhythm);
    const pose = blend(cfg.a, cfg.b, e);
    let guides: Prim[] = [];

    if (cfg.hop) {
      pose.lift = cfg.hop * 4 * e * (1 - e);
    }
    if (cfg.step) {
      stepPose(pose, t);
    }
    if (cfg.circles) {
      guides = circlePose(pose, t, full.accent);
    }

    return [...backdrop, ...shadow(pose.hx, pose.lift, full), ...buildFront(pose, full), ...guides];
  }

  const pose = sidePose(cfg, t);

  if (cfg.wall && pose.footX !== undefined && pose.reach) {
    backdrop.push({ k: 'rect', x: pose.footX + pose.reach[0] + 8, y: 30, w: 6, h: GROUND - 30, r: 3, c: full.accent });
  }

  const shade = cfg.mat ? [] : shadow(pose.footX === undefined ? pose.hx : pose.footX + 18, pose.lift, full);

  return [...backdrop, ...shade, ...buildSide(pose, full)];
}
