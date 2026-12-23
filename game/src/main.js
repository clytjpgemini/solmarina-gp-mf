import { buildTrack } from './tracks.js';
import { createKartState, resolveKartCollisions, stepKartPhysics, updateStandings } from './physics.js';
import { createItemState, updateItemsAndHazards, useKartItem } from './items.js';
import { computeAiControls, RACER_ROSTER } from './ai.js';
import { ChaseCamera } from './camera.js';
import { createGlContext } from './gl.js';
import { SolmarinaRenderer } from './renderer.js';
import { SolmarinaHud } from './hud.js';
import { InputController } from './input.js';
import { SoundEngine } from './audio.js';

export class SolmarinaGame {
  constructor() {
    this.glCanvas = document.getElementById('gl-canvas');
    this.hudCanvas = document.getElementById('hud-canvas');
    this.gl = createGlContext(this.glCanvas);
    if (!this.gl) {
      document.getElementById('fallback-msg').hidden = false;
      return;
    }

    this.renderer = new SolmarinaRenderer(this.gl);
    this.hud = new SolmarinaHud(this.hudCanvas);
    this.input = new InputController(this.hudCanvas);
    this.camera = new ChaseCamera();
    this.audio = new SoundEngine();

    this.mode = 'title';
    this.trackIndex = this.readInitialCircuit();
    this.track = null;
    this.karts = [];
    this.itemState = createItemState();
    this.time = 0;
    this.raceTime = 0;
    this.countdownValue = 3.2;
    this.lastCountdownBeat = 4;
    this.accumulator = 0;
    this.lastFrameTs = 0;
    this.playerAutoPilot = false;

    this.input.onClick((_nx, _ny, x, y, rw, rh) => {
      this.audio.unlock();
      const sx = x * (this.hudCanvas.width / rw);
      const sy = y * (this.hudCanvas.height / rh);
      const action = this.hud.hitTest(sx, sy);
      if (!action) return false;
      this.handleAction(action);
      return true;
    });

    this.loadCircuit(this.trackIndex, 'title');
    this.bindResize();
    this.exposeReadOnlyTelemetry();

    const p = new URLSearchParams(window.location.search);
    if (p.get('autostart') === '1') {
      this.startRace();
    }

    requestAnimationFrame((ts) => this.loop(ts));
  }

  readInitialCircuit() {
    const p = new URLSearchParams(window.location.search).get('circuit');
    if (p === '1' || p === 'saffron') return 1;
    if (p === '2' || p === 'lantern') return 2;
    return 0;
  }

  loadCircuit(index, nextMode = 'countdown') {
    this.trackIndex = ((index % 3) + 3) % 3;
    this.track = buildTrack(this.trackIndex);
    this.renderer.setTrack(this.track);
    this.itemState = createItemState();
    // Place player in P6 (third row) so 5-6 rivals are dramatically visible ahead right off the grid!
    const playerSlotIdx = 5;
    this.karts = RACER_ROSTER.map((racer, idx) => {
      const slotIdx = idx === 0 ? playerSlotIdx : idx <= playerSlotIdx ? idx - 1 : idx;
      const slot = this.track.gridSlots[slotIdx];
      return createKartState(racer, slot, idx === 0);
    });
    this.itemState._kartsRef = this.karts;
    updateStandings(this.karts);
    this.mode = nextMode;
    this.raceTime = 0;
    this.countdownValue = 3.2;
    this.lastCountdownBeat = 4;
    this.camera.snapToGrid(this.track);
  }

  startRace() {
    this.audio.unlock();
    this.loadCircuit(this.trackIndex, 'countdown');
  }

  handleAction(action) {
    if (action.type === 'selectCircuit') {
      this.loadCircuit(action.index, 'title');
    } else if (action.type === 'startRace' || action.type === 'restartRace') {
      this.startRace();
    } else if (action.type === 'nextCircuit') {
      this.loadCircuit((this.trackIndex + 1) % 3, 'countdown');
    } else if (action.type === 'togglePause') {
      if (this.mode === 'racing') this.mode = 'paused';
      else if (this.mode === 'paused') this.mode = 'racing';
    } else if (action.type === 'toggleMute') {
      this.audio.setMuted(!this.audio.muted);
    } else if (action.type === 'toggleMouse') {
      this.input.mouseSteerEnabled = !this.input.mouseSteerEnabled;
    }
  }

  bindResize() {
    const sync = () => {
      const w = Math.max(480, Math.min(1280, window.innerWidth));
      const h = Math.max(360, Math.min(720, window.innerHeight));
      this.glCanvas.width = w;
      this.glCanvas.height = h;
      this.hudCanvas.width = w;
      this.hudCanvas.height = h;
    };
    window.addEventListener('resize', sync);
    sync();
  }

  step(dt) {
    this.time += dt;
    const raw = this.input.sampleRaceInput();
    if (raw.mutePressed) this.audio.setMuted(!this.audio.muted);
    if (raw.autoPilotPressed) this.playerAutoPilot = !this.playerAutoPilot;
    if (raw.restartPressed && this.mode !== 'title') {
      this.startRace();
      return;
    }
    if (raw.pausePressed && (this.mode === 'racing' || this.mode === 'paused')) {
      this.mode = this.mode === 'racing' ? 'paused' : 'racing';
      return;
    }
    if (this.mode === 'paused') {
      this.audio.updateEngine(0, false, false);
      return;
    }

    const events = [];

    if (this.mode === 'title') {
      // Gentle showcase karts rolling along the coastal circuit behind the live title screen
      for (const k of this.karts) {
        const ai = computeAiControls(k, this.karts, this.track, this.itemState, dt, events, null);
        stepKartPhysics(k, ai, this.track, dt, this.time, true, events, null);
      }
      resolveKartCollisions(this.karts);
      updateStandings(this.karts);
      this.camera.update('title', this.karts[0], this.track, this.time, dt);
      this.audio.updateEngine(0, false, false);
      return;
    }

    if (this.mode === 'countdown') {
      this.countdownValue -= dt;
      const beat = Math.ceil(this.countdownValue);
      if (beat < this.lastCountdownBeat && beat >= 1 && beat <= 3) {
        this.lastCountdownBeat = beat;
        this.audio.playCountdown(false);
      }
      if (this.countdownValue <= 0) {
        this.mode = 'racing';
        this.audio.playCountdown(true);
      }
      for (const k of this.karts) {
        stepKartPhysics(k, raw, this.track, dt, 0, false, events, this.audio);
      }
      this.camera.update('countdown', this.karts[0], this.track, this.time, dt);
      this.audio.updateEngine(0, false, false);
      return;
    }

    this.raceTime += dt;
    const player = this.karts[0];

    for (const k of this.karts) {
      let ctrl;
      if (k.isPlayer && !this.playerAutoPilot && !k.finished) {
        ctrl = raw;
        if (raw.useItem) useKartItem(k, this.karts, this.itemState, events, this.audio);
      } else {
        ctrl = computeAiControls(k, this.karts, this.track, this.itemState, dt, events, this.audio);
      }
      stepKartPhysics(k, ctrl, this.track, dt, this.raceTime, true, events, this.audio);
    }

    resolveKartCollisions(this.karts);
    updateItemsAndHazards(this.track, this.karts, this.itemState, dt, events, this.audio);
    updateStandings(this.karts);

    this.renderer.spawnEventFx(events);
    this.renderer.emitFrameFx(this.karts, dt, this.mode === 'finished');

    for (const ev of events) {
      if (ev.type === 'hitSpin' && ev.kartId === player.id) this.camera.shake = 0.85;
      if (ev.type === 'finish' && ev.isPlayer && this.mode === 'racing') {
        this.mode = 'finished';
        this.audio.playVictory();
      }
    }

    const camMode = this.mode === 'finished' ? 'finished' : 'racing';
    this.camera.update(camMode, player, this.track, this.time, dt);
    this.audio.updateEngine(player.speed, player.boostTimer > 0 || player.overdriveTimer > 0, this.mode === 'racing');
  }

  loop(ts) {
    if (!this.lastFrameTs) this.lastFrameTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;
    this.accumulator += dt;
    const fixed = 1 / 60;
    let steps = 0;
    while (this.accumulator >= fixed && steps < 4) {
      this.step(fixed);
      this.accumulator -= fixed;
      steps++;
    }

    const aspect = this.glCanvas.width / Math.max(1, this.glCanvas.height);
    const mats = this.camera.getMatrices(aspect);
    this.renderer.render(this.track, this.karts, this.itemState, mats, this.time, this.countdownValue, this.mode);
    this.hud.draw({
      mode: this.mode,
      track: this.track,
      karts: this.karts,
      itemState: this.itemState,
      time: this.time,
      raceTime: this.raceTime,
      countdownValue: this.countdownValue,
      muted: this.audio.muted,
      mouseSteer: this.input.mouseSteerEnabled,
    });

    requestAnimationFrame((next) => this.loop(next));
  }

  exposeReadOnlyTelemetry() {
    window.__solmarina = {
      getTelemetry: () => {
        const p = this.karts[0];
        return {
          mode: this.mode,
          track: this.track?.id,
          raceTime: this.raceTime,
          countdown: this.countdownValue,
          player: p
            ? {
                pos: [...p.pos],
                s: p.s,
                lap: p.lap,
                position: p.position,
                speed: p.speed,
                drifting: p.drifting,
                driftTier: p.driftTier,
                boostTimer: p.boostTimer,
                heldItem: p.heldItem,
                onShortcut: Boolean(p.surface?.onShortcut),
                finished: p.finished,
                spinAngle: p.spinAngle,
              }
            : null,
          projectiles: this.itemState.projectiles.length,
          hazards: this.itemState.hazards.length,
          spinningKarts: this.karts.filter((k) => k.spinTimer > 0).length,
          karts: this.karts.map((k) => ({ id: k.id, name: k.name, pos: k.position, lap: k.lap, s: Math.round(k.s), held: k.heldItem })),
        };
      },
    };
  }
}

new SolmarinaGame();
