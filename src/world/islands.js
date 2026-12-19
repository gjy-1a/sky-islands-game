import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSeededRandom, fbm2D, fbm3D, ridgedFbm2D, clamp, smoothstep } from '../math/noise.js';
import { ISLAND_DEFS, SATELLITE_ISLETS, BRIDGE_LINKS } from './layout.js';

const THEME_PALETTES = {
  lush: { grass: '#538a42', grassAlt: '#78a34c', foliage: ['#3d7a36', '#56943f', '#6ba84f'], cliffTop: '#9c8c73', cliffDeep: '#4a4340' },
  emerald: { grass: '#3e8554', grassAlt: '#5ca364', foliage: ['#286944', '#3f8a52', '#5ea666'], cliffTop: '#888c7d', cliffDeep: '#394145' },
  meadow: { grass: '#6e9442', grassAlt: '#9cb04e', foliage: ['#4c8236', '#729c3e', '#98b54f'], cliffTop: '#a89271', cliffDeep: '#52463d' },
  autumn: { grass: '#7d8540', grassAlt: '#b08e43', foliage: ['#b85c2d', '#d48531', '#8f472c'], cliffTop: '#9e8268', cliffDeep: '#4f3f39' },
  highland: { grass: '#4f7f64', grassAlt: '#73997d', foliage: ['#2c5c50', '#3d7362', '#588c79'], cliffTop: '#858e96', cliffDeep: '#3c4352' },
  zenith: { grass: '#5f8f5e', grassAlt: '#8db06e', foliage: ['#3f7854', '#c9a64c', '#5e9668'], cliffTop: '#b5aa94', cliffDeep: '#524e52' },
};

// Batch only fixed geometry in local island space so frustum culling still works per island.
function batchParts(parent, meshes, material, tint = false) {
  if (!meshes.length) return;
  const parts = meshes.map(mesh => {
    mesh.updateMatrix();
    const geometry = mesh.geometry.applyMatrix4(mesh.matrix);
    if (tint) {
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) mesh.material.color.toArray(colors, i);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geometry;
  });
  const result = new THREE.Mesh(mergeGeometries(parts), material);
  result.castShadow = meshes[0].castShadow;
  result.receiveShadow = meshes[0].receiveShadow;
  parent.remove(...meshes);
  parent.add(result);
  for (const part of parts) part.dispose();
}

function batchForest(group, trees, materials) {
  const trunks = [], leaves = [];
  for (const tree of trees) {
    tree.updateMatrix();
    for (const part of tree.children) {
      part.applyMatrix4(tree.matrix);
      (part.material === materials.wood ? trunks : leaves).push(part);
    }
  }
  batchParts(group, trunks, materials.wood);
  // Cone canopies have indices, broadleaf puffs do not.
  for (const indexed of [true, false]) {
    batchParts(group, leaves.filter(m => !!m.geometry.index === indexed), materials.canopy, true);
  }
}

// Shared terrain surface height function so props & player collider match the sculpted mesh exactly
export function sampleIslandTopHeight(def, lx, lz) {
  const r = def.radius;
  const bump = def.plateauBump ?? 3.2;
  const dist = Math.sqrt(lx * lx + lz * lz);
  const nr = Math.min(1.5, dist / r);
  const angle = Math.atan2(lz, lx);
  // Subtle organic coastline shape
  const shapeWarp = 1 + fbm2D(Math.cos(angle) * 1.4, Math.sin(angle) * 1.4, 3, 2, 0.5, def.seed) * 0.16;
  const effR = nr / shapeWarp;

  const hill = fbm2D(lx * 0.045, lz * 0.045, 4, 2.0, 0.5, def.seed + 13) * bump;
  const ridge = ridgedFbm2D(lx * 0.032, lz * 0.032, 3, def.seed + 29) * (bump * 0.45);
  // Center plateau stays gently walkable/flat near beacon
  const centerFlat = smoothstep(0.08, 0.55, effR);
  const rimDrop = smoothstep(0.76, 1.05, effR) * 4.5;
  return (hill + ridge * 0.6) * (0.28 + 0.72 * centerFlat) - rimDrop;
}

function buildFloatingIslandMesh(def, materials) {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);
  const rand = createSeededRandom(def.seed * 17 + 7);
  const palette = THEME_PALETTES[def.theme] || THEME_PALETTES.lush;

  const grassColor = new THREE.Color(palette.grass);
  const grassAltColor = new THREE.Color(palette.grassAlt);
  const cliffTopColor = new THREE.Color(palette.cliffTop);
  const cliffDeepColor = new THREE.Color(palette.cliffDeep);
  const mossLipColor = new THREE.Color('#476b38');
  const tmpColor = new THREE.Color();

  // Build sculpted closed rock mass using displaced sphere topology
  // Upper hemisphere -> terraced grassy plateau; Lower hemisphere -> jagged tapering stalactite rock
  const segW = def.radius > 16 ? 48 : 26;
  const segH = def.radius > 16 ? 34 : 18;
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const horiz = Math.sqrt(x * x + z * z);
    const angle = Math.atan2(z, x);
    const shapeWarp = 1 + fbm2D(Math.cos(angle) * 1.4, Math.sin(angle) * 1.4, 3, 2, 0.5, def.seed) * 0.16;

    if (y >= 0) {
      // Top plateau: flatten into lush undulating land
      const rx = x * def.radius * shapeWarp;
      const rz = z * def.radius * shapeWarp;
      const topH = sampleIslandTopHeight(def, rx, rz);
      // Smoothly round the cliff shoulder
      const rim = Math.pow(y, 0.35);
      pos.setXYZ(i, rx * (1.0 - (1 - rim) * 0.03), topH * rim + (rim - 1) * 1.4, rz * (1.0 - (1 - rim) * 0.03));

      // Vertex colors: blend lush grass tones + mossy/rocky rim
      const patch = fbm2D(rx * 0.06, rz * 0.06, 3, 2, 0.5, def.seed + 55) * 0.5 + 0.5;
      tmpColor.copy(grassColor).lerp(grassAltColor, patch);
      if (y < 0.22) {
        const edgeMix = 1 - y / 0.22;
        tmpColor.lerp(cliffTopColor, edgeMix * edgeMix * 0.85);
      }
    } else {
      // Underside: dramatic tapered floating cliff spire with horizontal strata ledges & cracks
      const down = -y; // 0 at rim, 1 at bottom tip
      const taper = Math.pow(1 - down, 0.68);
      const strata = Math.sin(down * 18 + fbm2D(x * 2, z * 2, 3, 2, 0.5, def.seed + 77) * 2.5) * 0.08;
      const crag = fbm3D(x * 2.4, y * 2.8, z * 2.4, 4, 2.05, 0.52, def.seed + 91) * 0.28;
      // Add secondary hanging rock ribs
      const spireRib = Math.pow(Math.abs(Math.sin(angle * 3.0 + def.seed)), 1.6) * 0.14 * (1 - down * 0.6);

      const radialScale = def.radius * shapeWarp * Math.max(0.03, taper + (strata + crag) * (1 - down * 0.35) + spireRib);
      const rx = horiz > 0.0001 ? (x / horiz) * radialScale : 0;
      const rz = horiz > 0.0001 ? (z / horiz) * radialScale : 0;
      const ry = -Math.pow(down, 1.08) * def.depth * (1 + Math.max(0, crag * 0.55));
      pos.setXYZ(i, rx, ry - 0.6, rz);

      // Rock strata color darkening with depth
      const band = Math.sin(ry * 0.32 + crag * 3.5) * 0.5 + 0.5;
      tmpColor.copy(cliffTopColor).lerp(cliffDeepColor, clamp(down * 1.15 + band * 0.18, 0, 1));
      if (down < 0.14) {
        tmpColor.lerp(mossLipColor, (1 - down / 0.14) * 0.55);
      }
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, materials.islandRock);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Add subtle overhanging rock boulders around the cliff rim for silhouette realism
  const rimRocks = def.radius > 16 ? 10 : 4;
  for (let r = 0; r < rimRocks; r++) {
    const ang = (r / rimRocks) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const rad = def.radius * (0.76 + rand() * 0.22);
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    const ry = sampleIslandTopHeight(def, rx, rz);
    const bGeo = new THREE.DodecahedronGeometry(1.6 + rand() * (def.radius > 16 ? 2.4 : 1.0), 1);
    const bp = bGeo.attributes.position;
    for (let k = 0; k < bp.count; k++) {
      const n = 1 + fbm3D(bp.getX(k) * 0.9, bp.getY(k) * 0.9, bp.getZ(k) * 0.9, 2, 2, 0.5, def.seed + r * 11) * 0.35;
      bp.setXYZ(k, bp.getX(k) * n, bp.getY(k) * n * 0.65, bp.getZ(k) * n);
    }
    bGeo.computeVertexNormals();
    const bMesh = new THREE.Mesh(bGeo, materials.boulder);
    bMesh.position.set(rx, ry - 0.3, rz);
    bMesh.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);
  }

  // Hanging cliff vines beneath larger islands
  if (def.radius > 16) {
    const vineCount = 12;
    for (let v = 0; v < vineCount; v++) {
      const ang = rand() * Math.PI * 2;
      const rad = def.radius * (0.88 + rand() * 0.08);
      const vx = Math.cos(ang) * rad;
      const vz = Math.sin(ang) * rad;
      const vy = sampleIslandTopHeight(def, vx, vz) - 1.5;
      const len = 10 + rand() * 20;
      const vGeo = new THREE.CylinderGeometry(0.14, 0.04, len, 5);
      const vMesh = new THREE.Mesh(vGeo, materials.vine);
      vMesh.position.set(vx, vy - len / 2, vz);
      group.add(vMesh);
    }

    // Small underside angular craggy floating shards (authentic fractured cliff fragments)
    for (let s = 0; s < 5; s++) {
      const ang = rand() * Math.PI * 2;
      const rad = def.radius * (0.42 + rand() * 0.52);
      const sx = Math.cos(ang) * rad;
      const sz = Math.sin(ang) * rad;
      const sy = -def.depth * (0.45 + rand() * 0.52) - 5;
      const sGeo = new THREE.ConeGeometry(1.4 + rand() * 2.2, 5.5 + rand() * 7.5, 5);
      sGeo.rotateX(Math.PI); // sharp spire hanging downward
      const sp = sGeo.attributes.position;
      for (let k = 0; k < sp.count; k++) {
        sp.setX(k, sp.getX(k) * (0.78 + rand() * 0.42));
        sp.setZ(k, sp.getZ(k) * (0.78 + rand() * 0.42));
      }
      sGeo.computeVertexNormals();
      const sMesh = new THREE.Mesh(sGeo, materials.cliffShard);
      sMesh.position.set(sx, sy, sz);
      sMesh.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI, (rand() - 0.5) * 0.14);
      group.add(sMesh);
    }
  }

  for (const mat of [materials.boulder, materials.vine, materials.cliffShard]) {
    batchParts(group, group.children.filter(m => m.material === mat), mat);
  }
  return { group, palette, rand };
}

function buildTree(type, palette, rand, materials) {
  const tree = new THREE.Group();
  if (type === 'pine') {
    const h = 6.2 + rand() * 4.5;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.42, h * 0.45, 7),
      materials.wood
    );
    trunk.position.y = h * 0.22;
    trunk.castShadow = true;
    tree.add(trunk);

    const layers = 3 + Math.floor(rand() * 2);
    for (let l = 0; l < layers; l++) {
      const t = l / layers;
      const rad = (2.4 - t * 1.4) * (0.85 + rand() * 0.3);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(rad, 3.2 - t * 0.7, 7),
        new THREE.MeshStandardMaterial({
          color: palette.foliage[l % palette.foliage.length],
          roughness: 0.88,
          metalness: 0.0,
          flatShading: true,
        })
      );
      cone.position.y = h * 0.32 + l * 1.65;
      cone.rotation.y = rand() * Math.PI;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
  } else {
    // Broadleaf canopy tree with clustered organic puff volumes
    const h = 4.6 + rand() * 2.8;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.48, h * 0.58, 7),
      materials.wood
    );
    trunk.position.y = h * 0.28;
    trunk.rotation.z = (rand() - 0.5) * 0.12;
    trunk.castShadow = true;
    tree.add(trunk);

    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const r = 1.65 + rand() * 1.25;
      const cGeo = new THREE.IcosahedronGeometry(r, 1);
      const cp = cGeo.attributes.position;
      for (let k = 0; k < cp.count; k++) {
        const s = 0.85 + rand() * 0.24;
        cp.setXYZ(k, cp.getX(k) * s, cp.getY(k) * 0.82 * s, cp.getZ(k) * s);
      }
      cGeo.computeVertexNormals();
      const puff = new THREE.Mesh(
        cGeo,
        new THREE.MeshStandardMaterial({
          color: palette.foliage[p % palette.foliage.length],
          roughness: 0.86,
          metalness: 0.0,
          flatShading: true,
        })
      );
      const ang = (p / puffs) * Math.PI * 2;
      puff.position.set(
        Math.cos(ang) * (p === 0 ? 0 : 1.05),
        h * 0.62 + (p === 0 ? 0.9 : (rand() - 0.3) * 0.7),
        Math.sin(ang) * (p === 0 ? 0 : 1.05)
      );
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    }
  }
  return tree;
}

// Create animated scrolling waterfall pouring off an island edge into the cloud sea
function createWaterfall(def, angle, waterUniforms, textures) {
  const wfGroup = new THREE.Group();
  const r = def.radius * 0.86;
  const ex = Math.cos(angle) * r;
  const ez = Math.sin(angle) * r;
  const ey = sampleIslandTopHeight(def, ex, ez) + 0.1;

  const wfWidth = 7.4;
  const wfHeight = 110;
  const geo = new THREE.PlaneGeometry(wfWidth, wfHeight, 12, 24);
  // Gently arc the top of the waterfall outward over the cliff lip
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = 1 - (p.getY(i) + wfHeight / 2) / wfHeight; // 0 at top, 1 at bottom
    const curveOut = Math.pow(v, 0.52) * 8.5;
    p.setZ(i, curveOut);
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: waterUniforms,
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
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      void main() {
        float flow1 = vnoise(vec2(vUv.x * 10.0, vUv.y * 6.0 + uTime * 2.4));
        float flow2 = vnoise(vec2(vUv.x * 18.0 + 3.1, vUv.y * 10.0 + uTime * 3.7));
        float foam = smoothstep(0.45, 0.85, flow1 * 0.65 + flow2 * 0.45);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float topLip = smoothstep(0.92, 1.0, vUv.y) * 0.45;
        float bottomFade = smoothstep(0.0, 0.28, vUv.y);
        vec3 deepWater = vec3(0.26, 0.64, 0.78);
        vec3 whiteFoam = vec3(0.94, 0.98, 1.0);
        vec3 col = mix(deepWater, whiteFoam, foam * 0.78 + topLip);
        float alpha = edgeFade * bottomFade * (0.58 + foam * 0.36);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const curtain = new THREE.Mesh(geo, mat);
  curtain.position.set(ex, ey - wfHeight / 2 + 0.8, ez);
  curtain.rotation.y = Math.atan2(ex, ez);
  wfGroup.add(curtain);

  // Rising spray mist sprites at cliff lip
  const mistMat = new THREE.SpriteMaterial({
    map: textures.cloudPuff,
    color: '#eef9ff',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  for (let m = 0; m < 4; m++) {
    const spr = new THREE.Sprite(mistMat);
    spr.scale.set(9 + m * 2.5, 6 + m * 1.4, 1);
    spr.position.set(ex + Math.cos(angle) * (1.2 + m * 0.6), ey - m * 4.5, ez + Math.sin(angle) * (1.2 + m * 0.6));
    wfGroup.add(spr);
  }

  // Pond / source pool sitting on top of the plateau feeding the waterfall
  const pondGeo = new THREE.CircleGeometry(7.2, 24);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMat = new THREE.MeshStandardMaterial({
    color: '#3493ad',
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.88,
  });
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.position.set(Math.cos(angle) * (def.radius * 0.45), sampleIslandTopHeight(def, Math.cos(angle) * def.radius * 0.45, Math.sin(angle) * def.radius * 0.45) + 0.18, Math.sin(angle) * (def.radius * 0.45));
  pond.receiveShadow = true;
  wfGroup.add(pond);

  // World position of the waterfall for spatial proximity audio
  const worldPos = new THREE.Vector3(def.x + ex, def.y + ey - 10, def.z + ez);
  return { group: wfGroup, worldPos };
}

function buildLandmark(type, materials, animatedProps, rand) {
  const g = new THREE.Group();

  if (type === 'sanctuary') {
    // Circular marble/stone sanctuary pavilion with brass rings & ancient columns
    const base = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.6, 1.4, 16), materials.stone);
    base.position.y = 0.5;
    base.receiveShadow = true;
    base.castShadow = true;
    g.add(base);

    const colCount = 6;
    for (let i = 0; i < colCount; i++) {
      const a = (i / colCount) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 7.6, 10), materials.stone);
      col.position.set(Math.cos(a) * 6.8, 4.8, Math.sin(a) * 6.8);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
    }
    const lintel = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.52, 10, 24), materials.stone);
    lintel.rotation.x = Math.PI / 2;
    lintel.position.y = 8.6;
    lintel.castShadow = true;
    g.add(lintel);

    const brassHalo = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.16, 8, 32), materials.brass);
    brassHalo.position.y = 12.2;
    brassHalo.rotation.x = Math.PI / 6;
    g.add(brassHalo);
    animatedProps.push({ type: 'spin', mesh: brassHalo, axis: 'y', speed: 0.35 });
  } else if (type === 'windmill') {
    // Cozy stone-and-timber sky windmill with giant spinning canvas sails
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.4, 13.5, 10), materials.stone);
    tower.position.y = 6.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 4.2, 10), materials.terracotta);
    roof.position.y = 15.2;
    roof.castShadow = true;
    g.add(roof);

    const hub = new THREE.Group();
    hub.position.set(0, 11.2, 3.3);
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.0, 10), materials.brass);
    hubCap.rotation.x = Math.PI / 2;
    hub.add(hubCap);

    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 9.6, 0.24), materials.wood);
      spar.position.y = 4.8;
      arm.add(spar);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 7.6), materials.sailDouble);
      sail.position.set(1.25, 5.4, 0.1);
      sail.castShadow = true;
      arm.add(sail);
      hub.add(arm);
    }
    g.add(hub);
    animatedProps.push({ type: 'spin', mesh: hub, axis: 'z', speed: -0.68 });
  } else if (type === 'arch') {
    // Dramatic weathered stone triumphal arch spanning the island
    const leftP = new THREE.Mesh(new THREE.BoxGeometry(3.2, 12.5, 3.2), materials.stone);
    leftP.position.set(-7.2, 6.0, 0);
    leftP.castShadow = true;
    leftP.receiveShadow = true;
    g.add(leftP);

    const rightP = new THREE.Mesh(new THREE.BoxGeometry(3.2, 12.5, 3.2), materials.stone);
    rightP.position.set(7.2, 6.0, 0);
    rightP.castShadow = true;
    rightP.receiveShadow = true;
    g.add(rightP);

    const arch = new THREE.Mesh(new THREE.TorusGeometry(7.2, 1.6, 10, 24, Math.PI), materials.stone);
    arch.position.set(0, 11.8, 0);
    arch.castShadow = true;
    g.add(arch);
  } else if (type === 'ruins') {
    // Broken ancient pillars and mossy stone monoliths
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = 3.5 + rand() * 7.5;
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.8), materials.stone);
      col.position.set(Math.cos(a) * 8.5, h / 2 - 0.2, Math.sin(a) * 8.5);
      col.rotation.y = a + (rand() - 0.5) * 0.2;
      col.rotation.z = (rand() - 0.5) * 0.14;
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
    }
  } else if (type === 'crystal_spire') {
    // Cluster of giant glowing sky-aether quartz spires
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#63d8e8',
      emissive: '#2289a8',
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.25,
    });
    for (let i = 0; i < 5; i++) {
      const h = i === 0 ? 15 : 6 + rand() * 6;
      const r = i === 0 ? 2.2 : 1.0 + rand() * 0.8;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), crystalMat);
      shard.scale.set(1, h / (r * 2), 1);
      shard.position.set(i === 0 ? -5.5 : (rand() - 0.5) * 14, h * 0.42, i === 0 ? -4.5 : (rand() - 0.5) * 14);
      shard.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI, (rand() - 0.5) * 0.35);
      shard.castShadow = true;
      g.add(shard);
    }
  } else if (type === 'observatory') {
    // Brass astrolabe observatory tower with counter-rotating celestial rings
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.4, 8.5, 12), materials.stone);
    base.position.y = 4.0;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.32, 10, 36), materials.brass);
    ringOuter.position.y = 14.5;
    ringOuter.rotation.x = 0.4;
    g.add(ringOuter);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.24, 10, 32), materials.brass);
    ringInner.position.y = 14.5;
    ringInner.rotation.z = 0.8;
    g.add(ringInner);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 18, 16),
      new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#e69b3a', emissiveIntensity: 0.9, roughness: 0.2 })
    );
    orb.position.y = 14.5;
    g.add(orb);

    animatedProps.push({ type: 'spin', mesh: ringOuter, axis: 'y', speed: 0.45 });
    animatedProps.push({ type: 'spin', mesh: ringInner, axis: 'x', speed: -0.62 });
  } else if (type === 'temple') {
    // Grand sky-crown temple pavilion at Zenith Peak
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 12.2, 2.2, 8), materials.stone);
    podium.position.y = 0.8;
    podium.receiveShadow = true;
    podium.castShadow = true;
    g.add(podium);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 9.8, 8), materials.stone);
      col.position.set(Math.cos(a) * 8.2, 6.2, Math.sin(a) * 8.2);
      col.castShadow = true;
      g.add(col);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 5.4, 8), materials.terracotta);
    roof.position.y = 13.6;
    roof.castShadow = true;
    g.add(roof);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 5.5, 8), materials.brass);
    spire.position.y = 18.6;
    g.add(spire);
  }

  return g;
}

function buildBeacon(def, lx, ly, lz, materials, textures) {
  const bGroup = new THREE.Group();
  bGroup.position.set(lx, ly, lz);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.1, 3.2, 8), materials.stone);
  plinth.position.y = 1.6;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  bGroup.add(plinth);

  const brazier = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.2, 8, 18), materials.brass);
  brazier.rotation.x = Math.PI / 2;
  brazier.position.y = 3.5;
  bGroup.add(brazier);

  const coreMat = new THREE.MeshStandardMaterial({
    color: '#9db6c4',
    emissive: '#385c70',
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.35,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), coreMat);
  core.position.y = 4.6;
  bGroup.add(core);

  // Subtle unlit guide halo so player can spot beacons from far away
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowSprite,
    color: '#88d4ff',
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(9.5, 9.5, 1);
  halo.position.y = 4.6;
  bGroup.add(halo);

  // Dramatic tall golden light beam that ignites when activated
  const beamGeo = new THREE.CylinderGeometry(0.8, 2.2, 220, 12, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffdf8c',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 114;
  bGroup.add(beam);

  const beaconLight = new THREE.PointLight('#ffd27a', 0, 32);
  beaconLight.position.y = 6.0;
  bGroup.add(beaconLight);

  const worldPos = new THREE.Vector3(def.x + lx, def.y + ly + 4.8, def.z + lz);

  return {
    id: def.id,
    name: def.name,
    group: bGroup,
    worldPos,
    core,
    coreMat,
    halo,
    haloMat,
    beam,
    beamMat,
    beaconLight,
    lit: false,
    igniteProgress: 0,
    ignite() {
      if (this.lit) return false;
      this.lit = true;
      this.coreMat.color.set('#fff1c2');
      this.coreMat.emissive.set('#ffaa33');
      this.coreMat.emissiveIntensity = 1.9;
      this.haloMat.color.set('#ffcf75');
      this.haloMat.opacity = 0.85;
      this.halo.scale.set(16, 16, 1);
      return true;
    },
    reset() {
      this.lit = false;
      this.igniteProgress = 0;
      this.coreMat.color.set('#9db6c4');
      this.coreMat.emissive.set('#385c70');
      this.coreMat.emissiveIntensity = 0.4;
      this.haloMat.color.set('#88d4ff');
      this.haloMat.opacity = 0.38;
      this.halo.scale.set(9.5, 9.5, 1);
      this.beamMat.opacity = 0;
      this.beaconLight.intensity = 0;
    },
  };
}

function buildRopeBridge(pA, pB, materials) {
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const dist = dir.length();
  const steps = Math.max(8, Math.floor(dist / 2.2));
  const sag = Math.min(5.5, dist * 0.14);

  const ropeLeftPts = [];
  const ropeRightPts = [];
  const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(1.05);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = new THREE.Vector3().lerpVectors(pA, pB, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    ropeLeftPts.push(p.clone().add(perp).add(new THREE.Vector3(0, 0.9, 0)));
    ropeRightPts.push(p.clone().sub(perp).add(new THREE.Vector3(0, 0.9, 0)));

    if (i < steps) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.95), materials.wood);
      plank.position.copy(p);
      plank.lookAt(pB.x, p.y, pB.z);
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);
    }
  }

  const leftRope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropeLeftPts), steps, 0.07, 5), materials.rope);
  const rightRope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropeRightPts), steps, 0.07, 5), materials.rope);
  batchParts(group, [...group.children], materials.wood);
  group.add(leftRope, rightRope);
  return group;
}

export function createWorldIslands(scene, textures, mobile = false) {
  // Animate the batched foliage at the vertex level on touch devices.
  const breeze = { value: 0 };
  const canopy = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.87 });
  canopy.onBeforeCompile = shader => {
    shader.uniforms.uBreeze = breeze;
    shader.vertexShader = 'uniform float uBreeze;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x += 0.11 * sin(uBreeze + position.z * 0.27 + position.x * 0.15);');
  };
  const materials = {
    canopy,
    islandRock: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: textures.rockMap,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.92,
      metalness: 0.02,
    }),
    boulder: new THREE.MeshStandardMaterial({
      color: '#7d7569',
      map: textures.rockMap,
      normalMap: textures.rockNormal,
      roughness: 0.94,
    }),
    cliffShard: new THREE.MeshStandardMaterial({
      color: '#5f564e',
      roughness: 0.94,
      flatShading: true,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: '#dfd8c8',
      map: textures.stoneMap,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.86,
      metalness: 0.04,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: '#8e623f',
      map: textures.woodMap,
      normalMap: textures.woodNormal,
      roughness: 0.88,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: '#c89b4b',
      roughness: 0.34,
      metalness: 0.82,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: '#9c4e38',
      roughness: 0.78,
      metalness: 0.05,
    }),
    vine: new THREE.MeshStandardMaterial({
      color: '#3f6934',
      roughness: 0.9,
    }),
    rope: new THREE.MeshStandardMaterial({
      color: '#735a3e',
      roughness: 0.95,
    }),
    sailDouble: new THREE.MeshStandardMaterial({
      map: textures.sailMap,
      side: THREE.DoubleSide,
      roughness: 0.85,
    }),
  };

  const waterUniforms = { uTime: { value: 0 } };
  const animatedProps = [];
  const beacons = [];
  const waterfalls = [];
  const islandColliders = [];
  const worldGroup = new THREE.Group();
  const byId = new Map();
  const cameraBlockers = [];

  // Build main 7 themed islands
  for (const def of ISLAND_DEFS) {
    const { group, palette, rand } = buildFloatingIslandMesh(def, materials);
    worldGroup.add(group);
    byId.set(def.id, def);
    islandColliders.push(def);

    // Landmark architecture
    const landmarkGroup = buildLandmark(def.landmark, materials, animatedProps, rand);
    const lY = sampleIslandTopHeight(def, 0, 0);
    landmarkGroup.position.y = lY - 0.15;
    group.add(landmarkGroup);

    // Beacon pedestal
    const [bx, , bz] = def.beaconOffset;
    const by = sampleIslandTopHeight(def, bx, bz);
    const beacon = buildBeacon(def, bx, by, bz, materials, textures);
    // Retain emissive halos and beams without seven dynamic point lights on phones.
    if (mobile) beacon.beaconLight.visible = false;
    group.add(beacon.group);
    beacons.push(beacon);

    // Waterfall + source pond
    if (def.waterfallAngle !== null && def.waterfallAngle !== undefined) {
      const wf = createWaterfall(def, def.waterfallAngle, waterUniforms, textures);
      group.add(wf.group);
      waterfalls.push(wf);
    }

    // Swaying grass blade tufts via InstancedMesh for lush ground realism
    const tuftGeo = new THREE.ConeGeometry(0.24, 1.35, 3);
    tuftGeo.translate(0, 0.67, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: palette.grassAlt,
      roughness: 0.92,
      flatShading: true,
    });
    const tuftCount = 90;
    const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const dummy = new THREE.Object3D();
    for (let g = 0; g < tuftCount; g++) {
      const a = rand() * Math.PI * 2;
      const d = def.radius * (0.28 + Math.sqrt(rand()) * 0.54);
      const gx = Math.cos(a) * d;
      const gz = Math.sin(a) * d;
      // Keep grass blades off marble sanctuary floors and pond water!
      let inPond = false;
      if (def.hasPond && def.waterfallAngle !== null) {
        const px = Math.cos(def.waterfallAngle) * def.radius * 0.45;
        const pz = Math.sin(def.waterfallAngle) * def.radius * 0.45;
        if (Math.hypot(gx - px, gz - pz) < 7.8) inPond = true;
      }
      if (inPond || Math.hypot(gx, gz) < 9.5) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        tufts.setMatrixAt(g, dummy.matrix);
        continue;
      }
      const gy = sampleIslandTopHeight(def, gx, gz);
      dummy.position.set(gx, gy - 0.12, gz);
      dummy.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI, (rand() - 0.5) * 0.22);
      dummy.scale.set(0.8 + rand() * 0.7, 0.7 + rand() * 0.9, 0.8 + rand() * 0.7);
      dummy.updateMatrix();
      tufts.setMatrixAt(g, dummy.matrix);
    }
    tufts.instanceMatrix.needsUpdate = true;
    group.add(tufts);

    const trees = [];
    // Swaying realistic trees scattered outside landmark center
    for (let t = 0; t < def.treeCount; t++) {
      const ang = rand() * Math.PI * 2;
      const dist = def.radius * (0.34 + rand() * 0.46);
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      // Avoid crowding beacon or center landmark
      if (Math.hypot(tx - bx, tz - bz) < 4.5) continue;
      if (def.hasPond && def.waterfallAngle !== null) {
        const px = Math.cos(def.waterfallAngle) * def.radius * 0.45;
        const pz = Math.sin(def.waterfallAngle) * def.radius * 0.45;
        if (Math.hypot(tx - px, tz - pz) < 7.8) continue;
      }
      const ty = sampleIslandTopHeight(def, tx, tz);
      const tree = buildTree(rand() > 0.45 ? 'pine' : 'broadleaf', palette, rand, materials);
      tree.position.set(tx, ty - 0.25, tz);
      tree.scale.setScalar(0.78 + rand() * 0.48);
      tree.rotation.y = rand() * Math.PI * 2;
      const phase = rand() * Math.PI * 2, amp = 0.025 + rand() * 0.02;
      // Keep the disembarkation point and the initial follow-camera line clear.
      const spawnZ = Math.min(10, def.radius * 0.36);
      if (Math.abs(tx - 3.5) < 3.4 && tz > spawnZ - 2.5 && tz < spawnZ + 12) continue;
      if (mobile) trees.push(tree);
      else {
        group.add(tree);
        animatedProps.push({ type: 'sway', mesh: tree, phase, amp });
      }
    }
    if (mobile) batchForest(group, trees, materials);
    const solid = [];
    group.traverse(obj => {
      if (obj.isMesh && !obj.isInstancedMesh && !obj.material.transparent && obj.castShadow) solid.push(obj);
    });
    cameraBlockers.push({ def, solid });
  }

  // Build satellite islets
  for (const islet of SATELLITE_ISLETS) {
    const { group, palette, rand } = buildFloatingIslandMesh(islet, materials);
    worldGroup.add(group);
    islandColliders.push(islet);
    const trees = [];
    const tc = 2 + Math.floor(rand() * 3);
    for (let t = 0; t < tc; t++) {
      const a = rand() * Math.PI * 2;
      const d = islet.radius * (0.15 + rand() * 0.42);
      const tx = Math.cos(a) * d;
      const tz = Math.sin(a) * d;
      const ty = sampleIslandTopHeight(islet, tx, tz);
      const tree = buildTree(rand() > 0.5 ? 'pine' : 'broadleaf', palette, rand, materials);
      tree.position.set(tx, ty - 0.2, tz);
      tree.scale.setScalar(0.6 + rand() * 0.35);
      trees.push(tree);
    }
    batchForest(group, trees, materials);
  }

  // Connect nearby islands/islets with sagging rope bridges
  const bridgeSegs = [];
  for (const link of BRIDGE_LINKS) {
    const a = byId.get(link.from);
    const b = SATELLITE_ISLETS[link.toIndex];
    if (!a || !b) continue;
    const dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
    const pA = new THREE.Vector3(a.x + dir.x * (a.radius * 0.85), a.y + 0.5, a.z + dir.z * (a.radius * 0.85));
    const pB = new THREE.Vector3(b.x - dir.x * (b.radius * 0.8), b.y + 0.5, b.z - dir.z * (b.radius * 0.8));
    const dist = pA.distanceTo(pB);
    bridgeSegs.push({ a: pA, b: pB, sag: Math.min(5.5, dist * 0.14) });
    worldGroup.add(buildRopeBridge(pA, pB, materials));
  }

  // Build sculpted distant floating sky islands around horizon for authentic 360° skyline depth
  const hRand = createSeededRandom(999);
  const hThemes = ['lush', 'highland', 'emerald', 'autumn', 'zenith'];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (hRand() - 0.5) * 0.26;
    const dist = 420 + hRand() * 190;
    const farDef = {
      x: Math.cos(a) * dist,
      y: -8 + hRand() * 68,
      z: Math.sin(a) * dist,
      radius: 16 + hRand() * 20,
      depth: 38 + hRand() * 44,
      plateauBump: 3.5 + hRand() * 3.0,
      seed: 1200 + i * 37,
      theme: hThemes[i % hThemes.length],
    };
    const { group } = buildFloatingIslandMesh(farDef, materials);
    worldGroup.add(group);
  }

  scene.add(worldGroup);

  return {
    worldGroup,
    cameraBlockers,
    bridgeSegs,
    beacons,
    waterfalls,
    islandColliders,
    sampleIslandTopHeight,
    update(dt, elapsed) {
      waterUniforms.uTime.value = elapsed;
      breeze.value = elapsed * 1.15;

      for (const prop of animatedProps) {
        if (prop.type === 'spin') {
          prop.mesh.rotation[prop.axis] += prop.speed * dt;
        } else if (prop.type === 'sway') {
          prop.mesh.rotation.z = Math.sin(elapsed * 1.15 + prop.phase) * prop.amp;
        }
      }

      for (const b of beacons) {
        b.core.rotation.y += dt * (b.lit ? 2.4 : 0.8);
        b.core.position.y = 4.6 + Math.sin(elapsed * 2.2) * 0.32;
        if (b.lit && b.igniteProgress < 1) {
          b.igniteProgress = Math.min(1, b.igniteProgress + dt * 1.4);
          b.beamMat.opacity = b.igniteProgress * 0.24;
          b.beaconLight.intensity = b.igniteProgress * 3.8;
        } else if (b.lit) {
          b.beamMat.opacity = 0.2 + Math.sin(elapsed * 3.0) * 0.04;
        }
      }
    },
  };
}
