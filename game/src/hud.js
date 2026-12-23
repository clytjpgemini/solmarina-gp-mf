import { TRACK_CATALOG } from './tracks.js';
import { ITEM_TYPES } from './items.js';
import { RACER_ROSTER } from './ai.js';

export class SolmarinaHud {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.buttons = [];
  }

  hitTest(x, y) {
    for (const btn of this.buttons) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        return btn.action;
      }
    }
    return null;
  }

  draw(state) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    this.buttons = [];

    const player = state.karts.find((k) => k.isPlayer) ?? state.karts[0];
    if (state.mode === 'title') {
      this.drawTitle(ctx, w, h, state);
      return;
    }

    if (state.mode === 'racing' && (player.boostTimer > 0 || player.overdriveTimer > 0)) {
      this.drawSpeedLines(ctx, w, h, state.time, player.overdriveTimer > 0 ? '#e879f9' : '#7ae7ff');
    }

    this.drawTopLeftStats(ctx, player, state);
    if (state.mode === 'racing' || state.mode === 'paused') {
      this.drawHeldItemBox(ctx, w, player, state);
      this.drawSpeedAndDrift(ctx, w, h, player);
      this.drawMinimap(ctx, w, h, state.track, state.karts);
      this.drawTopRightUtility(ctx, w, state);
    } else if (state.mode === 'countdown') {
      this.drawCountdownCallout(ctx, w, h, state.countdownValue);
      this.drawMinimap(ctx, w, h, state.track, state.karts);
    } else if (state.mode === 'finished') {
      this.drawVictoryOverlay(ctx, w, h, player, state);
    }

    if (state.mode === 'paused') {
      this.drawPausedOverlay(ctx, w, h);
    }
  }

  drawTitle(ctx, w, h, state) {
    // Sleek unobtrusive top-left branding leaving the sunlit 3D circuit wide open
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.42);
    grad.addColorStop(0, 'rgba(6,16,36,0.68)');
    grad.addColorStop(1, 'rgba(6,16,36,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h * 0.42);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 18px "Trebuchet MS", sans-serif';
    ctx.fillText('WORLD SERIES GRAND PRIX', w * 0.5, 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 68px "Trebuchet MS", sans-serif';
    ctx.fillText('SOLMARINA', w * 0.5, 118);
    ctx.fillStyle = '#38e8ff';
    ctx.font = 'italic 900 40px "Trebuchet MS", sans-serif';
    ctx.fillText('GRAND PRIX', w * 0.5, 158);
    ctx.restore();

    // 3 clickable circuit cards along lower center
    const cardW = 248;
    const cardH = 84;
    const gap = 18;
    const totalW = cardW * 3 + gap * 2;
    const startX = (w - totalW) * 0.5;
    const cardY = h - 196;

    const palette = ['#0ea5e9', '#f97316', '#f59e0b'];
    TRACK_CATALOG.forEach((t, idx) => {
      const x = startX + idx * (cardW + gap);
      const selected = state.track.index === idx;
      roundRect(ctx, x, cardY, cardW, cardH, 14);
      ctx.fillStyle = selected ? 'rgba(12, 24, 48, 0.90)' : 'rgba(12, 24, 48, 0.62)';
      ctx.fill();
      ctx.lineWidth = selected ? 3.5 : 1.5;
      ctx.strokeStyle = selected ? palette[idx] : 'rgba(255,255,255,0.35)';
      ctx.stroke();

      ctx.fillStyle = palette[idx];
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`CIRCUIT 0${idx + 1}`, x + 16, cardY + 26);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 19px "Trebuchet MS", sans-serif';
      ctx.fillText(t.name, x + 16, cardY + 50);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 13px "Trebuchet MS", sans-serif';
      ctx.fillText(t.subtitle, x + 16, cardY + 70);

      this.buttons.push({ x, y: cardY, w: cardW, h: cardH, action: { type: 'selectCircuit', index: idx } });
    });

    // Big glossy RACE NOW CTA button
    const btnW = 260;
    const btnH = 58;
    const bx = (w - btnW) * 0.5;
    const by = h - 94;
    const bg = ctx.createLinearGradient(bx, by, bx, by + btnH);
    bg.addColorStop(0, '#ffd966');
    bg.addColorStop(1, '#f59e0b');
    roundRect(ctx, bx, by, btnW, btnH, 16);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'italic 900 28px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RACE NOW', w * 0.5, by + 39);
    this.buttons.push({ x: bx, y: by, w: btnW, h: btnH, action: { type: 'startRace' } });

    // Compact controls legend pill
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText('WASD / Arrows Drive   •   Space / Shift Drift   •   E / Click Item   •   P Pause   •   M Mute', w * 0.5, h - 18);
  }

  drawTopLeftStats(ctx, player, state) {
    const x = 22;
    const y = 20;
    roundRect(ctx, x, y, 228, 92, 16);
    ctx.fillStyle = 'rgba(8, 18, 38, 0.82)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.stroke();
    roundRect(ctx, x, y + 10, 5, 72, 3);
    ctx.fillStyle = player.position === 1 ? '#ffd166' : '#38e8ff';
    ctx.fill();

    // Ordinal position
    const ord = ordinalSuffix(player.position);
    ctx.textAlign = 'left';
    ctx.fillStyle = player.position === 1 ? '#ffd166' : '#ffffff';
    ctx.font = 'italic 900 50px "Trebuchet MS", sans-serif';
    ctx.fillText(`${player.position}`, x + 18, y + 54);
    ctx.font = 'italic 900 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#38e8ff';
    ctx.fillText(ord, x + 52, y + 34);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '800 18px "Trebuchet MS", sans-serif';
    ctx.fillText('/ 8', x + 56, y + 56);

    // Lap counter + Race clock
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText('LAP', x + 116, y + 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 28px "Trebuchet MS", sans-serif';
    ctx.fillText(`${Math.min(player.lap, state.track.laps)}/${state.track.laps}`, x + 150, y + 34);

    ctx.fillStyle = '#fde047';
    ctx.font = '700 20px "Consolas", "Trebuchet MS", monospace';
    ctx.fillText(formatClock(state.raceTime), x + 116, y + 66);

    // Circuit chip underneath
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.fillText(state.track.name.toUpperCase(), x + 18, y + 81);
  }

  drawHeldItemBox(ctx, w, player, state) {
    const size = 84;
    const x = w * 0.5 - size * 0.5;
    const y = 18;
    const info = player.heldItem ? ITEM_TYPES[player.heldItem] : null;
    roundRect(ctx, x, y, size, size, 18);
    ctx.fillStyle = info ? 'rgba(8, 18, 38, 0.86)' : 'rgba(8, 18, 38, 0.48)';
    ctx.fill();
    ctx.lineWidth = info ? 3.5 : 2;
    ctx.strokeStyle = info ? info.color : 'rgba(255,255,255,0.28)';
    ctx.stroke();

    if (info) {
      drawItemVectorIcon(ctx, x + size * 0.5, y + 37, info.id, info.color, info.accent);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 11px "Trebuchet MS", sans-serif';
      ctx.fillText(info.short, x + size * 0.5, y + 73);

      // [E] key badge
      roundRect(ctx, x + size - 18, y - 4, 24, 20, 6);
      ctx.fillStyle = '#ffd166';
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 12px "Trebuchet MS", sans-serif';
      ctx.fillText('E', x + size - 6, y + 10);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.fillText('ITEM', x + size * 0.5, y + 46);
    }

    // Pre-hit threat warning badge when targeted by an incoming homing Pulse Disc
    const anyThreat = player.lockOnTimer > 0 || state.itemState.projectiles.some((p) => p.targetId !== null && state.time > 0 && p.ownerId === player.id && p.life > 0);
    if (player.lockOnTimer > 0) {
      const pulse = 0.75 + 0.25 * Math.sin(state.time * 24);
      roundRect(ctx, w * 0.5 - 110, y + size + 10, 220, 32, 10);
      ctx.fillStyle = `rgba(220, 38, 38, ${0.88 * pulse})`;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '900 15px "Trebuchet MS", sans-serif';
      ctx.fillText('! INCOMING DISC !', w * 0.5, y + size + 31);
    } else if (anyThreat && state.itemState.projectiles.length > 0) {
      roundRect(ctx, w * 0.5 - 88, y + size + 10, 176, 26, 8);
      ctx.fillStyle = 'rgba(14, 116, 144, 0.85)';
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.font = '900 12px "Trebuchet MS", sans-serif';
      ctx.fillText('DISC LOCKED ON!', w * 0.5, y + size + 27);
    }
  }

  drawSpeedAndDrift(ctx, w, h, player) {
    const rw = 212;
    const rh = 96;
    const x = w - rw - 22;
    const y = h - rh - 20;
    roundRect(ctx, x, y, rw, rh, 16);
    ctx.fillStyle = 'rgba(8, 18, 38, 0.74)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = player.driftTier === 3 ? '#f472b6' : player.driftTier === 2 ? '#fbbf24' : player.driftTier === 1 ? '#22d3ee' : 'rgba(255,255,255,0.28)';
    ctx.stroke();

    const kmh = Math.max(0, Math.round(player.speed * 3.1));
    ctx.textAlign = 'right';
    ctx.fillStyle = player.boostTimer > 0 ? '#38f2ff' : '#ffffff';
    ctx.font = 'italic 900 44px "Trebuchet MS", sans-serif';
    ctx.fillText(`${kmh}`, x + rw - 64, y + 48);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '800 14px "Trebuchet MS", sans-serif';
    ctx.fillText('KM/H', x + rw - 16, y + 46);

    // 3-Tier Drift Mini-Turbo Gauge
    const barX = x + 16;
    const barY = y + 64;
    const barW = rw - 32;
    const barH = 14;
    roundRect(ctx, barX, barY, barW, barH, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    const fillRatio = Math.min(1, player.driftCharge / 2.15);
    if (fillRatio > 0.01) {
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, '#00e5ff');
      grad.addColorStop(0.55, '#facc15');
      grad.addColorStop(1, '#f43fff');
      roundRect(ctx, barX, barY, barW * fillRatio, barH, 7);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = player.driftTier > 0 ? '#ffffff' : '#94a3b8';
    const tierText =
      player.overdriveTimer > 0
        ? 'OVERDRIVE ACTIVE!'
        : player.driftTier === 3
          ? 'DRIFT TIER 3  •  MAX!'
          : player.driftTier === 2
            ? 'DRIFT TIER 2  •  GOLD'
            : player.driftTier === 1
              ? 'DRIFT TIER 1  •  CYAN'
              : player.boostTimer > 0
                ? 'TURBO BOOST!'
                : 'DRIFT CHARGE';
    ctx.fillText(tierText, barX, y + 89);
  }

  drawMinimap(ctx, w, h, track, karts) {
    const size = 152;
    const x = 22;
    const y = h - size - 20;
    roundRect(ctx, x, y, size, size, 16);
    ctx.fillStyle = 'rgba(8, 18, 38, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const sm of track.samples) {
      if (sm.pos[0] < minX) minX = sm.pos[0];
      if (sm.pos[0] > maxX) maxX = sm.pos[0];
      if (sm.pos[2] < minZ) minZ = sm.pos[2];
      if (sm.pos[2] > maxZ) maxZ = sm.pos[2];
    }
    const pad = 18;
    const span = Math.max(maxX - minX, maxZ - minZ) || 1;
    const scale = (size - pad * 2) / span;
    const ox = x + size * 0.5 - ((minX + maxX) * 0.5) * scale;
    const oz = y + size * 0.5 - ((minZ + maxZ) * 0.5) * scale;
    const toMap = (p) => [ox + p[0] * scale, oz + p[2] * scale];

    // Main track loop silhouette
    ctx.save();
    ctx.beginPath();
    track.samples.forEach((sm, i) => {
      const [mx, my] = toMap(sm.pos);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Dotted glowing cyan shortcut path!
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    track.shortcut.samples.forEach((sm, i) => {
      const [mx, my] = toMap(sm.pos);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Start/finish checkered marker
    const [fx, fy] = toMap(track.samples[0].pos);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(fx - 5, fy - 2.5, 10, 5);

    // All 8 distinctly colored kart dots
    for (const k of karts) {
      const [kx, ky] = toMap(k.pos);
      const roster = RACER_ROSTER[k.id];
      ctx.beginPath();
      ctx.arc(kx, ky, k.isPlayer ? 5.8 : 4.0, 0, Math.PI * 2);
      ctx.fillStyle = roster ? roster.hex : '#ffffff';
      ctx.fill();
      ctx.lineWidth = k.isPlayer ? 2.2 : 1;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
    ctx.fillStyle = '#00f0ff';
    ctx.font = '800 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('--- SHORTCUT', x + size * 0.5, y + size - 7);
    ctx.restore();
  }

  drawTopRightUtility(ctx, w, state) {
    const btns = [
      { label: state.mouseSteer ? 'MOUSE: ON' : 'MOUSE', action: { type: 'toggleMouse' }, ww: 94 },
      { label: state.muted ? 'MUTED' : 'SFX', action: { type: 'toggleMute' }, ww: 62 },
      { label: 'PAUSE', action: { type: 'togglePause' }, ww: 70 },
    ];
    let cx = w - 22;
    for (const b of btns) {
      cx -= b.ww;
      roundRect(ctx, cx, 20, b.ww, 32, 9);
      ctx.fillStyle = 'rgba(8, 18, 38, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.fillText(b.label, cx + b.ww * 0.5, 40);
      this.buttons.push({ x: cx, y: 20, w: b.ww, h: 32, action: b.action });
      cx -= 8;
    }
  }

  drawCountdownCallout(ctx, w, h, val) {
    const label = val > 2.0 ? '3' : val > 1.0 ? '2' : val > 0.05 ? '1' : 'GO!';
    const col = val > 0.05 ? '#ffd166' : '#4ade80';
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = col;
    ctx.font = 'italic 900 108px "Trebuchet MS", sans-serif';
    ctx.fillText(label, w * 0.5, 162);
    ctx.restore();
  }

  drawVictoryOverlay(ctx, w, h, player, state) {
    // Sleek dark-glass celebration banner pinned cleanly to top edge so gantry & winning kart shine unobstructed!
    const title = player.position === 1 ? '1ST PLACE!' : `${player.position}${ordinalSuffix(player.position)} PLACE`;
    roundRect(ctx, w * 0.5 - 246, 16, 492, 92, 18);
    ctx.fillStyle = 'rgba(8, 16, 36, 0.78)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.78)';
    ctx.stroke();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffd166';
    ctx.font = 'italic 900 58px "Trebuchet MS", sans-serif';
    ctx.fillText(title, w * 0.5, 72);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px "Trebuchet MS", sans-serif';
    ctx.fillText(`${state.track.name.toUpperCase()}  •  FINISH ${formatClock(player.finishTime ?? state.raceTime)}`, w * 0.5, 97);
    ctx.restore();

    // Sleek compact Final Standings card tucked cleanly to the lower-right side!
    const pw = 336;
    const ph = 352;
    const px = w - pw - 24;
    const py = h - ph - 22;
    roundRect(ctx, px, py, pw, ph, 18);
    ctx.fillStyle = 'rgba(8, 16, 36, 0.84)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    ctx.fillText('FINAL STANDINGS', px + 18, py + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillText('TIME', px + pw - 18, py + 28);

    const sorted = [...state.karts].sort((a, b) => a.position - b.position);
    sorted.forEach((k, idx) => {
      const ry = py + 44 + idx * 29;
      if (k.isPlayer) {
        roundRect(ctx, px + 10, ry - 6, pw - 20, 26, 8);
        ctx.fillStyle = 'rgba(255, 209, 102, 0.22)';
        ctx.fill();
      }
      const hex = RACER_ROSTER[k.id]?.hex ?? '#fff';
      ctx.fillStyle = hex;
      ctx.fillRect(px + 42, ry, 10, 14);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 13px "Trebuchet MS", sans-serif';
      ctx.fillText(`${k.position}.`, px + 18, ry + 12);
      ctx.fillText(`${k.name}${k.isPlayer ? ' ★' : ''}`, px + 60, ry + 12);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 12px "Consolas", monospace';
      const t = k.finishTime ?? state.raceTime + (k.position - 1) * 1.1;
      ctx.fillText(formatClock(t), px + pw - 18, ry + 12);
    });

    // Player stats micro row
    const statsY = py + 282;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillText(`BOOSTS: ${player.driftBoosts}   •   SHORTCUTS: ${player.shortcutsTaken}   •   BEST LAP: ${player.bestLapTime < 999 ? formatClock(player.bestLapTime) : '--:--'}`, px + 16, statsY);

    // Action buttons
    const bY = py + 298;
    const bW = 148;
    const bH = 38;
    roundRect(ctx, px + 14, bY, bW, bH, 10);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    ctx.fillText('PLAY AGAIN', px + 14 + bW * 0.5, bY + 24);
    this.buttons.push({ x: px + 14, y: bY, w: bW, h: bH, action: { type: 'restartRace' } });

    roundRect(ctx, px + pw - 14 - bW, bY, bW, bH, 10);
    ctx.fillStyle = '#38e8ff';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('NEXT CIRCUIT', px + pw - 14 - bW * 0.5, bY + 24);
    this.buttons.push({ x: px + pw - 14 - bW, y: bY, w: bW, h: bH, action: { type: 'nextCircuit' } });
  }

  drawPausedOverlay(ctx, w, h) {
    ctx.fillStyle = 'rgba(6, 12, 26, 0.56)';
    ctx.fillRect(0, 0, w, h);
    roundRect(ctx, w * 0.5 - 150, h * 0.5 - 92, 300, 184, 18);
    ctx.fillStyle = 'rgba(12, 24, 48, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 34px "Trebuchet MS", sans-serif';
    ctx.fillText('PAUSED', w * 0.5, h * 0.5 - 38);

    const bx = w * 0.5 - 110;
    roundRect(ctx, bx, h * 0.5 - 8, 220, 40, 10);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 16px "Trebuchet MS", sans-serif';
    ctx.fillText('RESUME', w * 0.5, h * 0.5 + 18);
    this.buttons.push({ x: bx, y: h * 0.5 - 8, w: 220, h: 40, action: { type: 'togglePause' } });

    roundRect(ctx, bx, h * 0.5 + 42, 220, 38, 10);
    ctx.fillStyle = '#38e8ff';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('RESTART', w * 0.5, h * 0.5 + 66);
    this.buttons.push({ x: bx, y: h * 0.5 + 42, w: 220, h: 38, action: { type: 'restartRace' } });
  }

  drawSpeedLines(ctx, w, h, time, color) {
    ctx.save();
    ctx.strokeStyle = color;
    const cx = w * 0.5;
    const cy = h * 0.52;
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + Math.sin(time * 9 + i) * 0.04;
      const r0 = Math.min(w, h) * (0.48 + ((time * 4 + i * 0.37) % 0.14));
      const r1 = r0 + 130;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawItemVectorIcon(ctx, cx, cy, id, color, accent) {
  ctx.save();
  ctx.translate(cx, cy);
  if (id === 'turbo') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(4, -18); ctx.lineTo(-10, 2); ctx.lineTo(0, 2);
    ctx.lineTo(-4, 18); ctx.lineTo(12, -2); ctx.lineTo(2, -2);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'disc') {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'tar') {
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 2, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(0, 2, 10, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'shield') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(14, -8); ctx.lineTo(12, 8);
    ctx.lineTo(0, 18); ctx.lineTo(-12, 8); ctx.lineTo(-14, -8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
  } else if (id === 'overdrive') {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(3, -14); ctx.lineTo(-8, 1); ctx.lineTo(0, 1);
    ctx.lineTo(-3, 14); ctx.lineTo(9, -1); ctx.lineTo(1, -1);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function ordinalSuffix(n) {
  if (n === 1) return 'ST';
  if (n === 2) return 'ND';
  if (n === 3) return 'RD';
  return 'TH';
}

function formatClock(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  const cs = Math.floor((s % 1) * 100);
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
