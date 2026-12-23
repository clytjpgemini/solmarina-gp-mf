import { querySurface } from './tracks.js';

export const KART_CONSTANTS = {
  maxSpeed: 46,
  boostT1: 11,
  boostT2: 17,
  boostT3: 24,
  overdriveBonus: 20,
  accel: 34,
  brakeDecel: 48,
  naturalDrag: 13,
  offRoadFactor: 0.62,
  steerRate: 1.95,
  driftSteerBonus: 0.95,
  tier1Charge: 0.58,
  tier2Charge: 1.32,
  tier3Charge: 2.15,
  spinDuration: 0.85,
  invulnDuration: 2.0,
  kartRadius: 1.15,
};

export function createKartState(racer, slot, isPlayer) {
  return {
    id: racer.id,
    name: racer.name,
    number: racer.number,
    color: racer.color,
    stripe: racer.stripe,
    helmet: racer.helmet,
    skill: racer.skill,
    isPlayer,
    pos: [...slot.pos],
    vel: [0, 0, 0],
    yaw: slot.yaw,
    speed: 0,
    steerVisual: 0,
    wheelSpin: 0,
    hopTimer: 0,
    hopY: 0,
    airY: 0,
    airVy: 0,
    pitch: 0,
    roll: 0,
    bankAngle: 0,
    drifting: false,
    driftDir: 0,
    driftAngle: 0,
    driftCharge: 0,
    driftTier: 0,
    boostTimer: 0,
    boostTier: 0,
    overdriveTimer: 0,
    shieldActive: false,
    spinTimer: 0,
    spinAngle: 0,
    invulnTimer: 0,
    lockOnTimer: 0,
    heldItem: null,
    itemSpinCooldown: 0,
    surface: null,
    s: slot.s,
    lastS: slot.s,
    lap: 1,
    checkpointMask: 0,
    totalProgress: slot.s - 1000,
    position: slot.slot,
    lapStartTime: 0,
    bestLapTime: Infinity,
    finishTime: null,
    finished: false,
    driftBoosts: 0,
    shortcutsTaken: 0,
    wasOnShortcut: false,
    scLapCooldown: 0,
    hitCount: 0,
    itemsUsed: 0,
    scarfPhase: Math.random() * Math.PI * 2,
    aiState: {
      targetLat: slot.lat * 0.5,
      wantShortcut: false,
      decisionTimer: 0,
      itemWait: 1.5,
    },
  };
}

export function applyBoost(kart, duration, tier = 1, audio = null) {
  kart.boostTimer = Math.max(kart.boostTimer, duration);
  kart.boostTier = Math.max(kart.boostTier, tier);
  if (tier >= 1) kart.driftBoosts += 1;
  if (audio && kart.isPlayer) audio.playBoost(tier);
}

export function triggerSingleSpinHit(kart, events = null, audio = null) {
  if (kart.invulnTimer > 0 || kart.overdriveTimer > 0 || kart.spinTimer > 0) return false;
  if (kart.shieldActive) {
    kart.shieldActive = false;
    kart.invulnTimer = 0.9;
    if (events) events.push({ type: 'shieldBreak', pos: [...kart.pos] });
    if (audio && kart.isPlayer) audio.playShieldBreak();
    return false;
  }
  kart.spinTimer = KART_CONSTANTS.spinDuration;
  kart.spinAngle = 0;
  kart.invulnTimer = KART_CONSTANTS.invulnDuration;
  kart.drifting = false;
  kart.driftDir = 0;
  kart.driftCharge = 0;
  kart.driftTier = 0;
  kart.boostTimer = 0;
  kart.speed *= 0.34;
  kart.hitCount += 1;
  if (events) events.push({ type: 'hitSpin', pos: [...kart.pos], kartId: kart.id });
  if (audio && kart.isPlayer) audio.playHitSpin();
  return true;
}

export function stepKartPhysics(kart, input, track, dt, raceTime, raceActive, events, audio) {
  kart.invulnTimer = Math.max(0, kart.invulnTimer - dt);
  kart.lockOnTimer = Math.max(0, kart.lockOnTimer - dt);
  kart.overdriveTimer = Math.max(0, kart.overdriveTimer - dt);
  kart.scLapCooldown = Math.max(0, kart.scLapCooldown - dt);
  kart.scarfPhase += dt * (4 + Math.max(0, kart.speed) * 0.35);

  if (!raceActive) {
    const sf = querySurface(track, kart.pos[0], kart.pos[2], kart.pos[1], kart.s);
    kart.surface = sf;
    kart.pos[1] = sf.y;
    return;
  }

  // Exact single 360-degree yaw spin on hit (never chaotic tumbling)
  if (kart.spinTimer > 0) {
    kart.spinTimer = Math.max(0, kart.spinTimer - dt);
    const prog = 1 - kart.spinTimer / KART_CONSTANTS.spinDuration;
    const eased = 0.5 - 0.5 * Math.cos(prog * Math.PI);
    kart.spinAngle = eased * Math.PI * 2;
  } else {
    kart.spinAngle = 0;
  }

  const prevS = kart.s;
  const surface = querySurface(track, kart.pos[0], kart.pos[2], kart.pos[1], kart.s);
  kart.surface = surface;

  // Hop initiation & arc
  if (input.driftPressed && kart.hopTimer <= 0 && kart.airY <= 0.01 && kart.spinTimer <= 0) {
    kart.hopTimer = 0.22;
    if (audio && kart.isPlayer) audio.playHop();
  }
  if (kart.hopTimer > 0) {
    kart.hopTimer = Math.max(0, kart.hopTimer - dt);
    const u = 1 - kart.hopTimer / 0.22;
    kart.hopY = Math.sin(u * Math.PI) * 0.65;
  } else {
    kart.hopY = 0;
  }

  // Drift engagement & 3-tier mini-turbo charge
  if (input.driftHeld && kart.speed > 17 && kart.spinTimer <= 0) {
    if (!kart.drifting && Math.abs(input.steer) > 0.12) {
      kart.drifting = true;
      kart.driftDir = input.steer > 0 ? 1 : -1;
    }
    if (kart.drifting) {
      const tighten = input.steer * kart.driftDir > 0 ? 1.38 : input.steer * kart.driftDir < 0 ? 0.68 : 1.0;
      kart.driftCharge += dt * tighten * (kart.speed / KART_CONSTANTS.maxSpeed + 0.15);
      const prevTier = kart.driftTier;
      kart.driftTier =
        kart.driftCharge >= KART_CONSTANTS.tier3Charge
          ? 3
          : kart.driftCharge >= KART_CONSTANTS.tier2Charge
            ? 2
            : kart.driftCharge >= KART_CONSTANTS.tier1Charge
              ? 1
              : 0;
      if (kart.driftTier > prevTier && audio && kart.isPlayer) {
        audio.playDriftTier(kart.driftTier);
      }
      const targetVisual = kart.driftDir * (0.36 + (input.steer * kart.driftDir) * 0.14);
      kart.driftAngle += (targetVisual - kart.driftAngle) * Math.min(1, dt * 8);
    }
  } else {
    if (kart.drifting) {
      if (kart.driftTier === 1) applyBoost(kart, 0.85, 1, audio);
      else if (kart.driftTier === 2) applyBoost(kart, 1.45, 2, audio);
      else if (kart.driftTier === 3) applyBoost(kart, 2.25, 3, audio);
      if (kart.driftTier > 0 && events) {
        events.push({ type: 'miniTurbo', pos: [...kart.pos], tier: kart.driftTier, kartId: kart.id });
      }
      kart.drifting = false;
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.driftTier = 0;
    }
    kart.driftAngle += (0 - kart.driftAngle) * Math.min(1, dt * 10);
  }

  // Boost & top speed calculation
  if (kart.boostTimer > 0) kart.boostTimer = Math.max(0, kart.boostTimer - dt);
  else kart.boostTier = 0;

  let boostBonus = 0;
  if (kart.boostTier === 1) boostBonus = KART_CONSTANTS.boostT1;
  else if (kart.boostTier === 2) boostBonus = KART_CONSTANTS.boostT2;
  else if (kart.boostTier === 3) boostBonus = KART_CONSTANTS.boostT3;
  if (kart.overdriveTimer > 0) boostBonus = Math.max(boostBonus, KART_CONSTANTS.overdriveBonus);

  const offRoadExempt = kart.boostTimer > 0 || kart.overdriveTimer > 0;
  const surfaceFactor = surface.offRoad && !offRoadExempt ? KART_CONSTANTS.offRoadFactor : 1.0;
  const skillFactor = kart.isPlayer ? 1.065 : 0.90 + kart.skill * 0.11;
  const topSpeed = (KART_CONSTANTS.maxSpeed * skillFactor + boostBonus) * surfaceFactor;

  if (kart.finished) {
    kart.speed = Math.max(0, kart.speed - 28 * dt);
  } else if (kart.spinTimer > 0) {
    kart.speed = Math.max(0, kart.speed - 16 * dt);
  } else if (input.throttle > 0.05) {
    const accelBoost = kart.boostTimer > 0 || kart.overdriveTimer > 0 ? 1.95 : 1.0;
    kart.speed += KART_CONSTANTS.accel * input.throttle * accelBoost * dt;
    if (kart.speed > topSpeed) {
      kart.speed += (topSpeed - kart.speed) * Math.min(1, dt * 4.2);
    }
  } else if (input.brake > 0.05) {
    if (kart.speed > 2) kart.speed = Math.max(0, kart.speed - KART_CONSTANTS.brakeDecel * input.brake * dt);
    else kart.speed = Math.max(-14, kart.speed - 16 * input.brake * dt);
  } else {
    const drag = KART_CONSTANTS.naturalDrag * dt;
    if (Math.abs(kart.speed) <= drag) kart.speed = 0;
    else kart.speed -= Math.sign(kart.speed) * drag;
  }

  // Steering (in yaw where forward = [-sin(yaw), 0, -cos(yaw)])
  const speedRatio = Math.min(1, Math.abs(kart.speed) / 14);
  const reverseSign = kart.speed >= -0.2 ? 1 : -1;
  let steerInput = input.steer;
  if (kart.drifting) {
    steerInput = kart.driftDir * 0.62 + input.steer * 0.68;
  }
  const turnRate = KART_CONSTANTS.steerRate + (kart.drifting ? KART_CONSTANTS.driftSteerBonus * 0.35 : 0);
  if (kart.spinTimer <= 0) {
    kart.yaw -= steerInput * turnRate * speedRatio * reverseSign * dt;
  }
  kart.steerVisual += (input.steer * 0.45 - kart.steerVisual) * Math.min(1, dt * 12);

  // Move along facing vector
  const fwdX = -Math.sin(kart.yaw);
  const fwdZ = -Math.cos(kart.yaw);
  kart.vel[0] = fwdX * kart.speed;
  kart.vel[2] = fwdZ * kart.speed;
  kart.pos[0] += kart.vel[0] * dt;
  kart.pos[2] += kart.vel[2] * dt;
  kart.wheelSpin += (kart.speed * dt) / 0.42;

  // Re-sample surface and contain cleanly inside scenic guardrails
  const post = querySurface(track, kart.pos[0], kart.pos[2], kart.pos[1], prevS);
  kart.surface = post;
  if (post.branch === 'main' && Math.abs(post.lat) > post.wallLimit - KART_CONSTANTS.kartRadius) {
    const sign = Math.sign(post.lat);
    const clampedLat = sign * (post.wallLimit - KART_CONSTANTS.kartRadius);
    const delta = clampedLat - post.lat;
    kart.pos[0] += post.right[0] * delta;
    kart.pos[2] += post.right[2] * delta;
    kart.speed *= 0.88;
    // Gently align heading along track so karts never stick in walls
    const trackYaw = Math.atan2(-post.tangent[0], -post.tangent[2]);
    const diff = wrapAngle(trackYaw - kart.yaw);
    kart.yaw += diff * Math.min(1, dt * 5.5);
  } else if (post.branch === 'shortcut' && Math.abs(post.lat) > post.halfWidth - 0.5) {
    const sign = Math.sign(post.lat);
    const delta = sign * (post.halfWidth - 0.5) - post.lat;
    kart.pos[0] += post.right[0] * delta;
    kart.pos[2] += post.right[2] * delta;
  }

  // Track shortcut boost entry stat
  if (post.onShortcut && !kart.wasOnShortcut && kart.scLapCooldown <= 0) {
    kart.shortcutsTaken += 1;
    kart.scLapCooldown = 6.0;
  }
  kart.wasOnShortcut = post.onShortcut;

  // Ground vertical follow + smooth ramp launch airtime
  const groundY = post.y;
  if (kart.airY > 0.02 || kart.airVy > 0) {
    kart.airVy -= 22 * dt;
    kart.airY += kart.airVy * dt;
    if (kart.airY <= 0) {
      kart.airY = 0;
      kart.airVy = 0;
    }
  }
  kart.pos[1] = groundY + kart.airY;
  kart.bankAngle += (post.bank - kart.bankAngle) * Math.min(1, dt * 8);
  const targetPitch = Math.atan2(post.tangent[1], Math.hypot(post.tangent[0], post.tangent[2]));
  kart.pitch += (targetPitch - kart.pitch) * Math.min(1, dt * 10);
  const targetRoll = (kart.drifting ? -kart.driftDir * 0.14 : -input.steer * 0.06) + post.bank * 0.8;
  kart.roll += (targetRoll - kart.roll) * Math.min(1, dt * 9);

  // Boost pad triggers
  for (const pad of track.boostPads) {
    const dx = kart.pos[0] - pad.pos[0];
    const dz = kart.pos[2] - pad.pos[2];
    const along = dx * pad.tangent[0] + dz * pad.tangent[2];
    const across = dx * pad.right[0] + dz * pad.right[2];
    if (Math.abs(along) < pad.length * 0.58 && Math.abs(across) < pad.width * 0.62 && Math.abs(kart.pos[1] - pad.pos[1]) < 2.2) {
      if (kart.boostTimer < 0.7 || kart.boostTier < 2) {
        applyBoost(kart, 1.35, 2, audio);
        if (events) events.push({ type: 'boostPad', pos: [...kart.pos], kartId: kart.id });
      }
      if (pad.branch === 'shortcut' && track.shortcut.hasJump && pad.u > 0.72 && kart.airY < 0.1) {
        kart.airVy = 7.4;
      }
    }
  }

  // Update checkpoints, lap count, and race progress
  kart.lastS = prevS;
  kart.s = post.s;
  const frac = post.s / track.length;
  if (frac > 0.18 && frac < 0.42) kart.checkpointMask |= 1;
  if (frac > 0.42 && frac < 0.68) kart.checkpointMask |= 2;
  if (frac > 0.68 && frac < 0.92) kart.checkpointMask |= 4;

  // Crossing finish line forward (s wraps from near length to near 0)
  if (prevS > track.length * 0.8 && post.s < track.length * 0.2 && kart.checkpointMask === 7) {
    const lapDur = raceTime - kart.lapStartTime;
    if (lapDur > 6) kart.bestLapTime = Math.min(kart.bestLapTime, lapDur);
    kart.lapStartTime = raceTime;
    kart.checkpointMask = 0;
    if (kart.lap >= track.laps && !kart.finished) {
      kart.finished = true;
      kart.finishTime = raceTime;
      if (events) events.push({ type: 'finish', kartId: kart.id, isPlayer: kart.isPlayer });
    } else if (!kart.finished) {
      kart.lap += 1;
      if (events) events.push({ type: 'lap', kartId: kart.id, lap: kart.lap, isPlayer: kart.isPlayer });
      if (audio && kart.isPlayer) audio.playLap(kart.lap === track.laps);
    }
  }

  // Prevent starting behind line from reading as +track.length on Lap 1
  const adjustedS = kart.lap === 1 && kart.checkpointMask === 0 && post.s > track.length * 0.75 ? post.s - track.length : post.s;
  kart.totalProgress = kart.finished
    ? (track.laps + 1) * track.length - (kart.finishTime ?? 999) * 0.01
    : (kart.lap - 1) * track.length + adjustedS;
}

export function resolveKartCollisions(karts) {
  const minD = KART_CONSTANTS.kartRadius * 2.02;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.pos[0] - a.pos[0];
      const dz = b.pos[2] - a.pos[2];
      const d = Math.hypot(dx, dz);
      if (d > 0.001 && d < minD && Math.abs(a.pos[1] - b.pos[1]) < 2.2) {
        const nx = dx / d;
        const nz = dz / d;
        const overlap = (minD - d) * 0.5;
        a.pos[0] -= nx * overlap;
        a.pos[2] -= nz * overlap;
        b.pos[0] += nx * overlap;
        b.pos[2] += nz * overlap;
        if (a.overdriveTimer > 0 && b.overdriveTimer <= 0) {
          triggerSingleSpinHit(b, null, null);
        } else if (b.overdriveTimer > 0 && a.overdriveTimer <= 0) {
          triggerSingleSpinHit(a, null, null);
        }
      }
    }
  }
}

export function updateStandings(karts) {
  const sorted = [...karts].sort((a, b) => b.totalProgress - a.totalProgress);
  sorted.forEach((k, idx) => {
    k.position = idx + 1;
  });
  return sorted;
}

export function wrapAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
