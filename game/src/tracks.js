export const TRACK_CATALOG = [
  {
    id: 'solmarina',
    name: 'Solmarina Viaduct',
    subtitle: 'Sunlit Coastal Grand Prix',
    theme: 'coast',
    laps: 3,
    halfWidth: 8.2,
    shoulderWidth: 3.2,
    waterLevel: -4.2,
    skyTop: [0.11, 0.44, 0.88],
    skyMid: [0.34, 0.72, 0.98],
    skyHorizon: [0.89, 0.95, 0.99],
    sunDir: [0.58, 0.62, -0.53],
    sunColor: [1.0, 0.96, 0.84],
    ambientSky: [0.52, 0.74, 0.98],
    ambientGround: [0.38, 0.42, 0.28],
    fogColor: [0.74, 0.88, 0.98],
    fogDensity: 0.0022,
    asphaltTint: [0.94, 0.95, 0.98],
    curbA: [0.88, 0.19, 0.22],
    curbB: [0.97, 0.96, 0.93],
    groundColor: [0.34, 0.62, 0.29],
    wallColor: [0.89, 0.85, 0.76],
    waterColor: [0.06, 0.56, 0.74],
    accentColor: '#00d2ff',
    controlPoints: [
      [0, 0.0, 62],
      [0, 0.0, 0],
      [0, 0.3, -68],
      [18, 1.8, -130],
      [76, 4.2, -166],
      [148, 5.2, -150],
      [196, 3.0, -96],
      [190, 1.2, -26],
      [146, 0.6, 26],
      [130, 1.6, 86],
      [152, 3.6, 142],
      [112, 4.4, 184],
      [48, 2.2, 166],
      [8, 0.5, 118],
    ],
    bankProfile: [0, 0, -0.02, -0.09, -0.1, -0.08, -0.07, -0.03, 0.06, 0.02, -0.09, -0.09, -0.06, -0.02],
    shortcut: {
      name: 'Pier Jump Shortcut',
      entryIndex: 2,
      exitIndex: 5,
      entryS: 0,
      exitS: 0,
      halfWidth: 4.8,
      controlPoints: [
        [8.5, 0.35, -72],
        [48, 1.4, -84],
        [92, 2.9, -104],
        [128, 3.6, -124],
        [149, 5.15, -148],
      ],
      hasJump: true,
      style: 'pier',
    },
    boostPads: [
      { branch: 'shortcut', u: 0.24, lat: 0 },
      { branch: 'shortcut', u: 0.55, lat: 0 },
      { branch: 'shortcut', u: 0.80, lat: 0 },
      { branch: 'main', frac: 0.07, lat: 0.2 },
      { branch: 'main', frac: 0.43, lat: -0.35 },
      { branch: 'main', frac: 0.78, lat: 0.3 },
    ],
    itemGates: [
      { frac: 0.115, count: 4 },
      { frac: 0.39, count: 5 },
      { frac: 0.65, count: 4 },
      { frac: 0.88, count: 4 },
    ],
  },
  {
    id: 'saffron',
    name: 'Saffron Gorge',
    subtitle: 'Golden-Hour Canyon Run',
    theme: 'canyon',
    laps: 3,
    halfWidth: 8.4,
    shoulderWidth: 3.4,
    waterLevel: -9.5,
    skyTop: [0.36, 0.24, 0.52],
    skyMid: [0.88, 0.47, 0.31],
    skyHorizon: [1.0, 0.79, 0.48],
    sunDir: [-0.64, 0.34, -0.69],
    sunColor: [1.0, 0.76, 0.48],
    ambientSky: [0.85, 0.55, 0.45],
    ambientGround: [0.46, 0.25, 0.15],
    fogColor: [0.95, 0.68, 0.46],
    fogDensity: 0.0024,
    asphaltTint: [0.98, 0.88, 0.80],
    curbA: [0.92, 0.42, 0.14],
    curbB: [0.98, 0.93, 0.80],
    groundColor: [0.74, 0.36, 0.18],
    wallColor: [0.64, 0.29, 0.16],
    waterColor: [0.22, 0.42, 0.56],
    accentColor: '#38f2ff',
    controlPoints: [
      [0, 0.0, 66],
      [0, 0.0, 0],
      [-6, 1.4, -74],
      [-46, 4.4, -138],
      [-120, 6.2, -162],
      [-186, 4.2, -124],
      [-178, 1.6, -54],
      [-114, 0.2, -24],
      [-76, 1.2, 24],
      [-110, 3.8, 92],
      [-168, 6.4, 146],
      [-126, 7.0, 196],
      [-52, 3.2, 178],
      [-10, 0.8, 126],
    ],
    bankProfile: [0, 0, 0.03, 0.09, 0.1, 0.08, 0.08, -0.05, -0.06, 0.06, 0.09, 0.09, 0.06, 0.02],
    shortcut: {
      name: 'Cliffside Ramp Shortcut',
      entryIndex: 2,
      exitIndex: 6,
      entryS: 0,
      exitS: 0,
      halfWidth: 4.9,
      controlPoints: [
        [-14.5, 1.5, -76],
        [-60, 3.0, -78],
        [-112, 4.8, -74],
        [-152, 3.8, -64],
        [-174, 1.75, -54],
      ],
      hasJump: true,
      style: 'canyon',
    },
    boostPads: [
      { branch: 'shortcut', u: 0.2, lat: 0 },
      { branch: 'shortcut', u: 0.5, lat: 0 },
      { branch: 'shortcut', u: 0.78, lat: 0 },
      { branch: 'main', frac: 0.12, lat: 0.0 },
      { branch: 'main', frac: 0.48, lat: 0.25 },
      { branch: 'main', frac: 0.80, lat: -0.25 },
    ],
    itemGates: [
      { frac: 0.11, count: 4 },
      { frac: 0.165, count: 3 },
      { frac: 0.34, count: 5 },
      { frac: 0.60, count: 4 },
      { frac: 0.85, count: 4 },
    ],
  },
  {
    id: 'lantern',
    name: 'Lantern Quay',
    subtitle: 'Twilight Harbor Circuit',
    theme: 'harbor',
    laps: 3,
    halfWidth: 8.2,
    shoulderWidth: 3.1,
    waterLevel: -2.8,
    skyTop: [0.05, 0.09, 0.26],
    skyMid: [0.16, 0.21, 0.46],
    skyHorizon: [0.85, 0.54, 0.32],
    sunDir: [0.42, 0.18, -0.89],
    sunColor: [1.0, 0.78, 0.48],
    ambientSky: [0.36, 0.44, 0.74],
    ambientGround: [0.24, 0.20, 0.22],
    fogColor: [0.22, 0.24, 0.42],
    fogDensity: 0.0028,
    asphaltTint: [0.76, 0.80, 0.90],
    curbA: [0.96, 0.64, 0.16],
    curbB: [0.20, 0.29, 0.48],
    groundColor: [0.20, 0.24, 0.33],
    wallColor: [0.40, 0.42, 0.50],
    waterColor: [0.05, 0.16, 0.30],
    accentColor: '#ffb347',
    controlPoints: [
      [0, 0.0, 62],
      [0, 0.0, 0],
      [10, 0.6, -68],
      [54, 1.8, -124],
      [126, 2.2, -140],
      [182, 1.2, -96],
      [172, 0.5, -24],
      [122, 0.6, 22],
      [118, 1.4, 86],
      [158, 2.2, 144],
      [114, 1.8, 186],
      [48, 0.8, 168],
      [10, 0.2, 118],
    ],
    bankProfile: [0, 0, -0.04, -0.07, -0.08, -0.07, -0.05, 0.05, 0.02, -0.08, -0.08, -0.05, -0.02],
    shortcut: {
      name: 'Lantern Boardwalk',
      entryIndex: 2,
      exitIndex: 5,
      entryS: 0,
      exitS: 0,
      halfWidth: 4.8,
      controlPoints: [
        [18.5, 0.65, -70],
        [68, 1.2, -74],
        [124, 1.8, -82],
        [176, 1.25, -94],
      ],
      hasJump: false,
      style: 'boardwalk',
    },
    boostPads: [
      { branch: 'shortcut', u: 0.26, lat: 0 },
      { branch: 'shortcut', u: 0.58, lat: 0 },
      { branch: 'shortcut', u: 0.82, lat: 0 },
      { branch: 'main', frac: 0.08, lat: -0.2 },
      { branch: 'main', frac: 0.45, lat: 0.3 },
      { branch: 'main', frac: 0.77, lat: -0.2 },
    ],
    itemGates: [
      { frac: 0.14, count: 4 },
      { frac: 0.37, count: 5 },
      { frac: 0.63, count: 4 },
      { frac: 0.87, count: 4 },
    ],
  },
];

export function buildTrack(index = 0) {
  const def = TRACK_CATALOG[((index % TRACK_CATALOG.length) + TRACK_CATALOG.length) % TRACK_CATALOG.length];
  const samples = buildClosedSplineSamples(def.controlPoints, def.bankProfile, 360);
  const length = samples[samples.length - 1].s + dist3(samples[samples.length - 1].pos, samples[0].pos);
  const shortcut = buildShortcutSpline(def, samples, length);
  const boostPads = resolveBoostPads(def, samples, length, shortcut);
  const itemBoxes = buildItemGatePositions(def, samples, length, shortcut);
  const gridSlots = buildStartingGrid(samples, length, def.halfWidth);
  const landmarks = buildLandmarkAnchors(def, samples, length, shortcut);

  return {
    ...def,
    index: TRACK_CATALOG.indexOf(def),
    samples,
    length,
    shortcut,
    boostPads,
    itemBoxes,
    gridSlots,
    landmarks,
  };
}

export function sampleTrackAtS(track, rawS) {
  const len = track.length;
  const s = ((rawS % len) + len) % len;
  const arr = track.samples;
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (arr[mid].s <= s) lo = mid;
    else hi = mid - 1;
  }
  const a = arr[lo];
  const b = arr[(lo + 1) % arr.length];
  const span = lo === arr.length - 1 ? len - a.s : b.s - a.s;
  const t = span > 0.0001 ? Math.max(0, Math.min(1, (s - a.s) / span)) : 0;
  return {
    s,
    pos: lerp3(a.pos, b.pos, t),
    tangent: norm3(lerp3(a.tangent, b.tangent, t)),
    right: norm3(lerp3(a.right, b.right, t)),
    up: norm3(lerp3(a.up, b.up, t)),
    bank: a.bank + (b.bank - a.bank) * t,
    curvature: a.curvature + (b.curvature - a.curvature) * t,
    halfWidth: track.halfWidth,
  };
}

export function sampleShortcutAtU(track, u) {
  const sc = track.shortcut;
  const clamped = Math.max(0, Math.min(1, u));
  const arr = sc.samples;
  const scaled = clamped * (arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(scaled));
  const t = scaled - i;
  const a = arr[i];
  const b = arr[i + 1];
  return {
    u: clamped,
    sApprox: sc.entryS + (sc.exitS - sc.entryS) * clamped,
    pos: lerp3(a.pos, b.pos, t),
    tangent: norm3(lerp3(a.tangent, b.tangent, t)),
    right: norm3(lerp3(a.right, b.right, t)),
    up: norm3(lerp3(a.up, b.up, t)),
    halfWidth: sc.halfWidth,
  };
}

export function querySurface(track, x, z, yHint = 0, hintS = null) {
  const mainHit = findNearestSample(track.samples, track.length, x, z, hintS, true);
  const scHit = findNearestSample(track.shortcut.samples, track.shortcut.length, x, z, null, false);

  const mainLatSigned = (x - mainHit.pos[0]) * mainHit.right[0] + (z - mainHit.pos[2]) * mainHit.right[2];
  const mainDist = Math.abs(mainLatSigned);
  const scLatSigned = (x - scHit.pos[0]) * scHit.right[0] + (z - scHit.pos[2]) * scHit.right[2];
  const scDist = Math.abs(scLatSigned);

  const scWidth = track.shortcut.halfWidth;
  const onShortcutStrict = scDist <= scWidth + 0.55 && Math.abs(scHit.pos[1] - yHint) < 6.0;
  const mainInRoad = mainDist <= track.halfWidth - 0.15;

  if (onShortcutStrict && (!mainInRoad || scDist < mainDist * 0.92)) {
    const u = scHit.s / track.shortcut.length;
    const scBankY = scHit.pos[1];
    return {
      branch: 'shortcut',
      s: track.shortcut.entryS + (track.shortcut.exitS - track.shortcut.entryS) * u,
      u,
      lat: scLatSigned,
      dist: scDist,
      halfWidth: scWidth,
      y: scBankY,
      tangent: scHit.tangent,
      right: scHit.right,
      up: scHit.up,
      bank: 0,
      curvature: 0,
      onRoad: true,
      onCurb: scDist > scWidth - 0.65,
      offRoad: false,
      onShortcut: true,
      wallLimit: scWidth + 0.4,
    };
  }

  const hw = track.halfWidth;
  const sw = track.shoulderWidth;
  const bankLift = -Math.sin(mainHit.bank) * mainLatSigned;
  return {
    branch: 'main',
    s: mainHit.s,
    u: 0,
    lat: mainLatSigned,
    dist: mainDist,
    halfWidth: hw,
    y: mainHit.pos[1] + bankLift,
    tangent: mainHit.tangent,
    right: mainHit.right,
    up: mainHit.up,
    bank: mainHit.bank,
    curvature: mainHit.curvature,
    onRoad: mainDist <= hw,
    onCurb: mainDist >= hw - 1.15 && mainDist <= hw + 0.55,
    offRoad: mainDist > hw + 0.6,
    onShortcut: false,
    wallLimit: hw + sw,
  };
}

export function pointTrackClearance(track, x, z) {
  let minD = Infinity;
  for (let i = 0; i < track.samples.length; i += 2) {
    const p = track.samples[i].pos;
    const d = Math.hypot(x - p[0], z - p[2]) - track.halfWidth;
    if (d < minD) minD = d;
  }
  for (let i = 0; i < track.shortcut.samples.length; i += 2) {
    const p = track.shortcut.samples[i].pos;
    const d = Math.hypot(x - p[0], z - p[2]) - track.shortcut.halfWidth;
    if (d < minD) minD = d;
  }
  return minD;
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    0.5 * (2 * p1[2] + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3),
  ];
}

function buildClosedSplineSamples(ctrl, banks, count) {
  const n = ctrl.length;
  const dense = [];
  const steps = Math.max(count * 3, 720);
  let arc = 0;
  for (let i = 0; i < steps; i++) {
    const f = (i / steps) * n;
    const seg = Math.floor(f);
    const t = f - seg;
    const p = catmullRom(
      ctrl[(seg - 1 + n) % n],
      ctrl[seg % n],
      ctrl[(seg + 1) % n],
      ctrl[(seg + 2) % n],
      t,
    );
    const b = banks[seg % n] * (1 - t) + banks[(seg + 1) % n] * t;
    if (i > 0) arc += dist3(dense[i - 1].pos, p);
    dense.push({ pos: p, s: arc, bank: b });
  }
  const totalLen = arc + dist3(dense[dense.length - 1].pos, dense[0].pos);
  const samples = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const targetS = (i / count) * totalLen;
    while (cursor < dense.length - 1 && dense[cursor + 1].s < targetS) cursor++;
    const a = dense[cursor];
    const b = dense[(cursor + 1) % dense.length];
    const span = cursor === dense.length - 1 ? totalLen - a.s : b.s - a.s;
    const t = span > 0.0001 ? Math.max(0, Math.min(1, (targetS - a.s) / span)) : 0;
    samples.push({
      pos: lerp3(a.pos, b.pos, t),
      s: targetS,
      bank: a.bank + (b.bank - a.bank) * t,
      tangent: [0, 0, -1],
      right: [1, 0, 0],
      up: [0, 1, 0],
      curvature: 0,
    });
  }
  for (let i = 0; i < count; i++) {
    const prev = samples[(i - 1 + count) % count].pos;
    const next = samples[(i + 1) % count].pos;
    const tan = norm3([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]]);
    const flatRight = norm3([-tan[2], 0, tan[0]]);
    const bank = samples[i].bank;
    const right = norm3([
      flatRight[0] * Math.cos(bank),
      -Math.sin(bank),
      flatRight[2] * Math.cos(bank),
    ]);
    const up = norm3(cross3(right, tan));
    samples[i].tangent = tan;
    samples[i].right = right;
    samples[i].up = up;
  }
  for (let i = 0; i < count; i++) {
    const prevT = samples[(i - 2 + count) % count].tangent;
    const nextT = samples[(i + 2) % count].tangent;
    const crossY = prevT[2] * nextT[0] - prevT[0] * nextT[2];
    samples[i].curvature = crossY;
  }
  return samples;
}

function buildShortcutSpline(def, mainSamples, mainLen) {
  const sc = def.shortcut;
  const ctrl = sc.controlPoints;
  const n = ctrl.length;
  const out = [];
  const count = 48;
  let arc = 0;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const f = u * (n - 1);
    const seg = Math.min(n - 2, Math.floor(f));
    const t = f - seg;
    const p0 = ctrl[Math.max(0, seg - 1)];
    const p1 = ctrl[seg];
    const p2 = ctrl[seg + 1];
    const p3 = ctrl[Math.min(n - 1, seg + 2)];
    const pos = catmullRom(p0, p1, p2, p3, t);
    if (sc.hasJump) {
      pos[1] += Math.sin(u * Math.PI) * 1.15;
    }
    if (i > 0) arc += dist3(out[i - 1].pos, pos);
    out.push({ pos, s: arc, tangent: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0] });
  }
  for (let i = 0; i < count; i++) {
    const prev = out[Math.max(0, i - 1)].pos;
    const next = out[Math.min(count - 1, i + 1)].pos;
    const tan = norm3([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]]);
    const right = norm3([-tan[2], 0, tan[0]]);
    out[i].tangent = tan;
    out[i].right = right;
    out[i].up = norm3(cross3(right, tan));
  }
  const entryHit = findNearestSample(mainSamples, mainLen, out[0].pos[0], out[0].pos[2], null, true);
  const exitHit = findNearestSample(mainSamples, mainLen, out[count - 1].pos[0], out[count - 1].pos[2], null, true);
  return {
    name: sc.name,
    style: sc.style,
    hasJump: sc.hasJump,
    halfWidth: sc.halfWidth,
    samples: out,
    length: arc,
    entryS: entryHit.s,
    exitS: exitHit.s,
  };
}

function findNearestSample(samples, totalLen, x, z, hintS, closed) {
  let bestIdx = 0;
  let bestD2 = Infinity;
  const n = samples.length;
  if (hintS !== null && closed) {
    const approx = Math.floor((((hintS % totalLen) + totalLen) % totalLen) / totalLen * n);
    for (let k = -22; k <= 22; k++) {
      const i = (approx + k + n) % n;
      const p = samples[i].pos;
      const d2 = (x - p[0]) ** 2 + (z - p[2]) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
  }
  if (bestD2 > 900 || hintS === null || !closed) {
    for (let i = 0; i < n; i++) {
      const p = samples[i].pos;
      const d2 = (x - p[0]) ** 2 + (z - p[2]) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
  }
  const a = samples[bestIdx];
  const nextIdx = closed ? (bestIdx + 1) % n : Math.min(n - 1, bestIdx + 1);
  const prevIdx = closed ? (bestIdx - 1 + n) % n : Math.max(0, bestIdx - 1);
  const segT = (x - a.pos[0]) * a.tangent[0] + (z - a.pos[2]) * a.tangent[2];
  let bIdx = bestIdx;
  if (segT > 0 && nextIdx !== bestIdx) bIdx = nextIdx;
  else if (segT < 0 && prevIdx !== bestIdx) bIdx = prevIdx;

  const b = samples[bIdx];
  const abx = b.pos[0] - a.pos[0];
  const abz = b.pos[2] - a.pos[2];
  const abLen2 = abx * abx + abz * abz;
  const frac = abLen2 > 0.0001 ? Math.max(0, Math.min(1, ((x - a.pos[0]) * abx + (z - a.pos[2]) * abz) / abLen2)) : 0;

  let s = a.s;
  if (bIdx === nextIdx) {
    const span = closed && bestIdx === n - 1 ? totalLen - a.s : b.s - a.s;
    s = a.s + frac * span;
  } else if (bIdx === prevIdx) {
    const span = closed && bestIdx === 0 ? totalLen - b.s : a.s - b.s;
    s = a.s - frac * span;
  }
  if (closed) s = ((s % totalLen) + totalLen) % totalLen;

  return {
    index: bestIdx,
    s,
    pos: lerp3(a.pos, b.pos, frac),
    tangent: norm3(lerp3(a.tangent, b.tangent, frac)),
    right: norm3(lerp3(a.right, b.right, frac)),
    up: norm3(lerp3(a.up, b.up, frac)),
    bank: (a.bank ?? 0) + ((b.bank ?? 0) - (a.bank ?? 0)) * frac,
    curvature: (a.curvature ?? 0) + ((b.curvature ?? 0) - (a.curvature ?? 0)) * frac,
  };
}

function resolveBoostPads(def, mainSamples, mainLen, shortcut) {
  const pads = [];
  for (const p of def.boostPads) {
    if (p.branch === 'shortcut') {
      const idx = Math.floor(p.u * (shortcut.samples.length - 1));
      const sm = shortcut.samples[idx];
      pads.push({
        branch: 'shortcut',
        u: p.u,
        pos: [
          sm.pos[0] + sm.right[0] * p.lat * shortcut.halfWidth,
          sm.pos[1] + 0.09,
          sm.pos[2] + sm.right[2] * p.lat * shortcut.halfWidth,
        ],
        tangent: sm.tangent,
        right: sm.right,
        up: sm.up,
        width: 3.8,
        length: 6.4,
      });
    } else {
      const sm = sampleTrackAtS({ samples: mainSamples, length: mainLen, halfWidth: def.halfWidth }, p.frac * mainLen);
      const lat = p.lat * def.halfWidth;
      pads.push({
        branch: 'main',
        s: sm.s,
        pos: [
          sm.pos[0] + sm.right[0] * lat,
          sm.pos[1] - Math.sin(sm.bank) * lat + 0.08,
          sm.pos[2] + sm.right[2] * lat,
        ],
        tangent: sm.tangent,
        right: sm.right,
        up: sm.up,
        width: 4.1,
        length: 6.5,
      });
    }
  }
  return pads;
}

function buildItemGatePositions(def, mainSamples, mainLen, shortcut) {
  const boxes = [];
  const tempTrack = { samples: mainSamples, length: mainLen, halfWidth: def.halfWidth };
  let id = 0;
  for (const gate of def.itemGates) {
    const s = gate.frac * mainLen;
    const sm = sampleTrackAtS(tempTrack, s);
    for (let i = 0; i < gate.count; i++) {
      const t = gate.count === 1 ? 0 : (i / (gate.count - 1)) * 2 - 1;
      const lat = t * (def.halfWidth * 0.62);
      boxes.push({
        id: id++,
        branch: 'main',
        s,
        lat,
        pos: [
          sm.pos[0] + sm.right[0] * lat,
          sm.pos[1] - Math.sin(sm.bank) * lat + 1.35,
          sm.pos[2] + sm.right[2] * lat,
        ],
        groundY: sm.pos[1] - Math.sin(sm.bank) * lat,
        active: true,
        respawnTimer: 0,
        phase: id * 1.15,
      });
    }
  }
  // Reward taking the shortcut with an extra gleaming mid-shortcut item prism!
  const mid = shortcut.samples[Math.floor(shortcut.samples.length * 0.42)];
  boxes.push({
    id: id++,
    branch: 'shortcut',
    s: shortcut.entryS + (shortcut.exitS - shortcut.entryS) * 0.42,
    lat: 0,
    pos: [mid.pos[0], mid.pos[1] + 1.35, mid.pos[2]],
    groundY: mid.pos[1],
    active: true,
    respawnTimer: 0,
    phase: 2.3,
  });
  return boxes;
}

function buildStartingGrid(samples, length, halfWidth) {
  const slots = [];
  const temp = { samples, length, halfWidth };
  // 2x4 staggered grid behind finish line (s = 0), P1 closest on right, P8 back-left
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? 1 : -1;
    const distBack = 8.5 + row * 6.4 + (col < 0 ? 2.1 : 0);
    const lat = col * 3.15;
    const sm = sampleTrackAtS(temp, length - distBack);
    slots.push({
      slot: i + 1,
      s: sm.s,
      lat,
      pos: [sm.pos[0] + sm.right[0] * lat, sm.pos[1] - Math.sin(sm.bank) * lat, sm.pos[2] + sm.right[2] * lat],
      yaw: Math.atan2(-sm.tangent[0], -sm.tangent[2]),
      tangent: sm.tangent,
      right: sm.right,
    });
  }
  return slots;
}

function buildLandmarkAnchors(def, mainSamples, mainLen, shortcut) {
  const temp = { samples: mainSamples, length: mainLen, halfWidth: def.halfWidth };
  const anchors = {
    arches: [],
    grandstands: [],
    buildings: [],
    trees: [],
    cacti: [],
    boats: [],
    lanternGarlands: [],
    lighthouse: null,
    rocks: [],
  };

  // Start / Finish Checkered Gantry directly at s = 0
  const startSm = sampleTrackAtS(temp, 0);
  anchors.startGantry = {
    pos: startSm.pos,
    tangent: startSm.tangent,
    right: startSm.right,
    yaw: Math.atan2(-startSm.tangent[0], -startSm.tangent[2]),
    span: def.halfWidth * 2 + 3.2,
  };

  // Grandstands flanking the starting straight
  for (const side of [-1, 1]) {
    if (def.theme === 'coast' && side === 1) continue; // keep right bay vista wide open!
    for (const sOff of [10, lengthSafe(mainLen, -26)]) {
      const sm = sampleTrackAtS(temp, sOff);
      const dist = def.halfWidth + 11.5;
      anchors.grandstands.push({
        pos: [sm.pos[0] + sm.right[0] * side * dist, sm.pos[1] - 0.3, sm.pos[2] + sm.right[2] * side * dist],
        yaw: Math.atan2(-sm.right[0] * side, -sm.right[2] * side),
        length: 28,
        side,
      });
    }
  }

  // Hero arches spanning the road
  const archFracs = def.theme === 'harbor' ? [0.18, 0.44, 0.72] : def.theme === 'canyon' ? [0.17, 0.56] : [0.19, 0.58];
  for (const f of archFracs) {
    const sm = sampleTrackAtS(temp, f * mainLen);
    anchors.arches.push({
      pos: sm.pos,
      right: sm.right,
      tangent: sm.tangent,
      yaw: Math.atan2(-sm.tangent[0], -sm.tangent[2]),
      span: def.halfWidth * 2 + 5.6,
      kind: def.theme === 'coast' ? 'viaduct' : def.theme === 'canyon' ? 'canyon_arch' : 'quay_arch',
    });
  }

  if (def.theme === 'harbor') {
    for (let k = 0; k < 12; k++) {
      const f = 0.05 + k * 0.08;
      const sm = sampleTrackAtS(temp, f * mainLen);
      anchors.lanternGarlands.push({
        pos: sm.pos,
        right: sm.right,
        span: def.halfWidth * 2 + 2.8,
        height: 7.4,
      });
    }
    // Lantern garland along the boardwalk shortcut!
    for (const u of [0.25, 0.55, 0.8]) {
      const sm = shortcut.samples[Math.floor(u * (shortcut.samples.length - 1))];
      anchors.lanternGarlands.push({
        pos: sm.pos,
        right: sm.right,
        span: shortcut.halfWidth * 2 + 1.8,
        height: 6.2,
      });
    }
  }

  if (def.theme === 'coast') {
    // Iconic red-white striped lighthouse overlooking the sweeping first coastal bend
    anchors.lighthouse = { pos: [110, -1.8, -56], scale: 1.3 };
    anchors.boats = [
      { pos: [62, def.waterLevel, -56], yaw: 0.7, scale: 1.2 },
      { pos: [88, def.waterLevel, -18], yaw: -0.4, scale: 1.0 },
      { pos: [70, def.waterLevel, 42], yaw: 1.4, scale: 1.35 },
      { pos: [265, def.waterLevel, -120], yaw: 2.2, scale: 1.4 },
      { pos: [-78, def.waterLevel, -135], yaw: -0.9, scale: 1.25 },
      { pos: [215, def.waterLevel, 90], yaw: 0.3, scale: 1.1 },
    ];
  } else if (def.theme === 'harbor') {
    anchors.boats = [
      { pos: [78, def.waterLevel, -26], yaw: 0.4, scale: 1.0 },
      { pos: [52, def.waterLevel, 16], yaw: 1.8, scale: 1.15 },
      { pos: [84, def.waterLevel, 68], yaw: -0.6, scale: 1.0 },
      { pos: [232, def.waterLevel, -40], yaw: 0.2, scale: 1.25 },
      { pos: [-46, def.waterLevel, -68], yaw: -1.1, scale: 1.1 },
    ];
  }

  // Deterministic pseudo-random scatter with strict clearance check vs main road & shortcut
  const rng = makeSeededRng(def.index * 9973 + 1337);
  const fullTrack = { samples: mainSamples, length: mainLen, halfWidth: def.halfWidth, shortcut };

  for (let i = 0; i < mainSamples.length; i += 9) {
    const sm = mainSamples[i];
    for (const side of [-1, 1]) {
      const dist = def.halfWidth + 14 + rng() * 20;
      const bx = sm.pos[0] + sm.right[0] * side * dist;
      const bz = sm.pos[2] + sm.right[2] * side * dist;
      if (pointTrackClearance(fullTrack, bx, bz) < 8.0) continue;

      if (def.theme === 'coast' && rng() < 0.46) {
        anchors.buildings.push({
          pos: [bx, sm.pos[1] - 0.8 + (side < 0 ? 1.4 : -0.4), bz],
          yaw: Math.atan2(-sm.right[0] * side, -sm.right[2] * side) + (rng() - 0.5) * 0.4,
          w: 7 + rng() * 5,
          h: 6 + rng() * 5.5,
          d: 6 + rng() * 4.5,
          tint: rng() < 0.5 ? [0.96, 0.92, 0.84] : rng() < 0.5 ? [0.98, 0.84, 0.72] : [0.96, 0.88, 0.62],
          roof: [0.78, 0.31, 0.19],
          lit: false,
          island: true,
        });
      } else if (def.theme === 'harbor' && rng() < 0.6) {
        anchors.buildings.push({
          pos: [bx, sm.pos[1] - 0.8, bz],
          yaw: Math.atan2(-sm.right[0] * side, -sm.right[2] * side) + (rng() - 0.5) * 0.25,
          w: 7.5 + rng() * 5.5,
          h: 8 + rng() * 8.5,
          d: 6.5 + rng() * 4,
          tint: rng() < 0.5 ? [0.28, 0.31, 0.43] : [0.38, 0.30, 0.36],
          roof: [0.16, 0.18, 0.28],
          lit: true,
          island: true,
        });
      } else if (def.theme === 'canyon') {
        anchors.rocks.push({
          pos: [bx, sm.pos[1] - 1.5, bz],
          yaw: rng() * Math.PI * 2,
          sx: 7 + rng() * 14,
          sy: 9 + rng() * 20,
          sz: 7 + rng() * 14,
          tint: rng() < 0.5 ? [0.78, 0.34, 0.18] : [0.64, 0.24, 0.14],
        });
      }
    }
  }

  // Lush foliage & roadside props
  for (let i = 0; i < mainSamples.length; i += 4) {
    const sm = mainSamples[i];
    for (const side of [-1, 1]) {
      if (rng() > 0.65) continue;
      const dist = def.halfWidth + 6.2 + rng() * 16;
      const tx = sm.pos[0] + sm.right[0] * side * dist;
      const tz = sm.pos[2] + sm.right[2] * side * dist;
      if (pointTrackClearance(fullTrack, tx, tz) < 4.8) continue;

      if (def.theme === 'canyon') {
        if (rng() < 0.65) {
          anchors.cacti.push({
            pos: [tx, sm.pos[1] - 0.4, tz],
            yaw: rng() * Math.PI * 2,
            scale: 0.85 + rng() * 0.75,
          });
        } else {
          anchors.rocks.push({
            pos: [tx, sm.pos[1] - 0.7, tz],
            yaw: rng() * Math.PI * 2,
            sx: 2.5 + rng() * 3.8,
            sy: 2.2 + rng() * 4.5,
            sz: 2.5 + rng() * 3.8,
            tint: [0.80, 0.39, 0.20],
          });
        }
      } else {
        anchors.trees.push({
          pos: [tx, sm.pos[1] - 0.4, tz],
          yaw: rng() * Math.PI * 2,
          scale: 0.85 + rng() * 0.65,
          kind: def.theme === 'coast' && rng() < 0.42 ? 'cypress' : 'palm',
        });
      }
    }
  }

  // Distant dramatic canyon mesas or coastal hills framing the horizon
  for (let k = 0; k < 20; k++) {
    const ang = (k / 20) * Math.PI * 2 + 0.14;
    const rad = 265 + rng() * 80;
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    if (pointTrackClearance(fullTrack, rx, rz) < 34) continue;
    anchors.rocks.push({
      pos: [rx, def.waterLevel - 2.0, rz],
      yaw: rng() * Math.PI * 2,
      sx: 28 + rng() * 34,
      sy: def.theme === 'canyon' ? 32 + rng() * 46 : 20 + rng() * 30,
      sz: 26 + rng() * 30,
      tint:
        def.theme === 'canyon'
          ? [0.70, 0.28, 0.16]
          : def.theme === 'harbor'
            ? [0.16, 0.20, 0.34]
            : [0.27, 0.50, 0.26],
    });
  }

  return anchors;
}

function lengthSafe(len, s) {
  return ((s % len) + len) % len;
}

function makeSeededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function dist3(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}

function lerp3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function norm3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
