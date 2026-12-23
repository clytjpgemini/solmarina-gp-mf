import { sampleTrackAtS } from './tracks.js';

export function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

export function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  const zLen = Math.hypot(zx, zy, zz) || 1;
  zx /= zLen; zy /= zLen; zz /= zLen;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  const xLen = Math.hypot(xx, xy, xz) || 1;
  xx /= xLen; xy /= xLen; xz /= xLen;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

export function mat4Multiply(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

export function projectToScreen(viewProj, pos, width, height) {
  const x = pos[0], y = pos[1], z = pos[2];
  const cx = viewProj[0] * x + viewProj[4] * y + viewProj[8] * z + viewProj[12];
  const cy = viewProj[1] * x + viewProj[5] * y + viewProj[9] * z + viewProj[13];
  const cw = viewProj[3] * x + viewProj[7] * y + viewProj[11] * z + viewProj[15];
  if (cw <= 0.1) return null;
  return {
    x: ((cx / cw) * 0.5 + 0.5) * width,
    y: (0.5 - (cy / cw) * 0.5) * height,
    w: cw,
  };
}

export class ChaseCamera {
  constructor() {
    this.pos = [0, 8, 90];
    this.target = [0, 2, 40];
    this.fov = 58 * Math.PI / 180;
    this.shake = 0;
  }

  snapToGrid(track) {
    const start = sampleTrackAtS(track, track.length - 38);
    this.pos = [start.pos[0] + start.right[0] * 1.4, start.pos[1] + 5.9, start.pos[2] + start.right[2] * 1.4];
    const ahead = sampleTrackAtS(track, 10);
    this.target = [ahead.pos[0], ahead.pos[1] + 3.2, ahead.pos[2]];
    this.fov = 56 * Math.PI / 180;
  }

  update(mode, kart, track, time, dt) {
    let desiredPos;
    let desiredTarget;
    let desiredFov = 58 * Math.PI / 180;

    if (mode === 'title') {
      const s = (time * 18 + 20) % track.length;
      const sm = sampleTrackAtS(track, s);
      const ahead = sampleTrackAtS(track, s + 36);
      const sway = Math.sin(time * 0.28) * 14;
      desiredPos = [
        sm.pos[0] + sm.right[0] * (12 + sway),
        sm.pos[1] + 10.5 + Math.sin(time * 0.4) * 1.8,
        sm.pos[2] + sm.right[2] * (12 + sway),
      ];
      desiredTarget = [ahead.pos[0], ahead.pos[1] + 2.0, ahead.pos[2]];
      desiredFov = 54 * Math.PI / 180;
    } else if (mode === 'countdown') {
      // Elevated hero grid shot showing all 8 karts staggered behind line under the checkered gantry
      const sm = sampleTrackAtS(track, track.length - 43.5);
      const arch = sampleTrackAtS(track, 2.0);
      desiredPos = [sm.pos[0] + sm.right[0] * 2.2, sm.pos[1] + 6.4, sm.pos[2] + sm.right[2] * 2.2];
      desiredTarget = [arch.pos[0] - arch.right[0] * 0.2, arch.pos[1] + 2.8, arch.pos[2]];
      desiredFov = 54 * Math.PI / 180;
    } else if (mode === 'finished') {
      // Triumphant elevated hero shot framing the checkered finish gantry AND winning kart cleanly below the top banner!
      const g = track.landmarks.startGantry;
      const back = 22.5;
      desiredPos = [
        g.pos[0] - g.tangent[0] * back + g.right[0] * 4.4,
        g.pos[1] + 5.8,
        g.pos[2] - g.tangent[2] * back + g.right[2] * 4.4,
      ];
      desiredTarget = [g.pos[0] + g.tangent[0] * 2.5, g.pos[1] + 4.4, g.pos[2] + g.tangent[2] * 2.5];
      desiredFov = 58 * Math.PI / 180;
    } else {
      const fwdX = -Math.sin(kart.yaw);
      const fwdZ = -Math.cos(kart.yaw);
      const rightX = Math.cos(kart.yaw);
      const rightZ = -Math.sin(kart.yaw);
      const isBoost = kart.boostTimer > 0 || kart.overdriveTimer > 0;
      const dist = isBoost ? 10.6 : 9.4;
      const height = isBoost ? 4.4 : 4.7;
      const driftLag = kart.drifting ? -kart.driftDir * 2.4 : 0;

      desiredPos = [
        kart.pos[0] - fwdX * dist + rightX * driftLag,
        kart.pos[1] + height + kart.hopY * 0.25,
        kart.pos[2] - fwdZ * dist + rightZ * driftLag,
      ];
      desiredTarget = [
        kart.pos[0] + fwdX * 14.0 + rightX * (kart.drifting ? kart.driftDir * 1.4 : 0),
        kart.pos[1] + 1.55,
        kart.pos[2] + fwdZ * 14.0 + rightZ * (kart.drifting ? kart.driftDir * 1.4 : 0),
      ];
      desiredFov = (isBoost ? 65 : 57) * Math.PI / 180;
    }

    const damp = mode === 'countdown' || mode === 'finished' ? 6.5 : 8.5;
    const t = Math.min(1, dt * damp);
    for (let i = 0; i < 3; i++) {
      this.pos[i] += (desiredPos[i] - this.pos[i]) * t;
      this.target[i] += (desiredTarget[i] - this.target[i]) * t;
    }
    this.fov += (desiredFov - this.fov) * Math.min(1, dt * 6);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.6);
  }

  getMatrices(aspect) {
    const jx = (Math.random() - 0.5) * this.shake * 0.45;
    const jy = (Math.random() - 0.5) * this.shake * 0.35;
    const eye = [this.pos[0] + jx, this.pos[1] + jy, this.pos[2]];
    const view = mat4LookAt(eye, this.target, [0, 1, 0]);
    const proj = mat4Perspective(this.fov, aspect, 0.4, 900);
    return { eye, view, proj, viewProj: mat4Multiply(proj, view) };
  }
}
