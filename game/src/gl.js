export function createGlContext(canvas) {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    depth: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0.18, 0.45, 0.85, 1);
  return gl;
}

export function createShaderPrograms(gl) {
  const mainVs = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec3 aNormal;
  layout(location = 2) in vec2 aUv;
  layout(location = 3) in vec3 aColor;

  uniform mat4 uViewProj;
  uniform mat4 uModel;
  uniform mat3 uNormalMat;

  out vec3 vWorldPos;
  out vec3 vNormal;
  out vec2 vUv;
  out vec3 vColor;

  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(uNormalMat * aNormal);
    vUv = aUv;
    vColor = aColor;
    gl_Position = uViewProj * wp;
  }`;

  const mainFs = `#version 300 es
  precision highp float;
  in vec3 vWorldPos;
  in vec3 vNormal;
  in vec2 vUv;
  in vec3 vColor;

  uniform sampler2D uTex;
  uniform vec2 uUvScale;
  uniform vec2 uUvOffset;
  uniform vec3 uTint;
  uniform vec3 uCameraPos;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uAmbientSky;
  uniform vec3 uAmbientGround;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uEmissive;
  uniform float uSpecPower;
  uniform float uSpecStrength;
  uniform float uAlpha;
  uniform float uRimStrength;
  uniform float uUseVertexColor;
  uniform float uTwoSided;

  out vec4 fragColor;

  void main() {
    vec4 texel = texture(uTex, vUv * uUvScale + uUvOffset);
    vec3 baseCol = mix(uTint, uTint * vColor, uUseVertexColor) * texel.rgb;
    float alpha = texel.a * uAlpha;
    if (alpha < 0.03) discard;

    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    if (uTwoSided > 0.5 && dot(N, V) < 0.0) N = -N;

    vec3 L = normalize(uSunDir);
    float ndl = max(dot(N, L), 0.0);
    // Subtle crisp stylized ramp while staying smooth and dimensional
    float diffuse = mix(ndl, smoothstep(0.05, 0.85, ndl) * 0.92 + 0.08 * ndl, 0.28);

    float hemi = N.y * 0.5 + 0.5;
    vec3 ambient = mix(uAmbientGround, uAmbientSky, hemi);

    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), uSpecPower) * uSpecStrength;

    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * uRimStrength;

    vec3 lit = baseCol * (ambient * 0.72 + uSunColor * diffuse * 0.96) + uSunColor * spec + vec3(1.0, 0.97, 0.92) * rim;
    vec3 finalCol = mix(lit, baseCol, clamp(uEmissive, 0.0, 1.0));

    float dist = length(vWorldPos - uCameraPos);
    float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.65));
    fogFactor = clamp(fogFactor * (1.0 - uEmissive * 0.6), 0.0, 0.90);
    finalCol = mix(finalCol, uFogColor, fogFactor);

    fragColor = vec4(finalCol, alpha);
  }`;

  const skyVs = `#version 300 es
  precision highp float;
  layout(location = 0) in vec2 aPos;
  uniform mat4 uInvViewProj;
  out vec3 vDir;
  void main() {
    vec4 farPt = uInvViewProj * vec4(aPos, 1.0, 1.0);
    vDir = farPt.xyz / farPt.w;
    gl_Position = vec4(aPos, 0.9999, 1.0);
  }`;

  const skyFs = `#version 300 es
  precision highp float;
  in vec3 vDir;
  uniform vec3 uCameraPos;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uStars;
  uniform float uTime;
  out vec4 fragColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 d = normalize(vDir - uCameraPos);
    float h = clamp(d.y, -0.2, 1.0);
    vec3 col = h < 0.24
      ? mix(uSkyHorizon, uSkyMid, smoothstep(-0.02, 0.24, h))
      : mix(uSkyMid, uSkyTop, smoothstep(0.24, 0.88, h));

    // Soft wispy sunlit clouds
    if (d.y > 0.04) {
      vec2 cuv = d.xz / (d.y + 0.16) * 1.45 + vec2(uTime * 0.008, 0.0);
      float c1 = sin(cuv.x * 2.1 + sin(cuv.y * 1.8) * 1.2) * cos(cuv.y * 1.9 - cuv.x * 0.7);
      float c2 = sin(cuv.x * 4.5 - cuv.y * 3.1) * 0.4;
      float cloud = smoothstep(0.32, 0.78, c1 * 0.6 + c2 * 0.4 + 0.18) * smoothstep(0.04, 0.22, d.y) * smoothstep(0.95, 0.35, d.y);
      vec3 cloudCol = mix(uSkyHorizon * 1.05, uSunColor * 1.08, 0.55);
      col = mix(col, cloudCol, cloud * (1.0 - uStars * 0.55) * 0.48);
    }

    // Sun / twilight moon glow
    vec3 sDir = normalize(uSunDir);
    float sd = max(dot(d, sDir), 0.0);
    col += uSunColor * pow(sd, 16.0) * (uStars > 0.5 ? 0.18 : 0.32);
    col += vec3(1.0, 0.97, 0.88) * pow(sd, uStars > 0.5 ? 900.0 : 280.0) * (uStars > 0.5 ? 0.85 : 1.25);

    if (uStars > 0.01 && d.y > 0.08) {
      vec3 nd = normalize(d);
      vec2 sp = vec2(atan(nd.z, nd.x) * 24.0, asin(clamp(nd.y, -1.0, 1.0)) * 42.0);
      vec2 cell = floor(sp);
      vec2 local = fract(sp) - 0.5;
      float st = hash(cell);
      if (st > 0.965) {
        vec2 off = (vec2(hash(cell + 13.7), hash(cell + 7.3)) - 0.5) * 0.65;
        float dist = length(local - off);
        float glow = smoothstep(0.14, 0.0, dist);
        float twinkle = 0.72 + 0.28 * sin(uTime * 2.8 + st * 90.0);
        col += vec3(0.94, 0.95, 1.0) * uStars * glow * twinkle * smoothstep(0.08, 0.30, d.y);
      }
    }

    fragColor = vec4(col, 1.0);
  }`;

  const fxVs = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec2 aUv;
  layout(location = 2) in vec4 aColor;
  uniform mat4 uViewProj;
  out vec2 vUv;
  out vec4 vColor;
  void main() {
    vUv = aUv;
    vColor = aColor;
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }`;

  const fxFs = `#version 300 es
  precision highp float;
  in vec2 vUv;
  in vec4 vColor;
  uniform sampler2D uTex;
  out vec4 fragColor;
  void main() {
    vec4 t = texture(uTex, vUv);
    fragColor = vec4(t.rgb * vColor.rgb, t.a * vColor.a);
    if (fragColor.a < 0.01) discard;
  }`;

  return {
    main: compileProgram(gl, mainVs, mainFs),
    sky: compileProgram(gl, skyVs, skyFs),
    fx: compileProgram(gl, fxVs, fxFs),
  };
}

function compileProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`WebGL2 link failed: ${gl.getProgramInfoLog(prog)}`);
  }
  const uniforms = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(prog, i);
    uniforms[info.name] = gl.getUniformLocation(prog, info.name);
  }
  return { program: prog, uniforms };
}

function compileShader(gl, type, source) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(`WebGL2 shader failed: ${gl.getShaderInfoLog(sh)}`);
  }
  return sh;
}

export function createMesh(gl, data) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.positions), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const normBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.normals), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.uvs), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

  const colBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.colors), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  const use32 = data.positions.length / 3 > 65535;
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, use32 ? new Uint32Array(data.indices) : new Uint16Array(data.indices), gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  return {
    vao,
    count: data.indices.length,
    indexType: use32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
    dispose() {
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(normBuf);
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(colBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteVertexArray(vao);
    },
  };
}

export function generateProceduralTextures(gl) {
  return {
    white: makeTexture(gl, 8, 8, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }, true),
    asphalt: makeTexture(gl, 512, 512, paintAsphalt, true),
    curb: makeTexture(gl, 256, 256, paintCurb, true),
    checker: makeTexture(gl, 256, 256, paintChecker, true),
    pier: makeTexture(gl, 256, 256, paintPierPlanks, true),
    stone: makeTexture(gl, 256, 256, paintStoneMasonry, true),
    water: makeTexture(gl, 256, 256, paintWaterCaustics, true),
    ground: makeTexture(gl, 512, 512, paintTerrainGrain, true),
    shadow: makeTexture(gl, 128, 128, paintSoftShadow, false),
    tarDanger: makeTexture(gl, 256, 256, paintTarDanger, false),
    boostPad: makeTexture(gl, 256, 256, paintBoostChevrons, true),
    glowDot: makeTexture(gl, 128, 128, paintGlowDot, false),
    gantryCoast: makeTexture(gl, 512, 128, (ctx, w, h) => paintGantryBanner(ctx, w, h, 'SOLMARINA GRAND PRIX', '#0a3a6b', '#ffd166'), false),
    gantryCanyon: makeTexture(gl, 512, 128, (ctx, w, h) => paintGantryBanner(ctx, w, h, 'SAFFRON GORGE GP', '#5e2316', '#ffd166'), false),
    gantryHarbor: makeTexture(gl, 512, 128, (ctx, w, h) => paintGantryBanner(ctx, w, h, 'LANTERN QUAY GP', '#111d42', '#ffb347'), false),
  };
}

function makeTexture(gl, width, height, painter, repeat) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  painter(c.getContext('2d'), width, height);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

function paintAsphalt(ctx, w, h) {
  ctx.fillStyle = '#3b4250';
  ctx.fillRect(0, 0, w, h);
  // Subtle twin racing-line rubber grooves
  for (const cx of [w * 0.30, w * 0.70]) {
    const g = ctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
    g.addColorStop(0, 'rgba(18,22,30,0)');
    g.addColorStop(0.5, 'rgba(18,22,30,0.34)');
    g.addColorStop(1, 'rgba(18,22,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 56, 0, 112, h);
  }
  // Aggregate grain
  let s = 41;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = 50 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Crisp white outer sidelines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(10, 0, 12, h);
  ctx.fillRect(w - 22, 0, 12, h);
  // Clean dashed center lane line
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  for (let y = 0; y < h; y += 128) {
    ctx.fillRect(w * 0.5 - 4, y + 20, 8, 72);
  }
}

function paintCurb(ctx, w, h) {
  ctx.fillStyle = '#f6f4ef';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e03131';
  ctx.fillRect(0, 0, w, h * 0.5);
  let s = 77;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(0,0,0,${(rand() * 0.09).toFixed(3)})`;
    ctx.fillRect(rand() * w, rand() * h, 4, 4);
  }
}

function paintChecker(ctx, w, h) {
  const step = w / 8;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#111827';
      ctx.fillRect(x * step, y * step, step, step);
    }
  }
}

function paintPierPlanks(ctx, w, h) {
  ctx.fillStyle = '#9c6f44';
  ctx.fillRect(0, 0, w, h);
  const plankH = h / 8;
  for (let i = 0; i < 8; i++) {
    const shade = i % 2 === 0 ? '#a9794c' : '#8e6239';
    ctx.fillStyle = shade;
    ctx.fillRect(0, i * plankH + 2, w, plankH - 3);
    ctx.fillStyle = '#53351d';
    ctx.fillRect(0, i * plankH, w, 2);
  }
  // Glowing cyan shortcut edge guide lines
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(0, 0, 12, h);
  ctx.fillRect(w - 12, 0, 12, h);
}

function paintStoneMasonry(ctx, w, h) {
  ctx.fillStyle = '#dfd5c3';
  ctx.fillRect(0, 0, w, h);
  const rows = 8;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 32;
    for (let x = -32; x < w + 32; x += 64) {
      const shade = 212 + ((r * 17 + x * 7) % 28);
      ctx.fillStyle = `rgb(${shade},${shade - 10},${shade - 26})`;
      ctx.fillRect(x + offset + 2, r * rh + 2, 60, rh - 4);
      ctx.strokeStyle = 'rgba(90,72,54,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + offset + 1, r * rh + 1, 62, rh - 2);
    }
  }
}

function paintWaterCaustics(ctx, w, h) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(180,235,255,0.65)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    const y0 = (i / 12) * h;
    for (let x = 0; x <= w; x += 8) {
      const y = y0 + Math.sin((x / w) * Math.PI * 4 + i * 1.1) * 12;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Sparkling glint highlights
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 65; i++) {
    const gx = (i * 53) % w;
    const gy = (i * 97) % h;
    ctx.fillRect(gx, gy, 10, 3);
  }
}

function paintTerrainGrain(ctx, w, h) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  let s = 211;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 3200; i++) {
    const v = 212 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    const sz = 4 + rand() * 14;
    ctx.fillRect(rand() * w, rand() * h, sz, sz);
  }
}

function paintSoftShadow(ctx, w, h) {
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.48);
  g.addColorStop(0, 'rgba(6, 10, 18, 0.72)');
  g.addColorStop(0.55, 'rgba(8, 12, 22, 0.36)');
  g.addColorStop(1, 'rgba(8, 12, 22, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function paintTarDanger(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  const cx = w * 0.5;
  const cy = h * 0.5;
  // Crisp high-contrast yellow/black hazard danger ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#111827';
  ctx.setLineDash([28, 18]);
  ctx.stroke();
  ctx.restore();

  // Glossy dark tar blob inside
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rad = w * (0.31 + Math.sin(a * 5) * 0.032 + Math.cos(a * 3) * 0.025);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#111319';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Glossy sheen arcs
  ctx.strokeStyle = 'rgba(200,220,255,0.45)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx - 18, cy - 16, 28, Math.PI * 1.1, Math.PI * 1.65);
  ctx.stroke();
}

function paintBoostChevrons(ctx, w, h) {
  ctx.fillStyle = '#072a40';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const yBase = i * (h / 3) + 46;
    ctx.strokeStyle = i === 1 ? '#ffffff' : '#00e5ff';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(32, yBase + 26);
    ctx.lineTo(w * 0.5, yBase - 26);
    ctx.lineTo(w - 32, yBase + 26);
    ctx.stroke();
  }
}

function paintGlowDot(ctx, w, h) {
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.5);
  g.addColorStop(0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function paintGantryBanner(ctx, w, h, title, bgHex, accentHex) {
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);
  // Checkered flank tabs
  const sq = 16;
  for (let y = 0; y < h; y += sq) {
    for (let x = 0; x < 48; x += sq) {
      const dark = ((x / sq) + (y / sq)) % 2 === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(x, y, sq, sq);
      ctx.fillRect(w - 48 + x, y, sq, sq);
    }
  }
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(52, 6, w - 104, h - 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w * 0.5, h * 0.5 + 2);
}
