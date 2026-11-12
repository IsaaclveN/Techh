export type Pt = { x: number; y: number };

export type Prim =
  | { k: 'line'; a: Pt; b: Pt; w: number; c: string; o?: number }
  | { k: 'dot'; p: Pt; r: number; c: string; o?: number }
  | { k: 'path'; d: string; c?: string; s?: string; w?: number; o?: number }
  | { k: 'rect'; x: number; y: number; w: number; h: number; r: number; c: string; o?: number }
  | { k: 'oval'; p: Pt; rx: number; ry: number; c: string; o?: number };

export type Theme = { color: string; line: string };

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

type SidePose = {
  hx: number;
  torso: number;
  neck: number;
  aN: number;
  fN: number;
  aF: number;
  fF: number;
  tN: number;
  sN: number;
  tF: number;
  sF: number;
  lift: number;
  footX?: number;
  reach?: [number, number];
};

type FrontPose = {
  hx: number;
  torso: number;
  aL: number;
  fL: number;
  aR: number;
  fR: number;
  tL: number;
  sL: number;
  tR: number;
  sR: number;
  lift: number;
};

type Config = { ms: number; bob?: number; spin?: boolean; mat?: boolean; wall?: boolean } & (
  | { kind: 'side'; a: SidePose; b: SidePose }
  | { kind: 'front'; a: FrontPose; b: FrontPose }
);

export const WIDTH = 220;
export const HEIGHT = 190;
const GROUND = 160;

const MAT = '#2F6FBF';

const LEN = { torso: 44, upper: 24, fore: 21, thigh: 30, shin: 30 };
const STROKE = 6.5;

const rad = (d: number) => (d * Math.PI) / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const dir = (a: number): Pt => ({ x: Math.sin(rad(a)), y: Math.cos(rad(a)) });
const along = (p: Pt, v: Pt, k: number): Pt => ({ x: p.x + v.x * k, y: p.y + v.y * k });
const quarter = (v: Pt): Pt => ({ x: -v.y, y: v.x });
const unit = (v: Pt): Pt => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};
const pt = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
const bone = (a: Pt, b: Pt, c: string, w = STROKE): Prim => ({ k: 'line', a, b, w, c });
const chain = (points: Pt[], c: string, o = 1, w = STROKE): Prim => ({
  k: 'path',
  d: `M ${points.map(pt).join(' L ')}`,
  s: c,
  w,
  o,
});

function blend<T extends Record<string, number | number[] | undefined>>(a: T, b: T, t: number): T {
  const out: Record<string, number | number[] | undefined> = {};

  for (const key of Object.keys(a)) {
    const x = a[key];
    const y = b[key];

    if (Array.isArray(x) && Array.isArray(y)) {
      out[key] = x.map((v, i) => mix(v, y[i], t));
    } else if (typeof x === 'number' && typeof y === 'number') {
      out[key] = mix(x, y, t);
    } else {
      out[key] = x;
    }
  }

  return out as T;
}

function footAngle(shin: number) {
  const w = Math.min(1, Math.max(0, (Math.abs(shin) - 30) / 30));

  return 90 * (1 - w) + (shin + 90) * w;
}

function sideLeg(hip: Pt, thigh: number, shin: number) {
  const knee = along(hip, dir(thigh), LEN.thigh);
  const ankle = along(knee, dir(shin), LEN.shin);

  return { knee, ankle, tip: along(ankle, dir(footAngle(shin)), 9) };
}

function sideArm(origin: Pt, upper: number, fore: number) {
  const elbow = along(origin, dir(upper), LEN.upper);

  return { elbow, hand: along(elbow, dir(fore), LEN.fore) };
}

function reachArm(origin: Pt, target: Pt) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), 4), LEN.upper + LEN.fore - 0.5);
  const cos = (LEN.upper ** 2 + d * d - LEN.fore ** 2) / (2 * LEN.upper * d);
  const a = Math.atan2(dy, dx) + Math.acos(Math.min(1, Math.max(-1, cos)));
  const elbow = { x: origin.x + Math.cos(a) * LEN.upper, y: origin.y + Math.sin(a) * LEN.upper };
  const v = unit({ x: target.x - elbow.x, y: target.y - elbow.y });

  return { elbow, hand: along(elbow, v, LEN.fore) };
}

type SideLeg = ReturnType<typeof sideLeg>;
type Arm = ReturnType<typeof sideArm>;

const GLOSS = '#FFFFFF';

function armPrims(origin: Pt, arm: Arm, ink: string, near: boolean): Prim[] {
  if (!near) {
    return [chain([origin, arm.elbow, arm.hand], ink, 0.45), { k: 'dot', p: arm.hand, r: 3.6, c: ink, o: 0.45 }];
  }

  return [
    bone(origin, arm.elbow, ink, 7.6),
    bone(arm.elbow, arm.hand, ink, 6.2),
    { k: 'dot', p: arm.hand, r: 3.9, c: ink },
    { k: 'dot', p: arm.elbow, r: 2.6, c: GLOSS, o: 0.3 },
  ];
}

function legPrims(hip: Pt, leg: { knee: Pt; ankle: Pt; tip: Pt }, ink: string, near: boolean): Prim[] {
  if (!near) {
    return [chain([hip, leg.knee, leg.ankle, leg.tip], ink, 0.45)];
  }

  return [
    bone(hip, leg.knee, ink, 8.8),
    bone(leg.knee, leg.ankle, ink, 7),
    bone(leg.ankle, leg.tip, ink, 6),
    { k: 'dot', p: leg.knee, r: 2.6, c: GLOSS, o: 0.3 },
  ];
}

function headPrims(c: Pt, up: Pt, ink: string): Prim[] {
  const f = quarter(up);
  const at = (a: number, b: number) => along(along(c, f, a), up, b);

  return [
    { k: 'dot', p: c, r: 10.5, c: ink },
    { k: 'dot', p: at(-3.8, 6), r: 2.4, c: GLOSS, o: 0.25 },
  ];
}

function buildSide(p: SidePose, ink: string): Prim[] {
  const u = dir(p.torso);
  const uh = dir(p.torso + p.neck);
  const hip0 = { x: p.hx, y: 0 };
  const sh0 = along(hip0, u, LEN.torso);
  const head0 = along(sh0, uh, 18);
  const nl0 = sideLeg(hip0, p.tN, p.sN);
  const fl0 = sideLeg(hip0, p.tF, p.sF);
  const na0 = sideArm(sh0, p.aN, p.fN);
  const fa0 = sideArm(sh0, p.aF, p.fF);

  const bearing: [Pt, number][] = [
    [nl0.tip, 3.5],
    [fl0.tip, 3.5],
    [nl0.ankle, 3.5],
    [fl0.ankle, 3.5],
    [nl0.knee, 3.5],
    [fl0.knee, 3.5],
    [hip0, 4.5],
    [sh0, 4.5],
    [head0, 10],
  ];

  if (!p.reach) {
    bearing.push([na0.elbow, 3.5], [na0.hand, 3.7], [fa0.elbow, 3.5], [fa0.hand, 3.7]);
  }

  const dy = GROUND - Math.max(...bearing.map(([q, r]) => q.y + r)) - p.lift;
  const dx = p.footX === undefined ? 0 : p.footX - nl0.ankle.x;
  const mv = (q: Pt): Pt => ({ x: q.x + dx, y: q.y + dy });
  const mvLeg = (l: SideLeg): SideLeg => ({ knee: mv(l.knee), ankle: mv(l.ankle), tip: mv(l.tip) });
  const mvArm = (a: Arm): Arm => ({ elbow: mv(a.elbow), hand: mv(a.hand) });

  const hip = mv(hip0);
  const sh = mv(sh0);
  const skull = mv(head0);
  const nl = mvLeg(nl0);
  const fl = mvLeg(fl0);

  let na = mvArm(na0);
  let fa = mvArm(fa0);

  if (p.reach) {
    const target = { x: nl.ankle.x + p.reach[0], y: nl.ankle.y + p.reach[1] };

    na = reachArm(sh, target);
    fa = reachArm(sh, { x: target.x, y: target.y + 4 });
  }

  return [
    ...armPrims(sh, fa, ink, false),
    ...legPrims(hip, fl, ink, false),
    bone(hip, sh, ink, 9.5),
    ...legPrims(hip, nl, ink, true),
    bone(sh, skull, ink, 5),
    ...headPrims(skull, dir(p.torso + p.neck), ink),
    ...armPrims(sh, na, ink, true),
  ];
}

function frontLeg(hip: Pt, thigh: number, shin: number, side: number) {
  const knee = along(hip, dir(thigh), LEN.thigh);
  const ankle = along(knee, dir(shin), LEN.shin);

  return { knee, ankle, tip: { x: ankle.x + side * 8, y: ankle.y } };
}

function buildFront(p: FrontPose, ink: string): Prim[] {
  const u = dir(p.torso);
  const r = quarter(u);
  const hl0 = { x: p.hx - 8, y: 0 };
  const hr0 = { x: p.hx + 8, y: 0 };
  const ll0 = frontLeg(hl0, p.tL, p.sL, -1);
  const lr0 = frontLeg(hr0, p.tR, p.sR, 1);
  const dy = GROUND - Math.max(ll0.ankle.y, lr0.ankle.y) - 3.5 - p.lift;
  const mv = (q: Pt): Pt => ({ x: q.x, y: q.y + dy });
  const mvLeg = (l: ReturnType<typeof frontLeg>) => ({ knee: mv(l.knee), ankle: mv(l.ankle), tip: mv(l.tip) });

  const hl = mv(hl0);
  const hr = mv(hr0);
  const ll = mvLeg(ll0);
  const lr = mvLeg(lr0);
  const hip = { x: p.hx, y: hl.y };
  const sm = along(hip, u, LEN.torso);
  const shoulderL = along(sm, r, -14);
  const shoulderR = along(sm, r, 14);
  const skull = along(sm, u, 18);

  return [
    ...legPrims(hl, ll, ink, true),
    ...legPrims(hr, lr, ink, true),
    bone(hip, sm, ink, 9.5),
    bone(shoulderL, shoulderR, ink, 7.5),
    bone(sm, skull, ink, 5),
    ...headPrims(skull, u, ink),
    ...armPrims(shoulderL, sideArm(shoulderL, p.aL, p.fL), ink, true),
    ...armPrims(shoulderR, sideArm(shoulderR, p.aR, p.fR), ink, true),
  ];
}

const side = (o: Partial<SidePose>): SidePose => ({
  hx: 110,
  torso: 180,
  neck: 0,
  aN: 4,
  fN: 14,
  aF: 4,
  fF: 14,
  tN: 0,
  sN: 0,
  tF: 0,
  sF: 0,
  lift: 0,
  ...o,
});

const front = (o: Partial<FrontPose>): FrontPose => ({
  hx: 110,
  torso: 180,
  aL: -8,
  fL: -8,
  aR: 8,
  fR: 8,
  tL: -3,
  sL: -3,
  tR: 3,
  sR: 3,
  lift: 0,
  ...o,
});

export const VARIANTS: Record<Variant, Config> = {
  march: {
    kind: 'side',
    ms: 1200,
    bob: 2,
    a: side({ tN: 82, sN: -8, aN: -35, fN: -10, aF: 55, fF: 100 }),
    b: side({ tF: 82, sF: -8, aN: 55, fN: 100, aF: -35, fF: -10 }),
  },
  highknees: {
    kind: 'side',
    ms: 800,
    bob: 5,
    a: side({ torso: 176, tN: 100, sN: -5, aN: -40, fN: -15, aF: 60, fF: 110 }),
    b: side({ torso: 176, tF: 100, sF: -5, aN: 60, fN: 110, aF: -40, fF: -15 }),
  },
  buttkick: {
    kind: 'side',
    ms: 1000,
    bob: 5,
    a: side({ tN: 10, sN: -150, aN: 50, fN: 110, aF: -40, fF: -20 }),
    b: side({ tF: 10, sF: -150, aN: -40, fN: -20, aF: 50, fF: 110 }),
  },
  squat: {
    kind: 'side',
    ms: 2200,
    a: side({ hx: 100, aN: 25, fN: 60, aF: 25, fF: 60 }),
    b: side({
      hx: 100,
      torso: 150,
      neck: 20,
      tN: 80,
      sN: -35,
      tF: 80,
      sF: -35,
      aN: 92,
      fN: 92,
      aF: 92,
      fF: 92,
    }),
  },
  spin: {
    kind: 'side',
    ms: 2400,
    spin: true,
    a: side({ tN: 5, sN: 0, tF: -5, sF: 0, aN: 0, fN: 0, aF: -40, fF: -40 }),
    b: side({ tN: 5, sN: 0, tF: -5, sF: 0, aN: 360, fN: 360, aF: 320, fF: 320 }),
  },
  wallpush: {
    kind: 'side',
    ms: 2400,
    wall: true,
    a: side({ hx: 100, torso: 155, neck: 25, tN: -25, sN: -25, tF: -25, sF: -25, footX: 55, reach: [89, -88] }),
    b: side({ hx: 100, torso: 137, neck: 25, tN: -43, sN: -43, tF: -43, sF: -43, footX: 55, reach: [89, -88] }),
  },
  plank: {
    kind: 'side',
    ms: 3000,
    mat: true,
    a: side({ hx: 100, torso: 104, neck: 25, tN: -76, sN: -76, tF: -76, sF: -76, aN: 0, fN: 90, aF: 0, fF: 90 }),
    b: side({ hx: 100, torso: 102, neck: 25, tN: -78, sN: -78, tF: -78, sF: -78, aN: 0, fN: 90, aF: 0, fF: 90 }),
  },
  crunch: {
    kind: 'side',
    ms: 2200,
    mat: true,
    a: side({ hx: 125, torso: -90, tN: 125, sN: 35, tF: 120, sF: 30, aN: 85, fN: 85, aF: 85, fF: 85 }),
    b: side({ hx: 125, torso: -125, tN: 125, sN: 35, tF: 120, sF: 30, aN: 60, fN: 60, aF: 60, fF: 60 }),
  },
  bridge: {
    kind: 'side',
    ms: 2400,
    mat: true,
    a: side({ hx: 125, torso: -90, tN: 125, sN: 35, tF: 120, sF: 30, aN: 95, fN: 95, aF: 95, fF: 95 }),
    b: side({ hx: 125, torso: -75, tN: 105, sN: 10, tF: 105, sF: 10, aN: 95, fN: 95, aF: 95, fF: 95 }),
  },
  birddog: {
    kind: 'side',
    ms: 3000,
    mat: true,
    a: side({ hx: 112, torso: 106, neck: 30, tN: 0, sN: -90, tF: 0, sF: -90, aN: 0, fN: 0, aF: 0, fF: 0 }),
    b: side({ hx: 112, torso: 106, neck: 30, tN: 0, sN: -90, tF: -93, sF: -93, aN: 100, fN: 100, aF: 0, fF: 0 }),
  },
  bounce: {
    kind: 'front',
    ms: 1000,
    a: front({ aL: -18, fL: -18, aR: 18, fR: 18, tL: -3, sL: -3, tR: 3, sR: 3 }),
    b: front({ aL: -165, fL: -165, aR: 165, fR: 165, tL: -24, sL: -24, tR: 24, sR: 24, lift: 8 }),
  },
  stretch: {
    kind: 'front',
    ms: 2600,
    a: front({ torso: 190, aL: 192, fL: 192, aR: 192, fR: 192, tL: -6, sL: -6, tR: 6, sR: 6 }),
    b: front({ torso: 170, aL: 168, fL: 168, aR: 168, fR: 168, tL: -6, sL: -6, tR: 6, sR: 6 }),
  },
  sway: {
    kind: 'front',
    ms: 1800,
    bob: 3,
    a: front({ hx: 100, aL: -35, fL: -10, aR: 35, fR: 10, tL: -20, sL: -20, tR: 20, sR: -20 }),
    b: front({ hx: 120, aL: -35, fL: -10, aR: 35, fR: 10, tL: -20, sL: 20, tR: 20, sR: 20 }),
  },
  rest: {
    kind: 'front',
    ms: 3000,
    a: front({ aL: -10, fL: -10, aR: 10, fR: 10 }),
    b: front({ aL: -18, fL: -18, aR: 18, fR: 18, lift: 2 }),
  },
};

function shadow(x: number, lift: number, theme: Theme): Prim[] {
  const grow = Math.max(0.6, 1 - lift / 30);

  return [{ k: 'oval', p: { x, y: GROUND + 3 }, rx: 30 * grow, ry: 3.5, c: theme.line, o: 0.25 }];
}

export function scene(variant: Variant, t: number, theme: Theme): Prim[] {
  const cfg = VARIANTS[variant];
  const e = cfg.spin ? t : (1 - Math.cos(2 * Math.PI * t)) / 2;
  const backdrop: Prim[] = [
    { k: 'dot', p: { x: 110, y: 98 }, r: 78, c: theme.color, o: 0.05 },
    { k: 'dot', p: { x: 110, y: 98 }, r: 62, c: theme.color, o: 0.1 },
  ];

  if (cfg.mat) {
    backdrop.push({ k: 'rect', x: 24, y: GROUND, w: 172, h: 9, r: 4.5, c: MAT });
  } else {
    backdrop.push({ k: 'line', a: { x: 30, y: GROUND + 3 }, b: { x: 190, y: GROUND + 3 }, w: 3, c: theme.line, o: 0.45 });
  }

  const bounce = (cfg.bob ?? 0) * Math.sin(Math.PI * e);

  if (cfg.kind === 'front') {
    const front = blend(cfg.a, cfg.b, e);

    front.lift += bounce;

    return [...backdrop, ...shadow(front.hx, front.lift, theme), ...buildFront(front, theme.color)];
  }

  const pose = blend(cfg.a, cfg.b, e);

  pose.lift += bounce;

  if (cfg.wall && pose.footX !== undefined && pose.reach) {
    backdrop.push({
      k: 'rect',
      x: pose.footX + pose.reach[0] + 4.5,
      y: 40,
      w: 8,
      h: GROUND - 40,
      r: 4,
      c: theme.line,
      o: 0.55,
    });
  }

  const shade = cfg.mat ? [] : shadow(pose.footX === undefined ? pose.hx : pose.footX + 20, pose.lift, theme);

  return [...backdrop, ...shade, ...buildSide(pose, theme.color)];
}
