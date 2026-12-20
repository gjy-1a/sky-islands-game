import {walkingRoute} from './world/skyways.js';
import * as THREE from 'three';
import { createGraphics, touch } from './visuals/quality.js';
import { loadJourney, saveJourney, readProgress, collected, restoreItems } from './ui/journey.js';

import { createProceduralTextures } from './visuals/textures.js';
import { createSkySystem } from './visuals/sky.js';
import { createWorldIslands } from './world/islands.js';
import { createInteractives } from './world/interactives.js';
import { createGlider } from './player/glider.js';
import { createParkourCourse } from './parkour/course.js';
import { createRunner } from './parkour/runner.js';
import { createSoundEngine } from './audio/sound.js';
import { createRecordsManager, ACHIEVEMENT_DEFS } from './ui/records.js';
import { ISLAND_DEFS } from './world/layout.js';

const canvas = document.getElementById('game-canvas');
document.body.classList.toggle('touch', touch);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 2200);
const saved = loadJourney();
const preferences = saved?.preferences || {};
const graphics = createGraphics(canvas, scene, camera, preferences);
const renderer = graphics.renderer;

// Build world systems
const textures = createProceduralTextures();
const sky = createSkySystem(scene, textures, touch);
const world = createWorldIslands(scene, textures, touch);
const interactives = createInteractives(scene, textures, world.sampleIslandTopHeight);
const glider = createGlider(scene, textures, world.sampleIslandTopHeight);
const parkourCourse = createParkourCourse(scene, textures);
const runner = createRunner(scene, textures);
const sound = createSoundEngine();
const records = createRecordsManager();
const progress = readProgress(saved, world, interactives, parkourCourse);
const byId = id => document.getElementById(id);
const pausePanel = byId('pause-panel');
const ignite = byId('btn-ignite');
const atlasBtn = byId('atlas-btn');
const qualityBtn = byId('btn-quality');

const islandTerrainConfig = {
  islandColliders: world.islandColliders,
  sampleIslandTopHeight: world.sampleIslandTopHeight,
  bridgeSegs: world.bridgeSegs,
};

// DOM references
const startOverlay = document.getElementById('start-overlay');
const victoryOverlay = document.getElementById('victory-overlay');
const hud = document.getElementById('hud');
const photoBar = document.getElementById('photo-bar');
const speedVignette = document.getElementById('speed-vignette');

const startSubtitle = document.getElementById('start-subtitle');
const startBtn = document.getElementById('start-btn');
const startLegend = document.getElementById('start-legend');
const modeFlightBtn = document.getElementById('mode-flight-btn');
const modeParkourBtn = document.getElementById('mode-parkour-btn');
const modeStrollBtn = document.getElementById('mode-stroll-btn');
const recParkourEl = document.getElementById('rec-parkour');
const recRingEl = document.getElementById('rec-ring');
const recAchEl = document.getElementById('rec-ach');

const pillModeFlight = document.getElementById('pill-mode-flight');
const pillModeParkour = document.getElementById('pill-mode-parkour');
const pillModeStroll = document.getElementById('pill-mode-stroll');

const labelPrimary = document.getElementById('label-primary');
const hudPrimary = document.getElementById('hud-primary');
const dotSecondary = document.getElementById('dot-secondary');
const labelSecondary = document.getElementById('label-secondary');
const hudCrystals = document.getElementById('hud-crystals');
const pillTimer = document.getElementById('pill-timer');
const labelTimer = document.getElementById('label-timer');
const hudTimer = document.getElementById('hud-timer');
const difficultyBadge = document.getElementById('difficulty-badge');
const comboBadge = document.getElementById('combo-badge');

const teleLabel1 = document.getElementById('tele-label-1');
const teleLabel2 = document.getElementById('tele-label-2');
const hudAlt = document.getElementById('hud-alt');
const hudSpd = document.getElementById('hud-spd');

const compassArrow = document.getElementById('compass-arrow');
const compassTarget = document.getElementById('compass-target');
const compassDist = document.getElementById('compass-dist');
const energyWrap = document.getElementById('energy-wrap');
const energyFill = document.getElementById('energy-fill');
const miniHints = document.getElementById('mini-hints');

const achBanner = document.getElementById('ach-banner');
const achTitleEl = document.getElementById('ach-title');
const eventToast = document.getElementById('event-toast');
const toastKicker = document.getElementById('toast-kicker');
const toastTitle = document.getElementById('toast-title');
const statusBanner = document.getElementById('status-banner');
const helpFlightBody = document.getElementById('help-flight-body');
const helpParkourBody = document.getElementById('help-parkour-body');
const helpAchCount = document.getElementById('help-ach-count');
const achListEl = document.getElementById('ach-list');

const minimapWrap = document.getElementById('minimap-wrap');
const minimapCanvas = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d');
const minimapCaption = document.getElementById('minimap-caption');

const flightAltControls = document.getElementById('flight-alt-controls');
const parkourControls = document.getElementById('parkour-controls');
const btnLandIsland = document.getElementById('btn-land-island');
const btnBoardGlider = document.getElementById('btn-board-glider');
const btnGrapple = document.getElementById('btn-grapple');
const btnRespawn = document.getElementById('btn-respawn');

const btnRingTrial = document.getElementById('btn-ring-trial');
const ringTrialLabel = document.getElementById('ring-trial-label');
const btnClickMove = document.getElementById('btn-click-move');
const clickMoveLabel = document.getElementById('click-move-label');
const timeLabel = document.getElementById('time-label');
const weatherLabel = document.getElementById('weather-label');
const btnBloom = document.getElementById('btn-bloom');
const bloomLabel = document.getElementById('bloom-label');
const camLabel = document.getElementById('cam-label');
const btnCam = document.getElementById('btn-cam');
const muteLabel = document.getElementById('mute-label');

const victoryEyebrow = document.getElementById('victory-eyebrow');
const victoryTitle = document.getElementById('victory-title');
const victoryMedal = document.getElementById('victory-medal');
const victoryBestTag = document.getElementById('victory-best-tag');
const victoryTimeEl = document.getElementById('victory-time');
const victoryCol2Label = document.getElementById('victory-col2-label');
const victoryCrystalsEl = document.getElementById('victory-crystals');
const victoryExtraBox = document.getElementById('victory-extra-box');
const victoryFallsEl = document.getElementById('victory-falls');
const continueBtn = document.getElementById('continue-btn');
const switchOtherBtn = document.getElementById('switch-other-btn');

const touchJoystick = document.getElementById('touch-joystick');
const touchKnob = document.getElementById('touch-knob');

// Game state
let state = 'title'; // 'title' | 'playing' | 'photo' | 'victory'
let activeMode = 'flight'; // 'flight' | 'parkour' | 'stroll'
let lastResult = '';
let pendingBeaconWin = saved?.pendingBeacons === true && progress.beacons === world.beacons.length;
let saveTimer = 0, dirty = false;
let journeyStarted = !!saved;
let currentRun = progress.run;
let lastStrollIsland = world.islandColliders.find(i => i.id === saved?.island) || ISLAND_DEFS[0];
let flightPose = progress.pose;
let confirmingRestart = false;

// Flight counters & Ring Time-Trial state
let crystalsCollected = progress.crystals;
let beaconsLit = progress.beacons;
let lotusesCollected = progress.lotuses;
let comboCount = 0;
let comboTimer = 0;
let playTime = progress.time;
let currentIslandId = null;
let landableIsland = null;

let ringTrialActive = false;
let ringTrialIndex = 0;
let ringTrialTime = 0;

// Parkour counters
let parkourCrystals = 0;
let parkourTime = currentRun.time;
let parkourWon = currentRun.complete;
let practice=-1,trail=null,useStairs=true;
let endlessMode = false;
let endlessWave = 1;
let endlessRun = progress.endless;

let toastTimer = 0;
let achTimer = 0;
let cameraFreeMode = false;
let clickToMoveEnabled = false;
let moveTarget = null;
let destinationName = '';

// Reusable glowing 3D waypoint marker
const waypointGroup = new THREE.Group();
waypointGroup.visible = false;
const wpRingOuter = new THREE.Mesh(
  new THREE.RingGeometry(0.45, 0.68, 28).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({
    color: '#80f4ff',
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
const wpPin = new THREE.Mesh(
  new THREE.CylinderGeometry(0.06, 0.02, 2.4, 8),
  new THREE.MeshBasicMaterial({
    color: '#ffe08a',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
wpPin.position.y = 1.2;
const wpDot = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.2, 0),
  new THREE.MeshBasicMaterial({ color: '#fff3c4' })
);
wpDot.position.y = 2.55;
waypointGroup.add(wpRingOuter, wpPin, wpDot);
scene.add(waypointGroup);

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const fallbackPlane = new THREE.Plane();
const hitPoint = new THREE.Vector3();

function clearMoveTarget() {
  trail=null;
  moveTarget = null;
  destinationName = '';
  waypointGroup.visible = false;
}

function setMoveTarget(pt, label = '') {
  if(!label) trail=null;
  destinationName = label;
  if (!moveTarget) moveTarget = new THREE.Vector3();
  moveTarget.copy(pt);
  waypointGroup.position.copy(pt);
  waypointGroup.position.y += 0.08;
  waypointGroup.visible = true;
}

// Records & Achievements UI sync
function formatTime(sec, showTenths = false) {
  if (sec === null || sec === undefined) return '--:--';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const base = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  if (!showTenths) return base;
  const tenths = Math.floor((sec % 1) * 10);
  return `${base}.${tenths}`;
}

function refreshRecordsUI() {
  const d = records.getData();
  const endlessTag = d.bestEndlessStage > 0 ? ` · 无尽${d.bestEndlessStage}重` : '';
  recParkourEl.textContent = `最佳跑酷 ${formatTime(d.bestParkourTime)}${endlessTag}`;
  recRingEl.textContent = `穿环竞速 ${formatTime(d.bestRingTrialTime, true)}`;
  recAchEl.textContent = `成就 ${records.getUnlockedCount()} / ${records.totalAchievements}`;
  helpAchCount.textContent = `${records.getUnlockedCount()}/${records.totalAchievements}`;

  achListEl.innerHTML = ACHIEVEMENT_DEFS.map((a) => {
    const unlocked = Boolean(d.achievements[a.id]);
    return `<div class="ach-chip ${unlocked ? 'unlocked' : ''}">
      <span class="ach-chip-name">${unlocked ? '✦ ' : '○ '}${a.title}</span>
      <span class="ach-chip-desc">${a.desc}</span>
    </div>`;
  }).join('');
}

function tryUnlockAchievement(id) {
  const unlocked = records.unlockAchievement(id);
  if (!unlocked) return;
  achTitleEl.textContent = `${unlocked.title} — ${unlocked.desc}`;
  achBanner.classList.remove('hidden');
  achTimer = 3.8;
  sound.playAchievement();
  refreshRecordsUI();
}

function toggleClickToMove() {
  clickToMoveEnabled = !clickToMoveEnabled;
  btnClickMove.classList.toggle('toggle-on', clickToMoveEnabled);
  clickMoveLabel.textContent = clickToMoveEnabled ? '点地走: 开' : '点地走: 关';
  if (!clickToMoveEnabled) {
    clearMoveTarget();
    showToast('点击移动已关闭', '恢复键盘/摇杆操控', 1.6);
  } else {
    showToast(
      '点击移动已开启',
      activeMode === 'flight' ? '轻点天空或浮岛即可自动飞过去' : '轻点平台/草地即可自动走过去（遇台阶自动跃上）',
      2.3
    );
  }
}

function pickMoveTargetFromEvent(e) {
  if (!clickToMoveEnabled || state !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  if (activeMode === 'parkour') {
    const meshes = parkourCourse.platforms.filter((p) => p.solid).map((p) => p.topBlock);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      setMoveTarget(hits[0].point);
      return;
    }
    fallbackPlane.set(new THREE.Vector3(0, 1, 0), -runner.state.position.y);
    if (raycaster.ray.intersectPlane(fallbackPlane, hitPoint) && hitPoint.distanceTo(runner.state.position) < 90) {
      setMoveTarget(hitPoint);
    }
  } else if (activeMode === 'stroll') {
    const hits = raycaster.intersectObjects(world.worldGroup.children, true);
    if (hits.length > 0 && hits[0].distance < 160) {
      setMoveTarget(hits[0].point);
      return;
    }
    fallbackPlane.set(new THREE.Vector3(0, 1, 0), -runner.state.position.y);
    if (raycaster.ray.intersectPlane(fallbackPlane, hitPoint) && hitPoint.distanceTo(runner.state.position) < 95) {
      setMoveTarget(hitPoint);
    }
  } else {
    const hits = raycaster.intersectObjects(world.worldGroup.children, true);
    if (hits.length > 0 && hits[0].distance < 260) {
      hitPoint.copy(hits[0].point);
      hitPoint.y += 6;
      setMoveTarget(hitPoint);
      return;
    }
    const dir = raycaster.ray.direction;
    hitPoint.copy(raycaster.ray.origin).addScaledVector(dir, 72);
    hitPoint.y = Math.max(-35, Math.min(145, hitPoint.y));
    setMoveTarget(hitPoint);
  }
}

// Input state (keyboard + virtual touch joystick)
const input = {
  forward: false,
  back: false,
  left: false,
  right: false,
  climb: false,
  descend: false,
  boost: false,
  interact: false,
  dash: false,
  keyboardDash: false,
};

const touchInput = {
  active: false,
  id: null,
  originX: 0,
  originY: 0,
  forward: false,
  back: false,
  left: false,
  right: false,
};

function getMergedInput() {
  return {
    forward: input.forward || touchInput.forward,
    back: input.back || touchInput.back,
    left: input.left || touchInput.left,
    right: input.right || touchInput.right,
    climb: input.climb,
    descend: input.descend,
    boost: input.boost,
    interact: input.interact,
    dash: input.dash || input.keyboardDash,
  };
}

// Camera look state
let isDragging = false;
let dragPointerId = null;
let pointerDownX = 0;
let pointerDownY = 0;
let lastPointerX = 0;
let lastPointerY = 0;
let camYawOffset = 0;
let camPitchOffset = 0.22;
let camDistance = 15.5;
let parkourCamYaw = 0;
let parkourCamPitch = 0.34;
let parkourCamDist = 11.5;

const keyMap = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'climb', KeyF: 'climb',
  KeyQ: 'descend', ControlLeft: 'descend', ControlRight: 'descend',
  ShiftLeft: 'boost', ShiftRight: 'boost',
  KeyE: 'interact',
};

function triggerActionX() {
  if (state !== 'playing') return;
  if (activeMode === 'flight') {
    const dir = getMergedInput().right ? -1 : 1;
    if (glider.triggerBarrelRoll(dir)) {
      sound.playRoll();
    }
  } else {
    runner.state.queuedDash = true;
  }
}

function triggerLandOrTakeoff() {
  if (state !== 'playing') return;
  if (activeMode === 'flight') {
    const isl = glider.getLandableIsland(ISLAND_DEFS);
    if (isl) {
      landOnIsland(isl);
    } else {
      showToast('高度偏高', '请低空掠过任一主浮岛草坪再按 L 降落', 2.0);
    }
  } else if (activeMode === 'stroll') {
    takeOffFromStroll();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { if (!e.repeat) window.skyBack(); return; }
  if (state === 'paused' || state === 'victory' || state === 'title') return;
  if (e.code === 'KeyP') {
    if (state === 'playing' || state === 'photo') togglePhotoMode();
    return;
  }
  if (state === 'photo') return;
  if (keyMap[e.code]) {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    input[keyMap[e.code]] = true;
    if ((e.code === 'Space' || e.code === 'KeyF') && !e.repeat && activeMode !== 'flight') {
      runner.state.queuedJump = true;
    }
    if (e.code === 'KeyE' && !e.repeat && activeMode === 'parkour') {
      runner.state.queuedGrapple = true;
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) ||
        (activeMode === 'flight' && ['Space', 'KeyF', 'KeyQ', 'ControlLeft', 'ControlRight'].includes(e.code))) {
      clearMoveTarget();
    }
  }
  if (e.repeat) return;
  if (e.code === 'KeyX') {
    input.keyboardDash=activeMode!=='flight';
    triggerActionX();
  }
  if (e.code === 'KeyL') triggerLandOrTakeoff();
  if (e.code === 'KeyG') toggleClickToMove();
  if (e.code === 'KeyT') cycleTimePreset();
  if (e.code === 'KeyY') cycleWeatherPreset();
  if (e.code === 'KeyB') toggleBloom();
  if (e.code === 'KeyH') pauseGame('guide');
  if (e.code === 'KeyC' && activeMode === 'flight') toggleCamMode();
  if (e.code === 'KeyM') toggleMute();

  // Number keys 1-7 fast-travel between islands in Island Stroll mode!
  if (activeMode === 'stroll' && state === 'playing' && e.code.startsWith('Digit')) {
    const idx = Number(e.code.slice(5)) - 1;
    if (idx >= 0 && idx < ISLAND_DEFS.length) {
      teleportStrollToIsland(ISLAND_DEFS[idx]);
    }
  }

  if (e.code === 'KeyR' && state === 'playing') {
    clearMoveTarget();
    if (activeMode === 'flight') {
      glider.reset();
      showToast('云栖圣坛', '已返回起点重新起飞');
    } else if (activeMode === 'parkour') {
      runner.resetToCheckpoint();
      sound.playRespawn();
      showToast('已复位', `回到检查点 ${runner.state.checkpointIndex + 1}`, 1.6);
    } else {
      teleportStrollToIsland(ISLAND_DEFS[0]);
    }
  }
});

window.addEventListener('keyup', (e) => {
  if(e.code==='KeyX') input.keyboardDash=false;
  if (keyMap[e.code]) input[keyMap[e.code]] = false;
});

// Independent pointer IDs allow simultaneous steering, looking, and action buttons.
const photoTouches = new Map();
const heldButtons = new Map();
function releaseControls() {
  queuedIgnite = false;
  Object.keys(input).forEach(key => { input[key] = false; });
  touchInput.active = isDragging = false;
  touchInput.id = dragPointerId = null;
  touchInput.forward = touchInput.back = touchInput.left = touchInput.right = 0;
  touchJoystick.classList.add('hidden-instant');
  byId('stick-rest').classList.remove('moving');
  for (const button of heldButtons.keys()) button.classList.remove('active');
  heldButtons.clear();
  photoTouches.clear();
  runner.state.queuedJump = runner.state.queuedDash = runner.state.queuedGrapple = runner.state.lastJumpPressed = false;
}
function zoom(delta) {
  if (activeMode !== 'flight') parkourCamDist = THREE.MathUtils.clamp(parkourCamDist + delta * 0.009, 3.6, 22);
  else camDistance = THREE.MathUtils.clamp(camDistance + delta * 0.01, 8.5, 30);
}
function pinchDistance() {
  const [a, b] = photoTouches.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
}
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'playing' && state !== 'photo') return;
  if (e.pointerType === 'touch') canvas.setPointerCapture(e.pointerId);
  if (state === 'photo' && e.pointerType === 'touch') {
    if (photoTouches.size >= 2) return;
    photoTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (photoTouches.size > 1) return;
  }
  if (e.pointerType === 'touch' && state === 'playing' && e.clientX < window.innerWidth * 0.44 && !touchInput.active) {
    byId('stick-rest').classList.add('moving');
    touchInput.active = true;
    touchInput.id = e.pointerId;
    touchInput.originX = e.clientX;
    touchInput.originY = e.clientY;
    touchJoystick.style.left = `${e.clientX}px`;
    touchJoystick.style.top = `${e.clientY}px`;
    touchKnob.style.transform = 'translate(0px, 0px)';
    touchJoystick.classList.remove('hidden-instant');
    clearMoveTarget();
    return;
  }
  if (isDragging || (e.button !== 0 && e.pointerType === 'mouse')) return;
  isDragging = true;
  dragPointerId = e.pointerId;
  pointerDownX = e.clientX;
  pointerDownY = e.clientY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (photoTouches.has(e.pointerId)) {
    const prev = photoTouches.size === 2 ? pinchDistance() : 0;
    photoTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (prev) {
      zoom((prev - pinchDistance()) * 5);
      return;
    }
  }
  if (touchInput.active && e.pointerId === touchInput.id) {
    const dx = e.clientX - touchInput.originX;
    const dy = e.clientY - touchInput.originY;
    const dist = Math.hypot(dx, dy);
    const maxR = 40;
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    touchKnob.style.transform = `translate(${Math.cos(ang) * clamped}px, ${Math.sin(ang) * clamped}px)`;
    const strength = THREE.MathUtils.clamp((dist - 7) / (maxR - 7), 0, 1);
    const axis = v => Math.abs(v) < 0.11 ? 0 : v;
    const x = axis(Math.cos(ang)) * strength, y = axis(Math.sin(ang)) * strength;
    touchInput.forward = Math.max(-y, 0);
    touchInput.back = Math.max(y, 0);
    touchInput.left = Math.max(-x, 0);
    touchInput.right = Math.max(x, 0);
    return;
  }
  if (!isDragging || e.pointerId !== dragPointerId) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  if (activeMode !== 'flight') {
    parkourCamYaw -= dx * 0.0062;
    parkourCamPitch = Math.max(0.06, Math.min(1.08, parkourCamPitch + dy * 0.005));
  } else {
    camYawOffset -= dx * 0.0055;
    camPitchOffset = Math.max(-0.25, Math.min(1.05, camPitchOffset + dy * 0.0045));
  }
});

function handlePointerEnd(e) {
  if (photoTouches.delete(e.pointerId) && photoTouches.size) {
    const [id, pt] = photoTouches.entries().next().value;
    dragPointerId = id;
    lastPointerX = pt.x;
    lastPointerY = pt.y;
    return;
  }
  if (touchInput.active && e.pointerId === touchInput.id) {
    byId('stick-rest').classList.remove('moving');
    touchInput.active = false;
    touchInput.id = null;
    touchInput.forward = touchInput.back = touchInput.left = touchInput.right = false;
    touchJoystick.classList.add('hidden-instant');
    return;
  }
  if (isDragging && e.pointerId === dragPointerId) {
    if (e.target === canvas && e.type === 'pointerup' && state === 'playing') {
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved < 6) pickMoveTargetFromEvent(e);
    }
    isDragging = false;
    dragPointerId = null;
  }
}
window.addEventListener('pointerup', handlePointerEnd);
window.addEventListener('pointercancel', handlePointerEnd);

canvas.addEventListener('wheel', e => zoom(e.deltaY), { passive: true });

// UI Helpers
function showToast(kicker, title, duration = 2.5) {
  toastKicker.textContent = kicker;
  toastTitle.textContent = title;
  eventToast.classList.remove('hidden');
  toastTimer = duration;
}

function cycleTimePreset() {
  dirty = true;
  const next = sky.setTimePreset(sky.getPresetIndex() + 1);
  timeLabel.textContent = next.label;
  showToast('天色更迭', next.label, 1.8);
  if (next.id === 'aurora') tryUnlockAchievement('aurora_gazer');
}

function cycleWeatherPreset() {
  dirty = true;
  sound.ensureStarted();
  const next = sky.setWeatherPreset(sky.getWeatherIndex() + 1);
  weatherLabel.textContent = next.label;
  sound.setRainIntensity(next.id === 'rain' ? 1.0 : 0.0);
  showToast('天象变幻', next.label, 1.8);
  if (next.id === 'rain') tryUnlockAchievement('aurora_gazer');
}

function syncQuality() {
  qualityBtn.textContent = '画质 · ' + graphics.quality;
  btnBloom.disabled = !graphics.supportsHDR;
  btnBloom.classList.toggle('toggle-on', graphics.bloom);
  bloomLabel.textContent = !graphics.supportsHDR ? '辉光不可用' : graphics.bloom ? '辉光 · 开' : '辉光 · 关';
}
function toggleBloom() {
  graphics.toggleBloom();
  syncQuality();
  saveProgress();
}

function togglePhotoMode() {
  releaseControls();
  dirty = true;
  if (state === 'playing') {
    state = 'photo';
    cameraFreeMode = true;
    hud.classList.add('hidden');
    photoBar.classList.remove('hidden');
  } else if (state === 'photo') {
    state = 'playing';
    cameraFreeMode = camLabel.textContent === '自由';
    photoBar.classList.add('hidden');
    hud.classList.remove('hidden');
  }
}

function downloadPhotoScreenshot() {
  // Render a fresh frame directly before reading pixel buffer so screenshot is never blank!
  graphics.render();
  const url = canvas.toDataURL('image/png');
  if (window.SkyIslands?.savePng) {
    window.SkyIslands.savePng(url);
    return;
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = `云端群岛-${activeMode}-${Date.now()}.png`;
  a.click();
}

function toggleCamMode() {
  cameraFreeMode = !cameraFreeMode;
  camLabel.textContent = cameraFreeMode ? '自由' : '跟随';
  showToast('视角切换', cameraFreeMode ? '自由环绕视角' : '动态跟随视角', 1.6);
}

function toggleMute() {
  dirty = true;
  sound.ensureStarted();
  const next = !sound.isMuted();
  sound.setMuted(next);
  muteLabel.textContent = next ? '已静音' : '音效开';
}

function toggleRingTrial() {
  if (activeMode !== 'flight' || state !== 'playing') return;
  clearMoveTarget();
  ringTrialActive = !ringTrialActive;
  btnRingTrial.classList.toggle('trial-active', ringTrialActive);
  if (ringTrialActive) {
    ringTrialIndex = 0;
    ringTrialTime = 0;
    ringTrialLabel.textContent = '取消竞速';
    interactives.setActiveTrialRing(0);
    pillTimer.classList.remove('hidden-instant');
    labelTimer.textContent = `穿环 0/${interactives.windRings.length}`;
    showToast('疾风穿环赛开始', '按罗盘指引依次穿过金色光环！', 2.8);
  } else {
    ringTrialLabel.textContent = '穿环赛';
    interactives.setActiveTrialRing(-1);
    pillTimer.classList.add('hidden-instant');
    if (pendingBeaconWin) finishBeacons();
    else showToast('竞速已取消', '恢复自由飞行探索', 1.6);
  }
}

function updateObjectiveHUD() {
  if (state === 'playing') dirty = true;
  if (activeMode === 'flight') {
    labelPrimary.textContent = '信标';
    hudPrimary.textContent = `${beaconsLit} / ${world.beacons.length}`;
    dotSecondary.className = 'stat-dot crystal-dot';
    labelSecondary.textContent = '风晶';
    hudCrystals.textContent = `${crystalsCollected} / ${interactives.totalCrystals}`;
  } else if (activeMode === 'parkour') {
    labelPrimary.textContent = endlessMode ? '无尽' : practice >= 0 ? '练习' : '关卡';
    hudPrimary.textContent = endlessMode
      ? `第 ${endlessWave} 重`
      : `${runner.state.checkpointIndex + 1} / ${parkourCourse.totalCheckpoints}`;
    dotSecondary.className = 'stat-dot crystal-dot';
    labelSecondary.textContent = '风晶';
    hudCrystals.textContent = endlessMode
      ? `${parkourCrystals} 枚`
      : `${parkourCrystals} / ${parkourCourse.totalCrystals}`;
    updateDifficultyBadge();
  } else {
    labelPrimary.textContent = '灵莲';
    hudPrimary.textContent = `${lotusesCollected} / ${interactives.totalLotuses}`;
    dotSecondary.className = 'stat-dot beacon-dot';
    labelSecondary.textContent = '信标';
    hudCrystals.textContent = `${beaconsLit} / ${world.beacons.length}`;
  }
}

function updateDifficultyBadge() {
  if (activeMode !== 'parkour') {
    difficultyBadge.classList.add('hidden-instant');
    return;
  }
  const num = endlessMode ? endlessWave : runner.state.checkpointIndex + 1;
  const diff = parkourCourse.getDifficulty(num, endlessMode);
  difficultyBadge.textContent = `${diff.badgeText} · ${diff.threatPct}%`;
  difficultyBadge.style.setProperty('--tier-color', diff.tier.color);
  difficultyBadge.classList.remove('hidden-instant');
}

function selectTitleMode(modeName) {
  world.skyways.visible=modeName==='stroll';
  activeMode = modeName;
  modeFlightBtn.classList.toggle('active', modeName === 'flight');
  modeParkourBtn.classList.toggle('active', modeName === 'parkour');
  modeStrollBtn.classList.toggle('active', modeName === 'stroll');
  parkourCourse.exitEndless();
  endlessMode = false;
  parkourCourse.setVisible(modeName === 'parkour');

  if (modeName === 'flight') {
    glider.reset();
    startSubtitle.textContent = '乘风穿越云海，点亮七座古老浮岛信标，挑战穿环竞速或随时降落漫步';
    startBtn.textContent = '开始飞行';
    startLegend.innerHTML =
      '<span><kbd>WASD</kbd> 转向加速</span>' +
      '<span><kbd>Space</kbd>/<kbd>Q</kbd> 升降</span>' +
      '<span><kbd>X</kbd> 旋风翻滚</span>' +
      '<span><kbd>L</kbd> 降落漫步</span>' +
      '<span><kbd>T</kbd>/<kbd>Y</kbd> 天色天气</span>';
    glider.setVisible(true);
    runner.setVisible(false);
  } else if (modeName === 'parkour') {
    startSubtitle.textContent = '挑战 48 关渐进天穹试炼（幻灭星石 · 危舟 · 双旋风杆），通关解锁无尽天阶！';
    startBtn.textContent = '开始跑酷';
    startLegend.innerHTML =
      '<span><kbd>WASD</kbd> 移动</span>' +
      '<span><kbd>Space</kbd> 二段跳</span>' +
      '<span><kbd>X</kbd> 流霞闪</span>' +
      '<span><kbd>E</kbd> 牵星引</span>' +
      '<span><kbd>G</kbd> 点地走</span>';
    glider.setVisible(false);
    runner.setVisible(true);
    runner.fullReset(new THREE.Vector3(0, 43.2, 48));
  } else {
    startSubtitle.textContent = '沿 27 段云梯走遍 22 座浮岛，寻觅十四朵月华灵莲，随时御风起飞';
    startBtn.textContent = '开始漫步';
    startLegend.innerHTML =
      '<span><kbd>WASD</kbd> 漫步</span>' +
      '<span><kbd>Space</kbd>/<kbd>X</kbd> 跳跃/流霞闪</span>' +
      '<span><kbd>点击雷达</kbd>/<kbd>1-7</kbd> 传送浮岛</span>' +
      '<span><kbd>L</kbd> 御风起飞</span>' +
      '<span><kbd>P</kbd> 拍照</span>';
    glider.parkOnIsland(ISLAND_DEFS[0]);
    const sy = ISLAND_DEFS[0].y + world.sampleIslandTopHeight(ISLAND_DEFS[0], 4, 12);
    runner.setVisible(true);
    runner.fullReset(new THREE.Vector3(4, sy + 0.5, 12));
  }
  const hasRun = currentRun.time > 0 && !currentRun.complete;
  const bestEnd = records.getData().bestEndlessStage || 0;
  const notes = {
    flight: '信标 ' + beaconsLit + ' / ' + world.beacons.length + '　风晶 ' + crystalsCollected + ' / ' + interactives.totalCrystals,
    stroll: lastStrollIsland.name + '　灵莲 ' + lotusesCollected + ' / ' + interactives.totalLotuses,
    parkour: hasRun
      ? parkourCourse.stageNames[currentRun.checkpoint] + '　' + formatTime(currentRun.time, true)
      : bestEnd > 0 ? `48 关试炼 · 无尽最高第 ${bestEnd} 重` : '48 关渐进试炼 · 无尽天阶挑战',
  };
  if (journeyStarted && (modeName !== 'parkour' || hasRun)) {
    startBtn.textContent = {flight:'继续飞行', parkour:'继续跑酷', stroll:'继续漫步'}[modeName];
  }
  byId('journey-note').textContent = notes[modeName];
  if (touch) {
    startSubtitle.textContent = {
      flight: '穿越云海，点亮七座浮岛的风之信标。',
      parkour: '48 关渐进试炼，越往后越险，亦可挑战无尽天阶。',
      stroll: '沿云梯走遍22座岛，寻齐十四朵月华灵莲。',
    }[modeName];
    startLegend.textContent = modeName === 'flight' ? '左手滑动转向，右手按住爬升或下降' : '左手滑动移动，右手拖动视角，轻点跳跃可二段跳';
  }
}

function applyModeHUD() {
  releaseControls();
  document.body.dataset.mode = activeMode;
  ignite.classList.add('hidden-instant');
  btnLandIsland.classList.add('hidden-instant');
  statusBanner.classList.add('hidden');
  world.skyways.visible=activeMode==='stroll';
  atlasBtn.textContent=activeMode==='parkour'?'选关':'图鉴';
  document.querySelector('[data-page=atlas]').textContent=activeMode==='parkour'?'选关练习':'群岛图鉴';
  const isFlight = activeMode === 'flight';
  const isParkour = activeMode === 'parkour';
  const isStroll = activeMode === 'stroll';

  pillModeFlight.classList.toggle('active', isFlight);
  pillModeParkour.classList.toggle('active', isParkour);
  pillModeStroll.classList.toggle('active', isStroll);

  teleLabel1.textContent = '高度';
  teleLabel2.textContent = isFlight ? '航速' : isParkour ? '失误' : '浮岛';

  flightAltControls.classList.toggle('hidden-instant', !isFlight);
  parkourControls.classList.toggle('hidden-instant', isFlight);
  btnBoardGlider.classList.toggle('hidden-instant', !isStroll);
  btnRespawn.classList.toggle('hidden-instant', !isParkour);
  btnGrapple.classList.add('hidden-instant');

  energyWrap.classList.toggle('hidden-instant', !isFlight);
  btnCam.classList.toggle('hidden-instant', !isFlight);
  btnRingTrial.classList.toggle('hidden-instant', !isFlight);
  pillTimer.classList.toggle('hidden-instant', !(isParkour || (isFlight && ringTrialActive)));
  difficultyBadge.classList.toggle('hidden-instant', !isParkour);
  if (isParkour) labelTimer.textContent = '计时';

  helpFlightBody.classList.toggle('hidden-instant', !isFlight);
  helpParkourBody.classList.toggle('hidden-instant', isFlight);
  minimapCaption.textContent = isStroll ? '点岛传送' : isParkour ? '试炼路线' : '点岛导航';

  comboBadge.classList.add('hidden');
  speedVignette.style.opacity = '0';

  if (isParkour) {
    miniHints.innerHTML =
      '<span>WASD 移动</span><span>Space 二段跳</span><span>X 流霞闪</span><span>E 牵星引</span><span>R 复位</span>';
  } else if (isStroll) {
    miniHints.innerHTML =
      '<span>WASD 漫步</span><span>Space/X 跃闪</span><span>点雷达/1-7 传送</span><span>L 御风起飞</span><span>P 拍照</span>';
  } else {
    miniHints.innerHTML =
      '<span>WASD 飞行</span><span>Space/Q 升降</span><span>X 旋风翻滚</span><span>L 降落漫步</span><span>T/Y 天色天气</span>';
  }
  updateObjectiveHUD();
}

function teleportStrollToIsland(isl, announce = true) {
  clearMoveTarget();
  lastStrollIsland = isl;
  dirty = true;
  const lx = Math.min(3.5,isl.radius*.32);
  const lz = Math.min(10, isl.radius * 0.36);
  const gy = isl.y + world.sampleIslandTopHeight(isl, lx, lz);
  const spawn = new THREE.Vector3(isl.x + lx, gy + 0.6, isl.z + lz);
  runner.state.respawnPos.copy(spawn);
  runner.resetToCheckpoint(spawn);
  runner.spawnJumpRing(spawn, '#ffc8dc');
  interactives.spawnBurst(spawn, '#ffd8e6', 22, 12);
  sound.playLotus();
  parkourCamYaw = 0;
  parkourCamPitch = 0.39;
  smoothCamPos.set(spawn.x, spawn.y + 4.8, spawn.z + 10.5);
  smoothLookAt.set(spawn.x, spawn.y + 1.65, spawn.z);
  if (announce) showToast('御风传送', isl.name, 2.0);
}

// Seamless transition: Flight -> Land on Island & Walk as Fairy Maiden!
function landOnIsland(isl) {
  lastStrollIsland = isl;
  flightPose = null;
  dirty = true;
  clearMoveTarget();
  ringTrialActive = false;
  btnRingTrial.classList.remove('trial-active');
  ringTrialLabel.textContent = '穿环赛';
  interactives.setActiveTrialRing(-1);

  glider.parkOnIsland(isl);
  activeMode = 'stroll';
  parkourCourse.setVisible(false);
  runner.setVisible(true);

  const dx = glider.state.position.x + 3.2 - isl.x;
  const dz = glider.state.position.z + 1.5 - isl.z;
  const dDist = Math.hypot(dx, dz);
  const maxR = isl.radius * 0.72;
  const scale = dDist > maxR ? maxR / dDist : 1;
  const lx = dx * scale;
  const lz = dz * scale;
  const gy = isl.y + world.sampleIslandTopHeight(isl, lx, lz);
  const dismount = new THREE.Vector3(isl.x + lx, gy + 0.5, isl.z + lz);
  runner.state.respawnPos.copy(dismount);
  runner.resetToCheckpoint(dismount);
  runner.spawnJumpRing(dismount, '#ffe5dc');
  sound.playLand();
  parkourCamYaw = glider.state.yaw;
  parkourCamPitch = 0.28;
  applyModeHUD();
  showToast('已降落浮岛', `${isl.name} · 寻觅月华灵莲`, 2.8);
}

// Seamless transition: Island Stroll -> Board Glider & Take Off!
function takeOffFromStroll() {
  clearMoveTarget();
  activeMode = 'flight';
  dirty = true;
  runner.setVisible(false);
  parkourCourse.setVisible(false);

  if (!glider.state.parked || glider.state.position.distanceTo(runner.state.position) > 45) {
    glider.state.position.copy(runner.state.position);
    glider.state.yaw = runner.state.yaw;
  }
  glider.setVisible(true);
  glider.launchFromParked();
  sound.playRingBoost();
  interactives.spawnBurst(glider.state.position, '#a8f4ff', 24, 18);
  camYawOffset = 0;
  camPitchOffset = 0.22;
  applyModeHUD();
  showToast('御风起飞', '重返云海苍穹', 2.2);
}

function enterEndlessRun(startWave = 1, reset = false) {
  if (state !== 'title' && !reset) saveProgress();
  sound.ensureStarted();
  sound.setRainIntensity(sky.getWeatherIndex() === 2 ? 1 : 0);
  if (camera.view?.enabled) camera.clearViewOffset();
  practice = -1;
  endlessMode = true;
  endlessWave = Math.max(1, Math.floor(startWave));
  landableIsland = null;
  journeyStarted = true;
  pausePanel.classList.add('hidden-instant');
  cameraFreeMode = camLabel.textContent === '自由';
  lastFrame = 0;
  dirty = true;
  clearMoveTarget();
  activeMode = 'parkour';
  state = 'playing';
  startOverlay.classList.add('hidden');
  startOverlay.classList.remove('visible');
  victoryOverlay.classList.add('hidden');
  victoryOverlay.classList.remove('visible');
  photoBar.classList.add('hidden');
  hud.classList.remove('hidden');
  ringTrialActive = false;
  btnRingTrial.classList.remove('trial-active');
  ringTrialLabel.textContent = '穿环赛';
  interactives.setActiveTrialRing(-1);
  glider.setVisible(false);
  parkourCourse.setVisible(true);
  runner.setVisible(true);

  const cp = parkourCourse.enterEndless(endlessWave);
  if (reset || !endlessRun) {
    endlessRun = { wave: endlessWave, time: 0, falls: 0, crystals: 0 };
  } else {
    endlessRun.wave = endlessWave;
  }
  parkourTime = endlessRun.time;
  parkourCrystals = endlessRun.crystals;
  parkourWon = false;
  const startPos = cp.pos.clone().add(new THREE.Vector3(0, 0.85, 0));
  runner.fullReset(startPos);
  runner.state.checkpointIndex = cp.index;
  runner.state.falls = endlessRun.falls;
  records.recordEndlessStage(endlessWave);
  refreshRecordsUI();
  parkourCamYaw = 0;
  parkourCamPitch = 0.34;
  smoothCamPos.set(startPos.x, startPos.y + 5.5, startPos.z + 11.5);
  smoothLookAt.set(startPos.x, startPos.y + 2, startPos.z - 6);
  const diff = parkourCourse.getDifficulty(endlessWave, true);
  applyModeHUD();
  showToast(`无尽天阶 · 第 ${endlessWave} 重`, `难度 ${diff.threatPct}% · 崩塌 ${diff.crumbleShake.toFixed(2)}s`, 2.6);
}

function enterMode(modeName, resetProgress = false,trial=-1) {
  if (state !== 'title' && !resetProgress) saveProgress();
  practice=trial;
  if (modeName !== 'parkour' || trial >= 0 || !endlessMode || resetProgress) {
    parkourCourse.exitEndless();
    endlessMode = false;
  }
  if (state === 'playing' && activeMode === 'flight' && modeName === 'stroll' && !resetProgress && landableIsland) {
    landOnIsland(landableIsland);
    return;
  }
  if (state === 'playing' && activeMode === 'stroll' && modeName === 'flight' && !resetProgress) {
    takeOffFromStroll();
    return;
  }
  sound.ensureStarted();
  sound.setRainIntensity(sky.getWeatherIndex() === 2 ? 1 : 0);
  if (camera.view?.enabled) camera.clearViewOffset();
  landableIsland = null;
  journeyStarted = true;
  pausePanel.classList.add('hidden-instant');
  cameraFreeMode = camLabel.textContent === '自由';
  lastFrame = 0;
  dirty = true;
  clearMoveTarget();
  activeMode = modeName;
  state = 'playing';
  startOverlay.classList.add('hidden');
  startOverlay.classList.remove('visible');
  victoryOverlay.classList.add('hidden');
  victoryOverlay.classList.remove('visible');
  photoBar.classList.add('hidden');
  hud.classList.remove('hidden');

  if (modeName === 'flight') {
    parkourCourse.setVisible(false);
    runner.setVisible(false);
    if (resetProgress) {
      crystalsCollected = 0;
      beaconsLit = 0;
      comboCount = 0;
      comboTimer = 0;
      playTime = 0;
      pendingBeaconWin = false;
      flightPose = null;
      currentIslandId = null;
      ringTrialActive = false;
      btnRingTrial.classList.remove('trial-active');
      ringTrialLabel.textContent = '穿环赛';
      for (const b of world.beacons) b.reset();
      interactives.reset();
    }
    glider.reset();
    if (flightPose && !resetProgress) {
      const [x, y, z, yaw] = flightPose;
      glider.state.position.set(x, y, z);
      glider.root.position.copy(glider.state.position);
      glider.state.yaw = yaw;
      glider.state.velocity.set(-Math.sin(yaw) * 24, 0, -Math.cos(yaw) * 24);
    }
    glider.setVisible(true);
    camYawOffset = 0;
    camPitchOffset = 0.22;
    smoothCamPos.copy(glider.state.position).add(new THREE.Vector3(Math.sin(glider.state.yaw) * 16, 6.5, Math.cos(glider.state.yaw) * 16));
    smoothLookAt.copy(glider.state.position);
    showToast('自由飞行', flightPose ? '已回到上次航线' : '云栖圣坛 · 驾风启航', 1.7);
  } else if (modeName === 'parkour') {
    ringTrialActive = false;
    btnRingTrial.classList.remove('trial-active');
    ringTrialLabel.textContent = '穿环赛';
    interactives.setActiveTrialRing(-1);
    glider.setVisible(false);
    parkourCourse.exitEndless();
    endlessMode = false;
    parkourCourse.setVisible(true);
    runner.setVisible(true);
    if (practice<0 && (resetProgress || currentRun.complete)) {
      currentRun = { time: 0, falls: 0, checkpoint: 0, crystals: [], complete: false };
    }
    const run=practice<0?currentRun:{time:0,checkpoint:practice,crystals:[],falls:0};
    parkourTime = run.time;
    parkourWon = false;
    parkourCourse.reset(run.checkpoint);
    parkourCrystals = restoreItems(parkourCourse.crystals, run.crystals);
    const cp = parkourCourse.checkpoints[run.checkpoint];
    runner.fullReset(cp.pos.clone().add(new THREE.Vector3(0, 0.85, 0)));
    runner.state.checkpointIndex = run.checkpoint;
    runner.state.falls = run.falls;
    parkourCamYaw = 0;
    parkourCamPitch = 0.34;
    smoothCamPos.set(runner.state.position.x, runner.state.position.y + 5.5, runner.state.position.z + 11.5);
    smoothLookAt.set(runner.state.position.x, runner.state.position.y + 2, runner.state.position.z - 6);
    const diff = parkourCourse.getDifficulty(runner.state.checkpointIndex + 1, false);
    showToast(practice>=0?'单关练习':`云阶跑酷 · ${diff.tier.short}`, parkourCourse.stageNames[runner.state.checkpointIndex] || '一 · 云阶初登', 2.5);
  } else {
    // Island Stroll Mode ("浮岛漫步")
    ringTrialActive = false;
    btnRingTrial.classList.remove('trial-active');
    ringTrialLabel.textContent = '穿环赛';
    interactives.setActiveTrialRing(-1);
    parkourCourse.setVisible(false);
    if (resetProgress) {
      lotusesCollected = 0;
      interactives.resetLotuses();
    }
    const startIsl = resetProgress ? ISLAND_DEFS[0] : lastStrollIsland;
    glider.parkOnIsland(startIsl);
    runner.setVisible(true);
    teleportStrollToIsland(startIsl, false);
    showToast('浮岛漫步', startIsl.name + ' · 跳下后推方向滑翔，松开下落', 2.0);
  }

  applyModeHUD();
}

function showVictoryModal({ result, eyebrow, title, medal, isNewBest, timeStr, col2Label, col2Val, falls = null, continueLabel, switchLabel }) {
  lastResult = result;
  byId('restart-btn').textContent = lastResult === 'ring' ? '再赛一轮' : lastResult === 'parkour' ? '重开 1–48' : '重新开始';
  byId('restart-btn').classList.toggle('hidden-instant', lastResult === 'practice');
  releaseControls();
  state = 'victory';
  saveProgress();
  victoryEyebrow.textContent = eyebrow;
  victoryTitle.textContent = title;
  victoryMedal.textContent = medal;
  victoryBestTag.classList.toggle('hidden-instant', !isNewBest);
  victoryTimeEl.textContent = timeStr;
  victoryCol2Label.textContent = col2Label;
  victoryCrystalsEl.textContent = col2Val;
  if (falls !== null) {
    victoryExtraBox.classList.remove('hidden-instant');
    victoryFallsEl.textContent = `${falls} 次`;
  } else {
    victoryExtraBox.classList.add('hidden-instant');
  }
  continueBtn.textContent = continueLabel;
  switchOtherBtn.textContent = switchLabel;
  victoryOverlay.classList.remove('hidden');
  victoryOverlay.classList.add('visible');
}

function handleParkourEvent(type, payload) {
  if(practice>=0 && (type==='checkpoint'||type==='goal') && !parkourWon){
    parkourWon=true;
    sound.playBeaconLit();
    showVictoryModal({
      result:'practice',eyebrow:'单关练习完成',title:parkourCourse.stageNames[practice],
      medal:'✓',isNewBest:false,timeStr:formatTime(parkourTime,true),
      col2Label:'本关风晶',col2Val:String(parkourCrystals),falls:runner.state.falls,
      continueLabel:practice+1<parkourCourse.totalCheckpoints?'练习下一关':'再练一次',
      switchLabel:'回到正式挑战',
    });
    return;
  }
  if (type === 'checkpoint') {
    if (endlessMode && payload?.wave != null) {
      endlessWave = Math.max(endlessWave, payload.wave);
      parkourCourse.ensureEndlessAhead(endlessWave);
      const isRec = records.recordEndlessStage(endlessWave);
      endlessRun = { wave: endlessWave, time: parkourTime, falls: runner.state.falls, crystals: parkourCrystals };
      refreshRecordsUI();
      updateObjectiveHUD();
      const diff = parkourCourse.getDifficulty(endlessWave, true);
      showToast(
        isRec ? `新纪录 · 无尽第 ${endlessWave} 重` : `无尽第 ${endlessWave} 重`,
        `${payload.stageName} · 难度 ${diff.threatPct}%`,
        2.5
      );
      return;
    }
    const diff = parkourCourse.getDifficulty(payload.index + 1, false);
    const prevDiff = parkourCourse.getDifficulty(Math.max(1, payload.index), false);
    const tierUp = diff.tier.id !== prevDiff.tier.id;
    updateObjectiveHUD();
    showToast(
      tierUp ? `晋升${diff.tier.short} · 难度飙升` : `抵达新阶段 · ${diff.threatPct}%`,
      payload.stageName || `检查点 ${payload.index + 1}`,
      2.4
    );
  } else if (type === 'crystal') {
    parkourCrystals += 1;
    interactives.spawnBurst(payload.pos, '#7ff4ff', 18, 12);
    sound.playCrystal(parkourCrystals);
    updateObjectiveHUD();
  } else if (type === 'dash') {
    interactives.spawnBurst(payload, '#ffb8cc', 14, 9);
  } else if (type === 'bounce') {
    interactives.spawnBurst(payload.group.position, '#7ff6ff', 16, 14);
  } else if (type === 'fall') {
    clearMoveTarget();
    if (activeMode === 'parkour') {
      showToast('云海托回', endlessMode ? `已复位至无尽第 ${endlessWave} 重` : `已复位至检查点 ${runner.state.checkpointIndex + 1}`, 1.3);
    } else {
      showToast('花风托回', '已返回最近的落脚点', 1.3);
    }
  } else if (type === 'arrived') {
    if(trail?.points.length) setMoveTarget(trail.points.shift(),trail.at.name);
    else {
      if(trail) showToast('徒步抵达',trail.at.name,1.7);
      clearMoveTarget();
    }
  } else if (type === 'goal' && !parkourWon) {
    clearMoveTarget();
    parkourWon = true;
    sound.playBeaconLit();
    interactives.spawnBurst(parkourCourse.goalPos, '#ffe49e', 60, 26);
    const isNewBest = records.recordParkourWin(parkourTime, parkourCrystals);
    const medal = records.gradeParkour(parkourTime, runner.state.falls);
    tryUnlockAchievement('parkour_clear');
    refreshRecordsUI();
    showVictoryModal({
      result: 'parkour', eyebrow: '天穹试炼 48 关通关',
      title: '成功登顶万穹祭坛！',
      medal,
      isNewBest,
      timeStr: formatTime(parkourTime, true),
      col2Label: '风晶收集',
      col2Val: `${parkourCrystals} / ${parkourCourse.totalCrystals}`,
      falls: runner.state.falls,
      continueLabel: '继续无尽攀登',
      switchLabel: '漫步浮空仙岛',
    });
  }
}

// Interactive Radar Minimap click (Fast-travel in Stroll mode / Waypoint in Flight mode!)
minimapWrap.addEventListener('click', (e) => {
  if (state !== 'playing' || activeMode === 'parkour') return;
  const rect = minimapCanvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * 136 - 68;
  const cy = ((e.clientY - rect.top) / rect.height) * 136 - 68;
  const scale = 54 / 210; // world radius ~210 mapped to 54px

  let picked = null;
  let bestD = 16;
  for (const isl of ISLAND_DEFS) {
    const ix = isl.x * scale;
    const iy = isl.z * scale;
    const d = Math.hypot(cx - ix, cy - iy);
    if (d < bestD) {
      bestD = d;
      picked = isl;
    }
  }
  if (picked && !ringTrialActive) setIslandTarget(picked);
});

function drawRadarMinimap() {
  const ctx = minimapCtx;
  const W = 136;
  const C = 68;
  ctx.clearRect(0, 0, W, W);

  // Subtle concentric radar rings
  ctx.strokeStyle = 'rgba(200, 232, 255, 0.14)';
  ctx.lineWidth = 1;
  [22, 42, 60].forEach((r) => {
    ctx.beginPath();
    ctx.arc(C, C, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  if (activeMode === 'parkour') {
    // Follow the current section so all 48 stages and endless stay legible.
    const mapX=wx=>C+wx*1.35;
    const minZ = endlessMode ? runner.state.position.z - 200 : parkourCourse.goalPos.z + 155;
    const center=THREE.MathUtils.clamp(runner.state.position.z,minZ,48-155);
    const mapZ=wz=>C+(wz-center)*.34;
    ctx.save();
    ctx.beginPath();
    ctx.arc(C,C,60,0,Math.PI*2);
    ctx.clip();
    ctx.strokeStyle=endlessMode?'rgba(220,150,255,.52)':'rgba(255,224,150,.45)';
    ctx.lineWidth=2;
    ctx.beginPath();
    for(const {pos} of parkourCourse.checkpoints) ctx.lineTo(mapX(pos.x),mapZ(pos.z));
    if(!endlessMode) ctx.lineTo(mapX(parkourCourse.goalPos.x),mapZ(parkourCourse.goalPos.z));
    ctx.stroke();
    for(const p of parkourCourse.platforms){
      if(Math.abs(p.z-center)>180 || p.type==='checkpoint') continue;
      ctx.fillStyle=p.type==='blink'?'#b892ff':p.type==='bounce'?'#78fff4':(p.crumbleOnStep||p.type==='crumble')?'#ff9c78':'#c1dbe6';
      ctx.fillRect(mapX(p.x)-1.1,mapZ(p.z)-1,2.2,2);
    }
    for(const cp of parkourCourse.checkpoints){
      ctx.fillStyle=cp.activated?(endlessMode?'#e29bff':'#ffd275'):'#78b8d6';
      ctx.beginPath();
      ctx.arc(mapX(cp.pos.x),mapZ(cp.pos.z),3.6,0,Math.PI*2);
      ctx.fill();
    }
    if(!endlessMode){
      ctx.fillStyle='#ff9478';
      ctx.beginPath();
      ctx.arc(mapX(parkourCourse.goalPos.x),mapZ(parkourCourse.goalPos.z),4.8,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();

    const rx = mapX(runner.state.position.x);
    const ry = mapZ(runner.state.position.z);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rx, ry, 3.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Archipelago World Radar (Flight & Stroll)
  const scale = 54 / 210;
  if(activeMode==='stroll'){
    for(const path of world.bridgeSegs){
      const selected=trail?.edges.includes(path);
      ctx.strokeStyle=selected?'#ffd46a':'#aadad096';
      ctx.lineWidth=selected?2.5:1.1;
      ctx.beginPath();
      ctx.moveTo(C+path.from.x*scale,C+path.from.z*scale);
      ctx.lineTo(C+path.to.x*scale,C+path.to.z*scale);
      ctx.stroke();
    }
    ctx.fillStyle='#e7fbff';
    for(const s of world.islandColliders.slice(ISLAND_DEFS.length)){
      ctx.beginPath();
      ctx.arc(C+s.x*scale,C+s.z*scale,1.65,0,Math.PI*2);
      ctx.fill();
    }
  }
  for (let i = 0; i < ISLAND_DEFS.length; i++) {
    const isl = ISLAND_DEFS[i];
    const b = world.beacons[i];
    const ix = C + isl.x * scale;
    const iy = C + isl.z * scale;
    const ir = Math.max(4.5, isl.radius * scale * 1.35);

    ctx.fillStyle = b && b.lit ? 'rgba(130, 215, 138, 0.55)' : 'rgba(92, 148, 128, 0.42)';
    ctx.strokeStyle = b && b.lit ? '#ffd275' : 'rgba(165, 224, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Beacon core dot
    ctx.fillStyle = b && b.lit ? '#ffd670' : '#80e8ff';
    ctx.beginPath();
    ctx.arc(ix, iy, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Show uncollected Moon-Lotuses in Stroll mode, or active Trial Ring in Flight mode
  if (activeMode === 'stroll') {
    ctx.fillStyle = '#ffaec8';
    for (const l of interactives.lotuses) {
      if (l.collected) continue;
      ctx.beginPath();
      ctx.arc(C + l.pos.x * scale, C + l.pos.z * scale, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ringTrialActive && ringTrialIndex < interactives.windRings.length) {
    const tr = interactives.windRings[ringTrialIndex];
    ctx.strokeStyle = '#ffdf5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(C + tr.pos.x * scale, C + tr.pos.z * scale, 4.8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Player position & heading cone
  const pPos = activeMode === 'flight' ? glider.state.position : runner.state.position;
  const pYaw = activeMode === 'flight' ? glider.state.yaw : runner.state.yaw;
  const px = Math.max(8, Math.min(W - 8, C + pPos.x * scale));
  const py = Math.max(8, Math.min(W - 8, C + pPos.z * scale));

  ctx.save();
  ctx.translate(px, py);
  // Forward (-Z) at yaw=0 is UP (-Y on canvas), turning left (+yaw) rotates counter-clockwise (-yaw in canvas!)
  ctx.rotate(-pYaw);
  ctx.fillStyle = 'rgba(255, 244, 210, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 14, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3.6, 4);
  ctx.lineTo(-3.6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Button Bindings
function saveProgress() {
  if (state === 'title') return true;
  if (activeMode === 'parkour' && practice < 0) {
    if (endlessMode) {
      endlessRun = {
        wave: endlessWave, time: parkourTime, falls: runner.state.falls, crystals: parkourCrystals,
      };
    } else {
      currentRun = {
        time: parkourTime, checkpoint: runner.state.checkpointIndex, falls: runner.state.falls,
        crystals: collected(parkourCourse.crystals), complete: parkourWon,
      };
    }
  } else if (activeMode === 'flight') {
    flightPose = [...glider.state.position.toArray(), glider.state.yaw];
  }
  saveTimer = 0;
  dirty = false;
  return saveJourney({
    mode: activeMode, flight: flightPose, island: lastStrollIsland.id,
    time: playTime, pendingBeacons: pendingBeaconWin,
    crystals: collected(interactives.crystals), lotuses: collected(interactives.lotuses),
    beacons: world.beacons.flatMap((b, i) => b.lit ? [i] : []), run: currentRun, endless: endlessRun,
    preferences: {
      quality: graphics.quality, bloom: graphics.bloom, muted: sound.isMuted(),
      weather: sky.getWeatherIndex(), sky: sky.getPresetIndex(),
    },
  });
}

function setIslandTarget(isl) {
  if (activeMode === 'stroll') {
    teleportStrollToIsland(isl);
  } else if (activeMode === 'flight') {
    const beacon = world.beacons.find(b => b.id === isl.id);
    const destination = beacon.worldPos.clone();
    destination.y += 7;
    setMoveTarget(destination, isl.name);
    showToast('已锁定航点', '自动飞往「' + isl.name + '」', 1.8);
  }
}

function walkTo(island){
  clearMoveTarget();
  trail=walkingRoute(world.bridgeSegs,runner.state.position,island);
  if(!trail){showToast('请先落地','站稳后再选择岛屿');return;}
  setMoveTarget(trail.points.shift(),island.name);
  showToast('沿云梯步行',island.name+' · 移动摇杆可接管',1.8);
}

const travelButton=byId('travel-method');
travelButton.onclick=()=>{useStairs=!useStairs;drawAtlas();};

const chapters=byId('chapters');
const chBtns=[byId('ch-1'),byId('ch-2'),byId('ch-3'),byId('ch-4')];
const endlessBtn=byId('endless-btn'),formalRun=byId('formal-run');
chBtns.forEach((btn,idx)=>{ btn.onclick=()=>drawAtlas(idx*12); });
endlessBtn.onclick=()=>enterEndlessRun(endlessRun?.wave||1, !endlessRun);
formalRun.onclick=()=>enterMode('parkour');

function drawAtlas(start=Math.floor(runner.state.checkpointIndex/12)*12) {
  const safeStart=Math.max(0,Math.min(36,Math.floor(start/12)*12));
  const training=activeMode==='parkour';
  chapters.hidden=!training;
  travelButton.hidden=activeMode!=='stroll';
  travelButton.textContent=useStairs?'改为传送':'改为步行';
  byId('island-list').classList.toggle('training',training);
  byId('atlas-intro').hidden=training;
  if(training){
    document.querySelector('.page-body').scrollTop=0;
    formalRun.hidden=practice<0 && !endlessMode;
    endlessBtn.textContent=endlessRun?.wave>1?`无尽天阶 (第${endlessRun.wave}重)`:'无尽天阶';
    endlessBtn.setAttribute('aria-pressed',String(endlessMode));
    chBtns.forEach((btn,idx)=>btn.setAttribute('aria-pressed',String(!endlessMode && safeStart===idx*12)));
    const buttons=parkourCourse.stageNames.slice(safeStart,safeStart+12).map((name,n)=>{
      const i=safeStart+n;
      const diff=parkourCourse.getDifficulty(i+1,false);
      const btn=document.createElement('button');
      btn.textContent=name;
      btn.style.setProperty('--tier-color',diff.tier.color);
      btn.title=`${diff.tier.name} · 难度 ${diff.threatPct}%`;
      btn.classList.toggle('current',!endlessMode && i===runner.state.checkpointIndex);
      btn.onclick=()=>enterMode('parkour',false,i);
      return btn;
    });
    byId('island-list').replaceChildren(...buttons);
    return;
  }
  const browsing = activeMode === 'parkour' || ringTrialActive;
  byId('atlas-intro').textContent = browsing ? '挑战进行中，仅查看探索进度' :
    activeMode === 'flight' ? '选择岛屿自动导航，移动摇杆可随时接管' : useStairs?'步行 · 选择目的地，沿云梯自动行走':'传送 · 选择目的地，立即到达';
  const destinations=activeMode==='stroll'?world.islandColliders:ISLAND_DEFS;
  byId('island-list').replaceChildren(...destinations.map((island,i)=>{
    const main=i<ISLAND_DEFS.length;
    const lit=world.beacons[i]?.lit;
    const flowers = interactives.lotuses.filter(l => l.islandId === island.id);
    const btn = document.createElement('button');
    btn.disabled = browsing;
    btn.classList.toggle('lit', lit);
    const name = document.createElement('b');
    name.textContent = (main ? lit ? '✦ ' : '◇ ' : '') + island.name;
    const details = document.createElement('span');
    details.textContent = !main ? '小岛 · 云梯 '+world.bridgeSegs.filter(e=>e.from===island||e.to===island).length+' 段' : (lit ? '已点亮' : '未点亮') + ' · 灵莲 ' + collected(flowers).length + '/' + flowers.length;
    btn.append(name, details);
    btn.onclick = () => { resumeGame(); if(activeMode==='stroll' && useStairs) walkTo(island); else setIslandTarget(island); };
    return btn;
  }));
}

function showPage(id) {
  confirmingRestart = false;
  byId('new-run').textContent = practice>=0?'重练本关':endlessMode?'从无尽第1重重开':'重开当前模式';
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('selected', b.dataset.page === id));
  document.querySelectorAll('.page').forEach(p => p.hidden = p.id !== id);
  document.querySelector('.page-body').scrollTop = 0;
  if (id === 'atlas') drawAtlas();
  if (id === 'guide') {
    byId('touch-guide').textContent = {
      flight: '左侧滑动控制方向与速度，右侧拖动看四周。按住加速消耗风能，翻滚可吸引风晶。靠近信标时点亮，低空时可降落。',
      parkour: '左侧摇杆移动，右侧拖动转向。连续起跳可二段跳，按住流霞闪可连续冲刺。在金色灵珠旁点牵星引即可飞跃。',
      stroll: '左侧摇杆移动，右侧拖动转向。从高处跳下后保持方向可滑翔，到目标岛上方松开方向下落。按住流霞闪可连续跨岛，点图鉴沿云梯步行或传送，点御风起飞返回云海。',
    }[activeMode];
  }
}

function pauseGame(page = 'settings') {
  if (state !== 'playing') return;
  state = 'paused';
  releaseControls();
  sound.suspend();
  const ok = saveProgress();
  byId('save-tip').textContent = !ok ? '此设备暂时无法保存，请勿关闭游戏。' :
    endlessMode ? `无尽天阶已保存至第 ${endlessWave} 重，难度随重数持续攀升。` :
    practice>=0?'单关练习不计入纪录，点选关可返回正式挑战。':
    ringTrialActive ? '探索进度已保存。离开本局将结束穿环赛。' :
    activeMode === 'parkour' ? '已保存至检查点 ' + (currentRun.checkpoint + 1) + '，用时和失误次数会保留。' :
    '已自动保存进度。重开只会重置当前模式，保留成就和最佳纪录。';
  byId('pause-title').textContent = {flight:'自由飞行', parkour:'云阶跑酷', stroll:'浮岛漫步'}[activeMode] + ' · 暂停';
  hud.classList.add('hidden');
  pausePanel.classList.remove('hidden-instant');
  showPage(page);
}

function resumeGame() {
  if (state !== 'paused') return;
  saveProgress();
  lastFrame = 0;
  state = 'playing';
  sound.ensureStarted();
  hud.classList.remove('hidden');
  pausePanel.classList.add('hidden-instant');
}

function background() {
  if (state === 'playing') pauseGame();
  else if (state === 'photo') saveProgress();
  releaseControls();
  lastFrame = 0;
  sound.suspend();
}
window.skyBackground = background;
window.skyBack = () => {
  if (state === 'photo') togglePhotoMode();
  else if (state === 'playing') pauseGame();
  else if (state === 'paused') resumeGame();
  else if (state === 'victory') continueBtn.click();
  else return false;
  return true;
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) background();
  else if (state === 'photo') sound.ensureStarted();
});
window.addEventListener('pagehide', background);
window.addEventListener('blur', () => { if (state === 'playing') pauseGame(); else releaseControls(); });
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  background();
  window.showGameError('图形渲染已中断。请重新载入，或在设置里选择流畅画质。');
});
canvas.addEventListener('webglcontextrestored', () => location.reload());
byId('pause-btn').onclick = () => pauseGame();
byId('resume-btn').onclick = resumeGame;
atlasBtn.onclick = () => pauseGame('atlas');
byId('home-btn').onclick = () => {
  saveProgress();
  practice=-1;
  state = 'title';
  ringTrialActive = false;
  interactives.setActiveTrialRing(-1);
  btnRingTrial.classList.remove('trial-active');
  ringTrialLabel.textContent = '穿环赛';
  clearMoveTarget();
  speedVignette.style.opacity = '0';
  pausePanel.classList.add('hidden-instant');
  startOverlay.classList.remove('hidden');
  startOverlay.classList.add('visible');
  refreshRecordsUI();
  selectTitleMode(activeMode);
};
byId('new-run').onclick = () => {
  if(practice>=0){ enterMode('parkour',false,practice);return; }
  if (!confirmingRestart) {
    confirmingRestart = true;
    byId('new-run').textContent = '确认重开';
    return;
  }
  if (endlessMode) enterEndlessRun(1, true);
  else enterMode(activeMode, true);
};
byId('tabs').querySelectorAll('button').forEach(b => b.onclick = () => showPage(b.dataset.page));
qualityBtn.onclick = () => { graphics.cycle(); syncQuality(); saveProgress(); };
byId('settings').addEventListener('click', () => {
  if (state === 'paused') { sound.suspend(); saveProgress(); }
});

modeFlightBtn.addEventListener('click', () => selectTitleMode('flight'));
modeParkourBtn.addEventListener('click', () => selectTitleMode('parkour'));
modeStrollBtn.addEventListener('click', () => selectTitleMode('stroll'));
startBtn.addEventListener('click', () => enterMode(activeMode));

pillModeFlight.addEventListener('click', () => { if (activeMode !== 'flight') enterMode('flight', false); });
pillModeParkour.addEventListener('click', () => { if (activeMode !== 'parkour') enterMode('parkour', false); });
pillModeStroll.addEventListener('click', () => { if (activeMode !== 'stroll') enterMode('stroll', false); });

btnRingTrial.addEventListener('click', () => { resumeGame(); toggleRingTrial(); });
btnClickMove.addEventListener('click', toggleClickToMove);
document.getElementById('btn-time').addEventListener('click', cycleTimePreset);
document.getElementById('btn-weather').addEventListener('click', cycleWeatherPreset);
btnBloom.addEventListener('click', toggleBloom);
byId('btn-photo').addEventListener('click', () => { resumeGame(); togglePhotoMode(); });
btnCam.addEventListener('click', toggleCamMode);
document.getElementById('btn-mute').addEventListener('click', toggleMute);


document.getElementById('photo-time-btn').addEventListener('click', cycleTimePreset);
document.getElementById('photo-weather-btn').addEventListener('click', cycleWeatherPreset);
document.getElementById('photo-snap-btn').addEventListener('click', downloadPhotoScreenshot);
document.getElementById('photo-exit-btn').addEventListener('click', togglePhotoMode);

btnLandIsland.addEventListener('click', triggerLandOrTakeoff);
btnBoardGlider.addEventListener('click', triggerLandOrTakeoff);
document.getElementById('btn-roll').addEventListener('click', triggerActionX);
bindHoldButton('btn-dash','dash',triggerActionX);
btnGrapple.addEventListener('click', () => { runner.state.queuedGrapple = true; });

continueBtn.addEventListener('click', () => {
  if(lastResult==='practice'){
    enterMode('parkour',false,Math.min(practice+1,parkourCourse.totalCheckpoints-1));
    return;
  }
  if (activeMode === 'parkour') {
    enterEndlessRun(1, true);
  } else {
    releaseControls();
    lastFrame = 0;
    victoryOverlay.classList.add('hidden');
    victoryOverlay.classList.remove('visible');
    state = 'playing';
    if (pendingBeaconWin) finishBeacons();
    else showToast('自由翱翔', '尽情探索云海与群岛', 2.4);
  }
});

switchOtherBtn.addEventListener('click', () => {
  if(lastResult==='practice'){enterMode('parkour');return;}
  if (activeMode === 'parkour') enterMode('stroll', false);
  else enterMode('parkour', false);
});

document.getElementById('restart-btn').addEventListener('click', () => {
  if (lastResult === 'ring') {
    victoryOverlay.classList.add('hidden');
    victoryOverlay.classList.remove('visible');
    state = 'playing';
    glider.reset();
    smoothCamPos.set(0, 32.5, 68);
    smoothLookAt.copy(glider.state.position);
    camYawOffset = 0;
    camPitchOffset = 0.22;
    clearMoveTarget();
    lastFrame = 0;
    toggleRingTrial();
  } else enterMode(activeMode, true);
});

// Holdable on-screen controls
function bindHoldButton(id, field, onPressExtra) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const press = (e) => {
    e.preventDefault();
    if (state !== 'playing' || heldButtons.has(btn)) return;
    heldButtons.set(btn, e.pointerId);
    btn.setPointerCapture(e.pointerId);
    if (activeMode === 'flight' && field !== 'interact') clearMoveTarget();
    input[field] = true;
    btn.classList.add('active');
    if (onPressExtra) onPressExtra();
  };
  const release = e => {
    if (!heldButtons.has(btn) || (e.pointerId != null && e.pointerId !== heldButtons.get(btn))) return;
    heldButtons.delete(btn);
    input[field] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('lostpointercapture', release);
  btn.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
}
bindHoldButton('btn-climb', 'climb');
bindHoldButton('btn-boost', 'boost');
bindHoldButton('btn-ignite', 'interact', () => { queuedIgnite = true; });
bindHoldButton('btn-descend', 'descend');
bindHoldButton('btn-jump', 'climb', () => {
  if (activeMode !== 'flight') runner.state.queuedJump = true;
});

btnRespawn.addEventListener('click', () => {
  if (activeMode === 'parkour' && state === 'playing') {
    clearMoveTarget();
    runner.resetToCheckpoint();
    sound.playRespawn();
    showToast('已复位', endlessMode ? `回到无尽第 ${endlessWave} 重` : `回到检查点 ${runner.state.checkpointIndex + 1}`, 1.4);
  }
});
const btnClimbEl = document.getElementById('btn-climb');
const btnDescendEl = document.getElementById('btn-descend');
const btnJumpEl = document.getElementById('btn-jump');
const btnDashEl = document.getElementById('btn-dash');



// Scratch vectors
const desiredCamPos = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
const smoothCamPos = new THREE.Vector3(0, 32, 68);
const smoothLookAt = new THREE.Vector3(0, 14, 0);
const tmpVec = new THREE.Vector3();
let lastFrame = 0, queuedIgnite = false, courseTime = 0;
let elapsed = 0;

function finishBeacons() {
  pendingBeaconWin = false;
  const isNewBest = records.recordFlightWin(playTime, crystalsCollected);
  const medal = records.gradeFlight(playTime, crystalsCollected);
  refreshRecordsUI();
  interactives.spawnBurst(new THREE.Vector3(0, 42, 0), '#ffe49e', 60, 32);
  showVictoryModal({
    result: 'beacons', eyebrow: '群岛重辉',
    title: '七座风之信标已全部点亮', medal, isNewBest,
    timeStr: formatTime(playTime),
    col2Label: '风晶收集',
    col2Val: crystalsCollected + ' / ' + interactives.totalCrystals,
    continueLabel: '自由翱翔', switchLabel: '体验云阶跑酷',
  });
}

function checkFlightInteractions(dt) {
  const p = glider.state.position;
  const magnetPull = glider.state.magnetTimer > 0;

  for (const c of interactives.crystals) {
    if (c.collected) continue;
    const dSq = p.distanceToSquared(c.group.position);
    if (magnetPull && dSq < 16 * 16) {
      c.group.position.lerp(p, Math.min(1, dt * 11));
    }
    if (p.distanceToSquared(c.group.position) < 5.8 * 5.8) {
      c.collected = true;
      c.group.visible = false;
      crystalsCollected += 1;
      comboCount = comboTimer > 0 ? comboCount + 1 : 1;
      comboTimer = 4.2;
      glider.state.energy = Math.min(glider.state.maxEnergy, glider.state.energy + 22);
      interactives.spawnBurst(c.group.position, '#7ff4ff', 22, 16);
      sound.playCrystal(comboCount);
      updateObjectiveHUD();
      if (comboCount >= 2) {
        comboBadge.textContent = `×${comboCount} 连击`;
        comboBadge.classList.remove('hidden');
      }
    }
  }

  if (comboTimer > 0) {
    comboTimer = Math.max(0, comboTimer - dt);
    if (comboTimer === 0) {
      comboCount = 0;
      comboBadge.classList.add('hidden');
    }
  }

  // Wind Rings + 8-Ring Aerial Time Trial!
  for (let i = 0; i < interactives.windRings.length; i++) {
    const r = interactives.windRings[i];
    if (r.cooldown > 0 && !(ringTrialActive && i === ringTrialIndex)) continue;
    if (p.distanceTo(r.pos) < r.radius + 1.5) {
      r.cooldown = 2.4;
      glider.triggerRingSurge();
      interactives.spawnBurst(r.pos, ringTrialActive && i === ringTrialIndex ? '#ffe47a' : '#b6f6ff', 28, 22);
      sound.playRingBoost();

      if (ringTrialActive && i === ringTrialIndex) {
        ringTrialIndex += 1;
        if (ringTrialIndex >= interactives.windRings.length) {
          // Completed all 8 rings!
          const finishTime = ringTrialTime;
          ringTrialActive = false;
          btnRingTrial.classList.remove('trial-active');
          ringTrialLabel.textContent = '穿环赛';
          interactives.setActiveTrialRing(-1);
          pillTimer.classList.add('hidden-instant');
          const isNewBest = records.recordRingTrial(finishTime);
          const medal = records.gradeRingTrial(finishTime);
          tryUnlockAchievement('ring_trial');
          refreshRecordsUI();
          sound.playBeaconLit();
          showVictoryModal({
            result: 'ring', eyebrow: '疾风穿环赛完成',
            title: '八座天风铜环全部穿越！',
            medal,
            isNewBest,
            timeStr: formatTime(finishTime, true),
            col2Label: '完成穿环',
            col2Val: `${interactives.windRings.length} / ${interactives.windRings.length}`,
            falls: null,
            continueLabel: '继续飞行',
            switchLabel: '体验云阶跑酷',
          });
          return;
        } else {
          interactives.setActiveTrialRing(ringTrialIndex);
          labelTimer.textContent = `穿环 ${ringTrialIndex}/${interactives.windRings.length}`;
          showToast('穿环成功', `下一环 ${ringTrialIndex + 1} / ${interactives.windRings.length}`, 1.2);
        }
      } else if (!ringTrialActive) {
        showToast('疾风加速', '风环共鸣', 1.3);
      }
    }
  }

  // Beacons
  let promptText = '';
  let nearestUnlit = null;
  let nearestDist = Infinity;

  for (const b of world.beacons) {
    const d = p.distanceTo(b.worldPos);
    if (!b.lit) {
      if (d < nearestDist) {
        nearestDist = d;
        nearestUnlit = b;
      }
      if (d < 12.5 || ((input.interact || queuedIgnite) && d < 22)) {
        if (b.ignite()) {
          beaconsLit += 1;
          glider.state.energy = glider.state.maxEnergy;
          interactives.spawnBurst(b.worldPos, '#ffd67a', 42, 24);
          sound.playBeaconLit();
          updateObjectiveHUD();
          tryUnlockAchievement('first_beacon');
          showToast(`信标点亮 (${beaconsLit}/${world.beacons.length})`, b.name, 2.8);

          if (beaconsLit === world.beacons.length) {
            tryUnlockAchievement('all_beacons');
            if (ringTrialActive) pendingBeaconWin = true;
            else { finishBeacons(); return; }
          }
        }
      } else if (d < 22) {
        promptText = touch ? `可点亮「${b.name}」信标` : `飞近或按 E 点亮「${b.name}」信标`;
      }
    }
  }

  queuedIgnite = false;
  ignite.classList.toggle('hidden-instant', !promptText);
  // Check if flying low enough over a main island to land & walk!
  landableIsland = glider.getLandableIsland(ISLAND_DEFS);
  btnLandIsland.classList.toggle('hidden-instant', !landableIsland);
  if (landableIsland && !promptText) {
    promptText = touch ? `可降落 · ${landableIsland.name}` : `按 L 降落「${landableIsland.name}」化身仙子漫步`;
  }

  let insideIsland = null;
  for (const isl of ISLAND_DEFS) {
    const horiz = Math.hypot(p.x - isl.x, p.z - isl.z);
    if (horiz < isl.radius * 1.15 && Math.abs(p.y - isl.y) < 34) {
      insideIsland = isl;
      break;
    }
  }
  if (insideIsland && insideIsland.id !== currentIslandId) {
    currentIslandId = insideIsland.id;
    showToast('抵达浮岛', insideIsland.name, 2.1);
  } else if (!insideIsland && currentIslandId) {
    const prev = ISLAND_DEFS.find((x) => x.id === currentIslandId);
    if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) > prev.radius * 1.65) {
      currentIslandId = null;
    }
  }

  if (glider.state.inThermal) {
    statusBanner.textContent = '热气流上升中 · 正在补充风能';
    statusBanner.classList.remove('hidden');
  } else if (promptText) {
    statusBanner.textContent = promptText;
    statusBanner.classList.remove('hidden');
  } else {
    statusBanner.classList.add('hidden');
  }

  // Compass points to active Time-Trial Ring OR nearest unlit beacon
  if (ringTrialActive && ringTrialIndex < interactives.windRings.length) {
    const tr = interactives.windRings[ringTrialIndex];
    tmpVec.subVectors(tr.pos, p);
    const targetYaw = Math.atan2(-tmpVec.x, -tmpVec.z);
    let rel = targetYaw - glider.state.yaw;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    compassArrow.style.transform = `rotate(${(-rel * 180) / Math.PI}deg)`;
    compassTarget.textContent = `竞速风环 ${ringTrialIndex + 1}/${interactives.windRings.length}`;
    compassDist.textContent = `${Math.round(p.distanceTo(tr.pos))} m`;
  } else if (moveTarget) {
    tmpVec.subVectors(moveTarget, p);
    const targetYaw = Math.atan2(-tmpVec.x, -tmpVec.z);
    compassArrow.style.transform = 'rotate(' + ((glider.state.yaw - targetYaw) * 180 / Math.PI) + 'deg)';
    compassTarget.textContent = destinationName || '自定航点';
    compassDist.textContent = Math.round(tmpVec.length()) + ' m';
  } else if (nearestUnlit) {
    tmpVec.subVectors(nearestUnlit.worldPos, p);
    const targetYaw = Math.atan2(-tmpVec.x, -tmpVec.z);
    let rel = targetYaw - glider.state.yaw;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    compassArrow.style.transform = `rotate(${(-rel * 180) / Math.PI}deg)`;
    compassTarget.textContent = nearestUnlit.name;
    compassDist.textContent = `${Math.round(nearestDist)} m`;
  } else {
    compassArrow.style.transform = 'rotate(0deg)';
    compassTarget.textContent = '所有信标已点亮';
    compassDist.textContent = '可降落漫步或穿环竞速';
  }

  let maxWf = 0;
  for (const wf of world.waterfalls) {
    const d = p.distanceTo(wf.worldPos);
    if (d < 85) maxWf = Math.max(maxWf, 1 - d / 85);
  }
  sound.updateFlight(glider.state.speed, glider.state.inThermal, maxWf);
}

function checkStrollInteractions() {
  const p = runner.state.position;

  // Collect Moon-Lotus Spirit Flowers ("月华灵莲")
  let nearestLotus = null;
  let nearestLotusDist = Infinity;
  for (const l of interactives.lotuses) {
    if (l.collected) continue;
    const d = p.distanceTo(l.pos);
    if (d < nearestLotusDist) {
      nearestLotusDist = d;
      nearestLotus = l;
    }
    if (d < 2.3) {
      l.collected = true;
      l.group.visible = false;
      lotusesCollected += 1;
      records.recordLotuses(lotusesCollected);
      interactives.spawnBurst(l.pos, '#ffc4d8', 24, 13);
      sound.playLotus();
      updateObjectiveHUD();
      showToast(`采得月华灵莲 (${lotusesCollected}/${interactives.totalLotuses})`, l.islandName, 2.2);
      if (lotusesCollected >= 5) tryUnlockAchievement('lotus_seeker');
      refreshRecordsUI();
    }
  }

  // Also allow lighting island beacons on foot!
  for (const b of world.beacons) {
    if (!b.lit && p.distanceTo(b.worldPos) < 6.8) {
      if (b.ignite()) {
        beaconsLit += 1;
        interactives.spawnBurst(b.worldPos, '#ffd67a', 36, 20);
        sound.playBeaconLit();
        updateObjectiveHUD();
        tryUnlockAchievement('first_beacon');
        if (beaconsLit === world.beacons.length) tryUnlockAchievement('all_beacons');
        showToast(`信标点亮 (${beaconsLit}/${world.beacons.length})`, b.name, 2.6);
      }
    }
  }

  // Detect current island name for HUD
  let curName = runner.state.grounded ? '浮空云梯' : runner.state.gliding ? '滑翔中' : '空中';
  for (const isl of world.islandColliders) {
    if (Math.hypot(p.x - isl.x, p.z - isl.z) < isl.radius * .94 && Math.abs(p.y-isl.y)<12) {
      curName = isl.name;
      if(runner.state.grounded) lastStrollIsland = isl;
      break;
    }
  }
  hudSpd.textContent = curName;

  // Prompt near parked glider
  if(runner.state.gliding){
    const below=runner.state.landingIsland;
    statusBanner.textContent=below ? '下方 · '+below.name+'　松开方向落地' :
      (touch?'滑翔中 · 摇杆转向，松开下落':'滑翔中 · 方向键转向，松开下落');
    statusBanner.classList.remove('hidden');
  } else if (glider.state.parked && p.distanceTo(glider.state.position) < 6.5) {
    statusBanner.textContent = touch ? '轻点御风起飞，重返云海' : '按 L 登上滑翔艇，御风飞向云海';
    statusBanner.classList.remove('hidden');
  } else {
    statusBanner.classList.add('hidden');
  }

  // Compass points to nearest uncollected Moon-Lotus
  if(trail && moveTarget){
    tmpVec.subVectors(moveTarget,p);
    const targetYaw=Math.atan2(-tmpVec.x,-tmpVec.z);
    compassArrow.style.transform='rotate('+(parkourCamYaw-targetYaw)*180/Math.PI+'deg)';
    compassTarget.textContent='步行 · '+trail.at.name;
    let remaining=tmpVec.length(),last=moveTarget;
    for(const pt of trail.points){remaining+=pt.distanceTo(last);last=pt;}
    compassDist.textContent=Math.round(remaining)+' m';
  } else if (nearestLotus) {
    tmpVec.subVectors(nearestLotus.pos, p);
    const targetYaw = Math.atan2(-tmpVec.x, -tmpVec.z);
    let rel = targetYaw - parkourCamYaw;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    compassArrow.style.transform = `rotate(${(-rel * 180) / Math.PI}deg)`;
    compassTarget.textContent = `灵莲 · ${nearestLotus.islandName}`;
    compassDist.textContent = `${Math.round(nearestLotusDist)} m`;
  } else {
    compassArrow.style.transform = 'rotate(0deg)';
    compassTarget.textContent = '十四朵月华灵莲已集齐';
    compassDist.textContent = '圆满寻芳';
  }

  let maxWf = 0;
  for (const wf of world.waterfalls) {
    const d = p.distanceTo(wf.worldPos);
    if (d < 85) maxWf = Math.max(maxWf, 1 - d / 85);
  }
  sound.updateFlight(12, false, maxWf);
}

function updateParkourCompass() {
  const p = runner.state.position;
  const target = parkourCourse.checkpoints.find((cp) => !cp.activated);
  const label = target ? target.stageName : (endlessMode ? `无尽第 ${endlessWave + 1} 重` : '万穹祭坛终点');
  const tPos = target ? target.pos : parkourCourse.goalPos;

  tmpVec.subVectors(tPos, p);
  const targetYaw = Math.atan2(-tmpVec.x, -tmpVec.z);
  let rel = targetYaw - parkourCamYaw;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  compassArrow.style.transform = `rotate(${(-rel * 180) / Math.PI}deg)`;
  compassTarget.textContent = label;
  compassDist.textContent = `${Math.round(p.distanceTo(tPos))} m`;

  // Grapple Orb prompt & button visibility
  const nearOrb = Boolean(runner.state.nearGrappleOrb);
  btnGrapple.classList.toggle('hidden-instant', !nearOrb);
  if (nearOrb) {
    statusBanner.textContent = touch ? '轻点牵星引飞跃断崖' : '按 E 施展「牵星引」飞跃断崖';
    statusBanner.classList.remove('hidden');
  } else if (runner.state.onBoostStrip) {
    statusBanner.textContent = '疾风流带加速中';
    statusBanner.classList.remove('hidden');
  } else {
    statusBanner.classList.add('hidden');
  }
}

const sight = new THREE.Raycaster();
const sightDir = new THREE.Vector3();
const sightHits = [];
// Move the camera in front of nearby trees and buildings instead of clipping through them.
function protectStrollView() {
  sightDir.subVectors(camera.position, smoothLookAt);
  const distance = sightDir.length();
  if (distance < 2.5) return;
  sight.set(smoothLookAt, sightDir.normalize());
  sight.near = 0.5;
  sight.far = distance + 0.45;
  sightHits.length = 0;
  for (const {def, solid} of world.cameraBlockers) {
    if (Math.hypot(def.x - smoothLookAt.x, def.z - smoothLookAt.z) < def.radius + distance + 4) {
      sight.intersectObjects(solid, false, sightHits);
    }
  }
  if (sightHits.length) {
    const clipped = Math.min(distance, Math.max(2.3, sightHits[0].distance - 0.6));
    camera.position.copy(smoothLookAt).addScaledVector(sightDir, clipped);
  }
}

let minimapTick = 0;
function updateCooldown(button, seconds) {
  const waiting = seconds > 0.01;
  button.classList.toggle('cooling', waiting);
  const label = waiting ? seconds.toFixed(1) + 's' : '';
  if (button.dataset.wait !== label) button.dataset.wait = label;
}

function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden || state === 'paused' || state === 'victory') return;
  const gap = lastFrame ? (now - lastFrame) / 1000 : 0;
  if (state === 'title' && lastFrame && gap < 1 / 25) return;
  lastFrame = now;
  const dt = Math.min(0.05, Math.max(0, gap));
  const timed = Math.min(0.5, Math.max(0, gap));
  if (state === 'playing') {
    if (pendingBeaconWin && activeMode === 'flight' && !ringTrialActive) { finishBeacons(); return; }
    graphics.sample(gap);
    saveTimer += timed;
    if (dirty || saveTimer >= 5) saveProgress();
    if (activeMode === 'flight') updateCooldown(byId('btn-roll'), glider.state.barrelRollCooldown);

  }
  elapsed += dt;
  const freezeActors = state === 'photo';
  const worldDt = freezeActors ? dt * 0.15 : dt;
  world.update(worldDt, elapsed);
  interactives.update(worldDt, elapsed);
  if (activeMode === 'parkour' && !freezeActors) {
    courseTime += dt;
    parkourCourse.update(dt,courseTime,state==='title'?48:runner.state.position.z);
  }
  const curInput = getMergedInput();

  if (state === 'title') {
    // Position the focus beside the title, independent of screen aspect ratio.
    const offset = innerWidth > innerHeight ? -Math.round(innerWidth * 0.224) : 0;
    if (!camera.view?.enabled || camera.view.offsetX !== offset || camera.view.fullWidth !== innerWidth || camera.view.fullHeight !== innerHeight) {
      camera.setViewOffset(innerWidth, innerHeight, offset, 0, innerWidth, innerHeight);
    }
    if (activeMode === 'parkour') {
      const t = Math.sin(elapsed * 0.22) * 0.5 + 0.5;
      camera.position.set(18 + Math.sin(elapsed * 0.35) * 6, 62 + t * 8, 56 - t * 32);
      camera.lookAt(0, 50 + t * 6, 12 - t * 28);
    } else if (activeMode === 'stroll') {
      const a = elapsed * 0.16;
      camera.position.set(4 + Math.sin(a) * 9.5, 17.5 + Math.sin(elapsed * 0.4) * 1.0, 12 + Math.cos(a) * 9.5);
      camera.lookAt(2, 15.2, 6);
    } else {
      const a = elapsed * 0.067 + 0.36;
      const rad = 96;
      camera.position.set(Math.cos(a) * rad, 36 + Math.sin(elapsed * 0.25) * 6, Math.sin(a) * rad);
      camera.lookAt(0, 14, 0);
      glider.root.position.set(Math.cos(a - 0.11) * 67, 30 + Math.sin(elapsed * 0.9) * 1.7, Math.sin(a - 0.11) * 67);
      glider.body.rotation.order = 'YXZ';
      glider.body.rotation.set(0.04, Math.PI / 2 - a - 0.45, 0.28);
      glider.animateIdle(dt, elapsed);
    }
  } else if (activeMode === 'flight') {
    if (state === 'playing') {
      if (beaconsLit < world.beacons.length) playTime += timed;
      if (ringTrialActive) {
        ringTrialTime += timed;
        hudTimer.textContent = formatTime(ringTrialTime, true);
      }
    }

    if (!cameraFreeMode && !isDragging && state === 'playing') {
      camYawOffset *= Math.pow(0.25, dt);
      camPitchOffset += (0.21 - camPitchOffset) * Math.min(1, dt * 1.4);
    }

    let isBoosting = false;
    if (!freezeActors) {
      const flightInput = state === 'playing'
        ? { ...curInput }
        : { forward: false, back: false, left: false, right: false, climb: false, descend: false, boost: false };

      if (state === 'playing' && moveTarget && !flightInput.left && !flightInput.right && !flightInput.forward && !flightInput.back) {
        const dx = moveTarget.x - glider.state.position.x;
        const dz = moveTarget.z - glider.state.position.z;
        const dy = moveTarget.y - glider.state.position.y;
        const distH = Math.hypot(dx, dz);
        if (distH < 5.5 && Math.abs(dy) < 5.0) {
          clearMoveTarget();
        } else {
          const targetYaw = Math.atan2(-dx, -dz);
          let rel = targetYaw - glider.state.yaw;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          if (rel > 0.08) flightInput.left = true;
          else if (rel < -0.08) flightInput.right = true;
          if (dy > 2.2) flightInput.climb = true;
          else if (dy < -2.2) flightInput.descend = true;
          // Reduce turn radius on sharp approaches and allow time to gain altitude.
          const linedUp = Math.abs(rel) < 0.5;
          const approach = Math.min(distH, Math.max(0, distH - Math.abs(dy) * 0.95));
          flightInput.forward = linedUp && approach > 36;
          flightInput.back = !linedUp || approach < 16;
        }
      }

      const res = glider.update(dt, elapsed, flightInput, world.islandColliders, interactives.thermals);
      isBoosting = res.isBoosting;
      checkFlightInteractions(dt);
    }

    const yaw = glider.state.yaw + camYawOffset;
    const horizDist = camDistance * Math.cos(camPitchOffset);
    desiredCamPos.set(
      glider.state.position.x + Math.sin(yaw) * horizDist,
      glider.state.position.y + camDistance * Math.sin(camPitchOffset) + 2.2,
      glider.state.position.z + Math.cos(yaw) * horizDist
    );
    lookTarget.set(
      glider.state.position.x - (state === 'photo' ? 0 : Math.sin(glider.state.yaw) * 7.5),
      glider.state.position.y + 1.2,
      glider.state.position.z - (state === 'photo' ? 0 : Math.cos(glider.state.yaw) * 7.5)
    );

    smoothCamPos.lerp(desiredCamPos, Math.min(1, dt * 6.8));
    smoothLookAt.lerp(lookTarget, Math.min(1, dt * 9.0));
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);

    const fastFactor = Math.max(0, Math.min(1, (glider.state.speed - 24) / 28));
    const targetFov = 58 + fastFactor * 14 + (glider.state.ringSurgeTimer > 0 || glider.state.barrelRollTimer > 0 ? 5 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 4.5);
    camera.updateProjectionMatrix();

    speedVignette.style.opacity = state === 'photo' ? '0' : String(
      Math.max(
        0,
        (isBoosting ? 0.48 : 0) +
        (glider.state.ringSurgeTimer > 0 || glider.state.barrelRollTimer > 0 ? 0.82 : 0) +
        (glider.state.inThermal ? 0.28 : 0)
      )
    );

    hudAlt.textContent = `${Math.max(0, Math.round(glider.state.position.y + 60))} m`;
    hudSpd.textContent = `${Math.round(glider.state.speed * 1.4)} kt`;
    energyFill.style.width = `${(glider.state.energy / glider.state.maxEnergy) * 100}%`;
    energyFill.classList.toggle('thermal', glider.state.inThermal);
    if (btnClimbEl) btnClimbEl.classList.toggle('active', curInput.climb);
    if (btnDescendEl) btnDescendEl.classList.toggle('active', curInput.descend);
  } else {
    if (state === 'playing' && activeMode === 'stroll' && beaconsLit < world.beacons.length) playTime += timed;
    // Active Parkour OR Island Stroll Mode
    const isParkour = activeMode === 'parkour';
    if (state === 'playing' && isParkour) {
      parkourTime += timed;
      hudTimer.textContent = formatTime(parkourTime, true);
    }

    if (!freezeActors) {
      runner.update(
        dt,
        elapsed,
        state === 'playing' ? curInput : { forward: false, back: false, left: false, right: false, climb: false, descend: false, boost: false },
        parkourCamYaw,
        isParkour ? parkourCourse : null,
        sound,
        handleParkourEvent,
        state === 'playing' ? moveTarget : null,
        isParkour ? null : islandTerrainConfig
      );

      if (isParkour) {
        updateParkourCompass();
        sound.updateFlight(Math.hypot(runner.state.velocity.x, runner.state.velocity.z) * 1.4, false, 0);
      } else {
        glider.update(dt, elapsed, {}, world.islandColliders, interactives.thermals);
        checkStrollInteractions();
      }
    }

    if(trail && moveTarget && !isDragging && state==='playing'){
      const yaw=Math.atan2(runner.state.position.x-moveTarget.x,runner.state.position.z-moveTarget.z);
      const diff=yaw-parkourCamYaw;
      parkourCamYaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*4);
    }
    const horizDist = parkourCamDist * Math.cos(parkourCamPitch);
    desiredCamPos.set(
      runner.state.position.x + Math.sin(parkourCamYaw) * horizDist,
      runner.state.position.y + 2.2 + parkourCamDist * Math.sin(parkourCamPitch),
      runner.state.position.z + Math.cos(parkourCamYaw) * horizDist
    );
    lookTarget.set(
      runner.state.position.x,
      runner.state.position.y + 1.65,
      runner.state.position.z
    );

    smoothCamPos.lerp(desiredCamPos, Math.min(1, dt * 8.8));
    smoothLookAt.lerp(lookTarget, Math.min(1, dt * 11.5));
    camera.position.copy(smoothCamPos);
    if (!isParkour) protectStrollView();
    camera.lookAt(smoothLookAt);

    const dashing = curInput.dash || runner.state.dashTimer > 0 || runner.state.onBoostStrip;
    const targetFov = dashing ? 68 : curInput.boost && state === 'playing' ? 65 : 60;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6.5);
    camera.updateProjectionMatrix();

    speedVignette.style.opacity = state === 'photo' ? '0' : dashing ? '0.62' : '0';

    hudAlt.textContent = `${Math.max(0, Math.round(runner.state.position.y + 60))} m`;
    if (isParkour) hudSpd.textContent = `${runner.state.falls} 次`;
    if (btnJumpEl) btnJumpEl.classList.toggle('active', curInput.climb);
    if (btnDashEl) btnDashEl.classList.toggle('active', curInput.dash || runner.state.dashTimer > 0);
  }

  if (waypointGroup.visible) {
    const pulse = 1 + Math.sin(elapsed * 5.2) * 0.16;
    wpRingOuter.scale.setScalar(pulse);
    wpDot.rotation.y += dt * 2.8;
    wpDot.position.y = 2.45 + Math.sin(elapsed * 4.0) * 0.22;
  }

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) eventToast.classList.add('hidden');
  }

  if (achTimer > 0) {
    achTimer -= dt;
    if (achTimer <= 0) achBanner.classList.add('hidden');
  }

  // Update radar minimap at ~20Hz for ultra-low CPU overhead
  minimapTick += dt;
  if (state === 'playing' && minimapTick >= 0.05) {
    minimapTick = 0;
    drawRadarMinimap();
  }

  sky.update(dt, elapsed, renderer, camera.position);
  graphics.render();
}

refreshRecordsUI();
syncQuality();
sound.setMuted(preferences.muted === true);
muteLabel.textContent = sound.isMuted() ? '已静音' : '音效开';
if (Number.isInteger(preferences.sky)) timeLabel.textContent = sky.setTimePreset(preferences.sky, true).label;
if (Number.isInteger(preferences.weather)) weatherLabel.textContent = sky.setWeatherPreset(preferences.weather).label;
selectTitleMode(saved?.mode || 'flight');
updateObjectiveHUD();
animate(performance.now());
byId('loading').remove();
