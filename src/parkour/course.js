import * as THREE from 'three';
import { FORMAL_STAGE_COUNT, getStageDifficulty } from './difficulty.js';
import { EXPANSION_STAGE_NAMES, buildFormalExpansion, buildEndlessWave } from './generator.js';

// Sky Parkour Course: "天穹试炼" (Sky Trials)
// 48 escalating handcrafted/structured stages across 4 chapters + infinite Endless Ascent ("无尽天阶")!

export const STAGE_NAMES = [
  '一 · 云阶初登',
  '二 · 浮舟断石',
  '三 · 风垫跃迁',
  '四 · 天钟悬桥',
  '五 · 星穹之巅',
  '六 · 双岔浮廊',
  '七 · 逆风轮舞',
  '八 · 云泉二跃',
  '九 · 钟摆疾驰',
  '十 · 双星飞渡',
  '十一 · 潮汐浮舟',
  '十二 · 天门试炼',
  '十三 · 月牙栈道',
  '十四 · 星环渡船',
  '十五 · 双锤长廊',
  '十六 · 三叠云泉',
  '十七 · 浮沉曲径',
  '十八 · 连星引渡',
  '十九 · 北风擂台',
  '二十 · 逆转星轨',
  '二十一 · 飞流急弯',
  '二十二 · 踏雪无痕',
  '二十三 · 云霄接力',
  '二十四 · 星穹绝顶',
  ...EXPANSION_STAGE_NAMES,
];

export { FORMAL_STAGE_COUNT };

export function createParkourCourse(scene, textures) {
  const root = new THREE.Group();
  root.visible = false;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#e6dfd0',
    map: textures.stoneMap,
    normalMap: textures.stoneNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.85,
  });
  const crumbleMatBase = new THREE.MeshStandardMaterial({
    color: '#c9a67a',
    map: textures.stoneMap,
    normalMap: textures.stoneNormal,
    roughness: 0.9,
    emissive: '#381e06',
    emissiveIntensity: 0.08,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#9c663c',
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    roughness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#dfb056',
    roughness: 0.3,
    metalness: 0.84,
  });
  const mossTrimMat = new THREE.MeshStandardMaterial({
    color: '#4f8545',
    roughness: 0.92,
  });
  const bouncePadMat = new THREE.MeshStandardMaterial({
    color: '#5feaff',
    emissive: '#17b5d4',
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.35,
  });
  const hazardStoneMat = new THREE.MeshStandardMaterial({
    color: '#b84b39',
    roughness: 0.52,
    metalness: 0.28,
    emissive: '#4d140c',
    emissiveIntensity: 0.25,
  });
  const blinkMatBase = new THREE.MeshStandardMaterial({
    color: '#7ef0ff',
    emissive: '#3b4fd6',
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.35,
    transparent: true,
    opacity: 1,
  });
  const blinkTrimMat = new THREE.MeshStandardMaterial({
    color: '#c9a6ff',
    emissive: '#6e3fd4',
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.5,
  });
  const movingCrumbleMatBase = new THREE.MeshStandardMaterial({
    color: '#b65b36',
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    roughness: 0.72,
    emissive: '#4a170a',
    emissiveIntensity: 0.22,
  });
  const sweeperUpperMat = new THREE.MeshStandardMaterial({
    color: '#d45bff',
    roughness: 0.36,
    metalness: 0.42,
    emissive: '#5a1b7a',
    emissiveIntensity: 0.45,
  });
  const undersideMat = new THREE.MeshStandardMaterial({
    color: '#6b645c',
    roughness: 0.94,
    flatShading: true,
  });
  const trackGeo = new THREE.TorusGeometry(1, 0.025, 5, 48);
  const trackMat = new THREE.MeshBasicMaterial({ color: '#8cfff6', transparent: true, opacity: 0.68 });
  const helixTrackMat = new THREE.MeshBasicMaterial({ color: '#d6a4ff', transparent: true, opacity: 0.72 });

  const formalRoot = new THREE.Group();
  const endlessRoot = new THREE.Group();
  endlessRoot.visible = false;
  root.add(formalRoot, endlessRoot);

  const formalState = {
    parent: formalRoot,
    platforms: [],
    sweepers: [],
    pendulums: [],
    checkpoints: [],
    crystals: [],
    boostStrips: [],
    grappleOrbs: [],
  };

  let target = formalState;
  let endlessMode = false;
  let endlessChunks = new Map();
  let endlessActive = {
    platforms: [],
    sweepers: [],
    pendulums: [],
    checkpoints: [],
    crystals: [],
    boostStrips: [],
    grappleOrbs: [],
  };
  let endlessCursor = { x: 0, y: 268, z: 0, halfD: 4.5 };
  let endlessStartWave = 1;
  let endlessMaxBuiltWave = 0;

  // Backward-compatible local aliases used during formal construction
  const platforms = formalState.platforms;
  const sweepers = formalState.sweepers;
  const pendulums = formalState.pendulums;
  const checkpoints = formalState.checkpoints;
  const crystals = formalState.crystals;
  const boostStrips = formalState.boostStrips;
  const grappleOrbs = formalState.grappleOrbs;

  function addPlatform({
    x, y, z, w, h = 1.4, d,
    type = 'stone',
    moveAxis = null, moveAmp = 0, moveAmpY = 0, moveSpeed = 1.0, movePhase = 0,
    bouncePower = 24,
    checkpointIndex = -1,
    hasUnderside = false,
    crumbleOnStep = false,
    crumbleShake = null,
    crumbleRespawn = null,
    blinkPeriod = 3.2,
    blinkDuty = 0.56,
    blinkWarn = 0.55,
    blinkPhase = 0,
    stageNum = null,
    stageNameOverride = null,
    wave = null,
    endless = false,
  }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const canCrumble = type === 'crumble' || crumbleOnStep;
    const isBlink = type === 'blink';
    const currentCpIdx = checkpointIndex >= 0 ? checkpointIndex : Math.max(0, target.checkpoints.length - 1);
    const autoDiff = getStageDifficulty(stageNum || currentCpIdx + 1, endless);

    const mat =
      isBlink ? blinkMatBase.clone() :
      type === 'crumble' ? crumbleMatBase.clone() :
      type === 'moving' && crumbleOnStep ? movingCrumbleMatBase.clone() :
      type === 'moving' ? woodMat :
      stoneMat;

    const topBlock = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    topBlock.castShadow = true;
    topBlock.receiveShadow = true;
    g.add(topBlock);

    if (type !== 'moving') {
      const trimMat = isBlink ? blinkTrimMat : type === 'crumble' ? hazardStoneMat : brassMat;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.16), trimMat);
      trim.position.y = h * 0.5 - 0.18;
      g.add(trim);
    } else {
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.18, 0.24, d + 0.18),
        crumbleOnStep ? hazardStoneMat : brassMat
      );
      rim.position.y = 0;
      g.add(rim);
    }

    if (hasUnderside) {
      const coneR = Math.min(w, d) * 0.45;
      const coneH = Math.min(8.5, Math.max(2.6, Math.min(w, d) * 0.72));
      const under = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneH, 6), undersideMat);
      under.rotation.x = Math.PI;
      under.position.y = -h * 0.5 - coneH * 0.5 + 0.15;
      g.add(under);

      if (w >= 6 && d >= 6) {
        const makeShrub = (ox, oz, s) => {
          const sg = new THREE.Group();
          sg.position.set(ox, h * 0.5 + 0.18, oz);
          const p1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 * s, 1), mossTrimMat);
          const p2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36 * s, 1), mossTrimMat);
          p2.position.set(0.3 * s, -0.05 * s, 0.22 * s);
          const p3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 * s, 1), mossTrimMat);
          p3.position.set(-0.26 * s, -0.08 * s, -0.18 * s);
          sg.add(p1, p2, p3);
          return sg;
        };
        g.add(makeShrub(w * 0.38, -d * 0.36, 1.0));
        g.add(makeShrub(-w * 0.36, d * 0.34, 0.78));
      }
    }

    let padRing = null;
    if (type === 'bounce') {
      padRing = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.38, Math.min(w, d) * 0.42, 0.26, 20), bouncePadMat);
      padRing.position.y = h * 0.5 + 0.14;
      g.add(padRing);
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: '#7ef6ff',
          transparent: true,
          opacity: 0.58,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      glow.scale.set(5.5, 5.5, 1);
      glow.position.y = h * 0.5 + 1.0;
      g.add(glow);
    }

    let cpObj = null;
    // Open twin-pillar shrine gate
    if (type === 'checkpoint') {
      const pillarH = 4.6;
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.68, pillarH, 0.68), stoneMat);
      pL.position.set(-w * 0.44, h * 0.5 + pillarH * 0.5, 0);
      pL.castShadow = true;
      const pR = pL.clone();
      pR.position.x = w * 0.44;
      g.add(pL, pR);

      const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 0.42, 6), endless ? blinkTrimMat : brassMat);
      capL.position.set(-w * 0.44, h * 0.5 + pillarH + 0.2, 0);
      const capR = capL.clone();
      capR.position.x = w * 0.44;
      g.add(capL, capR);

      const orbMat = new THREE.MeshStandardMaterial({
        color: '#9db6c4',
        emissive: endless ? '#602e88' : '#2c5b75',
        emissiveIntensity: 0.6,
        roughness: 0.2,
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), orbMat);
      orb.position.set(-w * 0.44, h * 0.5 + pillarH + 1.05, 0);
      g.add(orb);
      const orbMirror = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), orbMat);
      orbMirror.position.set(w * 0.44, h * 0.5 + pillarH + 0.95, 0);
      g.add(orbMirror);

      const activatedInitial = endless ? wave === endlessStartWave : checkpointIndex === 0;
      cpObj = {
        index: checkpointIndex,
        wave,
        endless,
        stageName: stageNameOverride || STAGE_NAMES[checkpointIndex] || `阶段 ${checkpointIndex + 1}`,
        pos: new THREE.Vector3(x, y + h * 0.5 + 0.05, z),
        orb,
        orbMat,
        activated: activatedInitial,
      };
      target.checkpoints.push(cpObj);
      if (activatedInitial) {
        orbMat.color.set('#fff1c2');
        orbMat.emissive.set(endless ? '#d47cff' : '#ffaa33');
        orbMat.emissiveIntensity = 1.65;
      }
    }

    if (type === 'goal') {
      const archR = 4.6;
      const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 8.2, 10), stoneMat);
      colL.position.set(-archR, h * 0.5 + 4.1, -1.5);
      colL.castShadow = true;
      const colR = colL.clone();
      colR.position.x = archR;
      g.add(colL, colR);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.55, 10, 28, Math.PI), brassMat);
      arch.position.set(0, h * 0.5 + 8.1, -1.5);
      g.add(arch);

      const goalHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: '#ffdf88',
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      goalHalo.scale.set(11, 11, 1);
      goalHalo.position.set(0, h * 0.5 + 5.2, -1.5);
      g.add(goalHalo);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 3.0, 140, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#ffe08a',
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      beam.position.set(0, h * 0.5 + 72, -1.5);
      g.add(beam);
    }

    target.parent.add(g);

    const plat = {
      group: g,
      topBlock,
      mat,
      type,
      baseX: x, baseY: y, baseZ: z,
      x, y, z,
      dx: 0, dy: 0, dz: 0,
      w, h, d,
      moveAxis, moveAmp, moveAmpY, moveSpeed, movePhase,
      bouncePower,
      padRing,
      crumbleOnStep: canCrumble,
      crumbleShake: crumbleShake ?? autoDiff.crumbleShake,
      crumbleRespawn: crumbleRespawn ?? autoDiff.crumbleRespawn,
      crumbleState: 'solid',
      crumbleTimer: 0,
      blinkPeriod,
      blinkDuty,
      blinkOn: blinkPeriod * blinkDuty,
      blinkWarn,
      blinkPhase,
      blinkPhased: false,
      solid: true,
      cpObj,
    };
    target.platforms.push(plat);
    return plat;
  }

  function addBoostStrip({ x, y, z, w = 2.4, d = 10.0 }) {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float cx = abs(vUv.x - 0.5) * 2.0;
          // Scrolling forward chevrons toward -Z (vUv.y increasing)
          float chev = fract(vUv.y * 5.0 - cx * 0.65 - uTime * 2.4);
          float bar = smoothstep(0.45, 0.72, chev) * smoothstep(0.95, 0.75, chev);
          float edge = smoothstep(1.0, 0.7, cx);
          vec3 col = mix(vec3(0.18, 0.85, 1.0), vec3(0.75, 0.98, 1.0), bar);
          gl_FragColor = vec4(col, (0.22 + bar * 0.62) * edge);
        }
      `,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y + 0.04, z);
    target.parent.add(plane);
    target.boostStrips.push({ x, y, z, w, d, mat });
  }

  function addGrappleOrb({ x, y, z }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 1),
      new THREE.MeshStandardMaterial({
        color: '#ffe999',
        emissive: '#f5a623',
        emissiveIntensity: 1.5,
        roughness: 0.15,
      })
    );
    g.add(core);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.06, 8, 28),
      brassMat
    );
    g.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#7ef6ff', transparent: true, opacity: 0.72 })
    );
    ring2.rotation.x = Math.PI / 3;
    g.add(ring2);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: '#ffe082',
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.scale.set(5.2, 5.2, 1);
    g.add(halo);

    target.parent.add(g);
    target.grappleOrbs.push({ group: g, core, ring1, ring2, pos: new THREE.Vector3(x, y, z) });
  }

  function addSweeper({ x, y, z, armLength = 5.4, speed = 1.65, phase = 0, upper = false }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(upper ? 0.34 : 0.45, upper ? 0.38 : 0.55, upper ? 1.0 : 1.8, 10), brassMat);
    g.add(hub);

    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, armLength * 2, 10),
      upper ? sweeperUpperMat : hazardStoneMat
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.2;
    bar.castShadow = true;
    g.add(bar);

    const capL = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), brassMat);
    capL.position.set(-armLength, 0.2, 0);
    const capR = capL.clone();
    capR.position.x = armLength;
    g.add(capL, capR);

    g.rotation.y = phase;
    target.parent.add(g);
    target.sweepers.push({ group: g, x, y: y + 0.2, z, armLength, speed, angle: phase });
  }

  function addPendulum({ x, pivotY, z, chainLen = 8.0, maxAngle = 0.68, speed = 1.6, phase = 0, blockW = 2.6 }) {
    const pivot = new THREE.Group();
    pivot.position.set(x, pivotY, z);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.2), brassMat);
    pivot.add(crossbar);

    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, chainLen, 6), brassMat);
    rope.position.y = -chainLen * 0.5;
    pivot.add(rope);

    const hammer = new THREE.Mesh(new THREE.BoxGeometry(blockW, 2.2, 1.8), hazardStoneMat);
    hammer.position.y = -chainLen;
    hammer.castShadow = true;
    pivot.add(hammer);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(blockW + 0.14, 0.28, 1.92), brassMat);
    trim.position.y = -chainLen;
    pivot.add(trim);

    target.parent.add(pivot);
    target.pendulums.push({ pivot, x, pivotY, z, chainLen, maxAngle, speed, phase, angle: 0, blockW, blockH: 2.2, blockD: 1.8 });
  }

  const crystalGeo = new THREE.OctahedronGeometry(0.65, 0);
  crystalGeo.scale(0.85, 1.35, 0.85);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#6bf0ff',
    emissive: '#1fa3bf',
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.35,
  });

  function addCrystal(x, y, z, idx) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mesh = new THREE.Mesh(crystalGeo, crystalMat);
    g.add(mesh);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: '#88f4ff',
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.scale.set(3.2, 3.2, 1);
    g.add(halo);
    target.parent.add(g);
    target.crystals.push({ group: g, mesh, baseY: y, phase: idx * 0.6, collected: false, pos: new THREE.Vector3(x, y, z) });
  }

  // ===== HANDCRAFTED 24-STAGE SKY PARKOUR LAYOUT =====

  // Stage 1: Floating Sky Stairs ("云阶初登")
  addPlatform({ x: 0, y: 42, z: 48, w: 10, d: 10, type: 'checkpoint', checkpointIndex: 0, hasUnderside: true });
  const stairs1 = [
    [0, 43.2, 40.5, 4.6, 3.6],
    [0, 44.6, 35.0, 4.4, 3.6],
    [2.4, 46.1, 29.6, 4.2, 3.4],
    [4.6, 47.6, 24.4, 4.0, 3.4],
    [3.0, 49.1, 19.0, 4.0, 3.4],
    [0, 50.6, 13.6, 4.4, 3.6],
  ];
  stairs1.forEach(([sx, sy, sz, sw, sd], i) => {
    addPlatform({ x: sx, y: sy, z: sz, w: sw, d: sd, type: 'stair', hasUnderside: i % 2 === 0 });
    if (i === 1 || i === 3 || i === 5) addCrystal(sx, sy + 2.4, sz, i);
  });

  addPlatform({ x: 0, y: 51.4, z: 4.5, w: 9.5, d: 9.5, type: 'stone', hasUnderside: true });
  addSweeper({ x: 0, y: 52.8, z: 4.5, armLength: 4.6, speed: 1.55, phase: 0 });
  addCrystal(0, 54.4, 4.5, 6);

  // Stage 2: Moving Shuttles, Crumbling Flags & Optional Grapple Shortcut ("浮舟断石")
  addPlatform({ x: 0, y: 52.0, z: -6.0, w: 8.5, d: 8.0, type: 'checkpoint', checkpointIndex: 1, hasUnderside: true });
  addPlatform({ x: 0, y: 52.6, z: -15.0, w: 4.6, d: 4.2, type: 'moving', moveAxis: 'x', moveAmp: 5.2, moveSpeed: 1.15, movePhase: 0 });
  addCrystal(0, 55.2, -15.0, 7);
  addPlatform({ x: 0, y: 53.8, z: -24.0, w: 4.4, d: 4.2, type: 'moving', moveAxis: 'x', moveAmp: 5.5, moveSpeed: 1.32, movePhase: Math.PI });
  addPlatform({ x: 0, y: 54.8, z: -32.8, w: 4.4, d: 4.0, type: 'crumble' });
  addCrystal(0, 57.2, -32.8, 8);
  addPlatform({ x: -3.2, y: 56.0, z: -39.6, w: 4.0, d: 3.8, type: 'crumble' });
  // Floating Grapple Orb right above the crumble cluster for stylish aerial zip!
  addGrappleOrb({ x: 0.4, y: 61.2, z: -42.5 });
  addPlatform({ x: 1.8, y: 57.2, z: -46.2, w: 4.0, d: 3.8, type: 'crumble' });
  addCrystal(1.8, 59.8, -46.2, 9);

  // Stage 3: Spring Wind Pads & Sky Leap ("风垫跃迁")
  addPlatform({ x: 0, y: 57.8, z: -55.0, w: 8.8, d: 8.0, type: 'checkpoint', checkpointIndex: 2, hasUnderside: true });
  addPlatform({ x: 0, y: 58.2, z: -63.0, w: 5.4, d: 5.4, type: 'bounce', bouncePower: 34.5, hasUnderside: true });
  addCrystal(0, 67.0, -66.8, 10);
  addCrystal(0, 71.5, -70.6, 11);
  addPlatform({ x: 0, y: 69.5, z: -75.2, w: 9.2, d: 8.6, type: 'stone', hasUnderside: true });
  addSweeper({ x: 0, y: 70.9, z: -75.2, armLength: 4.4, speed: -1.9, phase: 0.5 });

  const spiral = [
    [-6.5, 70.8, -83.5],
    [-10.2, 72.4, -90.0],
    [-7.2, 74.0, -96.5],
    [-1.2, 75.6, -100.5],
    [5.6, 77.2, -100.5],
  ];
  spiral.forEach(([sx, sy, sz], i) => {
    addPlatform({ x: sx, y: sy, z: sz, w: 4.2, d: 4.0, type: 'stair', hasUnderside: i % 2 === 0 });
    if (i === 1 || i === 3) addCrystal(sx, sy + 2.4, sz, 12 + i);
  });

  // Stage 4: Pendulum Causeway + Wind Boost Strip ("天钟悬桥")
  addPlatform({ x: 11.5, y: 78.2, z: -93.0, w: 8.5, d: 8.5, type: 'checkpoint', checkpointIndex: 3, hasUnderside: true });
  addPlatform({ x: 11.5, y: 78.2, z: -112.0, w: 5.4, d: 28.0, type: 'stone', hasUnderside: true });
  addBoostStrip({ x: 11.5, y: 78.9, z: -112.0, w: 2.8, d: 25.0 });
  addPendulum({ x: 11.5, pivotY: 88.2, z: -105.0, chainLen: 7.4, maxAngle: 0.65, speed: 1.55, phase: 0 });
  addCrystal(11.5, 81.2, -112.0, 14);
  addPendulum({ x: 11.5, pivotY: 88.2, z: -119.0, chainLen: 7.4, maxAngle: 0.65, speed: 1.75, phase: Math.PI });
  addCrystal(11.5, 81.2, -124.5, 15);

  // Stage 5: Final Ascent — Crumble + Moving + Spring Pad + Grapple Orb to Summit ("星穹之巅")
  addPlatform({ x: 11.5, y: 79.0, z: -131.5, w: 8.5, d: 8.0, type: 'checkpoint', checkpointIndex: 4, hasUnderside: true });
  addPlatform({ x: 11.5, y: 80.2, z: -139.8, w: 4.0, d: 3.8, type: 'crumble' });
  addPlatform({ x: 11.5, y: 81.6, z: -147.8, w: 4.6, d: 4.2, type: 'moving', moveAxis: 'y', moveAmp: 2.6, moveSpeed: 1.35, movePhase: 0 });
  addCrystal(11.5, 86.2, -147.8, 16);
  addPlatform({ x: 11.5, y: 83.2, z: -156.0, w: 5.2, d: 5.2, type: 'bounce', bouncePower: 35.5, hasUnderside: true });
  addGrappleOrb({ x: 11.5, y: 92.8, z: -162.0 });
  addCrystal(11.5, 93.0, -161.2, 17);
  addPlatform({ x: 11.5, y: 94.5, z: -167.5, w: 6.4, d: 5.6, type: 'stone', hasUnderside: true });
  // The original summit now opens onto seven more trials.
  const gate=(x,y,z,meta={})=>addPlatform({
    x,y,z,w:10,d:9,type:'checkpoint',
    checkpointIndex:meta.wave!=null?meta.wave-1:target.checkpoints.length,
    hasUnderside:true,
    stageNum:meta.stageNum||null,
    stageNameOverride:meta.title||null,
    wave:meta.wave??null,
    endless:meta.endless===true,
  });
  const tile=(x,y,z,type='stone',w=5,d=5,opts={})=>addPlatform({x,y,z,w,d,type,...opts});
  const gem=(x,y,z)=>addCrystal(x,y,z,target.crystals.length);
  const shuttle=(x,y,z,amp,speed,phase=0,axis='x',opts={})=>
    tile(x,y,z,'moving',opts.w??5.4,opts.d??4.8,{moveAxis:axis,moveAmp:amp,moveSpeed:speed,movePhase:phase,...opts});
  const drum=(x,y,z,speed)=>{
    tile(x,y,z,'stone',9,8,{hasUnderside:true});
    addSweeper({x,y:y+1.4,z,armLength:4.3,speed});
  };
  const spring=(x,y,z)=>tile(x,y,z,'bounce',5.6,5.6,{bouncePower:33});

  gate(11.5,95.4,-181);
  for(let i=0;i<5;i++){
    const z=-190-i*7.5,y=96+i*.7;
    tile(7,y,z,'crumble',4.7,4.6);
    if(i%2===0){gem(7,y+2.4,z);tile(16,y,z,'stone',5.1,5.1);}
    else shuttle(16,y,z,2.7,1.55,i);
  }
  gate(11.5,99.4,-229);
  drum(10,100,-239,1.85); gem(10,103,-239);
  tile(5,101,-248,'stair');
  drum(0,102,-257,-2.1); gem(0,105,-257);
  tile(-5,103,-266,'stair');
  drum(-9,104,-275,2.45); gem(-9,107,-275);

  gate(-9,105,-285);
  spring(-9,105.5,-294); gem(-9,115,-298);
  tile(-9,115,-307,'stone',9,9,{hasUnderside:true});
  tile(-4,116,-315,'crumble');
  spring(0,116.5,-322); gem(0,126,-326);
  tile(0,126,-335,'stone',9,9,{hasUnderside:true});

  gate(0,127,-345);
  for(let i=0;i<2;i++){
    const x=i?4:0,z=-360-i*31;
    tile(x,127,z,'stone',5.8,21);
    addBoostStrip({x,y:127.7,z,w:3.8,d:19});
    addPendulum({x,z:z+4,pivotY:137,chainLen:7.7,maxAngle:.83,speed:1.88+i*.3,phase:i});
    addPendulum({x,z:z-5,pivotY:137,chainLen:7.7,maxAngle:.84,speed:2.1,phase:2+i});
    tile(x,127,z-15,'crumble',4.5,4.2);
    gem(x,129.5,z-1); gem(x,129.5,z-15);
  }
  gate(4,127,-414);
  tile(4,128,-423,'stair',5,6);
  addGrappleOrb({x:4,y:134,z:-433}); gem(4,134.6,-433);
  tile(4,131,-442,'stone',7,7);
  shuttle(0,132,-451,2.8,1.8); gem(0,134.5,-451);
  tile(-4,133,-460,'crumble',5,5);
  addGrappleOrb({x:-4,y:139,z:-470}); gem(-4,139.6,-470);
  tile(-4,136,-479,'stone',7,7);

  gate(-4,137,-489);
  shuttle(-4,137,-498,3.2,1.7);
  shuttle(0,138,-506,1.4,1.4,0,'y'); gem(0,140,-506);
  tile(4,139,-514,'crumble',4.4,4.4);
  shuttle(4,140,-522,3.1,1.9,Math.PI); gem(4,142.5,-522);
  shuttle(0,141,-530,1.6,1.7,1,'z');
  tile(-4,142,-538,'crumble',4.4,4.4); gem(-4,144.5,-538);

  gate(-4,143,-547);
  drum(-4,144,-557,2.65); gem(-4,147,-557);
  tile(0,145,-566,'crumble',4.3,4.3);
  shuttle(3,146,-574,2.8,1.9); gem(3,148.5,-574);
  spring(3,147,-582); gem(3,156,-587);
  tile(3,156,-595,'stone',8,8,{hasUnderside:true});
  tile(0,157,-604,'crumble',4.6,4.8);
  addGrappleOrb({x:0,y:163,z:-614}); gem(0,163.5,-614);
  tile(0,160,-623,'stone',6,7);
  drum(0,161,-633,-2.8); gem(0,164,-633);
  // Chapters 13–24. The old summit becomes a checkpoint. The new
  // orbital ferries trace their route over a fixed luminous ring.
  function orbit(x, y, z, radius, speed, phase = 0, opts = {}) {
    const ring = new THREE.Mesh(trackGeo, trackMat);
    ring.scale.setScalar(radius);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y - 0.85, z);
    target.parent.add(ring);
    shuttle(x, y, z, radius, speed, phase, 'orbit', opts);
  }
  function helix(x, y, z, radius, ampY, speed, phase = 0, opts = {}) {
    const ring = new THREE.Mesh(trackGeo, helixTrackMat);
    ring.scale.setScalar(radius);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y - 0.85, z);
    target.parent.add(ring);
    shuttle(x, y, z, radius, speed, phase, 'helix', { moveAmpY: ampY, ...opts });
  }
  function hammer(x, y, z, speed, phase = 0, maxAngle = 0.89, blockW = 2.6) {
    addPendulum({ x, z, pivotY: y + 10, chainLen: 7.7, maxAngle, speed, phase, blockW });
  }
  function hook(x, y, z) {
    addGrappleOrb({ x, y, z });
    gem(x, y + 0.6, z);
  }
  function sprint(x, y, z, w = 5.4, d = 18) {
    tile(x, y, z, 'stone', w, d);
    addBoostStrip({ x, y: y + 0.7, z, w: Math.max(2.6, w - 1.6), d: Math.max(8, d - 2) });
  }
  function blink(x, y, z, w = 4.6, d = 4.6, opts = {}) {
    return tile(x, y, z, 'blink', w, d, opts);
  }
  function twinDrum(x, y, z, speed1, speed2) {
    tile(x, y, z, 'stone', 8.8, 8.2, { hasUnderside: true });
    addSweeper({ x, y: y + 1.4, z, armLength: 4.3, speed: speed1, phase: 0 });
    addSweeper({ x, y: y + 2.0, z, armLength: 4.0, speed: speed2, phase: Math.PI * 0.5, upper: true });
  }

  // 13. Descend a crescent of unstable steps, then reverse the turn.
  gate(0,162,-645);
  const crescent=[-5,-10,-13,-13,-10,-5,0];
  crescent.forEach((x,i)=>{
    const y=161-i*1.4,z=-655-9*i;
    tile(x,y,z,i%3===0?'stone':'crumble',4.8,5);
    if(i%3===1||i===6) gem(x,y+2.4,z);
  });

  // 14. Coast from one orbit into the next at their closest approach.
  gate(4,153,-719);
  orbit(4,154,-730,2.7,1.25);
  tile(1,155,-740,'stone',6,6);
  orbit(-2,156,-750,3,-1.45,Math.PI);
  orbit(-5,156,-760,3,1.45);
  tile(-8,157,-770,'crumble');
  orbit(-8,158,-780,2.8,-1.65);
  gem(1,157.4,-740); gem(-4,159,-755); gem(-8,159.5,-770);

  // 15. A metered run through two pairs of swinging gates.
  gate(-8,159,-791);
  for(let i=0;i<2;i++){
    const x=-8+5*i,z=-805-33*i;
    sprint(x,159,z);
    hammer(x,159,z+4,2.3,i); hammer(x,159,z-4,2.3,Math.PI/2+i);
    gem(x,161.6,z);
    tile(x+2.5,160,z-15,'crumble',4.5,4.5);
  }
  gem(-.5,162.4,-853);

  // 16. Three spring flights with small lateral corrections.
  gate(0,161,-863);
  for(let i=0;i<3;i++){
    const x=i%2?5:0,z=-872-i*23,y=161+i*10;
    spring(x,y,z);
    gem(x,y+10,z-4);
    tile(5-x,y+9,z-13,'stone',8,7,{hasUnderside:true});
  }

  // 17. The crests of the lifts become the next takeoff points.
  gate(5,191,-941);
  for(let i=0;i<7;i++){
    const x=[9,12,9,5,1,-2,1][i],z=-951-8*i,y=191+i*.85;
    if(i%2===0) shuttle(x,y,z,1.9,1.55,i*1.5,'y');
    else {tile(x,y,z,'crumble',4.3,4.3);gem(x,y+2.4,z);}
  }

  // 18. A chain of grapples separated by shifts of the takeoff lane.
  gate(4,197,-1009);
  for(let i=0;i<3;i++){
    const x=4-i*5,y=198+i*4,z=-1019-i*29;
    tile(x,y,z,i===1?'crumble':'stone',5.5,5.5);
    hook(x,y+6,z-10);
    tile(x,y+3,z-19,'stone',7,7);
  }

  // 19. The hammers guard the approach to narrow sweepers.
  gate(-6,210,-1106);
  tile(-6,210,-1117,'stone',6,7); hammer(-6,210,-1117,2.2);
  drum(-2,211,-1127,2.75); gem(-2,214,-1127);
  tile(3,212,-1136,'crumble',4.2,4.2);
  drum(8,213,-1145,-2.95); gem(8,216,-1145);
  tile(8,214,-1155,'stone',6,7); hammer(8,214,-1155,2.6,2);
  drum(3,215,-1165,3); gem(3,218,-1165);

  // 20. Approach a moving orbit from a side shuttle.
  gate(0,216,-1176);
  shuttle(0,217,-1186,4,1.9);
  orbit(-4,218,-1196,3.1,1.7);
  tile(-8,219,-1206,'crumble'); gem(-8,221.5,-1206);
  shuttle(-4,220,-1215,2.4,1.85,0,'z');
  orbit(0,221,-1225,3.1,-1.7);
  tile(4,222,-1235,'crumble'); gem(4,224.5,-1235);
  shuttle(8,223,-1244,4,2.1,Math.PI);
  gem(8,225.5,-1244);

  // 21. Two downhill sprints sweep into a switchback.
  gate(8,224,-1255);
  sprint(8,224,-1269);
  hammer(8,224,-1271,2.65); gem(8,226.5,-1266);
  tile(4,220,-1286,'stone',6,6);
  tile(-2,217,-1295,'crumble',4.6,5); gem(-2,219.5,-1295);
  sprint(-7,214,-1309);
  hammer(-7,214,-1306,2.8,1); hammer(-7,214,-1314,2.8,2);
  tile(-7,209,-1327,'stone',6,6); gem(-7,211.5,-1327);

  // 22. Follow the falling tiles in a double wave.
  gate(-7,210,-1337);
  [-3,2,7,11,7,2,-3,-7,-3].forEach((x,i)=>{
    const z=-1346-8*i,y=211+i;
    tile(x,y,z,i===4?'stone':'crumble',i===4?6:4.2,4.6);
    if(i%3===1) gem(x,y+2.4,z);
  });

  // 23. Alternate the vertical launch and the long grapple.
  gate(1,220,-1420);
  spring(1,220,-1430); gem(1,230,-1434);
  tile(5,229,-1443,'stone',7,7);
  hook(5,235,-1453);
  tile(5,232,-1462,'stone',7,7);
  orbit(1,233,-1473,2.6,1.8);
  spring(-3,234,-1483); gem(-3,244,-1487);
  tile(-7,243,-1496,'stone',7,7);
  hook(-7,249,-1506);
  tile(-7,246,-1515,'stone',7,7);

  // 24. A final lap with all movement types and an exposed last turn.
  gate(-7,247,-1526);
  sprint(-7,247,-1540);
  hammer(-7,247,-1544,2.7,1);
  tile(-4,248,-1555,'crumble'); gem(-4,250.5,-1555);
  drum(1,249,-1564,3.05);
  shuttle(5,250,-1574,3.5,2.1);
  orbit(7,251,-1585,2.9,-1.8);
  tile(4,252,-1595,'crumble');
  hook(4,258,-1605);
  tile(4,255,-1614,'stone',7,7);
  spring(0,256,-1624); gem(0,266,-1628);
  tile(-4,265,-1637,'stone',7,7);
  drum(-4,266,-1648,-3.1); gem(-4,269,-1648);
  tile(0,267,-1658,'crumble',4.4,4.4);
  // Old Stage 24 summit becomes the broad launch stone opening into Chapters 3 & 4 (Stages 25–48).
  tile(0,268,-1670,'stone',15,14,{hasUnderside:true});

  const builderApi = {
    gate,
    goal: (x, y, z) => tile(x, y, z, 'goal', 15, 14, { hasUnderside: true }),
    tile, gem, shuttle, orbit, helix, blink, drum, twinDrum, spring, hammer, hook, sprint,
  };
  const expansion = buildFormalExpansion(builderApi, { x: 0, y: 268, z: -1670, halfD: 7.0 });
  const formalGoalPos = new THREE.Vector3(
    expansion.goalPlat.x,
    expansion.goalPlat.y + expansion.goalPlat.h * 0.5 + 1.5,
    expansion.goalPlat.z - 1.5
  );

  // Keep the distant course out of the mobile renderer. Section membership
  // uses the fixed layout, independent of each platform's animation phase.
  const sections = new Map();
  for (const piece of [...formalRoot.children]) {
    const section = Math.floor(-piece.position.z / 60);
    if (!sections.has(section)) {
      const group = new THREE.Group();
      sections.set(section, group);
      formalRoot.add(group);
    }
    sections.get(section).add(piece);
  }
  scene.add(root);

  function disposeObjectTree(group) {
    const sharedMats = new Set([stoneMat, woodMat, brassMat, mossTrimMat, bouncePadMat, hazardStoneMat, blinkTrimMat, sweeperUpperMat, undersideMat, trackMat, helixTrackMat, crystalMat]);
    const sharedGeos = new Set([trackGeo, crystalGeo]);
    group.traverse((obj) => {
      if (obj.geometry && !sharedGeos.has(obj.geometry)) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!sharedMats.has(m)) m.dispose();
        }
      }
    });
  }

  function rebuildEndlessFlatLists() {
    endlessActive = {
      platforms: [],
      sweepers: [],
      pendulums: [],
      checkpoints: [],
      crystals: [],
      boostStrips: [],
      grappleOrbs: [],
    };
    const sorted = [...endlessChunks.keys()].sort((a, b) => a - b);
    for (const w of sorted) {
      const c = endlessChunks.get(w);
      endlessActive.platforms.push(...c.platforms);
      endlessActive.sweepers.push(...c.sweepers);
      endlessActive.pendulums.push(...c.pendulums);
      endlessActive.checkpoints.push(...c.checkpoints);
      endlessActive.crystals.push(...c.crystals);
      endlessActive.boostStrips.push(...c.boostStrips);
      endlessActive.grappleOrbs.push(...c.grappleOrbs);
    }
    endlessActive.checkpoints.sort((a, b) => a.wave - b.wave);
  }

  function spawnEndlessWave(wave) {
    const chunkRoot = new THREE.Group();
    endlessRoot.add(chunkRoot);
    const chunk = {
      wave,
      root: chunkRoot,
      parent: chunkRoot,
      platforms: [],
      sweepers: [],
      pendulums: [],
      checkpoints: [],
      crystals: [],
      boostStrips: [],
      grappleOrbs: [],
      minZ: 0,
      maxZ: 0,
      midZ: 0,
    };
    const prevTarget = target;
    target = chunk;
    const startZ = endlessCursor.z;
    const res = buildEndlessWave(builderApi, endlessCursor, wave);
    target = prevTarget;
    endlessCursor = res.cursor;
    chunk.maxZ = startZ;
    chunk.minZ = endlessCursor.z;
    chunk.midZ = (chunk.minZ + chunk.maxZ) * 0.5;
    chunk.stageName = res.stageName;
    endlessChunks.set(wave, chunk);
    endlessMaxBuiltWave = Math.max(endlessMaxBuiltWave, wave);
    return res;
  }

  function ensureEndlessAhead(currentWave) {
    if (!endlessMode) return;
    while (endlessMaxBuiltWave < currentWave + 2) {
      spawnEndlessWave(endlessMaxBuiltWave + 1);
    }
    for (const [w, chunk] of [...endlessChunks.entries()]) {
      if (w < currentWave - 1) {
        endlessRoot.remove(chunk.root);
        disposeObjectTree(chunk.root);
        endlessChunks.delete(w);
      }
    }
    rebuildEndlessFlatLists();
  }

  function enterEndless(startWave = 1) {
    const wave = Math.max(1, Math.floor(startWave));
    for (const chunk of endlessChunks.values()) {
      endlessRoot.remove(chunk.root);
      disposeObjectTree(chunk.root);
    }
    endlessChunks.clear();
    endlessMode = true;
    endlessStartWave = wave;
    endlessMaxBuiltWave = wave - 1;
    endlessCursor = { x: 0, y: 268, z: 0, halfD: 4.5 };
    formalRoot.visible = false;
    endlessRoot.visible = true;
    for (let i = 0; i < 3; i++) spawnEndlessWave(wave + i);
    rebuildEndlessFlatLists();
    const startCp = endlessActive.checkpoints.find((cp) => cp.wave === wave) || endlessActive.checkpoints[0];
    if (startCp) {
      startCp.activated = true;
      startCp.orbMat.color.set('#fff1c2');
      startCp.orbMat.emissive.set('#d47cff');
      startCp.orbMat.emissiveIntensity = 1.65;
    }
    return startCp;
  }

  function exitEndless() {
    if (!endlessMode) return;
    endlessMode = false;
    formalRoot.visible = true;
    endlessRoot.visible = false;
  }

  const activeLists = () => (endlessMode ? endlessActive : formalState);
  const farGoal = new THREE.Vector3(0, 268, -1e9);

  function resetCourse(checkpoint = 0) {
    const lists = activeLists();
    for (const p of lists.platforms) {
      p.crumbleState = 'solid';
      p.crumbleTimer = 0;
      p.blinkPhased = false;
      p.solid = true;
      p.group.visible = true;
      p.group.position.set(p.baseX, p.baseY, p.baseZ);
      p.x = p.baseX; p.y = p.baseY; p.z = p.baseZ;
      p.dx = 0; p.dy = 0; p.dz = 0;
      if (p.type === 'crumble') {
        p.mat.emissive.set('#381e06');
        p.mat.emissiveIntensity = 0.08;
      } else if (p.crumbleOnStep && p.type === 'moving') {
        p.mat.emissive.set('#4a170a');
        p.mat.emissiveIntensity = 0.22;
      } else if (p.type === 'blink') {
        p.mat.opacity = 1;
        p.mat.emissive.set('#3b4fd6');
        p.mat.emissiveIntensity = 0.72;
      }
    }
    for (const cp of lists.checkpoints) {
      cp.activated = endlessMode ? cp.wave <= checkpoint : cp.index <= checkpoint;
      cp.orbMat.color.set(cp.activated ? '#fff1c2' : '#9db6c4');
      cp.orbMat.emissive.set(cp.activated ? (endlessMode ? '#d47cff' : '#ffaa33') : (endlessMode ? '#602e88' : '#2c5b75'));
      cp.orbMat.emissiveIntensity = cp.activated ? 1.65 : 0.55;
    }
    for (const c of lists.crystals) {
      c.collected = false;
      c.group.visible = true;
    }
  }

  return {
    root,
    get isEndless() { return endlessMode; },
    get platforms() { return activeLists().platforms; },
    get sweepers() { return activeLists().sweepers; },
    get pendulums() { return activeLists().pendulums; },
    get checkpoints() { return activeLists().checkpoints; },
    get crystals() { return activeLists().crystals; },
    get boostStrips() { return activeLists().boostStrips; },
    get grappleOrbs() { return activeLists().grappleOrbs; },
    get goalPos() { return endlessMode ? farGoal : formalGoalPos; },
    stageNames: STAGE_NAMES,
    get totalCheckpoints() { return formalState.checkpoints.length; },
    get totalCrystals() { return endlessMode ? endlessActive.crystals.length : formalState.crystals.length; },
    enterEndless,
    exitEndless,
    ensureEndlessAhead,
    getDifficulty(stageNumOrWave, endless = endlessMode) {
      return getStageDifficulty(stageNumOrWave, endless);
    },
    setVisible(v) {
      root.visible = v;
    },
    reset: resetCourse,
    update(dt, elapsed, playerZ = 48) {
      if (endlessMode) {
        for (const chunk of endlessChunks.values()) {
          chunk.root.visible = Math.abs(playerZ - chunk.midZ) < 260;
        }
      } else {
        for (const [i, group] of sections) {
          group.visible = Math.abs(playerZ + i * 60 + 30) < 190;
        }
      }
      if (!root.visible) return;
      const lists = activeLists();
      const near = (z) => Math.abs(playerZ - z) < 210;

      for (const bs of lists.boostStrips) {
        if (near(bs.z)) bs.mat.uniforms.uTime.value = elapsed;
      }

      for (const go of lists.grappleOrbs) {
        if (!near(go.pos.z)) continue;
        go.core.rotation.y += dt * 2.2;
        go.ring1.rotation.y -= dt * 1.6;
        go.ring1.rotation.x += dt * 0.9;
        go.ring2.rotation.z += dt * 2.1;
      }

      for (const p of lists.platforms) {
        if (!near(p.baseZ) && p.crumbleState === 'solid') continue;
        const prevX = p.x, prevY = p.y, prevZ = p.z;

        if (p.type === 'moving' && p.moveAxis) {
          const phase = elapsed * p.moveSpeed + p.movePhase;
          const offset = Math.sin(phase) * p.moveAmp;
          p.x = p.baseX + (p.moveAxis === 'x' || p.moveAxis === 'orbit' || p.moveAxis === 'helix' ? offset : 0);
          p.y = p.baseY + (p.moveAxis === 'y' ? offset : p.moveAxis === 'helix' ? Math.sin(phase * 1.35) * (p.moveAmpY || 1.2) : 0);
          p.z = p.baseZ + (p.moveAxis === 'orbit' || p.moveAxis === 'helix' ? Math.cos(phase) * p.moveAmp : p.moveAxis === 'z' ? offset : 0);
          p.group.position.set(p.x, p.y, p.z);
        }

        if (p.type === 'blink') {
          const u = (((elapsed + p.blinkPhase) % p.blinkPeriod) + p.blinkPeriod) % p.blinkPeriod;
          if (u < p.blinkOn - p.blinkWarn) {
            p.solid = true;
            p.blinkPhased = false;
            p.mat.opacity = 1;
            p.mat.emissive.set('#3b4fd6');
            p.mat.emissiveIntensity = 0.72;
          } else if (u < p.blinkOn) {
            p.solid = true;
            p.blinkPhased = false;
            p.mat.opacity = 0.62 + Math.sin(elapsed * 26) * 0.34;
            p.mat.emissive.set('#d45bff');
            p.mat.emissiveIntensity = 1.05;
          } else {
            p.solid = false;
            p.blinkPhased = true;
            p.mat.opacity = 0.14;
            p.mat.emissive.set('#4b3d82');
            p.mat.emissiveIntensity = 0.25;
          }
        }

        if (p.crumbleOnStep) {
          if (p.crumbleState === 'shaking') {
            p.crumbleTimer += dt;
            p.group.position.x = p.x + Math.sin(elapsed * 52) * 0.14;
            p.group.position.y = p.y;
            p.group.position.z = p.z + Math.cos(elapsed * 46) * 0.14;
            p.mat.emissive.set('#ff6b2b');
            p.mat.emissiveIntensity = 0.58;
            if (p.crumbleTimer > p.crumbleShake) {
              p.crumbleState = 'fallen';
              p.crumbleTimer = 0;
              p.solid = false;
              p.group.visible = false;
            }
          } else if (p.crumbleState === 'fallen') {
            p.crumbleTimer += dt;
            if (p.crumbleTimer > p.crumbleRespawn) {
              p.crumbleState = 'solid';
              p.crumbleTimer = 0;
              p.solid = true;
              p.group.visible = true;
              p.group.position.set(p.x, p.y, p.z);
              p.mat.emissive.set(p.type === 'moving' ? '#4a170a' : '#381e06');
              p.mat.emissiveIntensity = p.type === 'moving' ? 0.22 : 0.08;
            }
          }
        }

        if (p.padRing) {
          p.padRing.position.y = p.h * 0.5 + 0.14 + Math.sin(elapsed * 4.5) * 0.05;
        }

        p.dx = p.x - prevX;
        p.dy = p.y - prevY;
        p.dz = p.z - prevZ;
      }

      for (const s of lists.sweepers) {
        if (!near(s.z)) continue;
        s.angle += s.speed * dt;
        s.group.rotation.y = s.angle;
      }

      for (const pd of lists.pendulums) {
        if (!near(pd.z)) continue;
        pd.angle = Math.sin(elapsed * pd.speed + pd.phase) * pd.maxAngle;
        pd.pivot.rotation.z = pd.angle;
      }

      for (const cp of lists.checkpoints) {
        if (near(cp.pos.z)) cp.orb.rotation.y += dt * (cp.activated ? 2.6 : 0.9);
      }

      for (const c of lists.crystals) {
        if (c.collected || !near(c.pos.z)) continue;
        c.group.position.y = c.baseY + Math.sin(elapsed * 2.4 + c.phase) * 0.35;
        c.mesh.rotation.y += dt * 1.8;
      }
    },
  };
}
