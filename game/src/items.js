import { applyBoost, triggerSingleSpinHit } from './physics.js';
import { querySurface } from './tracks.js';

export const ITEM_TYPES = {
  turbo: { id: 'turbo', label: 'TURBO SURGE', short: 'TURBO', color: '#00d4ff', accent: '#ffffff' },
  disc: { id: 'disc', label: 'PULSE DISC', short: 'DISC', color: '#ff6b4a', accent: '#ffe169' },
  tar: { id: 'tar', label: 'TAR SLICK', short: 'TAR', color: '#facc15', accent: '#1e293b' },
  shield: { id: 'shield', label: 'AEGIS DOME', short: 'AEGIS', color: '#38bdf8', accent: '#a5f3fc' },
  overdrive: { id: 'overdrive', label: 'OVERDRIVE BOLT', short: 'BOLT', color: '#e879f9', accent: '#fde047' },
};

export function rollComebackItem(position) {
  const r = Math.random();
  if (position <= 2) {
    if (r < 0.42) return 'tar';
    if (r < 0.78) return 'shield';
    return 'turbo';
  }
  if (position <= 4) {
    if (r < 0.34) return 'disc';
    if (r < 0.64) return 'turbo';
    if (r < 0.84) return 'shield';
    return 'tar';
  }
  // Comeback-weighted pool for trailing racers (5th-8th)
  if (r < 0.38) return 'overdrive';
  if (r < 0.72) return 'disc';
  return 'turbo';
}

export function createItemState() {
  return {
    projectiles: [],
    hazards: [],
    nextId: 1,
  };
}

export function findLockOnTarget(shooter, karts) {
  let best = null;
  let bestScore = Infinity;
  for (const k of karts) {
    if (k.id === shooter.id || k.finished) continue;
    const ahead = k.position < shooter.position;
    if (!ahead) continue;
    const score = (shooter.position - k.position) * 100 + Math.hypot(k.pos[0] - shooter.pos[0], k.pos[2] - shooter.pos[2]);
    if (score < bestScore) {
      bestScore = score;
      best = k;
    }
  }
  if (best) return best;
  // Fallback to closest kart in front
  for (const k of karts) {
    if (k.id === shooter.id) continue;
    const d = Math.hypot(k.pos[0] - shooter.pos[0], k.pos[2] - shooter.pos[2]);
    if (d < bestScore) {
      bestScore = d;
      best = k;
    }
  }
  return best;
}

export function useKartItem(kart, karts, itemState, events, audio) {
  if (!kart.heldItem || kart.spinTimer > 0) return false;
  const item = kart.heldItem;
  kart.heldItem = null;
  kart.itemsUsed += 1;

  if (item === 'turbo') {
    applyBoost(kart, 1.85, 2, audio);
    if (events) events.push({ type: 'itemBurst', pos: [...kart.pos], color: '#00d4ff' });
    return true;
  }

  if (item === 'overdrive') {
    kart.overdriveTimer = 4.2;
    applyBoost(kart, 4.2, 3, audio);
    if (events) events.push({ type: 'itemBurst', pos: [...kart.pos], color: '#e879f9' });
    if (audio && kart.isPlayer) audio.playOverdrive();
    return true;
  }

  if (item === 'shield') {
    kart.shieldActive = true;
    if (events) events.push({ type: 'itemBurst', pos: [...kart.pos], color: '#38bdf8' });
    if (audio && kart.isPlayer) audio.playShieldUp();
    return true;
  }

  if (item === 'tar') {
    const backX = Math.sin(kart.yaw);
    const backZ = Math.cos(kart.yaw);
    itemState.hazards.push({
      id: itemState.nextId++,
      type: 'tar',
      ownerId: kart.id,
      pos: [kart.pos[0] + backX * 3.1, kart.pos[1] + 0.08, kart.pos[2] + backZ * 3.1],
      radius: 2.35,
      armTimer: 0.75,
      life: 28,
    });
    if (audio && kart.isPlayer) audio.playDropHazard();
    return true;
  }

  if (item === 'disc') {
    const target = findLockOnTarget(kart, karts);
    const fwdX = -Math.sin(kart.yaw);
    const fwdZ = -Math.cos(kart.yaw);
    const spawnPos = [kart.pos[0] + fwdX * 2.5, kart.pos[1] + 1.05, kart.pos[2] + fwdZ * 2.5];
    itemState.projectiles.push({
      id: itemState.nextId++,
      ownerId: kart.id,
      targetId: target ? target.id : null,
      pos: spawnPos,
      vel: [fwdX * 72, 0, fwdZ * 72],
      speed: 74,
      life: 5.5,
      trail: [[...spawnPos]],
      spin: 0,
    });
    if (audio && kart.isPlayer) audio.playFireDisc();
    return true;
  }

  return false;
}

export function updateItemsAndHazards(track, karts, itemState, dt, events, audio) {
  // 1. Update floating 3D prism item crates & pickups
  for (const box of track.itemBoxes) {
    box.phase += dt * 2.6;
    if (!box.active) {
      box.respawnTimer -= dt;
      if (box.respawnTimer <= 0) box.active = true;
      continue;
    }
    for (const k of karts) {
      const dx = k.pos[0] - box.pos[0];
      const dz = k.pos[2] - box.pos[2];
      const dy = Math.abs(k.pos[1] + 0.8 - box.pos[1]);
      if (dx * dx + dz * dz < 4.5 && dy < 3.0) {
        box.active = false;
        box.respawnTimer = 4.8;
        if (events) events.push({ type: 'itemPickup', pos: [...box.pos], kartId: k.id });
        if (!k.heldItem) {
          k.heldItem = rollComebackItem(k.position);
          if (audio && k.isPlayer) audio.playPickup();
        }
        break;
      }
    }
  }

  // 2. Update homing Pulse Disc projectiles + unmistakable pre-hit lock-on telegraphs
  for (let i = itemState.projectiles.length - 1; i >= 0; i--) {
    const p = itemState.projectiles[i];
    p.life -= dt;
    p.spin += dt * 15;
    if (p.life <= 0) {
      itemState.projectiles.splice(i, 1);
      continue;
    }

    const target = p.targetId !== null ? karts.find((k) => k.id === p.targetId) : null;
    if (target) {
      const tx = target.pos[0] - p.pos[0];
      const tz = target.pos[2] - p.pos[2];
      const dist = Math.hypot(tx, tz) || 1;
      const desiredVx = (tx / dist) * p.speed;
      const desiredVz = (tz / dist) * p.speed;
      p.vel[0] += (desiredVx - p.vel[0]) * Math.min(1, dt * 8.5);
      p.vel[2] += (desiredVz - p.vel[2]) * Math.min(1, dt * 8.5);
      const vn = Math.hypot(p.vel[0], p.vel[2]) || 1;
      p.vel[0] = (p.vel[0] / vn) * p.speed;
      p.vel[2] = (p.vel[2] / vn) * p.speed;

      // Clear pre-hit lock-on telegraph ring & warning badge
      if (dist < 62) {
        target.lockOnTimer = Math.max(target.lockOnTimer, 0.25);
        if (audio && target.isPlayer && Math.random() < dt * 3.8) audio.playLockWarning();
      }
    }

    p.pos[0] += p.vel[0] * dt;
    p.pos[2] += p.vel[2] * dt;
    const sf = querySurface(track, p.pos[0], p.pos[2], p.pos[1], null);
    p.pos[1] = sf.y + 1.05 + Math.sin(p.spin * 0.5) * 0.14;

    p.trail.push([p.pos[0], p.pos[1], p.pos[2]]);
    if (p.trail.length > 26) p.trail.shift();

    let hit = false;
    for (const k of karts) {
      if (k.id === p.ownerId && p.life > 4.9) continue;
      const d = Math.hypot(k.pos[0] - p.pos[0], k.pos[2] - p.pos[2]);
      if (d < 2.25 && Math.abs(k.pos[1] + 0.9 - p.pos[1]) < 2.8) {
        triggerSingleSpinHit(k, events, audio);
        hit = true;
        break;
      }
    }
    if (hit) itemState.projectiles.splice(i, 1);
  }

  // 3. Update Tar Slick hazards with yellow/black danger ring
  for (let i = itemState.hazards.length - 1; i >= 0; i--) {
    const h = itemState.hazards[i];
    h.life -= dt;
    h.armTimer = Math.max(0, h.armTimer - dt);
    if (h.life <= 0) {
      itemState.hazards.splice(i, 1);
      continue;
    }
    let consumed = false;
    for (const k of karts) {
      if (h.armTimer > 0 && k.id === h.ownerId) continue;
      const d = Math.hypot(k.pos[0] - h.pos[0], k.pos[2] - h.pos[2]);
      if (d < h.radius && Math.abs(k.pos[1] - h.pos[1]) < 1.8) {
        triggerSingleSpinHit(k, events, audio);
        consumed = true;
        break;
      }
    }
    if (consumed) itemState.hazards.splice(i, 1);
  }
}
