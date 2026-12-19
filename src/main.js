import * as THREE from 'three';
import { createProceduralTextures } from './visuals/textures.js';
import { createSkySystem } from './visuals/sky.js';
import { createWorldIslands } from './world/islands.js';
import { createInteractives } from './world/interactives.js';
import { createGlider } from './player/glider.js';
import { createParkourCourse } from './parkour/course.js';
import { createRunner } from './parkour/runner.js';
import { createSoundEngine } from './audio/sound.js';
import { ISLAND_DEFS } from './world/layout.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 2200);

// Build world systems
const textures = createProceduralTextures();
const sky = createSkySystem(scene, textures);
const world = createWorldIslands(scene, textures);
const interactives = createInteractives(scene, textures);
const glider = createGlider(scene, textures, world.sampleIslandTopHeight);
const parkourCourse = createParkourCourse(scene, textures);
const runner = createRunner(scene, textures);
const sound = createSoundEngine();

// DOM references
const startOverlay = document.getElementById('start-overlay');
const victoryOverlay = document.getElementById('victory-overlay');
const hud = document.getElementById('hud');
const speedVignette = document.getElementById('speed-vignette');

const startSubtitle = document.getElementById('start-subtitle');
const startBtn = document.getElementById('start-btn');
const startLegend = document.getElementById('start-legend');
const modeFlightBtn = document.getElementById('mode-flight-btn');
const modeParkourBtn = document.getElementById('mode-parkour-btn');

const labelPrimary = document.getElementById('label-primary');
const hudPrimary = document.getElementById('hud-primary');
const hudCrystals = document.getElementById('hud-crystals');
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
const eventToast = document.getElementById('event-toast');
const toastKicker = document.getElementById('toast-kicker');
const toastTitle = document.getElementById('toast-title');
const statusBanner = document.getElementById('status-banner');
const helpPopover = document.getElementById('help-popover');
const helpFlightBody = document.getElementById('help-flight-body');
const helpParkourBody = document.getElementById('help-parkour-body');

const flightAltControls = document.getElementById('flight-alt-controls');
const parkourControls = document.getElementById('parkour-controls');
const modeSwitchLabel = document.getElementById('mode-switch-label');
const btnClickMove = document.getElementById('btn-click-move');
const clickMoveLabel = document.getElementById('click-move-label');
const timeLabel = document.getElementById('time-label');
const camLabel = document.getElementById('cam-label');
const btnCam = document.getElementById('btn-cam');
const muteLabel = document.getElementById('mute-label');

const victoryEyebrow = document.getElementById('victory-eyebrow');
const victoryTitle = document.getElementById('victory-title');
const victoryTimeEl = document.getElementById('victory-time');
const victoryCrystalsEl = document.getElementById('victory-crystals');
const victoryExtraBox = document.getElementById('victory-extra-box');
const victoryFallsEl = document.getElementById('victory-falls');
const continueBtn = document.getElementById('continue-btn');
const switchOtherBtn = document.getElementById('switch-other-btn');

// Game state
let state = 'title'; // 'title' | 'playing' | 'victory'
let activeMode = 'flight'; // 'flight' | 'parkour'
let freeRoamAfterWin = false;

// Flight counters
let crystalsCollected = 0;
let beaconsLit = 0;
let comboCount = 0;
let comboTimer = 0;
let playTime = 0;
let currentIslandId = null;

// Parkour counters
let parkourCrystals = 0;
let parkourTime = 0;
let parkourWon = false;

let toastTimer = 0;
let cameraFreeMode = false;
let clickToMoveEnabled = false;
let moveTarget = null; // THREE.Vector3 | null

// Reusable glowing 3D waypoint marker shown when clicking a destination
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
  new THREE.CylinderGeometry(0.06, 0.02, 2.2, 8),
  new THREE.MeshBasicMaterial({
    color: '#ffe08a',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
wpPin.position.y = 1.1;
const wpDot = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.18, 0),
  new THREE.MeshBasicMaterial({ color: '#fff3c4' })
);
wpDot.position.y = 2.35;
waypointGroup.add(wpRingOuter, wpPin, wpDot);
scene.add(waypointGroup);

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const fallbackPlane = new THREE.Plane();
const hitPoint = new THREE.Vector3();

function clearMoveTarget() {
  moveTarget = null;
  waypointGroup.visible = false;
}

function setMoveTarget(pt) {
  if (!moveTarget) moveTarget = new THREE.Vector3();
  moveTarget.copy(pt);
  waypointGroup.position.copy(pt);
  waypointGroup.position.y += 0.08;
  waypointGroup.visible = true;
}

function toggleClickToMove() {
  clickToMoveEnabled = !clickToMoveEnabled;
  btnClickMove.classList.toggle('toggle-on', clickToMoveEnabled);
  clickMoveLabel.textContent = clickToMoveEnabled ? '点地走: 开' : '点地走: 关';
  if (!clickToMoveEnabled) {
    clearMoveTarget();
    showToast('点击移动已关闭', '恢复纯键盘操控', 1.6);
  } else {
    showToast(
      '点击移动已开启',
      activeMode === 'parkour' ? '轻点任意平台即可走过去（拖拽仍转视角）' : '轻点天空或浮岛即可自动飞过去',
      2.4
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
    // Fallback: horizontal plane at runner's current altitude
    fallbackPlane.set(new THREE.Vector3(0, 1, 0), -runner.state.position.y);
    if (raycaster.ray.intersectPlane(fallbackPlane, hitPoint)) {
      if (hitPoint.distanceTo(runner.state.position) < 90) {
        setMoveTarget(hitPoint);
      }
    }
  } else {
    // Flight mode: intersect straight toward a comfortable distance along the clicked ray
    const dir = raycaster.ray.direction;
    const dist = 65;
    hitPoint.copy(raycaster.ray.origin).addScaledVector(dir, dist);
    hitPoint.y = Math.max(-35, Math.min(145, hitPoint.y));
    setMoveTarget(hitPoint);
  }
}

// Input state
const input = {
  forward: false,
  back: false,
  left: false,
  right: false,
  climb: false,
  descend: false,
  boost: false,
  interact: false,
};

// Camera look state (shared across modes)
let isDragging = false;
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

window.addEventListener('keydown', (e) => {
  if (keyMap[e.code]) {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    input[keyMap[e.code]] = true;
    if ((e.code === 'Space' || e.code === 'KeyF') && !e.repeat && activeMode === 'parkour') {
      runner.state.queuedJump = true;
    }
    // Any manual directional input immediately takes over from click-to-move waypoint
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) ||
        (activeMode === 'flight' && ['Space', 'KeyF', 'KeyQ', 'ControlLeft', 'ControlRight'].includes(e.code))) {
      clearMoveTarget();
    }
  }
  if (e.repeat) return;
  if (e.code === 'KeyG') toggleClickToMove();
  if (e.code === 'KeyT') cycleTimePreset();
  if (e.code === 'KeyC' && activeMode === 'flight') toggleCamMode();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyR' && state === 'playing') {
    clearMoveTarget();
    if (activeMode === 'flight') {
      glider.reset();
      showToast('云栖圣坛', '已返回起点重新起飞');
    } else {
      runner.resetToCheckpoint();
      sound.playRespawn();
      showToast('已复位', `回到检查点 ${runner.state.checkpointIndex + 1}`, 1.6);
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (keyMap[e.code]) input[keyMap[e.code]] = false;
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  isDragging = true;
  pointerDownX = e.clientX;
  pointerDownY = e.clientY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  if (activeMode === 'parkour') {
    parkourCamYaw -= dx * 0.0062;
    parkourCamPitch = Math.max(0.08, Math.min(1.05, parkourCamPitch + dy * 0.005));
  } else {
    camYawOffset -= dx * 0.0055;
    camPitchOffset = Math.max(-0.25, Math.min(1.05, camPitchOffset + dy * 0.0045));
  }
});

window.addEventListener('pointerup', (e) => {
  if (isDragging && e.target === canvas) {
    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (moved < 6) {
      pickMoveTargetFromEvent(e);
    }
  }
  isDragging = false;
});

canvas.addEventListener('wheel', (e) => {
  if (activeMode === 'parkour') {
    parkourCamDist = Math.max(3.8, Math.min(20, parkourCamDist + e.deltaY * 0.009));
  } else {
    camDistance = Math.max(9.5, Math.min(28, camDistance + e.deltaY * 0.01));
  }
}, { passive: true });

// UI Helpers
function showToast(kicker, title, duration = 2.6) {
  toastKicker.textContent = kicker;
  toastTitle.textContent = title;
  eventToast.classList.remove('hidden');
  toastTimer = duration;
}

function cycleTimePreset() {
  const next = sky.setTimePreset(sky.getPresetIndex() + 1);
  timeLabel.textContent = next.label;
  showToast('天色更迭', next.label, 1.8);
}

function toggleCamMode() {
  cameraFreeMode = !cameraFreeMode;
  camLabel.textContent = cameraFreeMode ? '自由' : '跟随';
  showToast('视角切换', cameraFreeMode ? '自由环绕视角' : '动态跟随视角', 1.6);
}

function toggleMute() {
  sound.ensureStarted();
  const next = !sound.isMuted();
  sound.setMuted(next);
  muteLabel.textContent = next ? '已静音' : '音效开';
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateObjectiveHUD() {
  if (activeMode === 'flight') {
    labelPrimary.textContent = '信标';
    hudPrimary.textContent = `${beaconsLit} / ${world.beacons.length}`;
    hudCrystals.textContent = `${crystalsCollected} / ${interactives.totalCrystals}`;
  } else {
    labelPrimary.textContent = '检查点';
    hudPrimary.textContent = `${runner.state.checkpointIndex + 1} / ${parkourCourse.totalCheckpoints}`;
    hudCrystals.textContent = `${parkourCrystals} / ${parkourCourse.totalCrystals}`;
  }
}

function selectTitleMode(modeName) {
  activeMode = modeName;
  modeFlightBtn.classList.toggle('active', modeName === 'flight');
  modeParkourBtn.classList.toggle('active', modeName === 'parkour');
  parkourCourse.setVisible(modeName === 'parkour');

  if (modeName === 'flight') {
    startSubtitle.textContent = '乘风穿越云海，点亮七座古老浮岛的风之信标';
    startBtn.textContent = '开始飞行';
    startLegend.innerHTML =
      '<span><kbd>W</kbd><kbd>S</kbd> 加速/减速</span>' +
      '<span><kbd>A</kbd><kbd>D</kbd> 盘旋转向</span>' +
      '<span><kbd>Space</kbd>/<kbd>F</kbd> 自由爬升</span>' +
      '<span><kbd>Q</kbd>/<kbd>Ctrl</kbd> 下降</span>' +
      '<span><kbd>Shift</kbd> 冲刺</span>';
    glider.root.visible = true;
    runner.setVisible(false);
  } else {
    startSubtitle.textContent = '跃过浮空石阶、移动平台、旋转风杆与摆锤，登顶星穹祭坛！';
    startBtn.textContent = '开始跑酷';
    startLegend.innerHTML =
      '<span><kbd>WASD</kbd> 移动</span>' +
      '<span><kbd>Space</kbd> 跳跃/二段跳</span>' +
      '<span><kbd>Shift</kbd> 疾跑</span>' +
      '<span><kbd>拖拽鼠标</kbd> 转视角</span>' +
      '<span><kbd>R</kbd> 复位</span>';
    glider.root.visible = false;
    runner.setVisible(true);
    runner.fullReset(new THREE.Vector3(0, 43.2, 48));
  }
}

function applyModeHUD() {
  const isParkour = activeMode === 'parkour';
  modeSwitchLabel.textContent = isParkour ? '切换飞行' : '切换跑酷';
  teleLabel1.textContent = isParkour ? '高度' : '高度';
  teleLabel2.textContent = isParkour ? '失误' : '航速';
  flightAltControls.classList.toggle('hidden-instant', isParkour);
  parkourControls.classList.toggle('hidden-instant', !isParkour);
  energyWrap.classList.toggle('hidden-instant', isParkour);
  btnCam.classList.toggle('hidden-instant', isParkour);
  helpFlightBody.classList.toggle('hidden-instant', isParkour);
  helpParkourBody.classList.toggle('hidden-instant', !isParkour);
  comboBadge.classList.add('hidden');
  speedVignette.style.opacity = '0';

  if (isParkour) {
    miniHints.innerHTML =
      '<span>WASD 移动</span><span>Space 跳跃/二段跳</span><span>Shift 疾跑</span><span>拖拽转视角</span><span>R 复位</span>';
  } else {
    miniHints.innerHTML =
      '<span>WASD 飞行</span><span>Space/F 爬升</span><span>Q/Ctrl 下降</span><span>Shift 冲刺</span><span>T 天色</span><span>E 点亮</span>';
  }
  updateObjectiveHUD();
}

function enterMode(modeName, resetProgress = false) {
  sound.ensureStarted();
  clearMoveTarget();
  activeMode = modeName;
  state = 'playing';
  startOverlay.classList.add('hidden');
  startOverlay.classList.remove('visible');
  victoryOverlay.classList.add('hidden');
  victoryOverlay.classList.remove('visible');
  hud.classList.remove('hidden');

  if (modeName === 'flight') {
    parkourCourse.setVisible(false);
    runner.setVisible(false);
    glider.root.visible = true;
    if (resetProgress) {
      crystalsCollected = 0;
      beaconsLit = 0;
      comboCount = 0;
      comboTimer = 0;
      playTime = 0;
      freeRoamAfterWin = false;
      currentIslandId = null;
      for (const b of world.beacons) b.reset();
      interactives.reset();
    }
    glider.reset();
    camYawOffset = 0;
    camPitchOffset = 0.22;
    smoothCamPos.set(glider.state.position.x, glider.state.position.y + 6.5, glider.state.position.z + 18);
    smoothLookAt.set(0, 18, 0);
    showToast('自由飞行', '云栖圣坛 · 驾风启航', 2.4);
  } else {
    glider.root.visible = false;
    parkourCourse.setVisible(true);
    runner.setVisible(true);
    if (resetProgress || parkourWon) {
      parkourCourse.reset();
      parkourCrystals = 0;
      parkourTime = 0;
      parkourWon = false;
      runner.fullReset(new THREE.Vector3(0, 43.2, 48));
    } else if (runner.state.position.y < 30) {
      runner.fullReset(new THREE.Vector3(0, 43.2, 48));
    }
    parkourCamYaw = 0;
    parkourCamPitch = 0.34;
    smoothCamPos.set(runner.state.position.x, runner.state.position.y + 5.5, runner.state.position.z + 11.5);
    smoothLookAt.set(runner.state.position.x, runner.state.position.y + 2, runner.state.position.z - 6);
    showToast('云阶跑酷', '跃过浮空阶梯，登顶星穹祭坛', 2.6);
  }

  applyModeHUD();
}

function handleParkourEvent(type, payload) {
  if (type === 'checkpoint') {
    updateObjectiveHUD();
    showToast('检查点已激活', `进度 ${payload.index + 1} / ${parkourCourse.totalCheckpoints}`, 2.0);
  } else if (type === 'crystal') {
    parkourCrystals += 1;
    interactives.spawnBurst(payload.pos, '#7ff4ff', 18, 12);
    sound.playCrystal(parkourCrystals);
    updateObjectiveHUD();
  } else if (type === 'bounce') {
    interactives.spawnBurst(payload.group.position, '#7ff6ff', 16, 14);
  } else if (type === 'fall') {
    clearMoveTarget();
    showToast('云海托回', `已复位至检查点 ${runner.state.checkpointIndex + 1}`, 1.3);
  } else if (type === 'arrived') {
    clearMoveTarget();
  } else if (type === 'goal' && !parkourWon) {
    clearMoveTarget();
    parkourWon = true;
    state = 'victory';
    sound.playBeaconLit();
    interactives.spawnBurst(parkourCourse.goalPos, '#ffe49e', 60, 26);
    victoryEyebrow.textContent = '天穹试炼通关';
    victoryTitle.textContent = '成功登顶星穹祭坛！';
    victoryTimeEl.textContent = formatTime(parkourTime);
    victoryCrystalsEl.textContent = `${parkourCrystals} / ${parkourCourse.totalCrystals}`;
    victoryExtraBox.classList.remove('hidden-instant');
    victoryFallsEl.textContent = `${runner.state.falls} 次`;
    continueBtn.textContent = '再跑一次';
    switchOtherBtn.textContent = '切换自由飞行';
    victoryOverlay.classList.remove('hidden');
    victoryOverlay.classList.add('visible');
  }
}

// Button Bindings
modeFlightBtn.addEventListener('click', () => selectTitleMode('flight'));
modeParkourBtn.addEventListener('click', () => selectTitleMode('parkour'));
startBtn.addEventListener('click', () => enterMode(activeMode, true));
document.getElementById('btn-switch-mode').addEventListener('click', () => {
  enterMode(activeMode === 'flight' ? 'parkour' : 'flight', false);
});
btnClickMove.addEventListener('click', toggleClickToMove);
document.getElementById('btn-time').addEventListener('click', cycleTimePreset);
btnCam.addEventListener('click', toggleCamMode);
document.getElementById('btn-mute').addEventListener('click', toggleMute);
document.getElementById('btn-help').addEventListener('click', () => {
  helpPopover.classList.toggle('hidden');
});

continueBtn.addEventListener('click', () => {
  if (activeMode === 'parkour') {
    enterMode('parkour', true);
  } else {
    freeRoamAfterWin = true;
    victoryOverlay.classList.add('hidden');
    victoryOverlay.classList.remove('visible');
    state = 'playing';
    showToast('自由翱翔', '尽情探索云海与群岛', 2.4);
  }
});

switchOtherBtn.addEventListener('click', () => {
  enterMode(activeMode === 'flight' ? 'parkour' : 'flight', true);
});

document.getElementById('restart-btn').addEventListener('click', () => {
  enterMode(activeMode, true);
});

// Holdable on-screen controls
function bindHoldButton(id, field) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const press = (e) => {
    e.preventDefault();
    input[field] = true;
    btn.classList.add('active');
  };
  const release = () => {
    input[field] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
}
bindHoldButton('btn-climb', 'climb');
bindHoldButton('btn-descend', 'descend');
bindHoldButton('btn-jump', 'climb');
document.getElementById('btn-respawn').addEventListener('click', () => {
  if (activeMode === 'parkour' && state === 'playing') {
    clearMoveTarget();
    runner.resetToCheckpoint();
    sound.playRespawn();
    showToast('已复位', `回到检查点 ${runner.state.checkpointIndex + 1}`, 1.4);
  }
});
const btnClimbEl = document.getElementById('btn-climb');
const btnDescendEl = document.getElementById('btn-descend');
const btnJumpEl = document.getElementById('btn-jump');

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Scratch vectors to avoid per-frame GC
const desiredCamPos = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
const smoothCamPos = new THREE.Vector3(0, 32, 68);
const smoothLookAt = new THREE.Vector3(0, 14, 0);
const tmpVec = new THREE.Vector3();
const clock = new THREE.Clock();
let elapsed = 0;

function checkFlightInteractions(dt) {
  const p = glider.state.position;

  for (const c of interactives.crystals) {
    if (c.collected) continue;
    if (p.distanceToSquared(c.group.position) < 5.6 * 5.6) {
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

  for (const r of interactives.windRings) {
    if (r.cooldown > 0) continue;
    if (p.distanceTo(r.pos) < r.radius + 1.2) {
      r.cooldown = 2.6;
      glider.triggerRingSurge();
      interactives.spawnBurst(r.pos, '#b6f6ff', 26, 22);
      sound.playRingBoost();
      showToast('疾风加速', '风环共鸣', 1.4);
    }
  }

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
      if (d < 12.5 || (input.interact && d < 22)) {
        if (b.ignite()) {
          beaconsLit += 1;
          glider.state.energy = glider.state.maxEnergy;
          interactives.spawnBurst(b.worldPos, '#ffd67a', 42, 24);
          sound.playBeaconLit();
          updateObjectiveHUD();
          showToast(`信标点亮 (${beaconsLit}/${world.beacons.length})`, b.name, 3.0);

          if (beaconsLit === world.beacons.length && !freeRoamAfterWin) {
            state = 'victory';
            victoryEyebrow.textContent = '群岛重辉';
            victoryTitle.textContent = '七座风之信标已全部点亮';
            victoryTimeEl.textContent = formatTime(playTime);
            victoryCrystalsEl.textContent = `${crystalsCollected} / ${interactives.totalCrystals}`;
            victoryExtraBox.classList.add('hidden-instant');
            continueBtn.textContent = '自由翱翔';
            switchOtherBtn.textContent = '体验云阶跑酷';
            victoryOverlay.classList.remove('hidden');
            victoryOverlay.classList.add('visible');
            interactives.spawnBurst(new THREE.Vector3(0, 42, 0), '#ffe49e', 60, 32);
          }
        }
      } else if (d < 22) {
        promptText = `飞近或按 E 点亮「${b.name}」信标`;
      }
    }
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
    showToast('抵达浮岛', insideIsland.name, 2.2);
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

  if (nearestUnlit) {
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
    compassDist.textContent = '自由探索';
  }

  let maxWf = 0;
  for (const wf of world.waterfalls) {
    const d = p.distanceTo(wf.worldPos);
    if (d < 85) maxWf = Math.max(maxWf, 1 - d / 85);
  }
  sound.updateFlight(glider.state.speed, glider.state.inThermal, maxWf);
}

function updateParkourCompass() {
  const p = runner.state.position;
  let target = parkourCourse.checkpoints.find((cp) => !cp.activated);
  let label = target ? `检查点 ${target.index + 1}` : '星穹祭坛终点';
  let tPos = target ? target.pos : parkourCourse.goalPos;

  tmpVec.subVectors(tPos, p);
  const targetYaw = Math.atan2(-tmpVec.x, -tmpVec.z);
  let rel = targetYaw - parkourCamYaw;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  compassArrow.style.transform = `rotate(${(-rel * 180) / Math.PI}deg)`;
  compassTarget.textContent = label;
  compassDist.textContent = `${Math.round(p.distanceTo(tPos))} m`;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  elapsed += dt;

  // Living sky world always animates
  sky.update(dt, elapsed, renderer);
  world.update(dt, elapsed);
  interactives.update(dt, elapsed);
  parkourCourse.update(dt, elapsed);

  if (state === 'title') {
    if (activeMode === 'parkour') {
      // Preview pan along the sunlit sky parkour staircase
      const t = Math.sin(elapsed * 0.22) * 0.5 + 0.5;
      camera.position.set(18 + Math.sin(elapsed * 0.35) * 6, 62 + t * 8, 56 - t * 32);
      camera.lookAt(0, 50 + t * 6, 12 - t * 28);
    } else {
      const a = elapsed * 0.12 + 0.4;
      const rad = 112;
      camera.position.set(Math.cos(a) * rad, 36 + Math.sin(elapsed * 0.25) * 6, Math.sin(a) * rad);
      camera.lookAt(0, 18, 0);
      glider.root.position.set(Math.cos(a + 0.5) * 52, 28 + Math.sin(elapsed * 0.9) * 2.5, Math.sin(a + 0.5) * 52);
      glider.body.rotation.order = 'YXZ';
      glider.body.rotation.set(0.03, Math.PI - (a + 0.5), 0.22);
      glider.animateIdle(dt, elapsed);
    }
  } else if (activeMode === 'flight') {
    if (state === 'playing') playTime += dt;

    if (!cameraFreeMode && !isDragging) {
      camYawOffset *= Math.pow(0.25, dt);
      camPitchOffset += (0.21 - camPitchOffset) * Math.min(1, dt * 1.4);
    }

    const flightInput = state === 'playing'
      ? { ...input }
      : { forward: false, back: false, left: false, right: false, climb: false, descend: false, boost: false };

    if (state === 'playing' && moveTarget && !flightInput.left && !flightInput.right && !flightInput.forward && !flightInput.back) {
      const dx = moveTarget.x - glider.state.position.x;
      const dz = moveTarget.z - glider.state.position.z;
      const dy = moveTarget.y - glider.state.position.y;
      const distH = Math.hypot(dx, dz);
      if (distH < 5.0 && Math.abs(dy) < 4.5) {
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
        flightInput.forward = true;
      }
    }

    const { isBoosting } = glider.update(
      dt,
      elapsed,
      flightInput,
      world.islandColliders,
      interactives.thermals
    );

    checkFlightInteractions(dt);

    const yaw = glider.state.yaw + camYawOffset;
    const horizDist = camDistance * Math.cos(camPitchOffset);
    desiredCamPos.set(
      glider.state.position.x + Math.sin(yaw) * horizDist,
      glider.state.position.y + camDistance * Math.sin(camPitchOffset) + 2.2,
      glider.state.position.z + Math.cos(yaw) * horizDist
    );
    lookTarget.set(
      glider.state.position.x - Math.sin(glider.state.yaw) * 9,
      glider.state.position.y + 1.4,
      glider.state.position.z - Math.cos(glider.state.yaw) * 9
    );

    smoothCamPos.lerp(desiredCamPos, Math.min(1, dt * 6.5));
    smoothLookAt.lerp(lookTarget, Math.min(1, dt * 9.0));
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);

    const fastFactor = Math.max(0, Math.min(1, (glider.state.speed - 24) / 28));
    const targetFov = 58 + fastFactor * 14 + (glider.state.ringSurgeTimer > 0 ? 4 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 4.5);
    camera.updateProjectionMatrix();

    speedVignette.style.opacity = String(
      Math.max(0, (isBoosting ? 0.52 : 0) + (glider.state.ringSurgeTimer > 0 ? 0.85 : 0) + (glider.state.inThermal ? 0.3 : 0))
    );

    hudAlt.textContent = `${Math.max(0, Math.round(glider.state.position.y + 60))} m`;
    hudSpd.textContent = `${Math.round(glider.state.speed * 1.4)} kt`;
    energyFill.style.width = `${(glider.state.energy / glider.state.maxEnergy) * 100}%`;
    energyFill.classList.toggle('thermal', glider.state.inThermal);
    if (btnClimbEl) btnClimbEl.classList.toggle('active', input.climb);
    if (btnDescendEl) btnDescendEl.classList.toggle('active', input.descend);
  } else {
    // Active Parkour Mode
    if (state === 'playing') parkourTime += dt;

    runner.update(
      dt,
      elapsed,
      state === 'playing' ? input : { forward: false, back: false, left: false, right: false, climb: false, descend: false, boost: false },
      parkourCamYaw,
      parkourCourse,
      sound,
      handleParkourEvent,
      state === 'playing' ? moveTarget : null
    );

    updateParkourCompass();
    statusBanner.classList.add('hidden');
    sound.updateFlight(Math.hypot(runner.state.velocity.x, runner.state.velocity.z) * 1.4, false, 0);

    const horizDist = parkourCamDist * Math.cos(parkourCamPitch);
    desiredCamPos.set(
      runner.state.position.x + Math.sin(parkourCamYaw) * horizDist,
      runner.state.position.y + 2.4 + parkourCamDist * Math.sin(parkourCamPitch),
      runner.state.position.z + Math.cos(parkourCamYaw) * horizDist
    );
    lookTarget.set(
      runner.state.position.x,
      runner.state.position.y + 1.8,
      runner.state.position.z
    );

    smoothCamPos.lerp(desiredCamPos, Math.min(1, dt * 8.5));
    smoothLookAt.lerp(lookTarget, Math.min(1, dt * 11.0));
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);

    const targetFov = input.boost && state === 'playing' ? 66 : 60;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6.0);
    camera.updateProjectionMatrix();

    hudAlt.textContent = `${Math.max(0, Math.round(runner.state.position.y + 60))} m`;
    hudSpd.textContent = `${runner.state.falls} 次`;
    if (btnJumpEl) btnJumpEl.classList.toggle('active', input.climb);
  }

  if (waypointGroup.visible) {
    const pulse = 1 + Math.sin(elapsed * 5.2) * 0.16;
    wpRingOuter.scale.setScalar(pulse);
    wpDot.rotation.y += dt * 2.8;
    wpDot.position.y = 2.25 + Math.sin(elapsed * 4.0) * 0.22;
  }

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) eventToast.classList.add('hidden');
  }

  renderer.render(scene, camera);
}

selectTitleMode('flight');
updateObjectiveHUD();
animate();
