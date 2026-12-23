import { sampleShortcutAtU, sampleTrackAtS } from './tracks.js';
import { wrapAngle } from './physics.js';
import { useKartItem } from './items.js';

export const RACER_ROSTER = [
  { id: 0, name: 'Vega', number: '07', color: [0.90, 0.22, 0.27], stripe: [0.99, 0.96, 0.88], helmet: [0.98, 0.82, 0.22], hex: '#E63946', skill: 0.98 },
  { id: 1, name: 'Kora', number: '12', color: [0.11, 0.44, 0.89], stripe: [0.92, 0.96, 1.00], helmet: [0.95, 0.97, 1.00], hex: '#1D6FE2', skill: 0.93 },
  { id: 2, name: 'Bram', number: '03', color: [0.96, 0.62, 0.04], stripe: [0.12, 0.16, 0.28], helmet: [0.15, 0.22, 0.38], hex: '#F59E0B', skill: 0.90 },
  { id: 3, name: 'Nyx', number: '21', color: [0.55, 0.36, 0.96], stripe: [0.64, 0.97, 0.86], helmet: [0.95, 0.90, 1.00], hex: '#8B5CF6', skill: 0.88 },
  { id: 4, name: 'Taro', number: '09', color: [0.06, 0.73, 0.51], stripe: [0.99, 0.97, 0.89], helmet: [0.98, 0.96, 0.88], hex: '#10B981', skill: 0.85 },
  { id: 5, name: 'Sora', number: '14', color: [0.96, 0.25, 0.37], stripe: [1.00, 0.94, 0.95], helmet: [0.98, 0.95, 0.96], hex: '#F43F5E', skill: 0.82 },
  { id: 6, name: 'Lio', number: '05', color: [0.02, 0.71, 0.83], stripe: [0.13, 0.17, 0.22], helmet: [0.98, 0.98, 0.98], hex: '#06B6D4', skill: 0.78 },
  { id: 7, name: 'Mina', number: '18', color: [0.98, 0.45, 0.09], stripe: [0.07, 0.52, 0.52], helmet: [0.99, 0.94, 0.82], hex: '#F97316', skill: 0.75 },
];

export function computeAiControls(kart, karts, track, itemState, dt, events, audio) {
  const ai = kart.aiState;
  ai.decisionTimer -= dt;
  const sc = track.shortcut;
  const inScWindow = kart.s > sc.entryS - 26 && kart.s < sc.exitS - 10;

  if (ai.decisionTimer <= 0) {
    ai.decisionTimer = 1.6 + Math.random() * 1.4;
    ai.targetLat = (Math.random() * 2 - 1) * track.halfWidth * 0.42;
    ai.wantShortcut = Math.random() < (kart.position >= 4 ? 0.58 : 0.32);
  }

  let targetPos;
  let curvature = 0;

  const rawU = (kart.s - sc.entryS) / Math.max(1, sc.exitS - sc.entryS);
  const usingShortcut =
    ((kart.surface?.onShortcut && rawU < 0.88) || (ai.wantShortcut && inScWindow && rawU < 0.85));

  if (usingShortcut) {
    const lookU = Math.max(0.08, Math.min(0.98, rawU + 0.16));
    targetPos = sampleShortcutAtU(track, lookU).pos;
  } else {
    const lookAhead = 18 + kart.speed * 0.42;
    const sm = sampleTrackAtS(track, kart.s + lookAhead);
    // Shift toward apex on curved sections for convincing racing lines
    let apexLat = ai.targetLat;
    if (Math.abs(sm.curvature) > 0.04) {
      apexLat = -Math.sign(sm.curvature) * track.halfWidth * 0.48;
    }
    // Simple Tar Slick hazard avoidance
    for (const h of itemState.hazards) {
      const dx = h.pos[0] - kart.pos[0];
      const dz = h.pos[2] - kart.pos[2];
      const dist = Math.hypot(dx, dz);
      if (dist < 22) {
        const fwdDot = dx * (-Math.sin(kart.yaw)) + dz * (-Math.cos(kart.yaw));
        if (fwdDot > 4) {
          const rightDot = dx * sm.right[0] + dz * sm.right[2];
          apexLat += rightDot > 0 ? -4.2 : 4.2;
        }
      }
    }
    apexLat = Math.max(-track.halfWidth * 0.72, Math.min(track.halfWidth * 0.72, apexLat));
    targetPos = [sm.pos[0] + sm.right[0] * apexLat, sm.pos[1], sm.pos[2] + sm.right[2] * apexLat];
    curvature = sm.curvature;
  }

  // Subtle close-pack balance so battles stay lively across all 3 laps
  const player = karts.find((k) => k.isPlayer);
  let throttle = 1.0;
  if (player && !player.finished && !kart.finished) {
    const gap = kart.totalProgress - player.totalProgress;
    if (gap > 95) throttle = 0.76;
    else if (gap > 55) throttle = 0.88;
    else if (gap < -85) throttle = 1.08;
  }

  const desiredYaw = Math.atan2(-(targetPos[0] - kart.pos[0]), -(targetPos[2] - kart.pos[2]));
  const angleErr = wrapAngle(desiredYaw - kart.yaw);
  const steer = Math.max(-1, Math.min(1, -angleErr * 2.15));

  // Corner drifting so rivals visually throw cyan/gold sparks
  const sharpCorner = Math.abs(curvature) > 0.085 && kart.speed > 26 && Math.abs(angleErr) > 0.14;
  const driftHeld = sharpCorner || (kart.drifting && kart.driftCharge < 1.35 && Math.abs(curvature) > 0.045);

  if (kart.heldItem) {
    ai.itemWait -= dt;
    if (ai.itemWait <= 0) {
      useKartItem(kart, karts, itemState, events, audio);
      ai.itemWait = 1.4 + Math.random() * 2.2;
    }
  } else {
    ai.itemWait = 1.0 + Math.random() * 1.4;
  }

  return {
    throttle: Math.min(1, throttle),
    brake: 0,
    steer,
    driftHeld,
    driftPressed: driftHeld && !kart.drifting && Math.random() < dt * 3,
    useItem: false,
  };
}
