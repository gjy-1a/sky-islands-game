import * as THREE from 'three';
import { clamp } from '../math/noise.js';

export function createGlider(scene, textures, sampleIslandTopHeight) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Clean varnished walnut wood material (no harsh plank seams wrapping around curved hull!)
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

  // Streamlined wooden fuselage (boat-like sky skiff hull)
  const hullGeo = new THREE.CapsuleGeometry(0.46, 2.35, 8, 16);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.scale(0.88, 0.76, 1.0);
  const hull = new THREE.Mesh(hullGeo, hullWoodMat);
  hull.castShadow = true;
  body.add(hull);

  // Brass nose cone & engine ring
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

  // Stylized pilot silhouette with brass goggles/helmet & warm flowing scarf
  const pilotTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 8), new THREE.MeshStandardMaterial({ color: '#334e68', roughness: 0.85 }));
  pilotTorso.position.set(0, 0.42, 0.05);
  body.add(pilotTorso);
  const pilotHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.7 }));
  pilotHead.position.set(0, 0.88, 0.02);
  body.add(pilotHead);

  // Swept wide linen glider wings (left & right)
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

    // Leading edge wooden spar computed precisely along wing front curve
    const pStart = new THREE.Vector3(0, 0.015, -0.72);
    const pEnd = new THREE.Vector3(side * 3.65, 0.015, -0.12);
    const sparCurve = new THREE.LineCurve3(pStart, pEnd);
    const spar = new THREE.Mesh(new THREE.TubeGeometry(sparCurve, 4, 0.045, 6, false), woodMat);
    wg.add(spar);

    // Subtle trailing edge brass rib tip cap
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), brassMat);
    tip.position.set(side * 3.88, 0.015, 0.56);
    wg.add(tip);

    wg.position.y = 0.24;
    wg.rotation.z = side * 0.05; // slight natural dihedral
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

  // Warm rear navigation lantern (adds charm during sunset & twilight!)
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#ffcf7a' })
  );
  lantern.position.set(0, 0.26, 1.98);
  body.add(lantern);
  const lanternLight = new THREE.PointLight('#ffca75', 3.4, 24);
  lanternLight.position.set(0, 0.45, 2.3);
  body.add(lanternLight);

  // Soft wing bounce light so glider silhouette stays warm and readable at twilight
  const deckFill = new THREE.PointLight('#ffdca8', 1.25, 11);
  deckFill.position.set(0, 1.4, -0.5);
  body.add(deckFill);

  // Fluttering cloth scarf ribbon behind pilot
  const scarfGeo = new THREE.PlaneGeometry(0.24, 1.65, 2, 10);
  scarfGeo.rotateX(Math.PI / 2);
  const scarf = new THREE.Mesh(scarfGeo, scarfMat);
  scarf.position.set(0.08, 0.72, 0.9);
  body.add(scarf);

  // Twin wingtip contrail ribbons (world-space trails)
  const TRAIL_LEN = 36;
  function createTrail() {
    const positions = new Float32Array(TRAIL_LEN * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.42,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    scene.add(line);
    return { line, geo, mat, positions, initialized: false };
  }
  const trailL = createTrail();
  const trailR = createTrail();
  const tipLWorld = new THREE.Vector3();
  const tipRWorld = new THREE.Vector3();

  function pushTrail(trail, worldPt) {
    const p = trail.positions;
    if (!trail.initialized) {
      for (let i = 0; i < TRAIL_LEN; i++) {
        p[i * 3] = worldPt.x;
        p[i * 3 + 1] = worldPt.y;
        p[i * 3 + 2] = worldPt.z;
      }
      trail.initialized = true;
    } else {
      for (let i = TRAIL_LEN - 1; i > 0; i--) {
        p[i * 3] = p[(i - 1) * 3];
        p[i * 3 + 1] = p[(i - 1) * 3 + 1];
        p[i * 3 + 2] = p[(i - 1) * 3 + 2];
      }
      p[0] = worldPt.x;
      p[1] = worldPt.y;
      p[2] = worldPt.z;
    }
    trail.geo.attributes.position.needsUpdate = true;
  }

  // Flight physics state
  const state = {
    position: new THREE.Vector3(0, 22, 28),
    velocity: new THREE.Vector3(0, 0, -18),
    yaw: 0, // facing -Z initially toward Central Sanctuary
    pitch: 0,
    roll: 0,
    speed: 22,
    energy: 100,
    maxEnergy: 100,
    boostTimer: 0,
    inThermal: false,
    ringSurgeTimer: 0,
  };

  function reset() {
    state.position.set(0, 26, 52);
    state.velocity.set(0, 0, -20);
    state.yaw = 0;
    state.pitch = 0;
    state.roll = 0;
    state.speed = 24;
    state.energy = 100;
    state.boostTimer = 0;
    state.inThermal = false;
    state.ringSurgeTimer = 0;
    trailL.initialized = false;
    trailR.initialized = false;
    root.position.copy(state.position);
    body.rotation.set(0, 0, 0);
  }

  reset();
  scene.add(root);

  const forwardVec = new THREE.Vector3();

  return {
    root,
    body,
    propGroup,
    state,
    reset,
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
      state.speed = Math.max(state.speed, 46);
    },
    update(dt, elapsed, input, islandColliders, thermals) {
      // Steering (A/D turn smoothly with realistic banking roll)
      const turnInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      const yawRate = 1.85;
      state.yaw += turnInput * yawRate * dt;

      const targetRoll = turnInput * 0.56;
      state.roll += (targetRoll - state.roll) * Math.min(1, dt * 6.5);

      // Throttle / airspeed control
      const throttle = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
      let isBoosting = false;
      if (input.boost && state.energy > 4) {
        isBoosting = true;
        state.energy = Math.max(0, state.energy - 28 * dt);
      } else {
        state.energy = Math.min(state.maxEnergy, state.energy + (state.inThermal ? 36 : 16) * dt);
      }

      if (state.ringSurgeTimer > 0) {
        state.ringSurgeTimer = Math.max(0, state.ringSurgeTimer - dt);
      }

      let targetSpeed = 24 + throttle * 11;
      if (isBoosting) targetSpeed = 42;
      if (state.ringSurgeTimer > 0) targetSpeed = Math.max(targetSpeed, 50);
      targetSpeed = clamp(targetSpeed, 11, 56);
      state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 3.4);

      // Responsive manual altitude control (Space/F climb & Q/Ctrl descend are unlimited — no wind energy wall!)
      let verticalTarget = 0; // steady level cruise by default
      if (input.climb && !input.descend) {
        verticalTarget = isBoosting ? 28 : 19;
      } else if (input.descend && !input.climb) {
        verticalTarget = isBoosting ? -24 : -17;
      } else if (throttle > 0.2 && isBoosting) {
        verticalTarget = 2.0;
      } else if (throttle < -0.2) {
        verticalTarget = -4.0;
      }

      // Check thermal updraft columns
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

      // Integrate velocity
      forwardVec.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
      const desiredVx = forwardVec.x * state.speed;
      const desiredVz = forwardVec.z * state.speed;
      state.velocity.x += (desiredVx - state.velocity.x) * Math.min(1, dt * 4.8);
      state.velocity.z += (desiredVz - state.velocity.z) * Math.min(1, dt * 4.8);
      state.velocity.y += (verticalTarget - state.velocity.y) * Math.min(1, dt * 6.0);

      state.position.addScaledVector(state.velocity, dt);

      // Pitch reacts organically to climb/dive velocity
      const targetPitch = clamp(state.velocity.y * 0.022, -0.42, 0.48);
      state.pitch += (targetPitch - state.pitch) * Math.min(1, dt * 6.0);

      // Island terrain & cliff collision handling (soft deflection + never clip inside)
      for (const isl of islandColliders) {
        const lx = state.position.x - isl.x;
        const lz = state.position.z - isl.z;
        const dist = Math.hypot(lx, lz);
        if (dist < isl.radius * 0.96) {
          const topY = isl.y + sampleIslandTopHeight(isl, lx, lz) + 1.85;
          const bottomY = isl.y - isl.depth * 0.85;
          if (state.position.y < topY && state.position.y > topY - 12) {
            // Skim smoothly above the grass plateau
            state.position.y = topY;
            if (state.velocity.y < 0) state.velocity.y = Math.abs(state.velocity.y) * 0.25 + 2;
          } else if (state.position.y <= topY - 12 && state.position.y > bottomY) {
            // Gentle radial push off solid cliff underside
            const push = (isl.radius * 0.98 - dist) / Math.max(0.01, dist);
            state.position.x += lx * push;
            state.position.z += lz * push;
          }
        }
      }

      // Cloud sea soft cushion floor (auto buoyant lift out of cloud mist!)
      if (state.position.y < -52) {
        state.position.y = -52;
        state.velocity.y = Math.max(state.velocity.y, 26);
        state.energy = Math.min(state.maxEnergy, state.energy + 18 * dt);
      }
      // High ceiling cushion
      if (state.position.y > 165) {
        state.position.y = 165;
        state.velocity.y = Math.min(state.velocity.y, -2);
      }
      // Soft outer archipelago boundary gently curves player back
      const horizDist = Math.hypot(state.position.x, state.position.z);
      if (horizDist > 290) {
        const pull = (horizDist - 290) * 0.14 * dt;
        state.position.x -= (state.position.x / horizDist) * pull * 8;
        state.position.z -= (state.position.z / horizDist) * pull * 8;
      }

      // Apply transform & visual secondary motion
      root.position.copy(state.position);
      body.rotation.order = 'YXZ';
      body.rotation.y = state.yaw;
      body.rotation.x = state.pitch;
      body.rotation.z = state.roll;

      // Spin nose propeller faster when accelerating/boosting
      propGroup.rotation.z += dt * (14 + state.speed * 0.65);

      // Animate fluttering fabric scarf
      const sp = scarfGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const z = sp.getZ(i) + 0.8;
        const amp = Math.max(0, z / 1.6) * 0.14;
        sp.setY(i, Math.sin(elapsed * (10 + state.speed * 0.25) - z * 4.5) * amp);
      }
      sp.needsUpdate = true;

      // Update wingtip contrails
      root.updateMatrixWorld();
      tipLWorld.set(-3.88, 0.28, 0.56).applyMatrix4(body.matrixWorld);
      tipRWorld.set(3.88, 0.28, 0.56).applyMatrix4(body.matrixWorld);
      pushTrail(trailL, tipLWorld);
      pushTrail(trailR, tipRWorld);

      const trailAlpha = clamp((state.speed - 14) / 30, 0.16, 0.72) + (isBoosting || state.ringSurgeTimer > 0 ? 0.24 : 0);
      trailL.mat.opacity = trailAlpha;
      trailR.mat.opacity = trailAlpha;
      if (state.ringSurgeTimer > 0) {
        trailL.mat.color.set('#a8f4ff');
        trailR.mat.color.set('#a8f4ff');
      } else {
        trailL.mat.color.set('#fffdf7');
        trailR.mat.color.set('#fffdf7');
      }

      return { isBoosting };
    },
  };
}
