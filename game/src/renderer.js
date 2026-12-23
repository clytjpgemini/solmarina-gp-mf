import { createMesh, createShaderPrograms, generateProceduralTextures } from './gl.js';
import { buildEnvProps, buildKartParts, buildStartGantryMeshes, buildTrackGeometry } from './meshes.js';

export class SolmarinaRenderer {
  constructor(gl) {
    this.gl = gl;
    this.programs = createShaderPrograms(gl);
    this.textures = generateProceduralTextures(gl);
    this.kartMeshes = uploadGroup(gl, buildKartParts());
    const env = buildEnvProps();
    this.envMeshes = uploadGroup(gl, { ...env, sky: undefined });
    this.skyVao = createSkyVao(gl, env.sky);
    this.trackMeshes = null;
    this.gantryMeshes = null;

    // Dynamic FX batch buffer (sparks, exhaust flames, ribbons, lock-on rings, confetti, skid marks)
    this.fxVao = gl.createVertexArray();
    this.fxVbo = gl.createBuffer();
    gl.bindVertexArray(this.fxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxVbo);
    gl.bufferData(gl.ARRAY_BUFFER, 200000 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);
    gl.bindVertexArray(null);

    this.particles = [];
    this.confetti = [];
    this.skidMarks = [];
    this.shockwaves = [];
    this._gantryPos = [0, 0, 0];
  }

  setTrack(track) {
    if (this.trackMeshes) disposeGroup(this.trackMeshes);
    if (this.gantryMeshes) disposeGroup(this.gantryMeshes);
    this.trackMeshes = uploadGroup(this.gl, buildTrackGeometry(track));
    this.gantryMeshes = uploadGroup(this.gl, buildStartGantryMeshes(track.landmarks.startGantry.span));
    this.particles = [];
    this.confetti = [];
    this.skidMarks = [];
    this.shockwaves = [];
    this._gantryPos = [...track.landmarks.startGantry.pos];
  }

  spawnEventFx(events) {
    for (const ev of events) {
      if (ev.type === 'hitSpin') {
        this.shockwaves.push({ pos: [ev.pos[0], ev.pos[1] + 0.35, ev.pos[2]], radius: 1.2, maxR: 7.2, life: 0.55, maxLife: 0.55, color: [1.0, 0.85, 0.25] });
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 5 + Math.random() * 8;
          this.particles.push({ pos: [ev.pos[0], ev.pos[1] + 1.0, ev.pos[2]], vel: [Math.cos(a) * sp, 4 + Math.random() * 5, Math.sin(a) * sp], size: 0.45, color: [1.0, 0.82, 0.2], life: 0.55, maxLife: 0.55 });
        }
      } else if (ev.type === 'miniTurbo' || ev.type === 'boostPad') {
        const col = ev.tier === 3 ? [1.0, 0.24, 0.88] : ev.tier === 2 ? [1.0, 0.80, 0.14] : [0.05, 0.90, 1.0];
        this.shockwaves.push({ pos: [ev.pos[0], ev.pos[1] + 0.4, ev.pos[2]], radius: 1.0, maxR: 5.5, life: 0.36, maxLife: 0.36, color: col });
      } else if (ev.type === 'shieldBreak' || ev.type === 'itemPickup' || ev.type === 'itemBurst') {
        const col = ev.type === 'shieldBreak' ? [0.35, 0.90, 1.0] : [1.0, 0.92, 0.35];
        for (let i = 0; i < 16; i++) {
          const a = Math.random() * Math.PI * 2;
          this.particles.push({ pos: [ev.pos[0], ev.pos[1] + 1.0, ev.pos[2]], vel: [Math.cos(a) * 6, 3 + Math.random() * 6, Math.sin(a) * 6], size: 0.38, color: col, life: 0.48, maxLife: 0.48 });
        }
      } else if (ev.type === 'finish' && ev.isPlayer) {
        const cols = [[1, 0.25, 0.3], [1, 0.84, 0.15], [0.1, 0.88, 1], [0.2, 0.9, 0.5], [0.95, 0.4, 0.95], [1, 1, 1]];
        const g = this._gantryPos ?? [0, 0, 0];
        for (let i = 0; i < 160; i++) {
          this.confetti.push({
            pos: [g[0] + (Math.random() - 0.5) * 28, g[1] + 2.5 + Math.random() * 13, g[2] + (Math.random() - 0.5) * 20],
            vel: [(Math.random() - 0.5) * 5.2, 1.5 - Math.random() * 4.0, (Math.random() - 0.5) * 5.2],
            rot: Math.random() * 6,
            spin: (Math.random() - 0.5) * 10,
            color: cols[Math.floor(Math.random() * cols.length)],
            life: 6.0,
          });
        }
      }
    }
  }

  emitFrameFx(karts, dt, isFinished) {
    for (const k of karts) {
      const fwdX = -Math.sin(k.yaw);
      const fwdZ = -Math.cos(k.yaw);
      const rightX = Math.cos(k.yaw);
      const rightZ = -Math.sin(k.yaw);

      // Drift sparks & subtle asphalt skid marks
      if (k.drifting && k.speed > 18) {
        const tierCol =
          k.driftTier === 3 ? [1.0, 0.20, 0.88] : k.driftTier === 2 ? [1.0, 0.78, 0.10] : k.driftTier === 1 ? [0.08, 0.92, 1.0] : [0.95, 0.96, 1.0];
        for (const s of [-0.72, 0.72]) {
          const wx = k.pos[0] - fwdX * 0.9 + rightX * s;
          const wz = k.pos[2] - fwdZ * 0.9 + rightZ * s;
          this.skidMarks.push({ x: wx, y: k.pos[1] + 0.055, z: wz, yaw: k.yaw + k.driftAngle, life: 1.8 });
          if (Math.random() < (k.driftTier >= 2 ? 0.95 : 0.65)) {
            this.particles.push({
              pos: [wx, k.pos[1] + 0.28, wz],
              vel: [(-fwdX * 5 + rightX * (s * 4 + (Math.random() - 0.5) * 3)), 2.2 + Math.random() * 3.5, (-fwdZ * 5 + rightZ * (s * 4 + (Math.random() - 0.5) * 3))],
              size: 0.28 + k.driftTier * 0.14,
              color: tierCol,
              life: 0.24 + Math.random() * 0.14,
              maxLife: 0.36,
            });
          }
        }
      }

      // Roaring dual plasma exhaust boost flames
      if (k.boostTimer > 0 || k.overdriveTimer > 0) {
        const col = k.overdriveTimer > 0 ? [0.95, 0.32, 1.0] : k.boostTier === 3 ? [1.0, 0.30, 0.85] : [0.10, 0.88, 1.0];
        for (const s of [-0.36, 0.36]) {
          const ex = k.pos[0] - fwdX * 1.48 + rightX * s;
          const ez = k.pos[2] - fwdZ * 1.48 + rightZ * s;
          this.particles.push({
            pos: [ex, k.pos[1] + 0.66, ez],
            vel: [-fwdX * 12 + (Math.random() - 0.5) * 1.5, 0.4 + Math.random() * 1.2, -fwdZ * 12 + (Math.random() - 0.5) * 1.5],
            size: 0.52 + Math.random() * 0.25,
            color: col,
            life: 0.14,
            maxLife: 0.14,
          });
        }
      }
    }

    if (this.skidMarks.length > 360) this.skidMarks.splice(0, this.skidMarks.length - 360);
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      this.skidMarks[i].life -= dt;
      if (this.skidMarks[i].life <= 0) this.skidMarks.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.pos[0] += p.vel[0] * dt;
      p.pos[1] += p.vel[1] * dt;
      p.pos[2] += p.vel[2] * dt;
      p.vel[1] -= 7.5 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const w = this.shockwaves[i];
      w.life -= dt;
      w.radius = w.maxR * (1 - w.life / w.maxLife);
      if (w.life <= 0) this.shockwaves.splice(i, 1);
    }

    if (isFinished) {
      if (this.confetti.length < 220) {
        const cols = [[1, 0.25, 0.3], [1, 0.84, 0.15], [0.1, 0.88, 1], [0.2, 0.9, 0.5], [0.95, 0.4, 0.95], [1, 1, 1]];
        const player = karts.find((k) => k.isPlayer) ?? karts[0];
        for (let i = 0; i < 10; i++) {
          this.confetti.push({
            pos: [player.pos[0] + (Math.random() - 0.5) * 28, player.pos[1] + 5 + Math.random() * 10, player.pos[2] + (Math.random() - 0.5) * 22],
            vel: [(Math.random() - 0.5) * 4.5, -2.5 - Math.random() * 2.5, (Math.random() - 0.5) * 4.5],
            rot: Math.random() * 6,
            spin: (Math.random() - 0.5) * 9,
            color: cols[Math.floor(Math.random() * cols.length)],
            life: 4.5,
          });
        }
      }
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.life -= dt;
        c.rot += c.spin * dt;
        c.pos[0] += c.vel[0] * dt + Math.sin(c.rot) * 0.04;
        c.pos[1] += c.vel[1] * dt;
        c.pos[2] += c.vel[2] * dt;
        if (c.life <= 0) this.confetti.splice(i, 1);
      }
    }
  }

  render(track, karts, itemState, mats, time, countdownValue, mode) {
    const gl = this.gl;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Pass 1: Atmospheric Sky Dome
    this.drawSky(track, mats, time);

    // Setup shared lighting uniforms for main 3D shader
    const mp = this.programs.main;
    const u = mp.uniforms;
    gl.useProgram(mp.program);
    gl.uniformMatrix4fv(u.uViewProj, false, mats.viewProj);
    gl.uniform3fv(u.uCameraPos, mats.eye);
    gl.uniform3fv(u.uSunDir, track.sunDir);
    gl.uniform3fv(u.uSunColor, track.sunColor);
    gl.uniform3fv(u.uAmbientSky, track.ambientSky);
    gl.uniform3fv(u.uAmbientGround, track.ambientGround);
    gl.uniform3fv(u.uFogColor, track.fogColor);
    gl.uniform1f(u.uFogDensity, track.fogDensity);
    gl.uniform1i(u.uTex, 0);

    // Pass 2: Sparkling Water Plane + Track & Landmarks
    this.drawWorld(track, time, countdownValue, mode);

    // Pass 3: Soft Grounded Shadows + Skid Marks + Boost Pads + Tar Slicks
    this.drawGroundOverlays(track, karts, itemState, time);

    // Pass 4: 8 Articulated 3D Karts + Item Prisms + Pulse Discs
    this.drawKarts(karts, time);
    this.drawItems(track, itemState, time);

    // Pass 5: Translucent Additive VFX (sparks, exhaust plumes, lock-on rings, trails, shockwaves, confetti)
    this.drawEffects(track, karts, itemState, mats, time);
  }

  drawSky(track, mats, time) {
    const gl = this.gl;
    const sp = this.programs.sky;
    const u = sp.uniforms;
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sp.program);
    const invVp = invertMat4(mats.viewProj);
    gl.uniformMatrix4fv(u.uInvViewProj, false, invVp);
    gl.uniform3fv(u.uCameraPos, mats.eye);
    gl.uniform3fv(u.uSkyTop, track.skyTop);
    gl.uniform3fv(u.uSkyMid, track.skyMid);
    gl.uniform3fv(u.uSkyHorizon, track.skyHorizon);
    gl.uniform3fv(u.uSunDir, track.sunDir);
    gl.uniform3fv(u.uSunColor, track.sunColor);
    gl.uniform1f(u.uStars, track.theme === 'harbor' ? 0.9 : 0.0);
    gl.uniform1f(u.uTime, time);
    gl.bindVertexArray(this.skyVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
  }

  drawWorld(track, time, countdownValue, mode) {
    const gl = this.gl;
    // Sparkling bay / canyon basin / twilight harbor water plane
    this.bindTex(this.textures.water);
    this.drawMesh(this.envMeshes.decal, makeModel([40, track.waterLevel, 10], 0, [950, 1, 950]), {
      tint: track.waterColor, uvScale: [32, 32], uvOffset: [time * 0.015, time * 0.01], emissive: 0.22, specPower: 36, specStrength: 0.72, twoSided: 1,
    });

    // Opaque Track Ribbon, Curbs, Shoulders, Walls, Shortcut Deck, Finish Line & Starting Grid
    this.bindTex(this.textures.asphalt);
    this.drawMesh(this.trackMeshes.road, IDENTITY, { tint: track.asphaltTint, useVCol: 0, specPower: 12, specStrength: 0.14, twoSided: 1 });

    this.bindTex(this.textures.ground);
    this.drawMesh(this.trackMeshes.ground, IDENTITY, { tint: [1, 1, 1], useVCol: 1, uvScale: [1, 1], twoSided: 1 });

    this.bindTex(this.textures.curb);
    this.drawMesh(this.trackMeshes.curbs, IDENTITY, { tint: [1, 1, 1], useVCol: 1, specStrength: 0.1, twoSided: 1 });

    this.bindTex(this.textures.stone);
    this.drawMesh(this.trackMeshes.walls, IDENTITY, { tint: [1, 1, 1], useVCol: 1, twoSided: 1 });

    this.bindTex(this.textures.pier);
    this.drawMesh(this.trackMeshes.shortcutDeck, IDENTITY, { tint: track.theme === 'canyon' ? [0.95, 0.75, 0.56] : [1, 1, 1], useVCol: 0, twoSided: 1 });

    this.bindTex(this.textures.white);
    this.drawMesh(this.trackMeshes.shortcutRails, IDENTITY, { tint: [0.1, 0.92, 1.0], emissive: 0.85, twoSided: 1 });

    // Glowing cyan Shortcut Entrance Gate Pylons placed cleanly down the branch (sample 3)
    const scStart = track.shortcut.samples[3];
    const scYaw = Math.atan2(-scStart.tangent[0], -scStart.tangent[2]);
    for (const side of [-1, 1]) {
      const px = scStart.pos[0] + scStart.right[0] * side * (track.shortcut.halfWidth + 0.25);
      const pz = scStart.pos[2] + scStart.right[2] * side * (track.shortcut.halfWidth + 0.25);
      this.drawMesh(this.envMeshes.villaWall, makeModel([px, scStart.pos[1], pz], scYaw, [0.36, 3.6, 0.36]), { tint: [0.05, 0.92, 1.0], emissive: 0.9 });
    }
    this.drawMesh(this.envMeshes.villaWall, makeModel([scStart.pos[0], scStart.pos[1] + 3.6, scStart.pos[2]], scYaw, [track.shortcut.halfWidth * 2 + 0.85, 0.36, 0.36]), { tint: [0.1, 0.95, 1.0], emissive: 0.92 });

    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-2, -2);
    this.bindTex(this.textures.checker);
    this.drawMesh(this.trackMeshes.finishLine, IDENTITY, { tint: [1, 1, 1], twoSided: 1 });
    this.bindTex(this.textures.white);
    this.drawMesh(this.trackMeshes.gridMark, IDENTITY, { tint: [0.98, 0.98, 0.95], emissive: 0.18, twoSided: 1 });
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // Towering Checkered Start/Finish Gantry + Traffic Lights
    const g = track.landmarks.startGantry;
    const gm = makeModel(g.pos, g.yaw, [1, 1, 1]);
    this.bindTex(this.textures.white);
    this.drawMesh(this.gantryMeshes.frame, gm, { tint: [1, 1, 1], useVCol: 1, specStrength: 0.35 });
    this.drawMesh(this.gantryMeshes.lightBox, gm, { tint: [1, 1, 1], useVCol: 1 });
    this.bindTex(this.textures.checker);
    this.drawMesh(this.gantryMeshes.checker, gm, { tint: [1, 1, 1], uvScale: [4, 1] });
    const signTex = track.theme === 'canyon' ? this.textures.gantryCanyon : track.theme === 'harbor' ? this.textures.gantryHarbor : this.textures.gantryCoast;
    this.bindTex(signTex);
    this.drawMesh(this.gantryMeshes.sign, gm, { tint: [1, 1, 1], emissive: 0.35, twoSided: 1 });

    // 4-Pod Glowing 3D Traffic Light Orbs protruding cleanly from BOTH front and back faces!
    this.bindTex(this.textures.white);
    for (let i = 0; i < 4; i++) {
      const lx = -1.9 + i * 1.26;
      const worldX = g.pos[0] + g.right[0] * lx;
      const worldZ = g.pos[2] + g.right[2] * lx;
      const worldY = g.pos[1] + 6.95;
      let col = [0.22, 0.08, 0.08];
      let em = 0.08;
      if (mode === 'countdown') {
        const litCount = countdownValue > 2.0 ? 1 : countdownValue > 1.0 ? 2 : countdownValue > 0.05 ? 3 : 4;
        if (litCount === 4) { col = [0.15, 1.0, 0.35]; em = 1.0; }
        else if (i < litCount) { col = [1.0, 0.14, 0.12]; em = 1.0; }
      } else if (mode === 'racing' || mode === 'finished') {
        col = [0.15, 0.96, 0.38];
        em = 0.95;
      }
      for (const side of [-0.52, 0.52]) {
        const ox = worldX + g.tangent[0] * side;
        const oz = worldZ + g.tangent[2] * side;
        this.drawMesh(this.envMeshes.lantern, makeModel([ox, worldY, oz], g.yaw, [1.05, 0.82, 0.55]), { tint: col, emissive: em });
      }
    }

    // Iconic spanning Viaduct / Sandstone Canyon / Quay Arches
    for (const a of track.landmarks.arches) {
      const m = makeModel(a.pos, a.yaw, [1.0, 1.0, 1.0]);
      this.bindTex(this.textures.stone);
      const tint = a.kind === 'canyon_arch' ? [0.88, 0.44, 0.24] : a.kind === 'quay_arch' ? [0.44, 0.46, 0.56] : [0.98, 0.94, 0.86];
      this.drawMesh(this.envMeshes.viaduct, m, { tint, useVCol: 0, specStrength: 0.08 });
    }

    // Grandstands with colorful bunting pennants
    this.bindTex(this.textures.white);
    for (const gs of track.landmarks.grandstands) {
      this.drawMesh(this.envMeshes.grandstand, makeModel(gs.pos, gs.yaw, [1, 1, 1]), { tint: [1, 1, 1], useVCol: 1, twoSided: 1 });
    }

    // Coastal Lighthouse
    if (track.landmarks.lighthouse) {
      const lh = track.landmarks.lighthouse;
      this.drawMesh(this.envMeshes.lighthouse, makeModel(lh.pos, 0, [lh.scale, lh.scale, lh.scale]), { tint: [1, 1, 1], useVCol: 1, specStrength: 0.28 });
    }

    // Villas / Lit Harborfront Cafes (seated on solid stone plinth / island reaching below water!)
    for (const b of track.landmarks.buildings) {
      const plinthH = Math.max(2, b.pos[1] - track.waterLevel + 1.2);
      this.bindTex(this.textures.stone);
      this.drawMesh(this.envMeshes.villaWall, makeModel([b.pos[0], track.waterLevel - 0.6, b.pos[2]], b.yaw, [b.w * 1.28, plinthH, b.d * 1.28]), {
        tint: track.theme === 'harbor' ? [0.36, 0.39, 0.48] : [0.76, 0.72, 0.62],
      });
      this.bindTex(this.textures.white);
      const m = makeModel(b.pos, b.yaw, [b.w, b.h, b.d]);
      this.drawMesh(this.envMeshes.villaWall, m, { tint: b.tint, emissive: b.lit ? 0.28 : 0.0 });
      this.drawMesh(this.envMeshes.villaRoof, m, { tint: b.roof, twoSided: 1 });
      const wx = b.pos[0] + Math.sin(b.yaw) * (b.d * 0.51);
      const wz = b.pos[2] + Math.cos(b.yaw) * (b.d * 0.51);
      const winCol = b.lit ? [1.0, 0.82, 0.42] : [0.16, 0.34, 0.24];
      for (const r of [0.35, 0.68]) {
        this.drawMesh(this.envMeshes.villaWall, makeModel([wx, b.pos[1] + b.h * r, wz], b.yaw, [b.w * 0.58, 0.92, 0.22]), { tint: winCol, emissive: b.lit ? 0.95 : 0.0 });
      }
    }

    // Palms & Cypress seated on single-draw rocky-green coastal islets (clean shoreline + fast FPS!)
    for (const t of track.landmarks.trees) {
      const moundH = Math.max(1.2, t.pos[1] - track.waterLevel + 0.65);
      this.bindTex(this.textures.ground);
      this.drawMesh(this.envMeshes.islet, makeModel([t.pos[0], track.waterLevel - 0.5, t.pos[2]], t.yaw, [4.8, moundH, 4.8]), {
        tint: track.theme === 'harbor' ? [0.68, 0.72, 0.84] : [1, 1, 1], useVCol: 1,
      });
      this.bindTex(this.textures.white);
      const mesh = t.kind === 'cypress' ? this.envMeshes.cypress : this.envMeshes.palm;
      this.drawMesh(mesh, makeModel(t.pos, t.yaw, [t.scale, t.scale, t.scale]), { tint: [1, 1, 1], useVCol: 1, twoSided: 1 });
    }
    for (const c of track.landmarks.cacti) {
      this.drawMesh(this.envMeshes.cactus, makeModel(c.pos, c.yaw, [c.scale, c.scale, c.scale]), { tint: [1, 1, 1], useVCol: 1 });
    }

    // Distant sculpted mesas / coastal hills
    this.bindTex(this.textures.ground);
    for (const r of track.landmarks.rocks) {
      this.drawMesh(this.envMeshes.rock, makeModel(r.pos, r.yaw, [r.sx, r.sy, r.sz]), { tint: r.tint, useVCol: 0 });
    }

    // Sailboats gliding gently in the bay/harbor
    this.bindTex(this.textures.white);
    for (let i = 0; i < track.landmarks.boats.length; i++) {
      const bt = track.landmarks.boats[i];
      const bob = Math.sin(time * 1.4 + i) * 0.16;
      this.drawMesh(this.envMeshes.boat, makeModel([bt.pos[0], bt.pos[1] + bob, bt.pos[2]], bt.yaw + Math.sin(time * 0.5 + i) * 0.04, [bt.scale, bt.scale, bt.scale]), { tint: [1, 1, 1], useVCol: 1, twoSided: 1 });
    }

    // Warm-amber paper lantern garlands (Lantern Quay twilight magic!)
    for (const lg of track.landmarks.lanternGarlands) {
      for (let i = 0; i < 7; i++) {
        const u = (i / 6) * 2 - 1;
        const sag = (1 - u * u) * 1.15;
        const lx = lg.pos[0] + lg.right[0] * u * (lg.span * 0.46);
        const lz = lg.pos[2] + lg.right[2] * u * (lg.span * 0.46);
        const ly = lg.pos[1] + lg.height - sag;
        this.drawMesh(this.envMeshes.lantern, makeModel([lx, ly, lz], 0, [0.95, 1.05, 0.95]), { tint: [1.0, 0.72, 0.24], emissive: 1.0 });
      }
    }
  }

  drawGroundOverlays(track, karts, itemState, time) {
    const gl = this.gl;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-3, -3);

    // Animated cyan chevron Boost Pads on main track & branching shortcuts
    this.bindTex(this.textures.boostPad);
    for (const pad of track.boostPads) {
      const yaw = Math.atan2(-pad.tangent[0], -pad.tangent[2]);
      this.drawMesh(this.envMeshes.decal, makeModel(pad.pos, yaw, [pad.width, 1, pad.length]), {
        tint: [0.35, 0.98, 1.0], emissive: 0.95, uvOffset: [0, (time * 1.65) % 1], twoSided: 1,
      });
    }

    // Glossy Tar Slick hazards framed by high-contrast yellow/black danger rings
    this.bindTex(this.textures.tarDanger);
    for (const h of itemState.hazards) {
      this.drawMesh(this.envMeshes.decal, makeModel(h.pos, 0, [h.radius * 2.1, 1, h.radius * 2.1]), {
        tint: [1, 1, 1], emissive: 0.35, twoSided: 1,
      });
    }

    // Soft grounded contact shadows beneath every kart (visual depth pop!)
    this.bindTex(this.textures.shadow);
    for (const k of karts) {
      const groundY = k.pos[1] - k.airY + 0.06;
      const airScale = Math.max(0.55, 1.0 - k.airY * 0.12);
      this.drawMesh(this.envMeshes.decal, makeModel([k.pos[0], groundY, k.pos[2]], k.yaw + k.driftAngle, [2.8 * airScale, 1, 3.8 * airScale]), {
        tint: [1, 1, 1], alpha: 0.85 * airScale, twoSided: 1,
      });
    }

    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  drawKarts(karts, time) {
    this.bindTex(this.textures.white);
    for (const k of karts) {
      // Gentle invulnerability blink after spin recovery finishes
      if (k.spinTimer <= 0 && k.invulnTimer > 0 && Math.floor(time * 14) % 2 === 0) continue;

      const totalYaw = k.yaw + k.driftAngle + k.spinAngle;
      const basePos = [k.pos[0], k.pos[1] + k.hopY, k.pos[2]];
      const chassisMat = makeModelEuler(basePos, totalYaw, k.pitch, k.roll, [1, 1, 1]);

      // Primary colored livery chassis + racing stripe + metallic frame
      this.drawMesh(this.kartMeshes.body, chassisMat, { tint: k.color, specPower: 42, specStrength: 0.58, rim: 0.28 });
      this.drawMesh(this.kartMeshes.stripe, chassisMat, { tint: k.stripe, specPower: 38, specStrength: 0.45 });
      this.drawMesh(this.kartMeshes.metal, chassisMat, { tint: [1, 1, 1], useVCol: 1, specPower: 64, specStrength: 0.75 });

      // Driver bust leaning dynamically into corners + glossy visored helmet + waving scarf
      const leanMat = mulMat4(chassisMat, makeModelEuler([0, 0, 0], 0, 0, k.drifting ? -k.driftDir * 0.22 : -k.steerVisual * 0.18, [1, 1, 1]));
      this.drawMesh(this.kartMeshes.torso, leanMat, { tint: k.color, specPower: 22, specStrength: 0.25 });
      this.drawMesh(this.kartMeshes.helmet, leanMat, { tint: k.helmet, specPower: 80, specStrength: 0.85, rim: 0.35 });
      this.drawMesh(this.kartMeshes.visor, leanMat, { tint: [1, 1, 1], useVCol: 1, specPower: 96, specStrength: 0.92 });
      const scarfMat = mulMat4(leanMat, makeModelEuler([0, 0, 0], Math.sin(k.scarfPhase) * 0.22, Math.cos(k.scarfPhase * 1.3) * 0.12, 0, [1, 1, 1]));
      this.drawMesh(this.kartMeshes.scarf, scarfMat, { tint: k.stripe, emissive: 0.1, twoSided: 1 });

      // 4 articulated 3D rotating wheels (front pair visibly steers!)
      const wheelSpecs = [
        [-0.95, 0.42, -1.04, true, 0.86],
        [0.95, 0.42, -1.04, true, 0.86],
        [-1.02, 0.42, 0.84, false, 1.02],
        [1.02, 0.42, 0.84, false, 1.02],
      ];
      for (const [wx, wy, wz, isFront, scale] of wheelSpecs) {
        const steer = isFront ? -k.steerVisual * 1.15 : 0;
        const wMat = mulMat4(chassisMat, makeModelEuler([wx, wy, wz], steer, -k.wheelSpin, 0, [scale, scale, scale]));
        this.drawMesh(this.kartMeshes.tire, wMat, { tint: [1, 1, 1], useVCol: 1, specStrength: 0.15 });
        this.drawMesh(this.kartMeshes.rim, wMat, { tint: [1, 1, 1], useVCol: 1, specPower: 64, specStrength: 0.82 });
      }

      // Orbiting golden stars above driver helmet during exact 360-degree spin hit!
      if (k.spinTimer > 0) {
        for (let i = 0; i < 4; i++) {
          const ang = time * 8 + (i / 4) * Math.PI * 2;
          const sx = k.pos[0] + Math.cos(ang) * 1.25;
          const sz = k.pos[2] + Math.sin(ang) * 1.25;
          const sy = k.pos[1] + 2.35 + Math.sin(ang * 2) * 0.15;
          this.drawMesh(this.envMeshes.star, makeModel([sx, sy, sz], -ang, [1.15, 1.15, 1.15]), { tint: [1.0, 0.9, 0.2], emissive: 0.95, twoSided: 1 });
        }
      }
    }
  }

  drawItems(track, itemState, time) {
    const gl = this.gl;
    this.bindTex(this.textures.white);

    // Spinning glossy 3D prism item crates
    for (const box of track.itemBoxes) {
      if (!box.active) continue;
      const bobY = box.pos[1] + Math.sin(box.phase) * 0.24;
      this.drawMesh(this.envMeshes.itemPrism, makeModelEuler([box.pos[0], bobY, box.pos[2]], box.phase * 1.35, 0.35, Math.sin(box.phase * 0.7) * 0.22, [1.05, 1.05, 1.05]), {
        tint: [1, 1, 1], useVCol: 1, emissive: 0.58, specPower: 72, specStrength: 0.9,
      });
    }

    // Active homing Pulse Disc projectiles
    for (const p of itemState.projectiles) {
      this.drawMesh(this.envMeshes.disc, makeModel(p.pos, p.spin, [1.15, 1.15, 1.15]), {
        tint: [1, 1, 1], useVCol: 1, emissive: 0.92,
      });
    }

    // Translucent Aegis Dome hex shields enveloping protected karts
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    for (const k of itemState._kartsRef ?? []) {
      if (!k.shieldActive) continue;
      this.drawMesh(this.envMeshes.shield, makeModel([k.pos[0], k.pos[1] + k.hopY, k.pos[2]], time * 1.2, [1, 1, 1]), {
        tint: [0.22, 0.88, 1.0], emissive: 0.85, alpha: 0.36, twoSided: 1,
      });
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  drawEffects(track, karts, itemState, mats, time) {
    const gl = this.gl;
    const verts = [];
    const pushQuad = (a, b, c, d, r, g, bl, al) => {
      verts.push(
        a[0], a[1], a[2], 0, 0, r, g, bl, al,
        b[0], b[1], b[2], 1, 0, r, g, bl, al,
        c[0], c[1], c[2], 1, 1, r, g, bl, al,
        a[0], a[1], a[2], 0, 0, r, g, bl, al,
        c[0], c[1], c[2], 1, 1, r, g, bl, al,
        d[0], d[1], d[2], 0, 1, r, g, bl, al,
      );
    };

    const camRight = [mats.view[0], mats.view[4], mats.view[8]];
    const camUp = [mats.view[1], mats.view[5], mats.view[9]];
    const billboard = (pos, sz, col, a) => {
      const rx = camRight[0] * sz, ry = camRight[1] * sz, rz = camRight[2] * sz;
      const ux = camUp[0] * sz, uy = camUp[1] * sz, uz = camUp[2] * sz;
      pushQuad(
        [pos[0] - rx - ux, pos[1] - ry - uy, pos[2] - rz - uz],
        [pos[0] + rx - ux, pos[1] + ry - uy, pos[2] + rz - uz],
        [pos[0] + rx + ux, pos[1] + ry + uy, pos[2] + rz + uz],
        [pos[0] - rx + ux, pos[1] - ry + uy, pos[2] - rz + uz],
        col[0], col[1], col[2], a,
      );
    };

    // 1. Skid marks (alpha blend)
    if (this.skidMarks.length > 0) {
      for (const sm of this.skidMarks) {
        const fx = -Math.sin(sm.yaw) * 0.65, fz = -Math.cos(sm.yaw) * 0.65;
        const rx = Math.cos(sm.yaw) * 0.20, rz = -Math.sin(sm.yaw) * 0.20;
        const alpha = Math.min(0.45, sm.life * 0.25);
        pushQuad(
          [sm.x - rx - fx, sm.y, sm.z - rz - fz],
          [sm.x + rx - fx, sm.y, sm.z + rz - fz],
          [sm.x + rx + fx, sm.y, sm.z + rz + fz],
          [sm.x - rx + fx, sm.y, sm.z - rz + fz],
          0.08, 0.08, 0.12, alpha,
        );
      }
      this.flushFxBatch(verts, mats.viewProj, this.textures.white, false);
      verts.length = 0;
    }

    // 2. Sparks, exhaust plasma flames, item bursts & glowing lantern halos
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      billboard(p.pos, p.size * (0.4 + 0.8 * t), p.color, t * 0.95);
    }

    // Glowing halos & warm harbor water reflections on Lantern Quay paper lanterns
    for (const lg of track.landmarks.lanternGarlands) {
      for (let i = 0; i < 7; i++) {
        const u = (i / 6) * 2 - 1;
        const sag = (1 - u * u) * 1.15;
        const lx = lg.pos[0] + lg.right[0] * u * (lg.span * 0.46);
        const lz = lg.pos[2] + lg.right[2] * u * (lg.span * 0.46);
        const ly = lg.pos[1] + lg.height - sag;
        billboard([lx, ly, lz], 1.75, [1.0, 0.70, 0.24], 0.42);
      }
      billboard([lg.pos[0], track.waterLevel + 0.35, lg.pos[2]], 5.5, [1.0, 0.62, 0.22], 0.14);
    }

    // Glowing ground rings under active prism item crates
    for (const box of track.itemBoxes) {
      if (!box.active) continue;
      addRing(pushQuad, [box.pos[0], box.groundY + 0.12, box.pos[2]], 1.05, 1.32, 14, [0.15, 0.95, 1.0], 0.68);
    }

    // Homing Pulse Disc luminous 3D trajectory ribbons
    for (const p of itemState.projectiles) {
      for (let i = 0; i < p.trail.length - 1; i++) {
        const a = p.trail[i];
        const b = p.trail[i + 1];
        const t = i / p.trail.length;
        const w = 0.28 + t * 0.55;
        pushQuad(
          [a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]],
          [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]],
          0.12 + t * 0.88, 0.92, 1.0 - t * 0.6, t * 0.78,
        );
      }
    }

    // Unmistakable pulsing Red/Gold target Lock-On ring around threatened kart!
    for (const k of karts) {
      if (k.lockOnTimer > 0) {
        const pulse = 1.0 + Math.sin(time * 22) * 0.16;
        addRing(pushQuad, [k.pos[0], k.pos[1] + 0.28, k.pos[2]], 2.15 * pulse, 2.72 * pulse, 24, [1.0, 0.18, 0.16], 0.95);
        addRing(pushQuad, [k.pos[0], k.pos[1] + 1.15, k.pos[2]], 1.85 * pulse, 2.25 * pulse, 20, [1.0, 0.86, 0.18], 0.85);
      }
    }

    // Expanding impact & boost shockwave rings
    for (const w of this.shockwaves) {
      const t = w.life / w.maxLife;
      addRing(pushQuad, w.pos, w.radius, w.radius + 0.65, 22, w.color, t * 0.92);
    }

    // Overdrive Bolt golden-magenta electric aura ring
    for (const k of karts) {
      if (k.overdriveTimer > 0) {
        addRing(pushQuad, [k.pos[0], k.pos[1] + 0.55, k.pos[2]], 1.85, 2.35, 18, [0.95, 0.35, 1.0], 0.88);
      }
    }

    if (verts.length > 0) {
      this.flushFxBatch(verts, mats.viewProj, this.textures.glowDot, true);
      verts.length = 0;
    }

    // 3. Vibrant celebration 3D confetti (opaque-ish alpha)
    if (this.confetti.length > 0) {
      for (const c of this.confetti) {
        const cr = Math.cos(c.rot) * 0.32;
        const sr = Math.sin(c.rot) * 0.24;
        pushQuad(
          [c.pos[0] - cr, c.pos[1] - sr, c.pos[2]],
          [c.pos[0] + cr, c.pos[1] - sr, c.pos[2] + 0.18],
          [c.pos[0] + cr, c.pos[1] + sr + 0.22, c.pos[2] + 0.18],
          [c.pos[0] - cr, c.pos[1] + sr + 0.22, c.pos[2]],
          c.color[0], c.color[1], c.color[2], 0.95,
        );
      }
      this.flushFxBatch(verts, mats.viewProj, this.textures.white, false);
    }
  }

  flushFxBatch(verts, viewProj, tex, additive) {
    const gl = this.gl;
    const fp = this.programs.fx;
    gl.useProgram(fp.program);
    gl.uniformMatrix4fv(fp.uniforms.uViewProj, false, viewProj);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(fp.uniforms.uTex, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(this.fxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxVbo);
    const data = new Float32Array(verts);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.drawArrays(gl.TRIANGLES, 0, verts.length / 9);
    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  bindTex(tex) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  }

  drawMesh(mesh, model, opts = {}) {
    const gl = this.gl;
    const u = this.programs.main.uniforms;
    gl.uniformMatrix4fv(u.uModel, false, model);
    gl.uniformMatrix3fv(u.uNormalMat, false, normalMatFromModel(model));
    gl.uniform2fv(u.uUvScale, opts.uvScale ?? [1, 1]);
    gl.uniform2fv(u.uUvOffset, opts.uvOffset ?? [0, 0]);
    gl.uniform3fv(u.uTint, opts.tint ?? [1, 1, 1]);
    gl.uniform1f(u.uEmissive, opts.emissive ?? 0);
    gl.uniform1f(u.uSpecPower, opts.specPower ?? 24);
    gl.uniform1f(u.uSpecStrength, opts.specStrength ?? 0.22);
    gl.uniform1f(u.uAlpha, opts.alpha ?? 1);
    gl.uniform1f(u.uRimStrength, opts.rim ?? 0.08);
    gl.uniform1f(u.uUseVertexColor, opts.useVCol ?? 0);
    gl.uniform1f(u.uTwoSided, opts.twoSided ?? 0);

    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.indexType, 0);
    gl.bindVertexArray(null);
  }
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

function uploadGroup(gl, group) {
  const out = {};
  for (const [key, data] of Object.entries(group)) {
    if (!data) continue;
    out[key] = createMesh(gl, data);
  }
  return out;
}

function disposeGroup(group) {
  for (const mesh of Object.values(group)) mesh.dispose();
}

function createSkyVao(gl, verts) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vao;
}

function addRing(pushQuad, center, rIn, rOut, segs, col, alpha) {
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    pushQuad(
      [center[0] + c0 * rIn, center[1], center[2] + s0 * rIn],
      [center[0] + c0 * rOut, center[1], center[2] + s0 * rOut],
      [center[0] + c1 * rOut, center[1], center[2] + s1 * rOut],
      [center[0] + c1 * rIn, center[1], center[2] + s1 * rIn],
      col[0], col[1], col[2], alpha,
    );
  }
}

function makeModel(pos, yaw, scale) {
  return makeModelEuler(pos, yaw, 0, 0, scale);
}

function makeModelEuler(pos, yaw, pitch, roll, scale) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const sx = scale[0], syy = scale[1], sz = scale[2];
  return new Float32Array([
    (cy * cr + sy * sp * sr) * sx, (cp * sr) * sx, (-sy * cr + cy * sp * sr) * sx, 0,
    (-cy * sr + sy * sp * cr) * syy, (cp * cr) * syy, (sy * sr + cy * sp * cr) * syy, 0,
    (sy * cp) * sz, (-sp) * sz, (cy * cp) * sz, 0,
    pos[0], pos[1], pos[2], 1,
  ]);
}

function mulMat4(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

function normalMatFromModel(m) {
  const a00 = m[0], a01 = m[1], a02 = m[2];
  const a10 = m[4], a11 = m[5], a12 = m[6];
  const a20 = m[8], a21 = m[9], a22 = m[10];
  const det = a00 * (a11 * a22 - a12 * a21) - a10 * (a01 * a22 - a02 * a21) + a20 * (a01 * a12 - a02 * a11) || 1;
  const inv = 1 / det;
  return new Float32Array([
    (a11 * a22 - a12 * a21) * inv, (a12 * a20 - a10 * a22) * inv, (a10 * a21 - a11 * a20) * inv,
    (a02 * a21 - a01 * a22) * inv, (a00 * a22 - a02 * a20) * inv, (a01 * a20 - a00 * a21) * inv,
    (a01 * a12 - a02 * a11) * inv, (a02 * a10 - a00 * a12) * inv, (a00 * a11 - a01 * a10) * inv,
  ]);
}

function invertMat4(m) {
  const inv = new Float32Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12] || 1;
  for (let i = 0; i < 16; i++) inv[i] /= det;
  return inv;
}
