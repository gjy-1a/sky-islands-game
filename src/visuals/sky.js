import * as THREE from 'three';
import { createSeededRandom } from '../math/noise.js';

// Four cinematic lighting / atmosphere presets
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
    fogDensity: 0.00145,
    cloudTop: new THREE.Color('#fff5e8'),
    cloudTint: new THREE.Color('#c8d6e8'),
    exposure: 1.08,
    starOpacity: 0.0,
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
    fogDensity: 0.00125,
    cloudTop: new THREE.Color('#ffffff'),
    cloudTint: new THREE.Color('#b7cde3'),
    exposure: 1.06,
    starOpacity: 0.0,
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
    hemiIntensity: 0.85,
    fogColor: new THREE.Color('#e08f6a'),
    fogDensity: 0.00165,
    cloudTop: new THREE.Color('#ffd3a8'),
    cloudTint: new THREE.Color('#7a6285'),
    exposure: 1.02,
    starOpacity: 0.25,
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
    exposure: 1.22,
    starOpacity: 0.95,
  },
];

export function createSkySystem(scene, textures) {
  const rand = createSeededRandom(2026);
  const sunDir = new THREE.Vector3(0.5, 0.4, 0.5).normalize();

  // Custom atmospheric scattering sky dome shader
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
      uniform float uTime;
      varying vec3 vWorldDir;

      // True smooth 2D Simplex-like rotated noise (zero grid squares, zero sin-hash precision artifacts!)
      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); // quintic smooth curve!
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

        // Subtle high cirrus clouds
        if (h > 0.03) {
          vec2 uv = d.xz / (h + 0.22) * 1.45 + vec2(uTime * 0.004, uTime * 0.0018);
          float wisp = smoothstep(0.50, 0.84, fbm(uv * 1.3));
          float fade = smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.75, 1.0, h) * 0.35);
          float sunSide = pow(max(dot(d, normalize(uSunDir)), 0.0), 3.0);
          vec3 cloudCol = mix(uHorizon * 1.06, uSunColor * 1.15, 0.35 + sunSide * 0.55);
          col = mix(col, cloudCol, wisp * fade * 0.34);
        }

        // Mie forward scattering haze & crisp realistic sun/moon disc
        float sunCos = max(dot(d, normalize(uSunDir)), 0.0);
        float haze = pow(sunCos, 6.0) * 0.28;
        float corona = pow(sunCos, 96.0) * 0.62;
        float disc = smoothstep(0.99958, 0.99985, sunCos) * 2.4;
        col += uSunColor * (haze + corona + disc);

        // Soft warm band near horizon facing sun
        float horizBand = exp(-abs(h) * 10.0) * pow(sunCos, 2.5) * 0.22;
        col += uSunColor * horizBand;

        // Subtle dithering prevents 8-bit sky gradient banding
        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.009;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  // Subtle starfield visible during twilight / sunset
  const starCount = 900;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(rand() * 0.85 + 0.15); // upper hemisphere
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

  // Lights
  const sunLight = new THREE.DirectionalLight('#ffe2b0', 3.1);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 700;
  const sBound = 240;
  sunLight.shadow.camera.left = -sBound;
  sunLight.shadow.camera.right = sBound;
  sunLight.shadow.camera.top = sBound;
  sunLight.shadow.camera.bottom = -sBound;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.08;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight('#9ec4ed', '#b69e82', 1.05);
  scene.add(hemiLight);

  // Soft rim / cloud bounce fill light from below
  const bounceLight = new THREE.DirectionalLight('#c4dcf5', 0.55);
  bounceLight.position.set(-100, -140, -60);
  scene.add(bounceLight);

  // Exponential atmospheric fog
  scene.fog = new THREE.FogExp2('#ebd5c0', 0.00145);

  // Lower animated shader cloud sea plane (gives infinite sea-of-clouds depth)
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
        vec2 nUv = pos.xz * 0.0085 + vec2(uTime * 0.012, uTime * 0.006);
        vWorldXZ = pos.xz;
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
        // Silky rotated quintic fBM cloud billows (zero square grid artifacts!)
        vec2 dUv = vWorldXZ * 0.015 + vec2(uTime * 0.012, uTime * 0.006);
        float fluff = fbm(dUv) * 0.62 + fbm(dUv * 2.15 - vec2(uTime * 0.008, 0.0)) * 0.38;
        float ridge = smoothstep(0.20, 0.84, vHeight * 0.58 + fluff * 0.58);
        vec3 col = mix(uShadowColor * 1.12, uTopColor, ridge);

        // Soft silver-lining glow facing sun/moon
        vec3 viewXZ = normalize(vec3(vWorldXZ.x, 20.0, vWorldXZ.y));
        float silver = pow(max(dot(viewXZ, normalize(uSunDir)), 0.0), 4.0) * smoothstep(0.45, 0.90, fluff) * 0.25;
        col += uTopColor * silver;

        float distFade = smoothstep(260.0, 1060.0, vDist);
        col = mix(col, uHorizonColor, distFade);
        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.006;
        float alpha = 1.0 - smoothstep(950.0, 1180.0, vDist);
        gl_FragColor = vec4(col, alpha * 0.95);
      }
    `,
  });
  const cloudSea = new THREE.Mesh(cloudSeaGeo, cloudSeaMat);
  cloudSea.position.y = -76;
  scene.add(cloudSea);

  // Volumetric-feeling drifting cloud clusters (layered soft billboard puffs)
  const cloudGroup = new THREE.Group();
  const cloudPuffs = [];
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

  // Ring of soft clouds around islands & beneath plateaus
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
      cluster.add(sprite);
      cloudPuffs.push(sprite);
    }

    cloudClusters.push({ group: cluster, speed, baseX: cluster.position.x });
    cloudGroup.add(cluster);
  }
  scene.add(cloudGroup);

  // Smooth transition state for time of day
  let targetIndex = 0;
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
  };

  function setTimePreset(index, instant = false) {
    targetIndex = ((index % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
    if (instant) applyBlend(1);
    return TIME_PRESETS[targetIndex];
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
    scene.fog.density = current.fogDensity;

    skyMat.uniforms.uSunDir.value.copy(sunDir);
    skyMat.uniforms.uZenith.value.copy(current.zenith);
    skyMat.uniforms.uMidSky.value.copy(current.midSky);
    skyMat.uniforms.uHorizon.value.copy(current.horizon);
    skyMat.uniforms.uBelow.value.copy(current.below);
    skyMat.uniforms.uSunColor.value.copy(current.sunColor);

    cloudSeaMat.uniforms.uTopColor.value.copy(current.cloudTop);
    cloudSeaMat.uniforms.uShadowColor.value.copy(current.cloudTint);
    cloudSeaMat.uniforms.uHorizonColor.value.copy(current.horizon);
    cloudSeaMat.uniforms.uSunDir.value.copy(sunDir);

    topMatBase.color.copy(current.cloudTop);
    shadeMatBase.color.copy(current.cloudTint);
    starMat.opacity = current.starOpacity;
  }

  applyBlend(1);

  return {
    sunLight,
    sunDir,
    presets: TIME_PRESETS,
    getPresetIndex: () => targetIndex,
    getCurrentExposure: () => current.exposure,
    setTimePreset,
    update(dt, elapsed, renderer) {
      skyMat.uniforms.uTime.value = elapsed;
      cloudSeaMat.uniforms.uTime.value = elapsed;
      applyBlend(Math.min(1, dt * 1.9));
      if (renderer) renderer.toneMappingExposure = current.exposure;

      // Gently drift cloud clusters across the wind direction
      for (const c of cloudClusters) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 520) c.group.position.x = -520;
      }
    },
  };
}
