import * as THREE from 'three';
import { createSeededRandom } from '../math/noise.js';
import { CRYSTAL_DEFS, THERMAL_DEFS, WIND_RING_DEFS, ISLAND_DEFS } from './layout.js';

export function createInteractives(scene, textures, sampleIslandTopHeight) {
  const rand = createSeededRandom(555);
  const group = new THREE.Group();

  // 1. Aether Wind Crystals (collectibles)
  const crystalGeo = new THREE.OctahedronGeometry(1.15, 0);
  crystalGeo.scale(0.85, 1.45, 0.85);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#6bf0ff',
    emissive: '#1fa3bf',
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.35,
  });

  const crystals = CRYSTAL_DEFS.map(([x, y, z], i) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);

    const mesh = new THREE.Mesh(crystalGeo, crystalMat);
    cg.add(mesh);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: '#88f4ff',
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.scale.set(5.4, 5.4, 1);
    cg.add(halo);

    group.add(cg);
    return {
      group: cg,
      mesh,
      baseX: x,
      baseY: y,
      baseZ: z,
      phase: i * 0.65,
      collected: false,
      pos: new THREE.Vector3(x, y, z),
    };
  });

  // 2. Hidden Moon-Lotus Spirit Flowers ("月华灵莲" — 2 per main island for Island Stroll mode!)
  const lotusPetalMat = new THREE.MeshStandardMaterial({
    color: '#ffb7c8',
    emissive: '#d4557a',
    emissiveIntensity: 0.72,
    roughness: 0.25,
    side: THREE.DoubleSide,
  });
  const lotusCoreMat = new THREE.MeshStandardMaterial({
    color: '#fff1a8',
    emissive: '#ffaa33',
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });
  const lotusLeafMat = new THREE.MeshStandardMaterial({
    color: '#347d56',
    roughness: 0.75,
  });

  const lotuses = [];
  if (sampleIslandTopHeight) {
    ISLAND_DEFS.forEach((isl, islIdx) => {
      const angles = [0.6 + islIdx * 0.7, 3.7 + islIdx * 0.7];
      angles.forEach((ang, k) => {
        const dist = isl.radius * (k === 0 ? 0.42 : 0.64);
        const lx = Math.cos(ang) * dist;
        const lz = Math.sin(ang) * dist;
        const ly = sampleIslandTopHeight(isl, lx, lz);
        const wx = isl.x + lx;
        const wy = isl.y + ly + 0.35;
        const wz = isl.z + lz;

        const lg = new THREE.Group();
        lg.position.set(wx, wy, wz);

        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.55, 0.08, 12), lotusLeafMat);
        lg.add(pad);

        const flower = new THREE.Group();
        flower.position.y = 0.25;
        for (let p = 0; p < 6; p++) {
          const petal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 5), lotusPetalMat);
          const pa = (p / 6) * Math.PI * 2;
          petal.position.set(Math.cos(pa) * 0.22, 0.16, Math.sin(pa) * 0.22);
          petal.rotation.z = -Math.cos(pa) * 0.58;
          petal.rotation.x = Math.sin(pa) * 0.58;
          flower.add(petal);
        }
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lotusCoreMat);
        core.position.y = 0.18;
        flower.add(core);
        lg.add(flower);

        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: textures.glowSprite,
            color: '#ffc8dc',
            transparent: true,
            opacity: 0.36,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        halo.scale.set(2.5, 2.5, 1);
        halo.position.y = 0.55;
        lg.add(halo);

        group.add(lg);
        lotuses.push({
          islandId: isl.id,
          islandName: isl.name,
          group: lg,
          flower,
          baseY: wy,
          phase: islIdx * 1.1 + k * 2.0,
          collected: false,
          pos: new THREE.Vector3(wx, wy + 0.4, wz),
        });
      });
    });
  }

  // 3. Thermal Updraft Columns
  const thermals = THERMAL_DEFS.map((def) => {
    const tg = new THREE.Group();
    tg.position.set(def.x, def.y, def.z);

    const ribbons = [];
    const strandMat = new THREE.MeshBasicMaterial({
      color: '#f0fbff',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    for (let s = 0; s < 3; s++) {
      const pts = [];
      const turns = 3.2;
      const count = 42;
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const angle = t * Math.PI * 2 * turns + (s * Math.PI * 2) / 3;
        const r = def.radius * (0.45 + Math.sin(t * Math.PI) * 0.42);
        pts.push(new THREE.Vector3(Math.cos(angle) * r, t * def.height, Math.sin(angle) * r));
      }
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.22, 4, false),
        strandMat
      );
      tg.add(tube);
      ribbons.push(tube);
    }

    const pCount = 28;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * def.radius * 0.85;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = rand() * def.height;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#ffffff',
      map: textures.glowSprite,
      size: 2.8,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(pGeo, pMat);
    tg.add(points);

    group.add(tg);
    return { ...def, group: tg, ribbons, points, pPos, pGeo };
  });

  // 4. Brass-and-Wind Speed Rings (also serves the 8-Ring Aerial Time Trial!)
  const ringBrassMat = new THREE.MeshStandardMaterial({
    color: '#d4a652',
    emissive: '#593d12',
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.86,
  });
  const ringGlowMat = new THREE.MeshBasicMaterial({
    color: '#8cecff',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const windRings = WIND_RING_DEFS.map((def, idx) => {
    const rg = new THREE.Group();
    rg.position.set(def.x, def.y, def.z);
    rg.rotation.set(def.rotX, def.rotY, 0);

    const outer = new THREE.Mesh(new THREE.TorusGeometry(def.radius, 0.42, 10, 36), ringBrassMat);
    rg.add(outer);

    const inner = new THREE.Mesh(new THREE.TorusGeometry(def.radius - 0.85, 0.22, 8, 36), ringGlowMat.clone());
    rg.add(inner);

    // Trial target diamond crown above ring (visible only when it's the active Time-Trial gate!)
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.7, 0),
      new THREE.MeshBasicMaterial({ color: '#ffdf6b' })
    );
    marker.position.y = def.radius + 3.2;
    marker.visible = false;
    rg.add(marker);

    group.add(rg);
    return {
      ...def,
      index: idx,
      group: rg,
      inner,
      marker,
      pos: new THREE.Vector3(def.x, def.y, def.z),
      cooldown: 0,
    };
  });

  let activeTrialRingIndex = -1;

  // 5. Soaring Bird Flocks
  const birdMat = new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.8, side: THREE.DoubleSide });
  const birds = [];
  const wingGeoL = new THREE.BufferGeometry();
  wingGeoL.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.35, -1.65, 0, -0.15, 0, 0, -0.45]), 3));
  wingGeoL.computeVertexNormals();
  const wingGeoR = new THREE.BufferGeometry();
  wingGeoR.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.35, 0, 0, -0.45, 1.65, 0, -0.15]), 3));
  wingGeoR.computeVertexNormals();

  const flockCenters = [
    new THREE.Vector3(-25, 42, -25),
    new THREE.Vector3(65, 36, -15),
    new THREE.Vector3(-55, 68, 72),
    new THREE.Vector3(12, 92, 132),
  ];

  for (let i = 0; i < 24; i++) {
    const fc = flockCenters[i % flockCenters.length];
    const bird = new THREE.Group();
    const wl = new THREE.Mesh(wingGeoL, birdMat);
    const wr = new THREE.Mesh(wingGeoR, birdMat);
    bird.add(wl, wr);
    group.add(bird);
    birds.push({
      group: bird,
      wl,
      wr,
      center: fc,
      radius: 24 + rand() * 34,
      heightOffset: (rand() - 0.5) * 14,
      speed: 0.24 + rand() * 0.22,
      phase: rand() * Math.PI * 2,
      flapPhase: rand() * Math.PI * 2,
    });
  }

  // 6. Sunlit floating pollen / golden air motes
  const moteCount = 320;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() - 0.5) * 380;
    motePos[i * 3 + 1] = -25 + rand() * 145;
    motePos[i * 3 + 2] = (rand() - 0.5) * 380;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: '#fff4d4',
      map: textures.glowSprite,
      size: 0.85,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(motes);

  // 7. Reusable particle bursts
  const bursts = [];
  function spawnBurst(origin, colorHex = '#88f4ff', count = 24, speed = 18) {
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 2 - 1);
      const sp = speed * (0.45 + rand() * 0.75);
      vel.push(new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * sp, Math.cos(phi) * sp + 3, Math.sin(phi) * Math.sin(theta) * sp));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      map: textures.glowSprite,
      size: 3.4,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    bursts.push({ pts, geo, mat, pos, vel, life: 0, maxLife: 0.95 });
  }

  scene.add(group);

  return {
    crystals,
    lotuses,
    thermals,
    windRings,
    totalCrystals: crystals.length,
    totalLotuses: lotuses.length,
    spawnBurst,
    setActiveTrialRing(idx) {
      activeTrialRingIndex = idx;
      windRings.forEach((r, i) => {
        r.marker.visible = i === idx;
      });
    },
    reset() {
      for (const c of crystals) {
        c.collected = false;
        c.group.visible = true;
        c.group.position.set(c.baseX, c.baseY, c.baseZ);
      }
      for (const r of windRings) {
        r.cooldown = 0;
        r.marker.visible = false;
      }
      activeTrialRingIndex = -1;
    },
    resetLotuses() {
      for (const l of lotuses) {
        l.collected = false;
        l.group.visible = true;
      }
    },
    update(dt, elapsed) {
      for (const c of crystals) {
        if (c.collected) continue;
        c.group.position.y = c.baseY + Math.sin(elapsed * 2.1 + c.phase) * 0.75;
        c.mesh.rotation.y += dt * 1.45;
      }

      for (const l of lotuses) {
        if (l.collected) continue;
        l.flower.rotation.y += dt * 0.9;
        l.flower.position.y = 0.24 + Math.sin(elapsed * 2.2 + l.phase) * 0.08;
      }

      for (const t of thermals) {
        for (let s = 0; s < t.ribbons.length; s++) {
          t.ribbons[s].rotation.y += dt * (1.25 + s * 0.12);
        }
        for (let i = 0; i < t.pPos.length; i += 3) {
          t.pPos[i + 1] += dt * (16 + t.strength * 0.35);
          if (t.pPos[i + 1] > t.height) t.pPos[i + 1] = 0;
        }
        t.pGeo.attributes.position.needsUpdate = true;
      }

      for (let i = 0; i < windRings.length; i++) {
        const r = windRings[i];
        r.inner.rotation.z += dt * 1.2;
        if (i === activeTrialRingIndex) {
          r.inner.material.opacity = 0.92;
          r.inner.material.color.set('#ffdf5e');
          r.marker.rotation.y += dt * 3.0;
          r.marker.position.y = r.radius + 3.2 + Math.sin(elapsed * 4.5) * 0.65;
        } else if (r.cooldown > 0) {
          r.cooldown = Math.max(0, r.cooldown - dt);
          r.inner.material.opacity = 0.85;
          r.inner.material.color.set('#ffe499');
        } else {
          r.inner.material.opacity = 0.45 + Math.sin(elapsed * 3) * 0.1;
          r.inner.material.color.set('#8cecff');
        }
      }

      for (const b of birds) {
        const a = elapsed * b.speed + b.phase;
        const x = b.center.x + Math.cos(a) * b.radius;
        const z = b.center.z + Math.sin(a) * b.radius;
        const y = b.center.y + b.heightOffset + Math.sin(a * 2.0) * 2.8;
        b.group.position.set(x, y, z);
        const nx = b.center.x + Math.cos(a + 0.05) * b.radius;
        const nz = b.center.z + Math.sin(a + 0.05) * b.radius;
        b.group.lookAt(nx, y, nz);
        const flap = Math.sin(elapsed * 6.5 + b.flapPhase) * 0.48;
        b.wl.rotation.z = flap;
        b.wr.rotation.z = -flap;
      }

      motes.rotation.y += dt * 0.012;

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        const t = b.life / b.maxLife;
        if (t >= 1) {
          scene.remove(b.pts);
          b.geo.dispose();
          b.mat.dispose();
          bursts.splice(i, 1);
          continue;
        }
        for (let k = 0; k < b.vel.length; k++) {
          b.pos[k * 3] += b.vel[k].x * dt;
          b.pos[k * 3 + 1] += b.vel[k].y * dt;
          b.pos[k * 3 + 2] += b.vel[k].z * dt;
          b.vel[k].multiplyScalar(0.95);
        }
        b.geo.attributes.position.needsUpdate = true;
        b.mat.opacity = 1 - t * t;
      }
    },
  };
}
