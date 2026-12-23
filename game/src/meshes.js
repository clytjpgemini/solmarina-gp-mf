export class MeshBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.colors = [];
    this.indices = [];
  }

  addVertex(x, y, z, nx, ny, nz, u, v, r = 1, g = 1, b = 1) {
    const idx = this.positions.length / 3;
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.uvs.push(u, v);
    this.colors.push(r, g, b);
    return idx;
  }

  addTri(a, b, c, color = [1, 1, 1], uvA = [0, 0], uvB = [1, 0], uvC = [0, 1]) {
    const n = computeNormal(a, b, c);
    const i0 = this.addVertex(a[0], a[1], a[2], n[0], n[1], n[2], uvA[0], uvA[1], color[0], color[1], color[2]);
    const i1 = this.addVertex(b[0], b[1], b[2], n[0], n[1], n[2], uvB[0], uvB[1], color[0], color[1], color[2]);
    const i2 = this.addVertex(c[0], c[1], c[2], n[0], n[1], n[2], uvC[0], uvC[1], color[0], color[1], color[2]);
    this.indices.push(i0, i1, i2);
  }

  addQuad(a, b, c, d, color = [1, 1, 1], u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const n = computeNormal(a, b, c);
    const i0 = this.addVertex(a[0], a[1], a[2], n[0], n[1], n[2], u0, v0, color[0], color[1], color[2]);
    const i1 = this.addVertex(b[0], b[1], b[2], n[0], n[1], n[2], u1, v0, color[0], color[1], color[2]);
    const i2 = this.addVertex(c[0], c[1], c[2], n[0], n[1], n[2], u1, v1, color[0], color[1], color[2]);
    const i3 = this.addVertex(d[0], d[1], d[2], n[0], n[1], n[2], u0, v1, color[0], color[1], color[2]);
    this.indices.push(i0, i1, i2, i0, i2, i3);
  }

  addBox(cx, cy, cz, sx, sy, sz, color = [1, 1, 1], uvTile = 1) {
    const x0 = cx - sx * 0.5, x1 = cx + sx * 0.5;
    const y0 = cy - sy * 0.5, y1 = cy + sy * 0.5;
    const z0 = cz - sz * 0.5, z1 = cz + sz * 0.5;
    this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, 0, 0, uvTile, uvTile);
    this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, 0, 0, uvTile, uvTile);
    this.addQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color, 0, 0, uvTile, uvTile);
    this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color, 0, 0, uvTile, uvTile);
    this.addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, 0, 0, uvTile, uvTile);
    this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, 0, 0, uvTile, uvTile);
  }

  addCylinder(cx, cy, cz, rBottom, rTop, height, segs, color = [1, 1, 1], axis = 'y') {
    const h0 = -height * 0.5;
    const h1 = height * 0.5;
    const pt = (r, ang, y) => {
      const ca = Math.cos(ang), sa = Math.sin(ang);
      if (axis === 'x') return [cx + y, cy + ca * r, cz + sa * r];
      if (axis === 'z') return [cx + ca * r, cy + sa * r, cz + y];
      return [cx + ca * r, cy + y, cz + sa * r];
    };
    const capBottomCenter = pt(0, 0, h0);
    const capTopCenter = pt(0, 0, h1);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const b0 = pt(rBottom, a0, h0);
      const b1 = pt(rBottom, a1, h0);
      const t0 = pt(rTop, a0, h1);
      const t1 = pt(rTop, a1, h1);
      this.addQuad(b0, b1, t1, t0, color, i / segs, 0, (i + 1) / segs, 1);
      if (rTop > 0.001) this.addTri(capTopCenter, t0, t1, color);
      if (rBottom > 0.001) this.addTri(capBottomCenter, b1, b0, color);
    }
  }

  addSphere(cx, cy, cz, rx, ry, rz, rings, segs, color = [1, 1, 1]) {
    const start = this.positions.length / 3;
    for (let r = 0; r <= rings; r++) {
      const phi = (r / rings) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const st = Math.sin(theta), ct = Math.cos(theta);
        const nx = sp * ct, ny = cp, nz = sp * st;
        this.addVertex(cx + nx * rx, cy + ny * ry, cz + nz * rz, nx, ny, nz, s / segs, r / rings, color[0], color[1], color[2]);
      }
    }
    const stride = segs + 1;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const a = start + r * stride + s;
        const b = a + stride;
        this.indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  build() {
    return {
      positions: this.positions,
      normals: this.normals,
      uvs: this.uvs,
      colors: this.colors,
      indices: this.indices,
    };
  }
}

export function buildKartParts() {
  // Primary painted body (tinted with each racer's bold livery color)
  const body = new MeshBuilder();
  // Main tub
  body.addBox(0, 0.44, 0.05, 1.38, 0.40, 2.05, [1, 1, 1]);
  // Tapered beveled nose cone
  body.addQuad([-0.69, 0.28, -0.97], [0.69, 0.28, -0.97], [0.44, 0.30, -1.78], [-0.44, 0.30, -1.78], [1, 1, 1]);
  body.addQuad([-0.44, 0.56, -1.78], [0.44, 0.56, -1.78], [0.69, 0.64, -0.97], [-0.69, 0.64, -0.97], [1, 1, 1]);
  body.addQuad([-0.44, 0.30, -1.78], [0.44, 0.30, -1.78], [0.44, 0.56, -1.78], [-0.44, 0.56, -1.78], [1, 1, 1]);
  body.addQuad([-0.69, 0.28, -0.97], [-0.44, 0.30, -1.78], [-0.44, 0.56, -1.78], [-0.69, 0.64, -0.97], [1, 1, 1]);
  body.addQuad([0.44, 0.30, -1.78], [0.69, 0.28, -0.97], [0.69, 0.64, -0.97], [0.44, 0.56, -1.78], [1, 1, 1]);
  // Sculpted sidepods
  for (const s of [-1, 1]) {
    body.addBox(s * 0.80, 0.42, 0.08, 0.40, 0.32, 1.38, [0.95, 0.95, 0.95]);
  }
  // Rear aero wing blade
  body.addBox(0, 1.12, 1.05, 1.66, 0.10, 0.44, [1, 1, 1]);
  // Endplates
  for (const s of [-1, 1]) {
    body.addBox(s * 0.84, 1.10, 1.05, 0.08, 0.34, 0.54, [1, 1, 1]);
  }

  // White/gold racing stripe livery & bumper accent
  const stripe = new MeshBuilder();
  stripe.addBox(0, 0.65, -0.58, 0.34, 0.04, 1.82, [1, 1, 1]);
  stripe.addBox(0, 0.58, -1.52, 0.32, 0.05, 0.52, [1, 1, 1]);
  for (const s of [-1, 1]) {
    stripe.addBox(s * 0.99, 0.45, 0.08, 0.04, 0.14, 1.24, [1, 1, 1]);
  }
  stripe.addBox(0, 1.18, 1.05, 1.56, 0.03, 0.16, [1, 1, 1]);

  // Metallic frame, exhaust pipes, bumper, rollbar, spoiler pylons
  const metal = new MeshBuilder();
  metal.addBox(0, 0.32, -1.86, 1.10, 0.14, 0.16, [0.22, 0.25, 0.32]);
  metal.addBox(0, 0.30, 1.18, 1.28, 0.18, 0.22, [0.18, 0.20, 0.26]);
  for (const s of [-1, 1]) {
    metal.addBox(s * 0.46, 0.84, 0.98, 0.10, 0.56, 0.18, [0.26, 0.30, 0.36]);
    metal.addCylinder(s * 0.36, 0.66, 1.14, 0.12, 0.14, 0.58, 10, [0.80, 0.84, 0.90], 'z');
    metal.addCylinder(s * 0.36, 0.66, 1.40, 0.09, 0.09, 0.08, 10, [0.10, 0.12, 0.15], 'z');
    // Rear engine ribs
    metal.addBox(s * 0.22, 0.72, 0.68, 0.24, 0.24, 0.36, [0.35, 0.38, 0.44]);
  }
  // Tubular cockpit roll bar
  metal.addCylinder(-0.34, 0.92, 0.58, 0.055, 0.055, 0.58, 8, [0.85, 0.88, 0.94], 'y');
  metal.addCylinder(0.34, 0.92, 0.58, 0.055, 0.055, 0.58, 8, [0.85, 0.88, 0.94], 'y');
  metal.addCylinder(0, 1.20, 0.58, 0.055, 0.055, 0.72, 8, [0.85, 0.88, 0.94], 'x');

  // Wheel rubber + bright alloy rim
  const tire = new MeshBuilder();
  tire.addCylinder(0, 0, 0, 0.42, 0.42, 0.36, 16, [0.14, 0.15, 0.18], 'x');
  const rim = new MeshBuilder();
  rim.addCylinder(0, 0, 0, 0.24, 0.24, 0.40, 12, [0.88, 0.91, 0.95], 'x');

  // Driver torso + arms
  const torso = new MeshBuilder();
  torso.addBox(0, 0.88, 0.08, 0.62, 0.52, 0.46, [1, 1, 1]);
  for (const s of [-1, 1]) {
    torso.addCylinder(s * 0.30, 0.96, -0.22, 0.09, 0.08, 0.48, 8, [1, 1, 1], 'z');
  }

  // Glossy visored helmet + scarf tail
  const helmet = new MeshBuilder();
  helmet.addSphere(0, 1.38, 0.04, 0.32, 0.30, 0.34, 10, 14, [1, 1, 1]);
  const visor = new MeshBuilder();
  visor.addSphere(0, 1.39, -0.14, 0.27, 0.13, 0.22, 6, 10, [0.08, 0.12, 0.22]);

  // Longer dynamic scarf tail fluttering behind driver helmet
  const scarf = new MeshBuilder();
  scarf.addQuad([-0.10, 1.15, 0.20], [0.10, 1.15, 0.20], [0.15, 1.24, 1.05], [-0.15, 1.24, 1.05], [1, 1, 1]);
  scarf.addQuad([-0.15, 1.24, 1.05], [0.15, 1.24, 1.05], [0.08, 1.16, 1.48], [-0.08, 1.16, 1.48], [1, 1, 1]);

  return {
    body: body.build(),
    stripe: stripe.build(),
    metal: metal.build(),
    tire: tire.build(),
    rim: rim.build(),
    torso: torso.build(),
    helmet: helmet.build(),
    visor: visor.build(),
    scarf: scarf.build(),
  };
}

export function buildTrackGeometry(track) {
  const road = new MeshBuilder();
  const curbs = new MeshBuilder();
  const walls = new MeshBuilder();
  const ground = new MeshBuilder();
  const shortcutDeck = new MeshBuilder();
  const shortcutRails = new MeshBuilder();
  const gridMark = new MeshBuilder();
  const finishLine = new MeshBuilder();

  const samples = track.samples;
  const n = samples.length;
  const hw = track.halfWidth;
  const sw = track.shoulderWidth;
  let vAccum = 0;

  for (let i = 0; i < n; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % n];
    const segLen = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]);
    const v0 = vAccum * 0.065;
    const v1 = (vAccum + segLen) * 0.065;
    vAccum += segLen;

    const pt = (sm, lat, yOff = 0) => [
      sm.pos[0] + sm.right[0] * lat + sm.up[0] * yOff,
      sm.pos[1] + sm.right[1] * lat + sm.up[1] * yOff,
      sm.pos[2] + sm.right[2] * lat + sm.up[2] * yOff,
    ];

    // Main asphalt road ribbon
    road.addQuad(pt(a, -hw), pt(a, hw), pt(b, hw), pt(b, -hw), [1, 1, 1], 0, v0, 1, v1);

    // Alternating beveled raised 3D apex curbs (left & right)
    const cCol = i % 2 === 0 ? track.curbA : track.curbB;
    for (const side of [-1, 1]) {
      const inner = side * (hw - 0.1);
      const outer = side * (hw + 1.05);
      const cA0 = pt(a, side < 0 ? outer : inner, 0.11);
      const cA1 = pt(a, side < 0 ? inner : outer, 0.11);
      const cB1 = pt(b, side < 0 ? inner : outer, 0.11);
      const cB0 = pt(b, side < 0 ? outer : inner, 0.11);
      curbs.addQuad(cA0, cA1, cB1, cB0, cCol, 0, v0 * 2, 1, v1 * 2);

      // Shoulder grass/sand/cobble skirt sloping outward
      const shIn = pt(a, side * (hw + 1.0), 0.06);
      const shOut = pt(a, side * (hw + sw + 2.4), -0.55);
      const shOutB = pt(b, side * (hw + sw + 2.4), -0.55);
      const shInB = pt(b, side * (hw + 1.0), 0.06);
      if (side < 0) ground.addQuad(shOut, shIn, shInB, shOutB, track.groundColor, 0, v0, 1, v1);
      else ground.addQuad(shIn, shOut, shOutB, shInB, track.groundColor, 0, v0, 1, v1);

      // Low sculpted stone/guardrail parapet at road edge (skip opening for shortcut branch!)
      const scSide = track.theme === 'canyon' ? -1 : 1;
      const inScOpening =
        side === scSide &&
        ((a.s > track.shortcut.entryS - 10 && a.s < track.shortcut.entryS + 18) ||
          (a.s > track.shortcut.exitS - 16 && a.s < track.shortcut.exitS + 12));

      if (!inScOpening) {
        const wLat = side * (hw + sw + 0.1);
        const wH = track.theme === 'canyon' ? 1.05 : 0.85;
        const p0 = pt(a, wLat, -0.2);
        const p1 = pt(b, wLat, -0.2);
        const p2 = pt(b, wLat, wH);
        const p3 = pt(a, wLat, wH);
        const topOut0 = pt(a, wLat + side * 0.65, wH);
        const topOut1 = pt(b, wLat + side * 0.65, wH);
        if (side > 0) {
          walls.addQuad(p0, p1, p2, p3, track.wallColor, v0, 0, v1, 1);
          walls.addQuad(p3, p2, topOut1, topOut0, track.wallColor, v0, 0, v1, 0.3);
        } else {
          walls.addQuad(p1, p0, p3, p2, track.wallColor, v0, 0, v1, 1);
          walls.addQuad(topOut0, topOut1, p2, p3, track.wallColor, v0, 0, v1, 0.3);
        }
      }
    }

    // Thick roadbed underside embankment drop-off (so coastal viaduct & canyon track feel grounded & thick!)
    for (const side of [-1, 1]) {
      const topA = pt(a, side * (hw + sw + 2.2), -0.5);
      const topB = pt(b, side * (hw + sw + 2.2), -0.5);
      const botA = [topA[0], track.waterLevel - 2.0, topA[2]];
      const botB = [topB[0], track.waterLevel - 2.0, topB[2]];
      const col = track.theme === 'canyon' ? [0.58, 0.25, 0.14] : track.theme === 'harbor' ? [0.32, 0.35, 0.42] : [0.46, 0.50, 0.36];
      if (side > 0) ground.addQuad(topA, botA, botB, topB, col, v0, 0, v1, 2);
      else ground.addQuad(botA, topA, topB, botB, col, v0, 0, v1, 2);
    }
  }

  // Diverging 3D Shortcut Deck (Pier / Cliff Ramp / Boardwalk!) + glowing cyan guide rails + support pilings
  const scSamples = track.shortcut.samples;
  const scHw = track.shortcut.halfWidth;
  let scV = 0;
  for (let i = 0; i < scSamples.length - 1; i++) {
    const a = scSamples[i];
    const b = scSamples[i + 1];
    const segLen = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]);
    const v0 = scV * 0.16;
    const v1 = (scV + segLen) * 0.16;
    scV += segLen;

    const pt = (sm, lat, yOff = 0) => [sm.pos[0] + sm.right[0] * lat, sm.pos[1] + yOff, sm.pos[2] + sm.right[2] * lat];
    shortcutDeck.addQuad(pt(a, -scHw, 0.05), pt(a, scHw, 0.05), pt(b, scHw, 0.05), pt(b, -scHw, 0.05), [1, 1, 1], 0, v0, 1, v1);
    shortcutDeck.addQuad(pt(a, -scHw, -0.55), pt(a, -scHw, 0.05), pt(b, -scHw, 0.05), pt(b, -scHw, -0.55), [0.52, 0.36, 0.22], 0, v0, 0.2, v1);
    shortcutDeck.addQuad(pt(a, scHw, 0.05), pt(a, scHw, -0.55), pt(b, scHw, -0.55), pt(b, scHw, 0.05), [0.52, 0.36, 0.22], 0, v0, 0.2, v1);

    for (const side of [-1, 1]) {
      if (i < 1) continue; // Keep shortcut mouth visually crisp without poking a rail sliver through the main curb!
      const rIn = side * (scHw - 0.15);
      const rOut = side * (scHw + 0.32);
      shortcutRails.addQuad(
        pt(a, side < 0 ? rOut : rIn, 0.34),
        pt(a, side < 0 ? rIn : rOut, 0.34),
        pt(b, side < 0 ? rIn : rOut, 0.34),
        pt(b, side < 0 ? rOut : rIn, 0.34),
        [0.05, 0.88, 1.0],
      );
      if (i % 5 === 0) {
        const px = a.pos[0] + a.right[0] * side * (scHw - 0.45);
        const pz = a.pos[2] + a.right[2] * side * (scHw - 0.45);
        const pH = Math.max(2, a.pos[1] - track.waterLevel + 1.5);
        shortcutDeck.addCylinder(px, a.pos[1] - pH * 0.5, pz, 0.48, 0.42, pH, 8, [0.46, 0.32, 0.20], 'y');
      }
    }
  }

  // Checkered Finish Line painted across asphalt at s = 0
  const sf = samples[0];
  const fA = (lat, fwd) => [
    sf.pos[0] + sf.right[0] * lat + sf.tangent[0] * fwd,
    sf.pos[1] + 0.045,
    sf.pos[2] + sf.right[2] * lat + sf.tangent[2] * fwd,
  ];
  finishLine.addQuad(fA(-hw + 0.2, -1.6), fA(hw - 0.2, -1.6), fA(hw - 0.2, 1.6), fA(-hw + 0.2, 1.6), [1, 1, 1], 0, 0, 2, 0.5);

  // Starting Grid Boxes (crisp white painted U-brackets for all 8 karts!)
  for (const slot of track.gridSlots) {
    const gx = (lat, fwd) => [
      slot.pos[0] + slot.right[0] * lat + slot.tangent[0] * fwd,
      slot.pos[1] + 0.048,
      slot.pos[2] + slot.right[2] * lat + slot.tangent[2] * fwd,
    ];
    // Front bar + side ticks
    gridMark.addQuad(gx(-1.25, 1.4), gx(1.25, 1.4), gx(1.25, 1.78), gx(-1.25, 1.78), [1, 1, 1]);
    gridMark.addQuad(gx(-1.25, -1.1), gx(-0.92, -1.1), gx(-0.92, 1.78), gx(-1.25, 1.78), [1, 1, 1]);
    gridMark.addQuad(gx(0.92, -1.1), gx(1.25, -1.1), gx(1.25, 1.78), gx(0.92, 1.78), [1, 1, 1]);
  }

  return {
    road: road.build(),
    curbs: curbs.build(),
    walls: walls.build(),
    ground: ground.build(),
    shortcutDeck: shortcutDeck.build(),
    shortcutRails: shortcutRails.build(),
    finishLine: finishLine.build(),
    gridMark: gridMark.build(),
  };
}

export function buildStartGantryMeshes(span) {
  const frame = new MeshBuilder();
  const checker = new MeshBuilder();
  const sign = new MeshBuilder();
  const lightBox = new MeshBuilder();

  const hs = span * 0.5;
  // Twin architectural support towers
  for (const s of [-1, 1]) {
    frame.addBox(s * hs, 4.8, 0, 1.55, 9.8, 1.85, [0.92, 0.90, 0.86]);
    frame.addBox(s * hs, 0.8, 0, 2.2, 1.6, 2.5, [0.24, 0.28, 0.36]);
    frame.addCylinder(s * hs, 10.6, 0, 0.14, 0.10, 2.4, 8, [0.85, 0.88, 0.92], 'y');
  }
  // Spanning overhead beam
  frame.addBox(0, 8.7, 0, span + 1.8, 0.9, 1.9, [0.16, 0.20, 0.30]);
  // Checkered valance trim along lower edge
  checker.addBox(0, 8.15, 0, span - 0.6, 0.45, 1.75, [1, 1, 1], 1);
  // Double-sided title banner face
  sign.addQuad([-hs + 0.9, 8.5, 1.0], [hs - 0.9, 8.5, 1.0], [hs - 0.9, 11.4, 1.0], [-hs + 0.9, 11.4, 1.0], [1, 1, 1], 0, 1, 1, 0);
  sign.addQuad([hs - 0.9, 8.5, -1.0], [-hs + 0.9, 8.5, -1.0], [-hs + 0.9, 11.4, -1.0], [hs - 0.9, 11.4, -1.0], [1, 1, 1], 0, 1, 1, 0);
  // Suspended traffic light housing (orbs mount proudly outside both front and back faces!)
  lightBox.addBox(0, 6.95, 0, 5.6, 1.32, 0.66, [0.10, 0.12, 0.16]);
  for (let i = 0; i < 4; i++) {
    const lx = -1.9 + i * 1.26;
    lightBox.addCylinder(lx, 6.95, 0, 0.48, 0.48, 0.86, 12, [0.18, 0.21, 0.28], 'z');
  }

  return {
    frame: frame.build(),
    checker: checker.build(),
    sign: sign.build(),
    lightBox: lightBox.build(),
  };
}

export function buildEnvProps() {
  // Graceful Roman multi-arch Stone Viaduct / Quay Arch / Natural Sandstone Canyon Arch
  const viaduct = new MeshBuilder();
  viaduct.addBox(0, 13.0, 0, 44, 1.6, 5.4, [1, 1, 1], 3);
  viaduct.addBox(0, 14.2, 0, 45, 0.75, 6.2, [0.96, 0.93, 0.88], 2);
  viaduct.addBox(0, 15.0, 2.75, 45, 0.9, 0.65, [0.92, 0.88, 0.80], 2);
  viaduct.addBox(0, 15.0, -2.75, 45, 0.9, 0.65, [0.92, 0.88, 0.80], 2);
  for (const px of [-15.8, -11.9, 11.9, 15.8]) {
    viaduct.addBox(px, 4.8, 0, 3.8, 15.6, 5.1, [1, 1, 1], 2);
  }
  // Smooth continuous semicircular arch barrel with spandrel masonry (zero stair-stepping!)
  const archSegs = 16;
  const rIn = 10.2;
  const zF = 2.65, zB = -2.65;
  for (let i = 0; i < archSegs; i++) {
    const a0 = (i / archSegs) * Math.PI;
    const a1 = ((i + 1) / archSegs) * Math.PI;
    const x0 = Math.cos(a0) * rIn, y0 = 3.2 + Math.sin(a0) * 8.4;
    const x1 = Math.cos(a1) * rIn, y1 = 3.2 + Math.sin(a1) * 8.4;
    const ox0 = Math.cos(a0) * (rIn + 1.5), oy0 = 3.2 + Math.sin(a0) * 9.8;
    const ox1 = Math.cos(a1) * (rIn + 1.5), oy1 = 3.2 + Math.sin(a1) * 9.8;
    const isKey = i === 7 || i === 8;
    const rimCol = isKey ? [0.80, 0.74, 0.64] : i % 2 === 0 ? [0.95, 0.91, 0.83] : [0.89, 0.84, 0.75];
    // Front & back voussoir arch ring
    viaduct.addQuad([x0, y0, zF], [ox0, oy0, zF], [ox1, oy1, zF], [x1, y1, zF], rimCol, i / archSegs, 0, (i + 1) / archSegs, 0.5);
    viaduct.addQuad([ox0, oy0, zB], [x0, y0, zB], [x1, y1, zB], [ox1, oy1, zB], rimCol, i / archSegs, 0, (i + 1) / archSegs, 0.5);
    // Smooth inner barrel vault soffit
    viaduct.addQuad([x0, y0, zB], [x0, y0, zF], [x1, y1, zF], [x1, y1, zB], [0.78, 0.74, 0.68], i / archSegs, 0, (i + 1) / archSegs, 1);
    // Solid spandrel fill up to bridge deck beam (y = 12.2)
    viaduct.addQuad([ox0, oy0, zF - 0.12], [ox0, 12.3, zF - 0.12], [ox1, 12.3, zF - 0.12], [ox1, oy1, zF - 0.12], [0.96, 0.93, 0.87]);
    viaduct.addQuad([ox1, oy1, zB + 0.12], [ox1, 12.3, zB + 0.12], [ox0, 12.3, zB + 0.12], [ox0, oy0, zB + 0.12], [0.96, 0.93, 0.87]);
  }

  // Grandstand with colorful tiered spectator benches + canopy roof + spectator silhouettes + bunting flags
  const grandstand = new MeshBuilder();
  grandstand.addBox(0, 0.6, 0, 26, 2.8, 10.5, [0.86, 0.84, 0.79]);
  const tierColors = [[0.90, 0.24, 0.28], [0.16, 0.52, 0.88], [0.96, 0.72, 0.14], [0.12, 0.68, 0.48]];
  const specCols = [[0.96, 0.82, 0.68], [0.92, 0.28, 0.32], [0.20, 0.62, 0.92], [0.98, 0.88, 0.22], [0.24, 0.76, 0.48], [0.96, 0.96, 0.98]];
  for (let t = 0; t < 4; t++) {
    grandstand.addBox(0, 2.3 + t * 0.95, 1.2 + t * 1.65, 25, 0.9, 1.6, tierColors[t]);
    for (let s = 0; s < 14; s++) {
      if ((s * 3 + t * 5) % 4 === 0) continue;
      const sx = -11.2 + s * 1.72;
      const sc = specCols[(s + t * 2) % specCols.length];
      grandstand.addBox(sx, 3.05 + t * 0.95, 1.2 + t * 1.65, 0.55, 0.65, 0.45, sc);
      grandstand.addSphere(sx, 3.55 + t * 0.95, 1.2 + t * 1.65, 0.24, 0.24, 0.24, 4, 6, [0.95, 0.78, 0.64]);
    }
  }
  for (const px of [-11.5, 0, 11.5]) {
    grandstand.addCylinder(px, 6.6, 3.8, 0.24, 0.24, 6.4, 8, [0.96, 0.96, 0.96], 'y');
  }
  grandstand.addBox(0, 9.4, 0.8, 27.5, 0.45, 9.8, [0.98, 0.96, 0.90]);
  const flagCols = [[0.92, 0.22, 0.27], [0.98, 0.78, 0.12], [0.06, 0.72, 0.86], [0.16, 0.74, 0.44]];
  for (let f = 0; f < 14; f++) {
    const fx = -12.6 + f * 1.9;
    grandstand.addTri([fx - 0.75, 9.15, -4.05], [fx + 0.75, 9.15, -4.05], [fx, 7.65, -4.05], flagCols[f % flagCols.length]);
  }

  // Red-and-white striped coastal lighthouse seated on a sculpted rocky headland mound!
  const lighthouse = new MeshBuilder();
  lighthouse.addCylinder(0, -1.5, 0, 12.5, 6.8, 6.2, 12, [0.46, 0.47, 0.44], 'y');
  lighthouse.addCylinder(0, 1.8, 0, 6.5, 5.4, 1.2, 12, [0.34, 0.62, 0.28], 'y');
  const bands = 6;
  for (let b = 0; b < bands; b++) {
    const r0 = 3.8 - b * 0.34;
    const r1 = 3.8 - (b + 1) * 0.34;
    const col = b % 2 === 0 ? [0.97, 0.96, 0.93] : [0.88, 0.20, 0.22];
    lighthouse.addCylinder(0, 3.8 + b * 4.0, 0, r0, r1, 4.0, 16, col, 'y');
  }
  lighthouse.addCylinder(0, 28.4, 0, 2.25, 2.25, 0.8, 16, [0.16, 0.20, 0.26], 'y');
  lighthouse.addCylinder(0, 30.6, 0, 1.55, 1.55, 3.6, 14, [1.0, 0.93, 0.60], 'y');
  lighthouse.addCylinder(0, 33.6, 0, 1.95, 0.1, 2.8, 14, [0.86, 0.18, 0.20], 'y');

  // Coastal villa / harborfront cafe unit (tinted walls + terracotta pitched roof + windows)
  const villaWall = new MeshBuilder();
  villaWall.addBox(0, 0.5, 0, 1, 1, 1, [1, 1, 1]);
  const villaRoof = new MeshBuilder();
  villaRoof.addTri([-0.58, 1.0, 0.58], [0.58, 1.0, 0.58], [0, 1.48, 0.58], [1, 1, 1]);
  villaRoof.addTri([0.58, 1.0, -0.58], [-0.58, 1.0, -0.58], [0, 1.48, -0.58], [1, 1, 1]);
  villaRoof.addQuad([-0.58, 1.0, -0.58], [-0.58, 1.0, 0.58], [0, 1.48, 0.58], [0, 1.48, -0.58], [1, 1, 1]);
  villaRoof.addQuad([0.58, 1.0, 0.58], [0.58, 1.0, -0.58], [0, 1.48, -0.58], [0, 1.48, 0.58], [1, 1, 1]);

  // Palm tree (curved segmented trunk + radiating fronds)
  const palm = new MeshBuilder();
  for (let i = 0; i < 6; i++) {
    palm.addCylinder(i * 0.22, 0.9 + i * 1.4, 0, 0.42 - i * 0.04, 0.36 - i * 0.04, 1.55, 7, [0.58, 0.41, 0.24], 'y');
  }
  const crown = [1.15, 8.8, 0];
  for (let f = 0; f < 7; f++) {
    const a = (f / 7) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const sx = -sa * 0.68, sz = ca * 0.68;
    const tip = [crown[0] + ca * 4.4, crown[1] - 1.35, crown[2] + sa * 4.4];
    const midL = [crown[0] + ca * 2.1 + sx, crown[1] + 0.55, crown[2] + sa * 2.1 + sz];
    const midR = [crown[0] + ca * 2.1 - sx, crown[1] + 0.55, crown[2] + sa * 2.1 - sz];
    const col = f % 2 === 0 ? [0.19, 0.62, 0.24] : [0.27, 0.72, 0.29];
    palm.addTri(crown, midL, tip, col);
    palm.addTri(crown, tip, midR, col);
  }

  // Mediterranean cypress tree
  const cypress = new MeshBuilder();
  cypress.addCylinder(0, 1.0, 0, 0.35, 0.25, 2.0, 7, [0.42, 0.28, 0.16], 'y');
  cypress.addCylinder(0, 5.2, 0, 1.65, 0.15, 7.6, 10, [0.16, 0.44, 0.21], 'y');

  // Saguaro cactus (Saffron Gorge)
  const cactus = new MeshBuilder();
  cactus.addCylinder(0, 2.8, 0, 0.52, 0.42, 5.6, 9, [0.24, 0.56, 0.28], 'y');
  cactus.addCylinder(-1.1, 3.0, 0, 0.34, 0.30, 1.5, 8, [0.22, 0.52, 0.26], 'x');
  cactus.addCylinder(-1.6, 4.1, 0, 0.34, 0.28, 2.2, 8, [0.24, 0.56, 0.28], 'y');
  cactus.addCylinder(1.0, 2.3, 0, 0.34, 0.30, 1.4, 8, [0.22, 0.52, 0.26], 'x');
  cactus.addCylinder(1.5, 3.2, 0, 0.32, 0.28, 1.9, 8, [0.24, 0.56, 0.28], 'y');

  // Sailboat hull + billowing cream sail
  const boat = new MeshBuilder();
  boat.addBox(0, 0.55, 0, 2.8, 1.1, 6.8, [0.95, 0.94, 0.90]);
  boat.addTri([-1.4, 1.1, -3.4], [1.4, 1.1, -3.4], [0, 1.1, -5.6], [0.95, 0.94, 0.90]);
  boat.addCylinder(0, 4.8, -0.4, 0.12, 0.08, 8.2, 7, [0.48, 0.34, 0.22], 'y');
  boat.addTri([0, 1.8, -0.35], [0, 8.2, -0.35], [0.9, 2.1, 3.2], [0.99, 0.96, 0.88]);
  boat.addTri([0, 1.9, -0.55], [0, 7.6, -0.55], [-0.5, 2.0, -4.6], [0.96, 0.92, 0.82]);

  // Faceted rock / mesa mound
  const rock = new MeshBuilder();
  rock.addCylinder(0, 0.5, 0, 0.65, 0.42, 1.0, 8, [1, 1, 1], 'y');

  // Coastal rocky-green islet mound (single draw call per tree instead of two!)
  const islet = new MeshBuilder();
  islet.addCylinder(0, 0.25, 0, 1.32, 0.92, 0.65, 9, [0.56, 0.54, 0.46], 'y');
  islet.addCylinder(0, 0.72, 0, 0.94, 0.72, 0.32, 9, [0.32, 0.60, 0.26], 'y');

  // Faceted spinning octahedral prism Item Crate
  const itemPrism = new MeshBuilder();
  const top = [0, 0.95, 0];
  const bot = [0, -0.95, 0];
  const eq = [[0.78, 0, 0], [0, 0, 0.78], [-0.78, 0, 0], [0, 0, -0.78]];
  const facetCols = [[0.18, 0.92, 1.0], [1.0, 0.84, 0.22], [1.0, 0.42, 0.78], [0.48, 0.98, 0.62]];
  for (let i = 0; i < 4; i++) {
    const a = eq[i];
    const b = eq[(i + 1) % 4];
    itemPrism.addTri(top, b, a, facetCols[i]);
    itemPrism.addTri(bot, a, b, facetCols[(i + 2) % 4]);
  }

  // Pulse Disc energy projectile
  const disc = new MeshBuilder();
  disc.addCylinder(0, 0, 0, 1.05, 1.05, 0.34, 16, [0.06, 0.90, 1.0], 'y');
  disc.addSphere(0, 0.14, 0, 0.48, 0.34, 0.48, 6, 10, [1.0, 0.92, 0.25]);

  // Aegis Dome translucent hexagonal energy sphere
  const shield = new MeshBuilder();
  shield.addSphere(0, 0.9, 0, 1.9, 1.55, 2.35, 8, 12, [0.22, 0.86, 1.0]);

  // Star emblem for orbiting hit-spin halo
  const star = new MeshBuilder();
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * Math.PI * 2;
    const a1 = ((i + 0.5) / 5) * Math.PI * 2;
    const a2 = ((i + 1) / 5) * Math.PI * 2;
    star.addTri([0, 0, 0], [Math.cos(a0) * 0.36, Math.sin(a0) * 0.36, 0], [Math.cos(a1) * 0.16, Math.sin(a1) * 0.16, 0], [1, 0.88, 0.18]);
    star.addTri([0, 0, 0], [Math.cos(a1) * 0.16, Math.sin(a1) * 0.16, 0], [Math.cos(a2) * 0.36, Math.sin(a2) * 0.36, 0], [1, 0.88, 0.18]);
  }

  // Ground flat decal quad (used for soft shadows, boost pads, tar slicks)
  const decal = new MeshBuilder();
  decal.addQuad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5], [1, 1, 1], 0, 0, 1, 1);

  // Sky fullscreen quad
  const sky = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);

  // Lantern globe for Lantern Quay garlands
  const lantern = new MeshBuilder();
  lantern.addSphere(0, 0, 0, 0.42, 0.54, 0.42, 6, 10, [1.0, 0.72, 0.24]);

  return {
    viaduct: viaduct.build(),
    grandstand: grandstand.build(),
    lighthouse: lighthouse.build(),
    villaWall: villaWall.build(),
    villaRoof: villaRoof.build(),
    palm: palm.build(),
    cypress: cypress.build(),
    cactus: cactus.build(),
    boat: boat.build(),
    rock: rock.build(),
    islet: islet.build(),
    itemPrism: itemPrism.build(),
    disc: disc.build(),
    shield: shield.build(),
    star: star.build(),
    decal: decal.build(),
    lantern: lantern.build(),
    sky,
  };
}

function computeNormal(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}
