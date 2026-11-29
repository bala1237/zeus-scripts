import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createRockTextures,
  createBarkTexture,
  createMistTexture,
  createLeafTexture,
  createLilyPadTexture,
  createPetalTexture,
  createFoliageClusterTexture,
} from './scene/textures.js';
import { createSky, MOODS } from './scene/sky.js';
import { createTerrain } from './scene/terrain.js';
import { createWaterfalls } from './scene/waterfalls.js';
import { createWater } from './scene/water.js';
import { createFoliage } from './scene/foliage.js';
import { createCherryBlossoms } from './scene/blossoms.js';
import { createBirds } from './scene/birds.js';
import { createValleyRiver } from './scene/river.js';
import { createMountainsAndValley } from './scene/mountains.js';
import { createFishes } from './scene/fish.js';
import { createWaterfallAudio } from './scene/audio.js';

import { pageQuery, host, onceOnly, sceneReady } from '../source.js';

// Zeus World (ZW-082): in OBS, or with ?ui=0, only the picture is shown. The page with the controls steers it (event zeusBlossom).
const q = pageQuery(), PLAIN = q.get('ui') === '0';
if (PLAIN) document.body.classList.add('plain');
// The settings button opens its panel by a new kind of button (commandfor). Where the browser does not know it yet, do it by hand.
if (!('commandForElement' in HTMLButtonElement.prototype)) {
  for (const b of document.querySelectorAll('[commandfor]')) b.addEventListener('click', () => { const p = document.getElementById(b.getAttribute('commandfor')); if (!p || !p.togglePopover) return; if (b.getAttribute('command') === 'hide-popover') p.hidePopover(); else p.togglePopover(); });
}

// =========================================================================
// CAMERA PRESETS
// =========================================================================
const CAMERA_PRESETS = {
  original: {
    pos: new THREE.Vector3(-0.5, 4.05, 27.4),
    target: new THREE.Vector3(0.8, 4.15, -6.5),
    autoOrbit: false,
  },
  valley: {
    pos: new THREE.Vector3(26.5, 11.2, 78.0),
    target: new THREE.Vector3(10.5, 4.2, 8.0),
    autoOrbit: false,
  },
  closeup: {
    pos: new THREE.Vector3(-3.8, 3.2, 6.2),
    target: new THREE.Vector3(-6.8, 4.8, -7.5),
    autoOrbit: false,
  },
  lotus: {
    pos: new THREE.Vector3(1.1, 2.05, 18.8),
    target: new THREE.Vector3(-2.35, 0.72, 13.8),
    autoOrbit: false,
  },
  aerial: {
    pos: new THREE.Vector3(44.0, 26.5, 62.0),
    target: new THREE.Vector3(8.0, 4.0, 6.0),
    autoOrbit: false,
  },
  orbit: {
    pos: new THREE.Vector3(10.5, 6.2, 23.5),
    target: new THREE.Vector3(0.5, 4.5, -6.5),
    autoOrbit: true,
  },
};

// =========================================================================
// RENDERER, SCENE & LIGHTING SETUP
// =========================================================================
const shell = document.getElementById('viewport-shell');
const canvas = document.getElementById('scene-canvas');
const loadingOverlay = document.getElementById('loading-overlay');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = MOODS.noon.exposure;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(MOODS.noon.fogColor.clone(), MOODS.noon.fogDensity);

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 720);
camera.position.copy(CAMERA_PRESETS.original.pos);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(CAMERA_PRESETS.original.target);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.492; // Stay above water surface
controls.minPolarAngle = Math.PI * 0.06;
controls.minDistance = 4.5;
controls.maxDistance = 135;
controls.autoRotateSpeed = 0.55;
controls.update();

// Lighting rig
const hemiLight = new THREE.HemisphereLight(
  MOODS.noon.hemiSky.clone(),
  MOODS.noon.hemiGround.clone(),
  MOODS.noon.hemiIntensity
);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(MOODS.noon.dirLightColor.clone(), MOODS.noon.dirLightIntensity);
sunLight.position.copy(MOODS.noon.sunDir).multiplyScalar(55);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 120;
sunLight.shadow.camera.left = -34;
sunLight.shadow.camera.right = 34;
sunLight.shadow.camera.top = 28;
sunLight.shadow.camera.bottom = -18;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Soft cool turquoise bounce fill from the sunlit plunge pool upward onto the cliff & blossoms
const lagoonFill = new THREE.DirectionalLight('#6ee8f2', 0.55);
lagoonFill.position.set(-6, -8, 18);
scene.add(lagoonFill);

// =========================================================================
// BUILD 3D SCENE LAYERS
// =========================================================================
const rockTextures = createRockTextures(512);
const barkTexture = createBarkTexture(256);
const mistTexture = createMistTexture(256);
const leafTexture = createLeafTexture(256);
const lilyPadTexture = createLilyPadTexture(256);
const petalTexture = createPetalTexture(128);
const foliageClusterTexture = createFoliageClusterTexture(256);

const sky = createSky(MOODS.noon);
scene.add(sky.mesh);

const terrain = createTerrain(rockTextures);
scene.add(terrain.group);

const waterfalls = createWaterfalls(mistTexture, MOODS.noon);
scene.add(waterfalls.group);

const water = createWater(waterfalls.plungeImpacts, terrain.waterBoulderPos, MOODS.noon);
scene.add(water.mesh);

const valleyRiver = createValleyRiver(rockTextures, MOODS.noon);
scene.add(valleyRiver.group);

const mountainsAndValley = createMountainsAndValley(rockTextures, foliageClusterTexture);
scene.add(mountainsAndValley.group);

const foliage = createFoliage(leafTexture, lilyPadTexture, barkTexture, foliageClusterTexture);
scene.add(foliage.group);

const blossoms = createCherryBlossoms(barkTexture, petalTexture);
scene.add(blossoms.group);

const birds = createBirds();
scene.add(birds.group);

const fishes = createFishes();
scene.add(fishes.group);

const audio = createWaterfallAudio();

// =========================================================================
// STATE & SMOOTH TRANSITIONS
// =========================================================================
const state = {
  flowSpeed: 1.0,
  mistDensity: 1.0,
  breezeStrength: 1.0,
  userPaused: false,
  visibilityPaused: false,
  elapsed: 0,
  activeMood: 'noon',
  view: 'original',
  sound: false,
};

// Respect user's reduced-motion preference gracefully (gentler default animation speed)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reducedMotion) {
  state.flowSpeed = 0.55;
  state.breezeStrength = 0.35;
}

let camTransition = null;

function transitionCameraTo(presetKey) {
  const preset = CAMERA_PRESETS[presetKey];
  if (!preset) return;

  controls.autoRotate = Boolean(preset.autoOrbit);
  camTransition = {
    startPos: camera.position.clone(),
    endPos: preset.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: preset.target.clone(),
    progress: 0,
    duration: 1.35,
  };

  document.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.camera === presetKey);
  });
  state.view = presetKey;
}

// Cancel camera transition if user manually grabs the orbit controls
controls.addEventListener('start', () => {
  camTransition = null;
});

function applyMood(moodKey) {
  const mood = MOODS[moodKey];
  if (!mood) return;
  state.activeMood = moodKey;

  sky.uniforms.uSkyTop.value.copy(mood.skyTop);
  sky.uniforms.uSkyMid.value.copy(mood.skyMid);
  sky.uniforms.uSkyHorizon.value.copy(mood.skyHorizon);
  sky.uniforms.uCloudLight.value.copy(mood.cloudLight);
  sky.uniforms.uCloudShadow.value.copy(mood.cloudShadow);
  sky.uniforms.uSunColor.value.copy(mood.sunColor);
  sky.uniforms.uSunDir.value.copy(mood.sunDir);

  scene.fog.color.copy(mood.fogColor);
  scene.fog.density = mood.fogDensity;

  sunLight.color.copy(mood.dirLightColor);
  sunLight.intensity = mood.dirLightIntensity;
  sunLight.position.copy(mood.sunDir).multiplyScalar(55);

  hemiLight.color.copy(mood.hemiSky);
  hemiLight.groundColor.copy(mood.hemiGround);
  hemiLight.intensity = mood.hemiIntensity;

  renderer.toneMappingExposure = mood.exposure;

  waterfalls.setMood(mood);
  water.setMood(mood);
  valleyRiver.setMood(mood);

  document.querySelectorAll('.mood-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mood === moodKey);
  });
}

// =========================================================================
// UI BINDINGS
// =========================================================================
document.querySelectorAll('.pill-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    transitionCameraTo(btn.dataset.camera);
    tell();
  });
});

document.querySelectorAll('.mood-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyMood(btn.dataset.mood);
    tell();
  });
});

const btnSound = document.getElementById('btn-sound');
btnSound.addEventListener('click', async () => {
  /* in a control room that is CONNECTED to OBS the sound is for the stream: it is switched on in OBS, not here, or it would be heard
     twice. Not connected, it plays here (ZW-083: at first it was silent in the control room whether OBS was there or not) */
  if (linked()) { state.sound = !state.sound; btnSound.setAttribute('aria-pressed', String(state.sound)); tell(); return; }
  const active = await audio.toggle();
  state.sound = active;
  btnSound.setAttribute('aria-pressed', String(active));
  audio.setFlowSpeed(state.flowSpeed);
  tell();
});

const btnPlay = document.getElementById('btn-play');
btnPlay.addEventListener('click', () => {
  state.userPaused = !state.userPaused;
  btnPlay.setAttribute('aria-pressed', String(state.userPaused));
  btnPlay.setAttribute('aria-label', state.userPaused ? 'Resume animation' : 'Pause animation');
  audio.setPaused(state.userPaused);
  tell();
});

const rangeFlow = document.getElementById('range-flow');
const valFlow = document.getElementById('val-flow');
rangeFlow.value = String(state.flowSpeed);
valFlow.textContent = `${state.flowSpeed.toFixed(2)}x`;
rangeFlow.addEventListener('input', () => {
  state.flowSpeed = parseFloat(rangeFlow.value);
  valFlow.textContent = `${state.flowSpeed.toFixed(2)}x`;
  audio.setFlowSpeed(state.flowSpeed);
  tell();
});

const rangeMist = document.getElementById('range-mist');
const valMist = document.getElementById('val-mist');
rangeMist.addEventListener('input', () => {
  state.mistDensity = parseFloat(rangeMist.value);
  valMist.textContent = `${Math.round(state.mistDensity * 100)}%`;
  tell();
});

const rangeBreeze = document.getElementById('range-breeze');
const valBreeze = document.getElementById('val-breeze');
rangeBreeze.value = String(state.breezeStrength);
valBreeze.textContent = `${Math.round(state.breezeStrength * 100)}%`;
rangeBreeze.addEventListener('input', () => {
  state.breezeStrength = parseFloat(rangeBreeze.value);
  valBreeze.textContent = `${Math.round(state.breezeStrength * 100)}%`;
  tell();
});

document.getElementById('btn-reset-view').addEventListener('click', () => {
  transitionCameraTo('original');
  tell();
});

// =========================================================================
// THE REMOTE (Zeus World, ZW-082)
// The page with the controls tells the page without them (in OBS, or another tab) everything it is set to: the view, the
// mood, the three sliders, sound, and pause. Dragging the picture with the mouse is not sent: the stream keeps to the named views.
// =========================================================================
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('zeus-blossom') : null;
function linked() { return !!host?.connected?.(); }
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v)));
function remoteState() { return { view: state.view, mood: state.activeMood, flow: state.flowSpeed, mist: state.mistDensity, breeze: state.breezeStrength, sound: !!state.sound, paused: state.userPaused }; }
function tell() { if (PLAIN) return; const s = remoteState(); chan?.postMessage(s); if (host) host.emit('zeusBlossom', s).catch(() => {}); }
async function obey(s) {
  if (!s || typeof s !== 'object') return;
  if (s.view != null && CAMERA_PRESETS[s.view] && s.view !== state.view) transitionCameraTo(s.view);
  if (s.mood != null && MOODS[s.mood] && s.mood !== state.activeMood) applyMood(s.mood);
  if (s.flow != null && isFinite(s.flow)) { state.flowSpeed = num(s.flow, 0.3, 2.2); rangeFlow.value = String(state.flowSpeed); valFlow.textContent = `${state.flowSpeed.toFixed(2)}x`; audio.setFlowSpeed(state.flowSpeed); }
  if (s.mist != null && isFinite(s.mist)) { state.mistDensity = num(s.mist, 0, 1.6); rangeMist.value = String(state.mistDensity); valMist.textContent = `${Math.round(state.mistDensity * 100)}%`; }
  if (s.breeze != null && isFinite(s.breeze)) { state.breezeStrength = num(s.breeze, 0, 2); rangeBreeze.value = String(state.breezeStrength); valBreeze.textContent = `${Math.round(state.breezeStrength * 100)}%`; }
  if (s.paused != null) { state.userPaused = s.paused === true || s.paused === '1' || s.paused === 'true'; btnPlay.setAttribute('aria-pressed', String(state.userPaused)); audio.setPaused(state.userPaused); }
  if (s.sound != null) { const want = s.sound === true || s.sound === '1' || s.sound === 'true'; btnSound.setAttribute('aria-pressed', String(want));
    /* the sound itself plays only where the picture is for the stream, or on a page opened by itself */
    if (!linked() && want !== !!state.sound) { const active = await audio.toggle(); state.sound = active; audio.setFlowSpeed(state.flowSpeed); btnSound.setAttribute('aria-pressed', String(active)); } else state.sound = want; }
}
const fresh = onceOnly();
addEventListener('zeusBlossom', (e) => { if (fresh(e.detail)) obey(e.detail); });
if (chan && PLAIN) chan.onmessage = (e) => obey(e.data);
addEventListener('zeusShown', tell); /* the control room has just put this scene on the stream: send it everything */

// Return focus to trigger button when closing popover from inside (accessibility guidance)
const btnControls = document.getElementById('btn-controls');
const btnClosePopover = document.getElementById('btn-close-popover');
const controlsPopover = document.getElementById('controls-popover');
btnClosePopover.addEventListener('click', () => {
  queueMicrotask(() => btnControls.focus());
});
controlsPopover.addEventListener('toggle', (event) => {
  btnControls.setAttribute('aria-expanded', String(event.newState === 'open'));
});

// =========================================================================
// EFFICIENT BACKGROUND PROCESSING (content-visibility + fallback + tab hide)
// =========================================================================
let rafId = null;
let lastFrameTime = performance.now();

function shouldRender() {
  return !state.visibilityPaused && !document.hidden;
}

function startLoop() {
  if (rafId !== null || !shouldRender()) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(animate);
}

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

// Direct listener on element with content-visibility: auto (modern-web-guidance)
if ('contentVisibility' in document.documentElement.style) {
  shell.addEventListener('contentvisibilityautostatechange', (event) => {
    state.visibilityPaused = Boolean(event.skipped);
    if (state.visibilityPaused) {
      stopLoop();
      audio.setPaused(true);
    } else {
      audio.setPaused(state.userPaused);
      startLoop();
    }
  });
} else {
  // Fallback for browsers lacking content-visibility
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        state.visibilityPaused = !entry.isIntersecting;
        if (state.visibilityPaused) {
          stopLoop();
        } else {
          startLoop();
        }
      }
    },
    { rootMargin: '200px' }
  );
  observer.observe(shell);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopLoop();
    audio.setPaused(true);
  } else {
    audio.setPaused(state.userPaused);
    startLoop();
  }
});

// =========================================================================
// ANIMATION LOOP & RESIZE
// =========================================================================
function animate(now) {
  rafId = null;
  if (!shouldRender()) return;

  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (!state.userPaused) {
    state.elapsed += dt;
  }

  // Smooth cubic ease camera preset transition
  if (camTransition) {
    camTransition.progress = Math.min(1, camTransition.progress + dt / camTransition.duration);
    const t = camTransition.progress;
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
    controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, ease);
    if (camTransition.progress >= 1) {
      camTransition = null;
    }
  }

  controls.update();

  const t = state.elapsed;
  sky.update(t);
  waterfalls.update(t, state.flowSpeed, state.mistDensity);
  water.update(t, state.flowSpeed);
  valleyRiver.update(t, state.flowSpeed);
  foliage.update(t, state.breezeStrength);
  blossoms.update(t, state.breezeStrength);
  birds.update(t);
  fishes.update(t, state.flowSpeed);

  renderer.render(scene, camera);
  rafId = requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Support optional ?view=valley / ?view=aerial query param for direct preset links
const urlView = q.get('view');
if (urlView && CAMERA_PRESETS[urlView]) {
  state.view = urlView;
  camera.position.copy(CAMERA_PRESETS[urlView].pos);
  controls.target.copy(CAMERA_PRESETS[urlView].target);
  controls.autoRotate = Boolean(CAMERA_PRESETS[urlView].autoOrbit);
  controls.update();
  document.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.camera === urlView);
  });
}

// Render first frame & lift loading overlay immediately
waterfalls.update(0, state.flowSpeed, state.mistDensity);
water.update(0, state.flowSpeed);
valleyRiver.update(0, state.flowSpeed);
foliage.update(0, state.breezeStrength);
blossoms.update(0, state.breezeStrength);
birds.update(0);
fishes.update(0.6, state.flowSpeed);
renderer.render(scene, camera);

loadingOverlay.classList.add('is-hidden');
startLoop();
/* the rest of the address (?mood= ?flow= ?mist= ?breeze= ?sound=), then tell the control room this scene is listening */
{ const o = Object.fromEntries(q); delete o.view; obey(o); }
sceneReady('blossom');
