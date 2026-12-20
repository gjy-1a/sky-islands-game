import * as THREE from 'three';
import { createSeededRandom } from '../math/noise.js';

// Five cinematic lighting / atmosphere presets (including Aurora Starry Night!)
export const TIME_PRESETS = [
  {
    id: 'morning',
    label: '晨曦',
    sunElevation: 0.34,
    sunAzimuth: 0.65,
    zenith: new THREE.Color('#275c9e'),
    midSky: new THREE.Color('#6fa8db'),
    horizon: new THREE.Color('#f7d5b2'),
    below: new THREE.Color('#d8e2ee'),
    sunColor: new THREE.Color('#ffe2b0'),
    sunIntensity: 3.1,
    hemiSky: new THREE.Color('#9ec4ed'),
    hemiGround: new THREE.Color('#b69e82'),
    hemiIntensity: 1.05,
    fogColor: new THREE.Color('#ebd5c0'),
    fogDensity: 0.00142,
    cloudTop: new THREE.Color('#fff5e8'),
    cloudTint: new THREE.Color('#c8d6e8'),
    exposure: 1.06,
    starOpacity: 0.0,
    auroraStrength: 0.0,
    rayStrength: 0.24,
  },
  {
    id: 'noon',
    label: '晴昼',
    sunElevation: 0.88,
    sunAzimuth: 0.9,
    zenith: new THREE.Color('#1c5fb8'),
    midSky: new THREE.Color('#5ea3e3'),
    horizon: new THREE.Color('#c9e4f5'),
    below: new THREE.Color('#dbe8f2'),
    sunColor: new THREE.Color('#fff7e6'),
    sunIntensity: 3.35,
    hemiSky: new THREE.Color('#b3d7f7'),
    hemiGround: new THREE.Color('#8e9c8c'),
    hemiIntensity: 1.15,
    fogColor: new THREE.Color('#cce2f0'),
    fogDensity: 0.00122,
    cloudTop: new THREE.Color('#ffffff'),
    cloudTint: new THREE.Color('#b7cde3'),
    exposure: 1.04,
    starOpacity: 0.0,
    auroraStrength: 0.0,
    rayStrength: 0.2,
  },
  {
    id: 'sunset',
    label: '琥珀黄昏',
    sunElevation: 0.16,
    sunAzimuth: 2.35,
    zenith: new THREE.Color('#222a5e'),
    midSky: new THREE.Color('#8d587c'),
    horizon: new THREE.Color('#f4985a'),
    below: new THREE.Color('#5d4c68'),
    sunColor: new THREE.Color('#ffae62'),
    sunIntensity: 3.2,
    hemiSky: new THREE.Color('#d18b88'),
    hemiGround: new THREE.Color('#4d3c52'),
    hemiIntensity: 0.88,
    fogColor: new THREE.Color('#e08f6a'),
    fogDensity: 0.0016,
    cloudTop: new THREE.Color('#ffd3a8'),
    cloudTint: new THREE.Color('#7a6285'),
    exposure: 1.02,
    starOpacity: 0.25,
    auroraStrength: 0.0,
    rayStrength: 0.28,
  },
  {
    id: 'twilight',
    label: '星穹暮蓝',
    sunElevation: 0.06,
    sunAzimuth: 3.65,
    zenith: new THREE.Color('#0c1733'),
    midSky: new THREE.Color('#1d3560'),
    horizon: new THREE.Color('#4a6994'),
    below: new THREE.Color('#16233d'),
    sunColor: new THREE.Color('#b5d0ff'),
    sunIntensity: 1.65,
    hemiSky: new THREE.Color('#6a8ec0'),
    hemiGround: new THREE.Color('#344869'),
    hemiIntensity: 1.05,
    fogColor: new THREE.Color('#334c75'),
    fogDensity: 0.00135,
    cloudTop: new THREE.Color('#9ab6d9'),
    cloudTint: new THREE.Color('#395075'),
    exposure: 1.18,
    starOpacity: 0.95,
    auroraStrength: 0.22,
    rayStrength: 0.06,
  },
  {
    id: 'aurora',
    label: '极光星夜',
    sunElevation: 0.04,
    sunAzimuth: 4.15,
    zenith: new THREE.Color('#060f24'),
    midSky: new THREE.Color('#11264a'),
    horizon: new THREE.Color('#28527a'),
    below: new THREE.Color('#0d1a30'),
    sunColor: new THREE.Color('#9be8ff'),
    sunIntensity: 1.45,
    hemiSky: new THREE.Color('#5798b8'),
    hemiGround: new THREE.Color('#273b59'),
    hemiIntensity: 1.08,
    fogColor: new THREE.Color('#1f3b5c'),
    fogDensity: 0.00125,
    cloudTop: new THREE.Color('#80c4d6'),
    cloudTint: new THREE.Color('#24395c'),
    exposure: 1.22,
    starOpacity: 1.0,
    auroraStrength: 1.0,
    rayStrength: 0.0,
  },
];

export const WEATHER_PRESETS = [
  { id: 'clear', label: '晴空光束' },
  { id: 'petals', label: '落英微风' },
  { id: 'rain', label: '云雨虹桥' },
];

export function createSkySystem(scene, textures, mobile = false) {
  const rand = createSeededRandom(2026);
  const sunDir = new THREE.Vector3(0.5, 0.4, 0.5).normalize();

  // Custom atmospheric scattering sky dome shader with live shimmering Aurora Borealis
  const skyGeo = new THREE.SphereGeometry(1400, 64, 48);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uZenith: { value: TIME_PRESETS[0].zenith.clone() },
      uMidSky: { value: TIME_PRESETS[0].midSky.clone() },
      uHorizon: { value: TIME_PRESETS[0].horizon.clone() },
      uBelow: { value: TIME_PRESETS[0].below.clone() },
      uSunColor: { value: TIME_PRESETS[0].sunColor.clone() },
      uAurora: { value: 0.0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uBelow;
      uniform vec3 uSunColor;
      uniform float uAurora;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.04 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = d.y;

        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.18, 0.92, h);
          col = mix(uHorizon, uMidSky, t1);
          col = mix(col, uZenith, t2);
        } else {
          col = mix(uHorizon, uBelow, smoothstep(0.0, -0.45, h));
        }

        // High cirrus clouds
        if (h > 0.03) {
          vec2 uv = d.xz / (h + 0.22) * 1.45 + vec2(uTime * 0.004, uTime * 0.0018);
          float wisp = smoothstep(0.50, 0.84, fbm(uv * 1.3));
          float fade = smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.75, 1.0, h) * 0.35);
          float sunSide = pow(max(dot(d, normalize(uSunDir)), 0.0001), 3.0);
          vec3 cloudCol = mix(uHorizon * 1.06, uSunColor * 1.15, 0.35 + sunSide * 0.55);
          col = mix(col, cloudCol, wisp * fade * 0.34);
        }

        // Shimmering Aurora Borealis curtains in upper sky
        if (uAurora > 0.01 && h > 0.06) {
          vec2 auv = d.xz / (h + 0.32);
          float wave = sin(auv.x * 2.4 + uTime * 0.22 + fbm(auv * 1.6 + uTime * 0.04) * 4.5);
          float ribbon1 = exp(-abs(wave) * 3.8);
          float wave2 = cos(auv.y * 2.1 - uTime * 0.17 + fbm(auv * 2.2 - uTime * 0.03) * 3.8);
          float ribbon2 = exp(-abs(wave2) * 4.4);
          float streaks = 0.55 + 0.45 * vnoise(vec2(atan(d.z, d.x) * 28.0, h * 8.0 - uTime * 0.35));
          float mask = smoothstep(0.06, 0.28, h) * smoothstep(0.95, 0.42, h);
          vec3 aurCol1 = mix(vec3(0.12, 0.95, 0.68), vec3(0.26, 0.62, 1.0), smoothstep(0.15, 0.65, h));
          vec3 aurCol2 = vec3(0.68, 0.32, 0.96);
          vec3 aur = (aurCol1 * ribbon1 + aurCol2 * ribbon2 * 0.72) * streaks * mask;
          col += aur * uAurora * 0.78;
        }

        // Mie forward scattering haze & crisp realistic sun/moon disc
        float sunCos = max(dot(d, normalize(uSunDir)), 0.0001);
        float haze = pow(sunCos, 6.0) * 0.28;
        float corona = pow(sunCos, 96.0) * 0.62;
        float disc = smoothstep(0.99958, 0.99985, sunCos) * 2.4;
        col += uSunColor * (haze + corona + disc);

        float horizBand = exp(-abs(h) * 10.0) * pow(sunCos, 2.5) * 0.22;
        col += uSunColor * horizBand;

        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.009;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  // Starfield
  const starCount = 1100;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(rand() * 0.85 + 0.15);
    const r = 1100;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#f2f7ff',
    map: textures.glowSprite,
    size: 7.5,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Shooting stars / meteors during twilight & aurora night
  const meteorGeo = new THREE.BufferGeometry();
  meteorGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const meteorMat = new THREE.LineBasicMaterial({
    color: '#e6fbff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const meteorLine = new THREE.Line(meteorGeo, meteorMat);
  meteorLine.frustumCulled = false;
  scene.add(meteorLine);
  const meteorState = {
    active: false,
    timer: 3.5,
    life: 0,
    maxLife: 0.9,
    start: new THREE.Vector3(),
    vel: new THREE.Vector3(),
  };

  // Lights
  const sunLight = new THREE.DirectionalLight('#ffe2b0', 3.1);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = mobile ? 1024 : 2048;
  sunLight.shadow.mapSize.height = mobile ? 1024 : 2048;
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 700;
  const sBound = 240;
  sunLight.shadow.camera.left = -sBound;
  sunLight.shadow.camera.right = sBound;
  sunLight.shadow.camera.top = sBound;
  sunLight.shadow.camera.bottom = -sBound;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.08;
  scene.add(sunLight, sunLight.target);

  const hemiLight = new THREE.HemisphereLight('#9ec4ed', '#b69e82', 1.05);
  scene.add(hemiLight);

  const bounceLight = new THREE.DirectionalLight('#c4dcf5', 0.55);
  bounceLight.position.set(-100, -140, -60);
  scene.add(bounceLight);

  scene.fog = new THREE.FogExp2('#ebd5c0', 0.00142);

  // Lower animated shader cloud sea plane
  const cloudSeaGeo = new THREE.PlaneGeometry(2400, 2400, 96, 96);
  cloudSeaGeo.rotateX(-Math.PI / 2);
  const cloudSeaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: TIME_PRESETS[0].cloudTop.clone() },
      uShadowColor: { value: TIME_PRESETS[0].cloudTint.clone() },
      uHorizonColor: { value: TIME_PRESETS[0].horizon.clone() },
      uSunDir: { value: sunDir.clone() },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vWorldXZ;
      varying float vHeight;
      varying float vDist;

      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.05 + vec2(3.1, 5.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vUv = uv;
        vec3 pos = position;
        vWorldXZ = (modelMatrix * vec4(pos, 1.0)).xz;
        vec2 nUv = vWorldXZ * 0.0085 + vec2(uTime * 0.012, uTime * 0.006);
        float billows = fbm(nUv) * 26.0 + fbm(nUv * 2.2 - uTime * 0.008) * 10.0;
        pos.y += billows - 12.0;
        vHeight = billows / 36.0;
        vDist = length(pos.xz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uShadowColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec2 vWorldXZ;
      varying float vHeight;
      varying float vDist;

      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.04 + vec2(7.3, 2.9);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 dUv = vWorldXZ * 0.015 + vec2(uTime * 0.012, uTime * 0.006);
        float fluff = fbm(dUv) * 0.62 + fbm(dUv * 2.15 - vec2(uTime * 0.008, 0.0)) * 0.38;
        float ridge = smoothstep(0.20, 0.84, vHeight * 0.58 + fluff * 0.58);
        vec3 col = mix(uShadowColor * 1.12, uTopColor, ridge);

        vec3 viewXZ = normalize(vec3(vWorldXZ.x, 20.0, vWorldXZ.y));
        float silver = pow(max(dot(viewXZ, normalize(uSunDir)), 0.0001), 4.0) * smoothstep(0.45, 0.90, fluff) * 0.25;
        col += uTopColor * silver;

        float distFade = smoothstep(260.0, 1060.0, vDist);
        col = mix(col, uHorizonColor, distFade);
        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.006;
        float alpha = 1.0 - smoothstep(950.0, 1180.0, vDist);
        gl_FragColor = vec4(col, alpha * 0.95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const cloudSea = new THREE.Mesh(cloudSeaGeo, cloudSeaMat);
  cloudSea.position.y = -76;
  scene.add(cloudSea);

  // Volumetric-feeling drifting cloud clusters
  const cloudGroup = new THREE.Group();
  const cloudClusters = [];
  const topMatBase = new THREE.SpriteMaterial({
    map: textures.cloudPuff,
    color: TIME_PRESETS[0].cloudTop.clone(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const shadeMatBase = new THREE.SpriteMaterial({
    map: textures.cloudPuff,
    color: TIME_PRESETS[0].cloudTint.clone(),
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });

  for (let c = 0; c < 46; c++) {
    const cluster = new THREE.Group();
    const isLow = c < 28;
    const angle = (c / (isLow ? 28 : 18)) * Math.PI * 2 + (rand() - 0.5) * 0.65;
    const dist = isLow ? 70 + rand() * 380 : 185 + rand() * 360;
    const y = isLow ? -62 + rand() * 32 : 12 + rand() * 88;
    cluster.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
    const speed = 1.2 + rand() * 2.4;
    const puffCount = 5 + Math.floor(rand() * 4);

    for (let p = 0; p < puffCount; p++) {
      const isBottom = p < 2;
      const mat = isBottom ? shadeMatBase : topMatBase;
      const sprite = new THREE.Sprite(mat);
      const w = (isLow ? 52 : 40) + rand() * (isLow ? 48 : 34);
      const h = w * (0.42 + rand() * 0.16);
      sprite.scale.set(w, h, 1);
      sprite.position.set(
        (rand() - 0.5) * 44,
        isBottom ? -4 - rand() * 5 : rand() * 10,
        (rand() - 0.5) * 28
      );
      if (!mobile || p < 4) cluster.add(sprite);
    }

    cloudClusters.push({ group: cluster, speed });
    cloudGroup.add(cluster);
  }
  scene.add(cloudGroup);

  // ===== WEATHER 1: VOLUMETRIC GOLDEN SUNBEAM GOD-RAYS =====
  const godRayGroup = new THREE.Group();
  const godRayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: TIME_PRESETS[0].sunColor.clone() },
      uStrength: { value: 0.22 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float edge = max(0.0, sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265));
        float vertical = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float shimmer = 0.8 + 0.2 * sin(vUv.x * 14.0 + uTime * 0.8);
        float alpha = (edge > 0.001 ? pow(edge, 2.2) : 0.0) * vertical * shimmer * uStrength;
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const rayConfigs = [
    [-45, 75, -35, 38, 220],
    [38, 82, -20, 44, 240],
    [-52, 92, 74, 42, 240],
    [72, 74, 54, 34, 210],
    [-78, 85, 42, 40, 230],
  ];
  const rayMeshes = rayConfigs.map(([x, y, z, w, h]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), godRayMat);
    m.position.set(x, y, z);
    godRayGroup.add(m);
    return m;
  });
  scene.add(godRayGroup);

  // ===== WEATHER 2: SPIRIT PETAL BREEZE (camera-following swirling blossom box) =====
  const PETAL_COUNT = 240;
  const petalPositions = new Float32Array(PETAL_COUNT * 3);
  const petalDrift = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    petalPositions[i * 3] = (rand() - 0.5) * 110;
    petalPositions[i * 3 + 1] = (rand() - 0.5) * 65;
    petalPositions[i * 3 + 2] = (rand() - 0.5) * 110;
    petalDrift.push({
      vx: 3.5 + rand() * 3.8,
      vy: -(1.4 + rand() * 1.9),
      vz: (rand() - 0.5) * 2.8,
      phase: rand() * Math.PI * 2,
    });
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  const petalMat = new THREE.PointsMaterial({
    map: textures.petalSprite,
    size: 1.55,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const petalPoints = new THREE.Points(petalGeo, petalMat);
  petalPoints.frustumCulled = false;
  petalPoints.visible = false;
  scene.add(petalPoints);

  // ===== WEATHER 3: MISTY SUN-SHOWER RAIN + GIANT 3D GLSL RAINBOW BRIDGE =====
  const RAIN_COUNT = 520;
  const rainPositions = new Float32Array(RAIN_COUNT * 6); // 2 vertices per rain streak
  const rainSeeds = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (rand() - 0.5) * 130;
    const ry = (rand() - 0.5) * 80;
    const rz = (rand() - 0.5) * 130;
    rainSeeds.push({ x: rx, y: ry, z: rz, speed: 44 + rand() * 18 });
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#d9eeff',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  scene.add(rainLines);

  // Majestic 7-band 3D Rainbow Arc spanning over the floating islands!
  const rainbowGeo = new THREE.RingGeometry(185, 212, 72, 1, 0, Math.PI);
  const rainbowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0.0 } },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vPos;

      vec3 spectral(float t) {
        vec3 c1 = vec3(0.56, 0.22, 0.95); // violet inner
        vec3 c2 = vec3(0.18, 0.65, 1.00); // cyan-blue
        vec3 c3 = vec3(0.24, 0.92, 0.48); // emerald
        vec3 c4 = vec3(1.00, 0.86, 0.22); // gold
        vec3 c5 = vec3(1.00, 0.32, 0.24); // red outer
        if (t < 0.25) return mix(c1, c2, t * 4.0);
        if (t < 0.50) return mix(c2, c3, (t - 0.25) * 4.0);
        if (t < 0.75) return mix(c3, c4, (t - 0.50) * 4.0);
        return mix(c4, c5, (t - 0.75) * 4.0);
      }

      void main() {
        float r = length(vPos);
        float t = clamp((r - 185.0) / 27.0, 0.0, 1.0);
        float softBand = max(0.0, sin(t * 3.14159265));
        float footFade = smoothstep(0.0, 55.0, vPos.y);
        vec3 col = spectral(t);
        float bandAlpha = softBand > 0.001 ? pow(softBand, 1.35) : 0.0;
        gl_FragColor = vec4(col, bandAlpha * footFade * uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const rainbowMesh = new THREE.Mesh(rainbowGeo, rainbowMat);
  rainbowMesh.position.set(-22, -45, -62);
  rainbowMesh.rotation.y = 0.48;
  rainbowMesh.visible = false;
  scene.add(rainbowMesh);

  // State blending
  let targetIndex = 0;
  let weatherIndex = 0; // 0: clear, 1: petals, 2: rain

  const current = {
    zenith: TIME_PRESETS[0].zenith.clone(),
    midSky: TIME_PRESETS[0].midSky.clone(),
    horizon: TIME_PRESETS[0].horizon.clone(),
    below: TIME_PRESETS[0].below.clone(),
    sunColor: TIME_PRESETS[0].sunColor.clone(),
    sunIntensity: TIME_PRESETS[0].sunIntensity,
    hemiSky: TIME_PRESETS[0].hemiSky.clone(),
    hemiGround: TIME_PRESETS[0].hemiGround.clone(),
    hemiIntensity: TIME_PRESETS[0].hemiIntensity,
    fogColor: TIME_PRESETS[0].fogColor.clone(),
    fogDensity: TIME_PRESETS[0].fogDensity,
    cloudTop: TIME_PRESETS[0].cloudTop.clone(),
    cloudTint: TIME_PRESETS[0].cloudTint.clone(),
    sunElevation: TIME_PRESETS[0].sunElevation,
    sunAzimuth: TIME_PRESETS[0].sunAzimuth,
    exposure: TIME_PRESETS[0].exposure,
    starOpacity: TIME_PRESETS[0].starOpacity,
    auroraStrength: TIME_PRESETS[0].auroraStrength,
    rayStrength: TIME_PRESETS[0].rayStrength,
  };

  function setTimePreset(index, instant = false) {
    targetIndex = ((index % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
    if (instant) applyBlend(1);
    return TIME_PRESETS[targetIndex];
  }

  function setWeatherPreset(index) {
    weatherIndex = ((index % WEATHER_PRESETS.length) + WEATHER_PRESETS.length) % WEATHER_PRESETS.length;
    petalPoints.visible = weatherIndex === 1;
    rainLines.visible = weatherIndex === 2;
    rainbowMesh.visible = weatherIndex === 2;
    return WEATHER_PRESETS[weatherIndex];
  }

  function applyBlend(alpha) {
    const t = TIME_PRESETS[targetIndex];
    current.zenith.lerp(t.zenith, alpha);
    current.midSky.lerp(t.midSky, alpha);
    current.horizon.lerp(t.horizon, alpha);
    current.below.lerp(t.below, alpha);
    current.sunColor.lerp(t.sunColor, alpha);
    current.hemiSky.lerp(t.hemiSky, alpha);
    current.hemiGround.lerp(t.hemiGround, alpha);
    current.fogColor.lerp(t.fogColor, alpha);
    current.cloudTop.lerp(t.cloudTop, alpha);
    current.cloudTint.lerp(t.cloudTint, alpha);

    current.sunIntensity += (t.sunIntensity - current.sunIntensity) * alpha;
    current.hemiIntensity += (t.hemiIntensity - current.hemiIntensity) * alpha;
    current.fogDensity += (t.fogDensity - current.fogDensity) * alpha;
    current.sunElevation += (t.sunElevation - current.sunElevation) * alpha;
    current.sunAzimuth += (t.sunAzimuth - current.sunAzimuth) * alpha;
    current.exposure += (t.exposure - current.exposure) * alpha;
    current.starOpacity += (t.starOpacity - current.starOpacity) * alpha;
    current.auroraStrength += (t.auroraStrength - current.auroraStrength) * alpha;
    current.rayStrength += (t.rayStrength - current.rayStrength) * alpha;

    const elev = current.sunElevation;
    const azim = current.sunAzimuth;
    sunDir.set(
      Math.cos(elev) * Math.cos(azim),
      Math.sin(elev),
      Math.cos(elev) * Math.sin(azim)
    ).normalize();

    sunLight.position.copy(sunDir).multiplyScalar(320);
    sunLight.color.copy(current.sunColor);
    sunLight.intensity = current.sunIntensity;

    hemiLight.color.copy(current.hemiSky);
    hemiLight.groundColor.copy(current.hemiGround);
    hemiLight.intensity = current.hemiIntensity;

    scene.fog.color.copy(current.fogColor);
    scene.fog.density = current.fogDensity * (weatherIndex === 2 ? 1.18 : 1.0);

    skyMat.uniforms.uSunDir.value.copy(sunDir);
    skyMat.uniforms.uZenith.value.copy(current.zenith);
    skyMat.uniforms.uMidSky.value.copy(current.midSky);
    skyMat.uniforms.uHorizon.value.copy(current.horizon);
    skyMat.uniforms.uBelow.value.copy(current.below);
    skyMat.uniforms.uSunColor.value.copy(current.sunColor);
    skyMat.uniforms.uAurora.value = current.auroraStrength;

    cloudSeaMat.uniforms.uTopColor.value.copy(current.cloudTop);
    cloudSeaMat.uniforms.uShadowColor.value.copy(current.cloudTint);
    cloudSeaMat.uniforms.uHorizonColor.value.copy(current.horizon);
    cloudSeaMat.uniforms.uSunDir.value.copy(sunDir);

    topMatBase.color.copy(current.cloudTop);
    shadeMatBase.color.copy(current.cloudTint);
    starMat.opacity = current.starOpacity;

    godRayMat.uniforms.uColor.value.copy(current.sunColor);
    godRayMat.uniforms.uStrength.value = weatherIndex === 0 ? current.rayStrength : current.rayStrength * 0.35;
    godRayGroup.visible = current.rayStrength > 0.02;
  }

  applyBlend(1);

  return {
    sunLight,
    sunDir,
    presets: TIME_PRESETS,
    weatherPresets: WEATHER_PRESETS,
    getPresetIndex: () => targetIndex,
    getWeatherIndex: () => weatherIndex,
    getCurrentExposure: () => current.exposure,
    setTimePreset,
    setWeatherPreset,
    update(dt, elapsed, renderer, cameraPos) {
      skyMat.uniforms.uTime.value = elapsed;
      cloudSeaMat.uniforms.uTime.value = elapsed;
      godRayMat.uniforms.uTime.value = elapsed;
      applyBlend(Math.min(1, dt * 1.9));
      if (renderer) renderer.toneMappingExposure = current.exposure;

      // The extended course runs past the original 1400 m sky dome. Follow
      // the camera even on the first frame after jumping to a distant stage.
      if(cameraPos){
        skyMesh.position.copy(cameraPos);
        stars.position.copy(cameraPos);
        meteorLine.position.copy(cameraPos);
        cloudSea.position.x=Math.round(cameraPos.x/25)*25;
        cloudSea.position.z=Math.round(cameraPos.z/25)*25;
        // Keep some parallax in distant banks while leaving the home islands fixed.
        const farZ=Math.min(0,cameraPos.z+220);
        cloudGroup.position.z=farZ*.96;
        cloudGroup.position.y=Math.min(135,-farZ*.13);
        sunLight.target.position.set(0,Math.max(0,cameraPos.y-90),Math.min(0,cameraPos.z+100));
        sunLight.position.add(sunLight.target.position);
      }

      // Orient volumetric sunbeam billboards toward camera horizontally while tilting toward sunDir
      if (cameraPos && godRayGroup.visible) {
        for (const m of rayMeshes) {
          const ang = Math.atan2(cameraPos.x - m.position.x, cameraPos.z - m.position.z);
          m.rotation.set(-sunDir.z * 0.38, ang, sunDir.x * 0.38);
        }
      }

      // Shooting stars when night stars are visible
      if (current.starOpacity > 0.45) {
        if (!meteorState.active) {
          meteorState.timer -= dt;
          if (meteorState.timer <= 0) {
            meteorState.active = true;
            meteorState.life = 0;
            meteorState.maxLife = 0.75 + Math.random() * 0.45;
            const a = Math.random() * Math.PI * 2;
            meteorState.start.set(Math.cos(a) * 650, 320 + Math.random() * 260, Math.sin(a) * 650);
            meteorState.vel.set(-Math.sin(a) * 420, -210, Math.cos(a) * 420);
          }
        } else {
          meteorState.life += dt;
          const t = meteorState.life / meteorState.maxLife;
          if (t >= 1) {
            meteorState.active = false;
            meteorState.timer = 2.6 + Math.random() * 4.5;
            meteorMat.opacity = 0;
          } else {
            const headX = meteorState.start.x + meteorState.vel.x * meteorState.life;
            const headY = meteorState.start.y + meteorState.vel.y * meteorState.life;
            const headZ = meteorState.start.z + meteorState.vel.z * meteorState.life;
            const mp = meteorGeo.attributes.position.array;
            mp[0] = headX; mp[1] = headY; mp[2] = headZ;
            mp[3] = headX - meteorState.vel.x * 0.14;
            mp[4] = headY - meteorState.vel.y * 0.14;
            mp[5] = headZ - meteorState.vel.z * 0.14;
            meteorGeo.attributes.position.needsUpdate = true;
            meteorMat.opacity = Math.sin(t * Math.PI) * current.starOpacity;
          }
        }
      } else {
        meteorMat.opacity = 0;
      }

      // Drift cloud clusters
      for (const c of cloudClusters) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 520) c.group.position.x = -520;
      }

      const cx = cameraPos ? cameraPos.x : 0;
      const cy = cameraPos ? cameraPos.y : 30;
      const cz = cameraPos ? cameraPos.z : 0;

      // Update swirling Spirit Petals around camera
      if (petalPoints.visible) {
        for (let i = 0; i < PETAL_COUNT; i++) {
          const d = petalDrift[i];
          let px = petalPositions[i * 3] + (d.vx + Math.sin(elapsed * 1.8 + d.phase) * 1.5) * dt;
          let py = petalPositions[i * 3 + 1] + d.vy * dt;
          let pz = petalPositions[i * 3 + 2] + (d.vz + Math.cos(elapsed * 1.5 + d.phase) * 1.4) * dt;
          if (px - cx > 55) px -= 110; else if (px - cx < -55) px += 110;
          if (py - cy > 32) py -= 64; else if (py - cy < -32) py += 64;
          if (pz - cz > 55) pz -= 110; else if (pz - cz < -55) pz += 110;
          petalPositions[i * 3] = px;
          petalPositions[i * 3 + 1] = py;
          petalPositions[i * 3 + 2] = pz;
        }
        petalGeo.attributes.position.needsUpdate = true;
      }

      // Update Sun-Shower Rain + Rainbow glow
      if (rainLines.visible) {
        const targetRb = 0.42 * (0.35 + 0.65 * (1 - current.starOpacity * 0.55));
        rainbowMat.uniforms.uOpacity.value += (targetRb - rainbowMat.uniforms.uOpacity.value) * Math.min(1, dt * 3);
        for (let i = 0; i < RAIN_COUNT; i++) {
          const r = rainSeeds[i];
          r.y -= r.speed * dt;
          r.x += 5.5 * dt;
          if (r.y - cy < -40) r.y += 80;
          if (r.y - cy > 40) r.y -= 80;
          if (r.x - cx > 65) r.x -= 130; else if (r.x - cx < -65) r.x += 130;
          if (r.z - cz > 65) r.z -= 130; else if (r.z - cz < -65) r.z += 130;
          const idx = i * 6;
          rainPositions[idx] = r.x;
          rainPositions[idx + 1] = r.y;
          rainPositions[idx + 2] = r.z;
          rainPositions[idx + 3] = r.x - 0.35;
          rainPositions[idx + 4] = r.y + 2.4;
          rainPositions[idx + 5] = r.z;
        }
        rainGeo.attributes.position.needsUpdate = true;
      } else {
        rainbowMat.uniforms.uOpacity.value = 0;
      }
    },
  };
}
