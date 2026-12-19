import * as THREE from 'three';
import { clamp } from '../math/noise.js';

export function createGlider(scene, textures, sampleIslandTopHeight) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const hullWoodMat = new THREE.MeshStandardMaterial({
    color: '#9c5d36',
    roughness: 0.48,
    metalness: 0.14,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#7c4828',
    roughness: 0.62,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#dfb056',
    roughness: 0.25,
    metalness: 0.85,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    map: textures.sailMap,
    roughness: 0.74,
    metalness: 0.0,
    emissive: '#2e2418',
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const scarfMat = new THREE.MeshBasicMaterial({
    color: '#e05836',
    side: THREE.DoubleSide,
  });

  // Streamlined wooden fuselage
  const hullGeo = new THREE.CapsuleGeometry(0.46, 2.35, 8, 16);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.scale(0.88, 0.76, 1.0);
  const hull = new THREE.Mesh(hullGeo, hullWoodMat);
  hull.castShadow = true;
  body.add(hull);

  // Brass nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 12), brassMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -1.65;
  body.add(nose);

  // Spinning brass nose propeller
  const propGroup = new THREE.Group();
  propGroup.position.z = -2.02;
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.04), woodMat);
    blade.rotation.z = (i * Math.PI * 2) / 3;
    propGroup.add(blade);
  }
  const propCap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), brassMat);
  propGroup.add(propCap);
  body.add(propGroup);

  // Pilot silhouette (hidden when parked无人停泊!)
  const pilotGroup = new THREE.Group();
  const pilotTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: '#c4523f', roughness: 0.78 })
  );
  pilotTorso.position.set(0, 0.42, 0.05);
  pilotGroup.add(pilotTorso);
  const pilotHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#f0eadf', roughness: 0.45 })
  );
  pilotHead.position.set(0, 0.88, 0.02);
  pilotGroup.add(pilotHead);

  // Fluttering cloth scarf ribbon behind pilot
  const scarfGeo = new THREE.PlaneGeometry(0.24, 1.65, 2, 10);
  scarfGeo.rotateX(Math.PI / 2);
  const scarf = new THREE.Mesh(scarfGeo, scarfMat);
  scarf.position.set(0.08, 0.72, 0.9);
  pilotGroup.add(scarf);
  body.add(pilotGroup);

  // Swept wide linen glider wings
  function createWing(side) {
    const wg = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.72);
    shape.lineTo(side * 3.65, 0.12);
    shape.lineTo(side * 3.9, -0.58);
    shape.lineTo(side * 1.4, -0.78);
    shape.lineTo(0, -0.68);
    shape.closePath();

    const wGeo = new THREE.ShapeGeometry(shape);
    wGeo.rotateX(-Math.PI / 2);
    const wing = new THREE.Mesh(wGeo, sailMat);
    wing.castShadow = true;
    wing.receiveShadow = true;
    wg.add(wing);

    const pStart = new THREE.Vector3(0, 0.015, -0.72);
    const pEnd = new THREE.Vector3(side * 3.65, 0.015, -0.12);
    const sparCurve = new THREE.LineCurve3(pStart, pEnd);
    const spar = new THREE.Mesh(new THREE.TubeGeometry(sparCurve, 4, 0.045, 6, false), woodMat);
    wg.add(spar);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), brassMat);
    tip.position.set(side * 3.88, 0.015, 0.56);
    wg.add(tip);

    wg.position.y = 0.24;
    wg.rotation.z = side * 0.05;
    return wg;
  }
  body.add(createWing(-1), createWing(1));

  // Brass A-frame rigging struts
  const strutL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 5), brassMat);
  strutL.position.set(-0.7, -0.1, 0.0);
  strutL.rotation.z = 0.88;
  body.add(strutL);
  const strutR = strutL.clone();
  strutR.position.x = 0.7;
  strutR.rotation.z = -0.88;
  body.add(strutR);

  // Horizontal tailplane & vertical rudder fin
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.95), sailMat);
  tailFin.position.set(0, 0.52, 1.55);
  body.add(tailFin);

  const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.75), sailMat);
  tailPlane.position.set(0, 0.25, 1.55);
  body.add(tailPlane);

  // Warm rear navigation lantern
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#ffcf7a' })
  );
  lantern.position.set(0, 0.26, 1.98);
  body.add(lantern);
  const lanternLight = new THREE.PointLight('#ffca75', 3.4, 24);
  lanternLight.position.set(0, 0.45, 2.3);
  body.add(lanternLight);

  const deckFill = new THREE.PointLight('#ffdca8', 1.25, 11);
  deckFill.position.set(0, 1.4, -0.5);
  body.add(deckFill);

  // ===== TAPERED 3D AERODYNAMIC RIBBON CONTRAILS =====
  const TRAIL_LEN = 34;
  function createRibbonTrail() {
    const history = Array.from({ length: TRAIL_LEN }, () => new THREE.Vector3());
    const vertCount = TRAIL_LEN * 2;
    const positions = new Float32Array(vertCount * 3);
    const alphas = new Float32Array(vertCount);
    const indices = [];
    for (let i = 0; i < TRAIL_LEN - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    for (let i = 0; i < TRAIL_LEN; i++) {
      const fade = Math.pow(1 - i / (TRAIL_LEN - 1), 1.45);
      alphas[i * 2] = fade;
      alphas[i * 2 + 1] = fade;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#fffdf7') },
        uOpacity: { value: 0.45 },
      },
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          gl_FragColor = vec4(uColor, vAlpha * uOpacity);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, geo, mat, positions, history, initialized: false };
  }

  const trailL = createRibbonTrail();
  const trailR = createRibbonTrail();
  const tipLWorld = new THREE.Vector3();
  const tipRWorld = new THREE.Vector3();
  const wingAxisWorld = new THREE.Vector3();

  function pushRibbon(trail, worldPt, sideVec, baseHalfWidth) {
    if (!trail.initialized) {
      for (let i = 0; i < TRAIL_LEN; i++) trail.history[i].copy(worldPt);
      trail.initialized = true;
    } else {
      for (let i = TRAIL_LEN - 1; i > 0; i--) {
        trail.history[i].copy(trail.history[i - 1]);
      }
      trail.history[0].copy(worldPt);
    }

    const pos = trail.positions;
    for (let i = 0; i < TRAIL_LEN; i++) {
      const pt = trail.history[i];
      const w = baseHalfWidth * (1 - (i / TRAIL_LEN) * 0.78);
      const idx = i * 6;
      pos[idx] = pt.x - sideVec.x * w;
      pos[idx + 1] = pt.y - sideVec.y * w;
      pos[idx + 2] = pt.z - sideVec.z * w;
      pos[idx + 3] = pt.x + sideVec.x * w;
      pos[idx + 4] = pt.y + sideVec.y * w;
      pos[idx + 5] = pt.z + sideVec.z * w;
    }
    trail.geo.attributes.position.needsUpdate = true;
  }

  // Barrel-roll shockwave rings
  const rollWaves = [];
  function spawnRollWave(pos, yaw) {
    const geo = new THREE.RingGeometry(0.9, 1.45, 28);
    const mat = new THREE.MeshBasicMaterial({
      color: '#a8f6ff',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    m.rotation.y = yaw;
    scene.add(m);
    rollWaves.push({ mesh: m, geo, mat, life: 0, maxLife: 0.52 });
  }

  const state = {
    position: new THREE.Vector3(0, 26, 52),
    velocity: new THREE.Vector3(0, 0, -20),
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 24,
    energy: 100,
    maxEnergy: 100,
    inThermal: false,
    ringSurgeTimer: 0,
    barrelRollTimer: 0,
    barrelRollCooldown: 0,
    barrelRollDir: 1,
    magnetTimer: 0,
    parked: false,
  };

  function setVisible(v) {
    root.visible = v;
    trailL.mesh.visible = v && !state.parked;
    trailR.mesh.visible = v && !state.parked;
    if (!v) {
      trailL.initialized = false;
      trailR.initialized = false;
    }
  }

  function reset() {
    state.position.set(0, 26, 52);
    state.velocity.set(0, 0, -20);
    state.yaw = 0;
    state.pitch = 0;
    state.roll = 0;
    state.speed = 24;
    state.energy = 100;
    state.inThermal = false;
    state.ringSurgeTimer = 0;
    state.barrelRollTimer = 0;
    state.barrelRollCooldown = 0;
    state.magnetTimer = 0;
    state.parked = false;
    pilotGroup.visible = true;
    trailL.initialized = false;
    trailR.initialized = false;
    if (root.visible) {
      trailL.mesh.visible = true;
      trailR.mesh.visible = true;
    }
    root.position.copy(state.position);
    body.rotation.set(0, 0, 0);
  }

  function parkOnIsland(isl) {
    const lx = clamp(state.position.x - isl.x, -isl.radius * 0.55, isl.radius * 0.55);
    const lz = clamp(state.position.z - isl.z, -isl.radius * 0.55, isl.radius * 0.55);
    const py = isl.y + sampleIslandTopHeight(isl, lx, lz) + 0.72;
    state.position.set(isl.x + lx, py, isl.z + lz);
    state.velocity.set(0, 0, 0);
    state.pitch = 0.05;
    state.roll = -0.06;
    state.parked = true;
    pilotGroup.visible = false;
    root.visible = true;
    root.position.copy(state.position);
    body.rotation.order = 'YXZ';
    body.rotation.set(state.pitch, state.yaw, state.roll);
    trailL.mesh.visible = false;
    trailR.mesh.visible = false;
    trailL.initialized = false;
    trailR.initialized = false;
  }

  function launchFromParked() {
    state.parked = false;
    pilotGroup.visible = true;
    state.position.y += 4.5;
    state.speed = 24;
    state.velocity.set(-Math.sin(state.yaw) * 22, 6, -Math.cos(state.yaw) * 22);
    trailL.initialized = false;
    trailR.initialized = false;
    trailL.mesh.visible = true;
    trailR.mesh.visible = true;
  }

  function getLandableIsland(mainIslands) {
    for (const isl of mainIslands) {
      const lx = state.position.x - isl.x;
      const lz = state.position.z - isl.z;
      const dist = Math.hypot(lx, lz);
      if (dist < isl.radius * 0.88) {
        const groundY = isl.y + sampleIslandTopHeight(isl, lx, lz);
        const altAbove = state.position.y - groundY;
        if (altAbove >= -1.0 && altAbove <= 14.5) {
          return isl;
        }
      }
    }
    return null;
  }

  reset();
  scene.add(root);

  const forwardVec = new THREE.Vector3();

  return {
    root,
    body,
    propGroup,
    state,
    setVisible,
    reset,
    parkOnIsland,
    launchFromParked,
    getLandableIsland,
    animateIdle(dt, elapsed) {
      propGroup.rotation.z += dt * 22;
      const sp = scarfGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const z = sp.getZ(i) + 0.8;
        const amp = Math.max(0, z / 1.6) * 0.14;
        sp.setY(i, Math.sin(elapsed * 14 - z * 4.5) * amp);
      }
      sp.needsUpdate = true;
    },
    triggerRingSurge() {
      state.ringSurgeTimer = 1.65;
      state.energy = Math.min(state.maxEnergy, state.energy + 35);
      state.speed = Math.max(state.speed, 48);
    },
    triggerBarrelRoll(dir = 1) {
      if (state.barrelRollCooldown > 0 || state.parked) return false;
      state.barrelRollTimer = 0.54;
      state.barrelRollCooldown = 1.35;
      state.barrelRollDir = dir >= 0 ? 1 : -1;
      state.magnetTimer = 1.45;
      state.speed = Math.max(state.speed + 14, 46);
      spawnRollWave(state.position, state.yaw);
      return true;
    },
    update(dt, elapsed, input, islandColliders, thermals) {
      // Update shockwave rings
      for (let i = rollWaves.length - 1; i >= 0; i--) {
        const w = rollWaves[i];
        w.life += dt;
        const t = w.life / w.maxLife;
        if (t >= 1) {
          scene.remove(w.mesh);
          w.geo.dispose();
          w.mat.dispose();
          rollWaves.splice(i, 1);
          continue;
        }
        w.mesh.scale.setScalar(1 + t * 4.2);
        w.mat.opacity = 0.85 * (1 - t);
      }

      if (state.parked) {
        propGroup.rotation.z += dt * 1.8;
        return { isBoosting: false };
      }

      if (state.barrelRollCooldown > 0) state.barrelRollCooldown = Math.max(0, state.barrelRollCooldown - dt);
      if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);

      const turnInput = Number(input.left || 0) - Number(input.right || 0);
      const yawRate = 1.85;
      state.yaw += turnInput * yawRate * dt;

      const targetRoll = turnInput * 0.56;
      state.roll += (targetRoll - state.roll) * Math.min(1, dt * 6.5);

      let extraRoll = 0;
      if (state.barrelRollTimer > 0) {
        state.barrelRollTimer = Math.max(0, state.barrelRollTimer - dt);
        const prog = 1 - state.barrelRollTimer / 0.54;
        // Smooth ease-in-out 360° roll
        const eased = prog < 0.5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
        extraRoll = eased * Math.PI * 2 * state.barrelRollDir;
      }

      const throttle = Number(input.forward || 0) - Number(input.back || 0);
      let isBoosting = false;
      if (input.boost && state.energy > 4) {
        isBoosting = true;
        state.energy = Math.max(0, state.energy - 26 * dt);
      } else {
        state.energy = Math.min(state.maxEnergy, state.energy + (state.inThermal ? 38 : 18) * dt);
      }

      if (state.ringSurgeTimer > 0) {
        state.ringSurgeTimer = Math.max(0, state.ringSurgeTimer - dt);
      }

      let targetSpeed = 24 + throttle * 11;
      if (isBoosting) targetSpeed = 43;
      if (state.ringSurgeTimer > 0 || state.barrelRollTimer > 0) targetSpeed = Math.max(targetSpeed, 50);
      targetSpeed = clamp(targetSpeed, 11, 58);
      state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 3.5);

      let verticalTarget = 0;
      if (input.climb && !input.descend) {
        verticalTarget = isBoosting ? 28 : 19;
      } else if (input.descend && !input.climb) {
        verticalTarget = isBoosting ? -24 : -17;
      } else if (throttle > 0.2 && isBoosting) {
        verticalTarget = 2.0;
      } else if (throttle < -0.2) {
        verticalTarget = -4.0;
      }

      state.inThermal = false;
      for (const th of thermals) {
        const dx = state.position.x - th.x;
        const dz = state.position.z - th.z;
        const insideY = state.position.y >= th.y - 6 && state.position.y <= th.y + th.height + 8;
        if (insideY && dx * dx + dz * dz <= th.radius * th.radius) {
          state.inThermal = true;
          verticalTarget = Math.max(verticalTarget, th.strength);
          break;
        }
      }

      forwardVec.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
      const desiredVx = forwardVec.x * state.speed;
      const desiredVz = forwardVec.z * state.speed;
      state.velocity.x += (desiredVx - state.velocity.x) * Math.min(1, dt * 4.8);
      state.velocity.z += (desiredVz - state.velocity.z) * Math.min(1, dt * 4.8);
      state.velocity.y += (verticalTarget - state.velocity.y) * Math.min(1, dt * 6.0);

      state.position.addScaledVector(state.velocity, dt);

      const targetPitch = clamp(state.velocity.y * 0.022, -0.42, 0.48);
      state.pitch += (targetPitch - state.pitch) * Math.min(1, dt * 6.0);

      // Terrain & cliff collision
      for (const isl of islandColliders) {
        const lx = state.position.x - isl.x;
        const lz = state.position.z - isl.z;
        const dist = Math.hypot(lx, lz);
        if (dist < isl.radius * 0.96) {
          const topY = isl.y + sampleIslandTopHeight(isl, lx, lz) + 1.85;
          const bottomY = isl.y - isl.depth * 0.85;
          if (state.position.y < topY && state.position.y > topY - 12) {
            state.position.y = topY;
            if (state.velocity.y < 0) state.velocity.y = Math.abs(state.velocity.y) * 0.25 + 2;
          } else if (state.position.y <= topY - 12 && state.position.y > bottomY) {
            const push = (isl.radius * 0.98 - dist) / Math.max(0.01, dist);
            state.position.x += lx * push;
            state.position.z += lz * push;
          }
        }
      }

      if (state.position.y < -52) {
        state.position.y = -52;
        state.velocity.y = Math.max(state.velocity.y, 26);
        state.energy = Math.min(state.maxEnergy, state.energy + 18 * dt);
      }
      if (state.position.y > 165) {
        state.position.y = 165;
        state.velocity.y = Math.min(state.velocity.y, -2);
      }
      const horizDist = Math.hypot(state.position.x, state.position.z);
      if (horizDist > 290) {
        const pull = (horizDist - 290) * 0.14 * dt;
        state.position.x -= (state.position.x / horizDist) * pull * 8;
        state.position.z -= (state.position.z / horizDist) * pull * 8;
      }

      root.position.copy(state.position);
      body.rotation.order = 'YXZ';
      body.rotation.y = state.yaw;
      body.rotation.x = state.pitch;
      body.rotation.z = state.roll + extraRoll;

      propGroup.rotation.z += dt * (14 + state.speed * 0.65);

      const sp = scarfGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const z = sp.getZ(i) + 0.8;
        const amp = Math.max(0, z / 1.6) * 0.14;
        sp.setY(i, Math.sin(elapsed * (10 + state.speed * 0.25) - z * 4.5) * amp);
      }
      sp.needsUpdate = true;

      // Update 3D aerodynamic wingtip ribbon contrails
      root.updateMatrixWorld();
      tipLWorld.set(-3.88, 0.28, 0.56).applyMatrix4(body.matrixWorld);
      tipRWorld.set(3.88, 0.28, 0.56).applyMatrix4(body.matrixWorld);
      wingAxisWorld.subVectors(tipRWorld, tipLWorld).normalize();
      const ribbonWidth = isBoosting || state.ringSurgeTimer > 0 || state.barrelRollTimer > 0 ? 0.24 : 0.14;
      pushRibbon(trailL, tipLWorld, wingAxisWorld, ribbonWidth);
      pushRibbon(trailR, tipRWorld, wingAxisWorld, ribbonWidth);

      const trailAlpha =
        clamp((state.speed - 14) / 30, 0.22, 0.68) +
        (isBoosting || state.ringSurgeTimer > 0 || state.barrelRollTimer > 0 ? 0.25 : 0);
      trailL.mat.uniforms.uOpacity.value = trailAlpha;
      trailR.mat.uniforms.uOpacity.value = trailAlpha;
      if (state.ringSurgeTimer > 0 || state.barrelRollTimer > 0) {
        trailL.mat.uniforms.uColor.value.set('#96f3ff');
        trailR.mat.uniforms.uColor.value.set('#96f3ff');
      } else {
        trailL.mat.uniforms.uColor.value.set('#fffdf7');
        trailR.mat.uniforms.uColor.value.set('#fffdf7');
      }

      return { isBoosting };
    },
  };
}
