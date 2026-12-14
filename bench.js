/* 9raSmart lab bench: the shared studio, glass and liquid materials, camera rig,
   shadows, post-processing, HUD and the capture hooks every experiment page uses.
   Load babylon.js first, then this file, then call Bench.create({...}). */
window.Bench = (function () {
  function create(opts) {
    opts = opts || {};
const B = BABYLON;
const Q = new URLSearchParams(location.search);
const FLAG = { refr: Q.get('refr') !== '0', ssao: Q.get('ssao') === '1', pipe: Q.get('pipe') !== '0' };

const canvas = document.getElementById('c');
const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, antialias: true });
engine.setHardwareScalingLevel(1 / Math.min(2, window.devicePixelRatio || 1));

const scene = new B.Scene(engine);
let refrRT = null;
if (FLAG.refr) {
  /* the refraction buffer at full canvas resolution: at half resolution its blocks
     show up as hard-edged patches inside a vessel instead of a soft bend. */
  const rw = Math.min(1280, engine.getRenderWidth() || 1280);
  const rh = Math.max(1, Math.round(rw * (engine.getRenderHeight() || 800) / (engine.getRenderWidth() || 1280)));
  refrRT = new B.RenderTargetTexture('refr', { width: rw, height: rh }, scene, false);
  refrRT.refreshRate = 1;
  refrRT.wrapU = B.Texture.CLAMP_ADDRESSMODE;
  refrRT.wrapV = B.Texture.CLAMP_ADDRESSMODE;
  scene.customRenderTargets.push(refrRT);
  scene.onBeforeRenderObservable.add(() => {
    if (!camera) return;
    refrRT.activeCamera = camera;
    const list = [];
    for (let i = 0; i < scene.meshes.length; i++) {
      const m = scene.meshes[i];
      if (!m.isEnabled()) continue;
      const mm = m.material;
      if (!mm || (mm.metadata && mm.metadata.glass)) continue;
      list.push(m);
    }
    refrRT.renderList = list;
    const w = engine.getRenderWidth(), h = engine.getRenderHeight();
    for (const g of glassMats) {
      g.setTexture('refrSampler', refrRT);
      g.setVector3('screenSize', new B.Vector3(w, h, 0));
    }
  });
}
scene.clearColor = new B.Color4(0.86, 0.88, 0.90, 1);
scene.ambientColor = new B.Color3(0.22, 0.24, 0.27);

/* ---------------------------------------------------------------- materials */
function pbr(name, hex, metal, rough, alpha) {
  const m = new B.PBRMaterial(name, scene);
  m.albedoColor = B.Color3.FromHexString(hex);
  m.metallic = metal; m.roughness = rough;
  if (alpha !== undefined && alpha < 1) {
    m.alpha = alpha;
    m.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHABLEND;
    m.backFaceCulling = false;
    m.alphaIndex = 20;
  }
  return m;
}
/* Glass: the bench is rendered once more without the glass, then bent through it in a
   small shader. Babylon's PBR refraction banded badly on these lathes, so the offset is
   done by hand: screen-space, along the projected normal, strongest at the silhouette. */
B.Effect.ShadersStore['glassVertexShader'] = `
precision highp float;
attribute vec3 position; attribute vec3 normal;
uniform mat4 world; uniform mat4 worldViewProjection;
varying vec2 vN2; varying vec3 vNw; varying vec3 vPw;
void main(void) {
  vec4 wp = world * vec4(position, 1.0);
  vPw = wp.xyz;
  vNw = normalize(mat3(world[0].xyz, world[1].xyz, world[2].xyz) * normal);
  vec4 c0 = worldViewProjection * vec4(position, 1.0);
  vec4 c1 = worldViewProjection * vec4(position + normalize(normal) * 0.0016, 1.0);
  vN2 = (c1.xy / c1.w - c0.xy / c0.w) * 0.5;
  gl_Position = c0;
}`;
B.Effect.ShadersStore['glassFragmentShader'] = `
precision highp float;
varying vec2 vN2; varying vec3 vNw; varying vec3 vPw;
uniform sampler2D refrSampler;
uniform vec3 screenSize;
uniform vec3 cameraPosition;
uniform vec3 tint;
uniform vec3 keyDir;
uniform float strength;
uniform float baseAlpha;
void main(void) {
  vec3 N = normalize(vNw);
  vec3 V = normalize(cameraPosition - vPw);
  float f = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(f, 2.6);
  vec2 uv = gl_FragCoord.xy / screenSize.xy;
  vec2 off = vN2 * strength * (0.30 + 1.05 * f);
  vec3 bg = texture2D(refrSampler, clamp(uv + off, vec2(0.002), vec2(0.998))).rgb;
  vec3 col = bg * tint;
  vec3 H = normalize(normalize(keyDir) + V);
  float spec = pow(max(dot(N, H), 0.0), 260.0);
  float spec2 = pow(max(dot(N, H), 0.0), 26.0) * 0.06;
  col += vec3(1.0, 0.985, 0.95) * (spec * 2.6 + spec2);
  col += vec3(0.90, 0.95, 1.0) * fres * 0.30;
  float a = clamp(baseAlpha + fres * 0.72 + spec * 0.85, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}`;
const glassMats = [];
function glassMat(name, tint, strength, baseAlpha) {
  const m = new B.ShaderMaterial(name, scene, { vertex: 'glass', fragment: 'glass' }, {
    attributes: ['position', 'normal'],
    uniforms: ['world', 'worldViewProjection', 'cameraPosition', 'screenSize', 'tint', 'keyDir', 'strength', 'baseAlpha'],
    samplers: ['refrSampler'],
    needAlphaBlending: true
  });
  m.backFaceCulling = true;
  m.alphaIndex = 40;
  m.setColor3('tint', B.Color3.FromHexString(tint || '#ffffff'));
  m.setVector3('keyDir', new B.Vector3(-0.40, 0.80, 0.50));
  m.setFloat('strength', strength === undefined ? 0.042 : strength);
  m.setFloat('baseAlpha', baseAlpha === undefined ? 0.06 : baseAlpha);
  m.metadata = { glass: true };
  glassMats.push(m);
  return m;
}
const M = {
  glass:    glassMat('glass'),
  glassRod: glassMat('glass-rod', '#f6fbff'),
  dark:     pbr('dark', '#1b2430', 0.35, 0.42),
  plastic:  pbr('plastic', '#33445c', 0.05, 0.48),
  rubber:   pbr('rubber', '#141a22', 0, 0.82),
  white:    pbr('white', '#f2f5f8', 0, 0.5),
  bench:    pbr('bench', '#b7c2cc', 0.02, 0.34),
  wall:     pbr('wall', '#e9edf1', 0, 0.92)
};

/* ------------------------------------------------------------------ textures */
function tex(name, w, h, draw) {
  const t = new B.DynamicTexture(name, { width: w, height: h }, scene, true);
  draw(t.getContext(), w, h);
  t.update();
  t.hasAlpha = true;
  return t;
}
const benchTex = tex('bench-tex', 1024, 1024, (c, w, h) => {
  c.fillStyle = '#bcc6d0'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = Math.random() * 2.0;
    const v = Math.random();
    c.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(90,105,120,0.08)';
    c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
  }
});
benchTex.hasAlpha = false;
M.bench.albedoTexture = benchTex;
M.bench.albedoTexture.uScale = 3; M.bench.albedoTexture.vScale = 3;

/* --------------------------------------------------------------------- rig */
const bench = B.MeshBuilder.CreateBox('bench', { width: 2.4, height: 0.05, depth: 1.1 }, scene);
bench.material = M.bench;
bench.position.set(0, -0.025, 0.15);
bench.receiveShadows = true;

const wallTex = tex('wall-tex', 512, 512, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f4f7fa'); g.addColorStop(0.55, '#e2e8ee'); g.addColorStop(1, '#c7d1da');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
});
wallTex.hasAlpha = false;
const wallMat = pbr('wall-mat', '#eef2f6', 0, 0.95);
wallMat.albedoTexture = wallTex;
const wall = B.MeshBuilder.CreatePlane('wall', { width: 2.4, height: 1.1 }, scene);
wall.material = wallMat;
wall.position.set(0, 0.52, 0.68);
wall.receiveShadows = true;

/* ------------------------------------------------------------------- lights */
const key = new B.DirectionalLight('key', new B.Vector3(-0.40, -0.80, -0.50), scene);
key.position.set(0.42, 0.72, -0.42);
key.intensity = 3.7;
key.diffuse = new B.Color3(1, 0.975, 0.94);
const fill = new B.DirectionalLight('fill', new B.Vector3(0.8, -0.45, -0.35), scene);
fill.intensity = 0.75;
fill.specular = new B.Color3(0, 0, 0);
fill.diffuse = new B.Color3(0.80, 0.88, 1);
const rim = new B.DirectionalLight('rim', new B.Vector3(0.05, -0.3, 1), scene);
rim.intensity = 1.15;
rim.specular = new B.Color3(0, 0, 0);
rim.diffuse = new B.Color3(0.92, 0.96, 1);
const amb = new B.HemisphericLight('amb', new B.Vector3(0, 1, 0), scene);
amb.intensity = 0.24;
amb.diffuse = new B.Color3(0.95, 0.97, 1);
amb.groundColor = new B.Color3(0.28, 0.30, 0.34);

const shadows = new B.ShadowGenerator(2048, key);
shadows.usePercentageCloserFiltering = true;
shadows.filteringQuality = B.ShadowGenerator.QUALITY_HIGH;
shadows.bias = 0.00008;
shadows.normalBias = 0.0015;
shadows.setDarkness(0.46);
/* a fixed frustum that covers the whole bench: the auto-fit one only covered the casters */
key.autoUpdateExtends = false;
key.orthoLeft = -0.55; key.orthoRight = 0.55;
key.orthoTop = 0.55; key.orthoBottom = -0.55;
key.shadowMinZ = 0.02; key.shadowMaxZ = 2.5;

scene.environmentTexture = B.CubeTexture.CreateFromPrefilteredData(
  'https://assets.babylonjs.com/environments/environmentSpecular.env', scene);
scene.environmentIntensity = Q.get('env') === '0' ? 0 : 0.62;

/* ------------------------------------------------------------------- camera */
const camera = new B.ArcRotateCamera('cam', -1.45, 1.20, 0.48, new B.Vector3(0, 0.070, 0.045), scene);
camera.fov = 0.60;
camera.minZ = 0.02;
camera.inertia = 0.86;
camera.lowerBetaLimit = 0.42;
camera.upperBetaLimit = 1.50;
camera.lowerRadiusLimit = 0.20;
camera.upperRadiusLimit = 1.3;
camera.wheelDeltaPercentage = 0.02;
camera.panningSensibility = 2400;
camera.attachControl(canvas, true);


/* --------------------------------------------------------------- geometry */
function lathe(name, profile, mat, tess, oneSided) {
  const shape = profile.map(p => new B.Vector3(p[0], p[1], 0));
  /* oneSided: a filled vessel's contents only ever show their near surface. Drawn
     double-sided, the far half blends over the near half and leaves a seam down the
     middle of the liquid, which reads as a pane of glass inside the solution. */
  const m = B.MeshBuilder.CreateLathe(name, { shape, tessellation: tess || 96, cap: B.Mesh.NO_CAP, closed: false,
    sideOrientation: oneSided ? B.Mesh.FRONTSIDE : B.Mesh.DOUBLESIDE }, scene);
  m.material = mat;
  m.receiveShadows = true;
  return m;
}
function group(name, x, y, z) {
  const g = new B.TransformNode(name, scene);
  g.position.set(x, y, z);
  return g;
}
const contactTex = tex('contact', 256, 256, (c, w, h) => {
  const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(18,24,32,0.62)');
  g.addColorStop(0.45, 'rgba(18,24,32,0.34)');
  g.addColorStop(1, 'rgba(18,24,32,0)');
  c.clearRect(0, 0, w, h);
  c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 6.3); c.fill();
});
const contactMat = new B.StandardMaterial('contact-mat', scene);
contactMat.diffuseTexture = contactTex;
contactMat.opacityTexture = contactTex;
contactMat.emissiveColor = new B.Color3(0.05, 0.06, 0.08);
contactMat.diffuseColor = new B.Color3(0, 0, 0);
contactMat.specularColor = new B.Color3(0, 0, 0);
contactMat.disableLighting = true;
contactMat.backFaceCulling = false;
function contact(x, z, size) {
  const d = B.MeshBuilder.CreatePlane('contact', { width: size, height: size }, scene);
  d.material = contactMat;
  d.rotation.x = -Math.PI / 2;
  d.position.set(x, 0.0016, z);
  d.isPickable = false;
  return d;
}
const casters = [];
function cast(m) { casters.push(m); m.receiveShadows = true; return m; }


/* ------------------------------------------------------------ post-process */
if (FLAG.pipe) {
  const pipeline = new B.DefaultRenderingPipeline('drp', true, scene, [camera]);
  pipeline.samples = 4;
  pipeline.fxaaEnabled = true;
  pipeline.imageProcessingEnabled = true;
  pipeline.imageProcessing.toneMappingEnabled = true;
  pipeline.imageProcessing.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_ACES;
  pipeline.imageProcessing.exposure = 1.0;
  pipeline.imageProcessing.contrast = 1.05;
  pipeline.bloomEnabled = true;
  pipeline.bloomThreshold = 0.92;
  pipeline.bloomWeight = 0.12;
  pipeline.bloomKernel = 32;
  pipeline.vignetteEnabled = true;
  pipeline.vignetteWeight = 0.9;
  pipeline.vignetteColor = new B.Color4(0, 0, 0, 0);
}
if (FLAG.ssao) {
  const ssao = new B.SSAO2RenderingPipeline('ssao', scene, { ssaoRatio: 0.75, blurRatio: 1 }, [camera]);
  ssao.radius = 0.09;
  ssao.totalStrength = 1.0;
  ssao.samples = 12;
  ssao.minZAspect = 0.6;
}

/* ---------------------------------------------------------------- timeline */
const EASE = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  smooth: t => t * t * (3 - 2 * t)
};
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const seg = (t, a, b) => clamp01((t - a) / (b - a));

    const hudEl = document.getElementById('hudstep');
    let hudLast = '';
    function setStep(s) {
      if (!s || s === hudLast || !hudEl) return;
      hudLast = s; hudEl.textContent = s;
    }


/* ---------------------------------------------------- liquid: depth absorbing */
/* A solution is not a tinted solid: this absorbs with depth, so it stays thin and
   bright at the surface, darkens toward the bottom, and the far wall shows through it.
   Drive it with mat.setFloat('surfaceY', y) and mat.setColor3('tint', colour) each frame. */
B.Effect.ShadersStore['liqVertexShader'] = `
precision highp float;
attribute vec3 position; attribute vec3 normal;
uniform mat4 world; uniform mat4 worldViewProjection;
varying vec3 vNw; varying vec3 vPw;
void main(void) {
  vec4 wp = world * vec4(position, 1.0);
  vPw = wp.xyz;
  vNw = normalize(mat3(world[0].xyz, world[1].xyz, world[2].xyz) * normal);
  gl_Position = worldViewProjection * vec4(position, 1.0);
}`;
B.Effect.ShadersStore['liqFragmentShader'] = `
precision highp float;
varying vec3 vNw; varying vec3 vPw;
uniform vec3 cameraPosition;
uniform vec3 tint;
uniform vec3 keyDir;
uniform float surfaceY;
uniform float absorbK;
uniform float aMin;
uniform float aMax;
uniform float cutY;   /* contents stop at the fill level: nothing above it is drawn */
void main(void) {
  if (vPw.y > cutY) discard;
  vec3 N = normalize(vNw);
  vec3 V = normalize(cameraPosition - vPw);
  if (dot(N, V) < 0.0) N = -N;
  float depth = clamp(surfaceY - vPw.y, 0.0, 0.14);
  float absorb = 1.0 - exp(-depth * absorbK);
  vec3 col = mix(tint * 1.12, tint * 0.42, absorb);
  float a = mix(aMin, aMax, absorb);
  float f = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  float pole = 1.0 - pow(abs(N.y), 6.0);
  col += vec3(1.0, 0.99, 0.97) * pow(f, 3.0) * 0.32 * pole;
  a = clamp(a + pow(f, 4.0) * 0.32 * pole, 0.0, 1.0);
  vec3 H = normalize(normalize(keyDir) + V);
  float spec = pow(max(dot(N, H), 0.0), 120.0);
  col += vec3(1.0, 0.99, 0.96) * spec * 1.15;
  a = clamp(a + spec * 0.55, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}`;
function liquidMat(name, hex) {
  const m = new B.ShaderMaterial(name || 'liq-m', scene, { vertex: 'liq', fragment: 'liq' }, {
    attributes: ['position', 'normal'],
    uniforms: ['world', 'worldViewProjection', 'cameraPosition', 'tint', 'keyDir', 'surfaceY', 'absorbK', 'aMin', 'aMax', 'cutY'],
    needAlphaBlending: true
  });
  m.backFaceCulling = false;
  m.alphaIndex = 10;
  m.setColor3('tint', B.Color3.FromHexString(hex || '#6fae4f'));
  m.setVector3('keyDir', new B.Vector3(-0.40, 0.80, 0.50));
  m.setFloat('surfaceY', 0.05);
  m.setFloat('absorbK', 30.0);   /* how fast the solution swallows light: low for clear water */
  m.setFloat('aMin', 0.42);
  m.setFloat('aMax', 0.93);
  m.setFloat('cutY', 999.0);   /* no cut unless the experiment sets one */
  return m;
}
/* the profile of a straight-walled vessel's contents: bottom fillet, wall, meniscus.
   r is the bore radius, top the surface height, bottomY where the contents start. */
function liquidProfile(r, top, bottomY) {
  const y0 = bottomY || 0;
  const h = Math.max(0.001, top - y0);
  const p = f => y0 + h * f;
  return [
    [0.0006, y0], [r * 0.45, y0], [r * 0.80, p(0.02)], [r * 0.94, p(0.05)],
    [r - 0.0003, p(0.09)], [r, p(0.16)], [r + 0.0001, p(0.60)], [r + 0.0002, p(0.90)],
    [r + 0.0003, p(0.975)], [r + 0.0002, top],
    [r * 0.80, top - h * 0.010], [r * 0.50, top - h * 0.018],
    [r * 0.24, top - h * 0.022], [0.0006, top - h * 0.023]
  ];
}
    /* ------------------------------------------------------------ language */
    /* One scene, one language: every label inside the frame and the HUD come from T(),
       so a page is either fully French or fully Arabic and never mixed. */
    const LANG = Q.get('lang') === 'ar' ? 'ar' : 'fr';
    const T = (fr, ar) => (LANG === 'ar' ? ar : fr);
    if (LANG === 'ar') {
      const h0 = document.getElementById('hud');
      if (h0) {
        h0.dir = 'rtl'; h0.style.textAlign = 'right';
        /* the page title inside the HUD is static markup, so each page carries its own Arabic
           title in data-ar: one language per page, never a French title over Arabic steps */
        h0.style.fontFamily = '"Noto Sans Arabic", system-ui, -apple-system, sans-serif';
        const b0 = h0.querySelector('b');
        if (b0 && b0.dataset && b0.dataset.ar) b0.textContent = b0.dataset.ar;
      }
    }

    /* every label drawn into a scene texture uses the same family and weight as the HUD,
       so Arabic inside the frame is the same face as the Arabic in the HUD line */
    const AR_FAMILY = '"Noto Sans Arabic", system-ui, -apple-system, sans-serif';
    const labelFont = (px, w) => (w || 600) + ' ' + px + 'px ' + (LANG === 'ar' ? AR_FAMILY : 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif');

    /* ------------------------------------------------------------ bench api */
    const api = {
      B, engine, scene, camera, shadows, M, casters,
      pbr, glassMat, tex, lathe, group, cast, contact,
      EASE, seg, clamp01, flag: FLAG, setStep: function (s) { setStep(s); },
      liquidMat, liquidProfile, T, lang: LANG, labelFont
    };

    if (opts.build) opts.build(api);
    for (const m of casters) shadows.addShadowCaster(m);

    if (Q.get('hud') === '0') {
      const h = document.getElementById('hud');
      if (h) h.style.display = 'none';
    }
    if (Q.has('t')) { window.__t = parseFloat(Q.get('t')); window.__paused = true; }
    if (Q.get('loop') === '0') window.__paused = true;

    function apply(t) {
      if (opts.apply) opts.apply(t, api);
      if (opts.steps) setStep(opts.steps(t, api));
    }
    api.apply = apply;

    window.__diag = () => ({
      casters: casters.length,
      cam: [camera.alpha.toFixed(2), camera.beta.toFixed(2), camera.radius.toFixed(2)]
    });
    /* the bench is composed for a landscape frame. A portrait frame - how the lab shows it on
       a phone - narrows the horizontal field, so the right-hand part of the scene, the label
       card, falls outside the picture. Pulling the camera back by the missing width keeps the
       whole composition in view. The base radius is read once, after the page has built, so a
       page that wants more room sets its own camera and passes portraitFit on top; the radius
       is always recomputed from that base, never multiplied frame after frame. Landscape is
       left exactly as composed. */
    const PF = opts.portraitFit || 1;
    let fBase = camera.radius, fCur = 1;
    const fitAspect = function () {
      const a = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
      const f = a < 1.5 ? Math.min(2.0, 1.5 / Math.max(0.35, a)) * PF : 1;
      /* every page drives its own camera from apply(), so the radius seen here is the page's
         own value: when it differs from the one we last scaled, adopt it as the new base
         instead of compounding. Landscape gets f = 1 and is never touched. */
      if (Math.abs(camera.radius - fBase * fCur) > 1e-5) { fBase = camera.radius; fCur = 1; }
      if (f !== fCur) { camera.radius = fBase * f; fCur = f; }
    };
    window.__seek = function (t) { apply(t); fitAspect(); scene.render(); };
    window.__duration = opts.duration || 8;
    window.__ready = false;
    engine.runRenderLoop(() => { if (!window.__paused) { apply(window.__t || 0); fitAspect(); scene.render(); } });
    window.addEventListener('resize', () => engine.resize());
    scene.executeWhenReady(() => { apply(window.__t || 0); fitAspect(); scene.render(); window.__ready = true; });
    return api;
  }
  return { create: create };
})();
