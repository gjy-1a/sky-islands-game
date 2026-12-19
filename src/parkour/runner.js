import * as THREE from 'three';

// Ethereal Xianxia-inspired Sky Fairy Maiden runner ("银发红衣仙子")
// Crafted procedurally with painted canvas face texture, embroidered coral silk gown,
// translucent chiffon pi-bo ribbons, silver branch hairpin, flowing multi-strand platinum hair,
// and shimmering spirit butterflies — keeping agile parkour physics & drop shadow clarity.

function createMaidenTextures() {
  // 1. Delicate painted porcelain face texture (centered at u = 0.5, v = 0.5)
  const fc = document.createElement('canvas');
  fc.width = 512;
  fc.height = 512;
  const fx = fc.getContext('2d');

  // Warm porcelain skin base (slightly richer warmth so specular light never washes it out!)
  fx.fillStyle = '#f6dfd4';
  fx.fillRect(0, 0, 512, 512);

  // Subtle rosy blush on cheeks
  const addBlush = (cx, cy, rx, ry) => {
    const g = fx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, 'rgba(218, 108, 108, 0.48)');
    g.addColorStop(1, 'rgba(218, 108, 108, 0.0)');
    fx.fillStyle = g;
    fx.beginPath();
    fx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    fx.fill();
  };
  addBlush(206, 286, 32, 18);
  addBlush(306, 286, 32, 18);

  // Forehead delicate silver-blue huadian lotus mark (花钿)
  fx.save();
  fx.translate(256, 208);
  fx.fillStyle = '#c8d6e8';
  fx.strokeStyle = '#7c8da6';
  fx.lineWidth = 2.0;
  fx.beginPath();
  fx.moveTo(0, -14);
  fx.quadraticCurveTo(6, -2, 0, 12);
  fx.quadraticCurveTo(-6, -2, 0, -14);
  fx.fill();
  fx.stroke();
  fx.beginPath();
  fx.moveTo(-12, 1);
  fx.quadraticCurveTo(-3, -2, 0, 5);
  fx.quadraticCurveTo(3, -2, 12, 1);
  fx.stroke();
  fx.restore();

  // Expressive anime-xianxia crimson eyes (larger & higher contrast for crisp readability at gameplay distance!)
  const drawEye = (cx, cy, mirror) => {
    fx.save();
    fx.translate(cx, cy);
    fx.scale(mirror, 1);

    // Subtle soft rose eyeshadow
    const sh = fx.createRadialGradient(0, -4, 4, 0, -2, 34);
    sh.addColorStop(0, 'rgba(182, 92, 92, 0.46)');
    sh.addColorStop(1, 'rgba(182, 92, 92, 0.0)');
    fx.fillStyle = sh;
    fx.beginPath();
    fx.ellipse(0, -2, 34, 19, 0, 0, Math.PI * 2);
    fx.fill();

    // Sclera (graceful almond eye)
    fx.fillStyle = '#ffffff';
    fx.beginPath();
    fx.moveTo(-25, 2);
    fx.quadraticCurveTo(0, -17, 25, 0);
    fx.quadraticCurveTo(0, 16, -25, 2);
    fx.closePath();
    fx.fill();

    // Ruby-crimson gradient iris
    fx.save();
    fx.clip();
    const ig = fx.createLinearGradient(0, -14, 0, 14);
    ig.addColorStop(0, '#4a1018');
    ig.addColorStop(0.45, '#a62632');
    ig.addColorStop(0.85, '#df6862');
    ig.addColorStop(1, '#f4a090');
    fx.fillStyle = ig;
    fx.beginPath();
    fx.ellipse(0, 1, 14, 14, 0, 0, Math.PI * 2);
    fx.fill();

    // Deep pupil
    fx.fillStyle = '#24080c';
    fx.beginPath();
    fx.ellipse(0, 1.5, 6.2, 7.2, 0, 0, Math.PI * 2);
    fx.fill();

    // Sparkling white catchlights
    fx.fillStyle = '#ffffff';
    fx.beginPath();
    fx.arc(-5, -4, 3.8, 0, Math.PI * 2);
    fx.fill();
    fx.beginPath();
    fx.arc(4.8, 5.2, 2.0, 0, Math.PI * 2);
    fx.fill();
    fx.restore();

    // Bold dark upper eyelash & soft wing
    fx.strokeStyle = '#38221e';
    fx.lineWidth = 4.6;
    fx.lineCap = 'round';
    fx.beginPath();
    fx.moveTo(-26, 2);
    fx.quadraticCurveTo(-2, -18, 27, -2);
    fx.stroke();

    // Delicate lower lash hint
    fx.strokeStyle = 'rgba(110, 62, 58, 0.55)';
    fx.lineWidth = 1.8;
    fx.beginPath();
    fx.moveTo(-14, 11);
    fx.quadraticCurveTo(0, 15, 16, 10);
    fx.stroke();

    // Soft silver-taupe arched brow
    fx.strokeStyle = '#8b6f66';
    fx.lineWidth = 2.8;
    fx.beginPath();
    fx.moveTo(-24, -22);
    fx.quadraticCurveTo(0, -28, 24, -19);
    fx.stroke();

    fx.restore();
  };
  drawEye(216, 258, 1);
  drawEye(296, 258, -1);

  // Subtle nose bridge highlight & tip shadow
  fx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  fx.beginPath();
  fx.ellipse(256, 280, 2.8, 8, 0, 0, Math.PI * 2);
  fx.fill();
  fx.fillStyle = 'rgba(192, 138, 128, 0.48)';
  fx.beginPath();
  fx.ellipse(256, 290, 5.2, 2.6, 0, 0, Math.PI * 2);
  fx.fill();

  // Delicate rose-coral lips
  const lg = fx.createLinearGradient(0, 308, 0, 328);
  lg.addColorStop(0, '#b94442');
  lg.addColorStop(0.55, '#d66964');
  lg.addColorStop(1, '#e8968e');
  fx.fillStyle = lg;
  fx.beginPath();
  fx.moveTo(234, 316);
  fx.quadraticCurveTo(248, 308, 256, 312);
  fx.quadraticCurveTo(264, 308, 278, 316);
  fx.quadraticCurveTo(256, 330, 234, 316);
  fx.fill();

  const faceTex = new THREE.CanvasTexture(fc);
  faceTex.colorSpace = THREE.SRGBColorSpace;

  // 2. Coral-vermilion embroidered silk dress texture
  const dc = document.createElement('canvas');
  dc.width = 256;
  dc.height = 256;
  const dx = dc.getContext('2d');
  const dg = dx.createLinearGradient(0, 0, 0, 256);
  dg.addColorStop(0.0, '#c4523f');
  dg.addColorStop(0.55, '#d46b57');
  dg.addColorStop(0.88, '#e39682');
  dg.addColorStop(1.0, '#f5d8ce');
  dx.fillStyle = dg;
  dx.fillRect(0, 0, 256, 256);

  // Subtle vertical pleated silk highlights
  for (let i = 0; i < 256; i += 16) {
    dx.fillStyle = 'rgba(255, 245, 238, 0.08)';
    dx.fillRect(i, 0, 5, 256);
    dx.fillStyle = 'rgba(110, 30, 22, 0.08)';
    dx.fillRect(i + 8, 0, 4, 256);
  }
  // Delicate silver-white swirling cloud embroidery near hem
  dx.strokeStyle = 'rgba(255, 246, 238, 0.58)';
  dx.lineWidth = 2.2;
  for (let x = 16; x < 256; x += 48) {
    dx.beginPath();
    dx.arc(x, 212, 14, Math.PI, 0);
    dx.arc(x + 22, 218, 11, Math.PI, 0);
    dx.stroke();
  }
  dx.fillStyle = 'rgba(242, 232, 222, 0.72)';
  dx.fillRect(0, 236, 256, 4);
  const dressTex = new THREE.CanvasTexture(dc);
  dressTex.wrapS = THREE.RepeatWrapping;
  dressTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Translucent pearlescent chiffon ribbon / outer veil texture
  const vc = document.createElement('canvas');
  vc.width = 128;
  vc.height = 256;
  const vx = vc.getContext('2d');
  const vg = vx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0.0, 'rgba(255, 248, 244, 0.52)');
  vg.addColorStop(0.45, 'rgba(244, 186, 172, 0.42)');
  vg.addColorStop(0.85, 'rgba(255, 242, 238, 0.24)');
  vg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  vx.fillStyle = vg;
  vx.fillRect(0, 0, 128, 256);
  vx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  vx.lineWidth = 2;
  vx.strokeRect(4, 2, 120, 252);
  const veilTex = new THREE.CanvasTexture(vc);
  veilTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Silky silver-champagne hair strand alpha texture
  const hc = document.createElement('canvas');
  hc.width = 128;
  hc.height = 256;
  const hx = hc.getContext('2d');
  const hg = hx.createLinearGradient(0, 0, 0, 256);
  hg.addColorStop(0.0, 'rgba(242, 236, 224, 1.0)');
  hg.addColorStop(0.75, 'rgba(232, 224, 208, 0.96)');
  hg.addColorStop(1.0, 'rgba(248, 244, 236, 0.0)');
  hx.fillStyle = hg;
  hx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 128; i += 6) {
    hx.fillStyle = i % 12 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(165,152,135,0.18)';
    hx.fillRect(i, 0, 2, 256);
  }
  const hairTex = new THREE.CanvasTexture(hc);
  hairTex.colorSpace = THREE.SRGBColorSpace;

  return { faceTex, dressTex, veilTex, hairTex };
}

export function createRunner(scene, textures) {
  const mTex = createMaidenTextures();

  const root = new THREE.Group();
  root.visible = false;
  const model = new THREE.Group();
  root.add(model);

  // Materials matching the reference fairy maiden palette
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#f6dfd4',
    roughness: 0.68,
    metalness: 0.0,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: mTex.faceTex,
    roughness: 0.72,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#f0eadf',
    emissive: '#38332c',
    emissiveIntensity: 0.14,
    roughness: 0.36,
    metalness: 0.18,
  });
  const hairStrandMat = new THREE.MeshStandardMaterial({
    map: mTex.hairTex,
    color: '#f2ece2',
    emissive: '#363029',
    emissiveIntensity: 0.14,
    roughness: 0.38,
    metalness: 0.16,
    transparent: true,
    alphaTest: 0.05,
    side: THREE.DoubleSide,
  });
  const dressMat = new THREE.MeshStandardMaterial({
    map: mTex.dressTex,
    roughness: 0.58,
    metalness: 0.06,
    emissive: '#3d1510',
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });
  const veilMat = new THREE.MeshStandardMaterial({
    map: mTex.veilTex,
    transparent: true,
    opacity: 0.85,
    roughness: 0.3,
    metalness: 0.05,
    emissive: '#593d39',
    emissiveIntensity: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: '#e6edf5',
    roughness: 0.22,
    metalness: 0.9,
    emissive: '#3b4a5e',
    emissiveIntensity: 0.16,
  });
  const pearlMat = new THREE.MeshStandardMaterial({
    color: '#fff9f2',
    roughness: 0.15,
    metalness: 0.2,
    emissive: '#5e5650',
    emissiveIntensity: 0.2,
  });
  const slipperMat = new THREE.MeshStandardMaterial({
    color: '#f0e7de',
    roughness: 0.65,
  });

  // ===== 1. SLENDER LEGS & SILK SLIPPERS (inside flowing skirt) =====
  const legGeo = new THREE.CapsuleGeometry(0.08, 0.56, 4, 8);
  const legL = new THREE.Group();
  legL.position.set(-0.12, 0.72, 0);
  const legLMesh = new THREE.Mesh(legGeo, skinMat);
  legLMesh.position.y = -0.32;
  const footL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.1, 4, 6), slipperMat);
  footL.rotation.x = Math.PI / 2;
  footL.position.set(0, -0.66, -0.05);
  legL.add(legLMesh, footL);

  const legR = new THREE.Group();
  legR.position.set(0.12, 0.72, 0);
  const legRMesh = new THREE.Mesh(legGeo, skinMat);
  legRMesh.position.y = -0.32;
  const footR = footL.clone();
  legR.add(legRMesh, footR);
  model.add(legL, legR);

  // ===== 2. TIERED CORAL-VERMILION HANFU GOWN + SHEER OUTER VEIL =====
  const skirtPivot = new THREE.Group();
  skirtPivot.position.y = 1.06;
  const skirtGeo = new THREE.CylinderGeometry(0.19, 0.64, 1.02, 24, 6, true);
  const skp = skirtGeo.attributes.position;
  for (let i = 0; i < skp.count; i++) {
    const x = skp.getX(i);
    const y = skp.getY(i);
    const z = skp.getZ(i);
    const a = Math.atan2(z, x);
    const t = Math.max(0, 0.51 - y);
    const pleat = 1 + Math.sin(a * 12) * 0.065 * t;
    skp.setX(i, x * pleat);
    skp.setZ(i, z * pleat * 1.08);
  }
  skirtGeo.computeVertexNormals();
  const innerSkirt = new THREE.Mesh(skirtGeo, dressMat);
  innerSkirt.position.y = -0.49;
  innerSkirt.castShadow = true;
  innerSkirt.receiveShadow = true;
  skirtPivot.add(innerSkirt);

  // Sheer floating pearlescent outer chiffon skirt veil
  const veilSkirtGeo = new THREE.CylinderGeometry(0.22, 0.8, 0.96, 20, 4, true);
  const vsp = veilSkirtGeo.attributes.position;
  for (let i = 0; i < vsp.count; i++) {
    const a = Math.atan2(vsp.getZ(i), vsp.getX(i));
    const wave = 1 + Math.sin(a * 8) * 0.1;
    vsp.setX(i, vsp.getX(i) * wave);
    vsp.setZ(i, vsp.getZ(i) * wave);
  }
  veilSkirtGeo.computeVertexNormals();
  const outerVeilSkirt = new THREE.Mesh(veilSkirtGeo, veilMat);
  outerVeilSkirt.position.y = -0.44;
  skirtPivot.add(outerVeilSkirt);

  // Delicate silver waist sash & front hanging tassel pendant
  const waistSash = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 8, 20), silverMat);
  waistSash.rotation.x = Math.PI / 2;
  waistSash.position.y = 0.02;
  skirtPivot.add(waistSash);
  const backBow = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12), dressMat);
  backBow.position.set(0, -0.02, 0.22);
  skirtPivot.add(backBow);
  model.add(skirtPivot);

  // ===== 3. UPPER BODICE, BARE SHOULDERS & SILVER FILIGREE NECKLACE =====
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.44, 14), dressMat);
  torso.position.y = 1.24;
  torso.scale.set(1.06, 1, 0.8);
  torso.castShadow = true;
  model.add(torso);

  // Bare pale porcelain chest/shoulders & slender neck
  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.18, 12), skinMat);
  upperChest.position.y = 1.48;
  upperChest.scale.set(1.18, 1, 0.78);
  model.add(upperChest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.18, 10), skinMat);
  neck.position.y = 1.6;
  model.add(neck);

  // Silver layered collarbone necklace chains
  const necklace1 = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 20, Math.PI * 1.15), silverMat);
  necklace1.position.set(0, 1.5, -0.03);
  necklace1.rotation.set(Math.PI * 0.56, 0, Math.PI * 0.92);
  model.add(necklace1);
  const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), pearlMat);
  pendant.position.set(0, 1.42, -0.17);
  model.add(pendant);

  // Delicate off-shoulder silk drape ruffles
  const drapeL = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 14, Math.PI * 1.1), dressMat);
  drapeL.position.set(-0.22, 1.38, 0.0);
  drapeL.rotation.set(0.3, 0.4, 1.4);
  const drapeR = drapeL.clone();
  drapeR.position.x = 0.22;
  drapeR.rotation.set(0.3, -0.4, -1.4);
  model.add(drapeL, drapeR);

  // ===== 4. ARMS WITH WIDE FLOWING HANFU SILK SLEEVES =====
  function buildFairyArm(side) {
    const ag = new THREE.Group();
    ag.position.set(side * 0.25, 1.44, 0);

    // Pale bare shoulder + slender forearm
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 4, 8), skinMat);
    upper.position.set(side * 0.05, -0.16, 0);
    upper.rotation.z = side * 0.2;
    ag.add(upper);

    // Draped coral-silk sleeve bell
    const sleeveGeo = new THREE.ConeGeometry(0.16, 0.46, 12, 1, true);
    const sleeve = new THREE.Mesh(sleeveGeo, dressMat);
    sleeve.position.set(side * 0.08, -0.34, 0.04);
    sleeve.rotation.z = side * 0.25;
    sleeve.castShadow = true;
    ag.add(sleeve);

    // Sheer outer translucent cuff veil
    const cuff = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.56, 12, 1, true), veilMat);
    cuff.position.set(side * 0.1, -0.38, 0.06);
    cuff.rotation.z = side * 0.28;
    ag.add(cuff);

    // Delicate silver bracelet & pale hand
    const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.01, 5, 12), silverMat);
    bangle.rotation.x = Math.PI / 2;
    bangle.position.set(side * 0.1, -0.45, -0.02);
    ag.add(bangle);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    hand.position.set(side * 0.1, -0.5, -0.02);
    ag.add(hand);

    return ag;
  }
  const armL = buildFairyArm(-1);
  const armR = buildFairyArm(1);
  model.add(armL, armR);

  // ===== 5. FLOATING CHIFFON PI-BO RIBBONS (仙气飘带 / 披帛) =====
  const ribbonMeshes = [];
  function createPiboRibbon(side) {
    const geo = new THREE.PlaneGeometry(0.28, 1.85, 2, 14);
    geo.translate(0, -0.92, 0);
    const mesh = new THREE.Mesh(geo, veilMat);
    mesh.position.set(side * 0.34, 1.46, 0.16);
    mesh.rotation.x = 0.55;
    mesh.rotation.z = side * 0.32;
    model.add(mesh);
    ribbonMeshes.push({ geo, mesh, side, baseRotZ: side * 0.32 });
  }
  createPiboRibbon(-1);
  createPiboRibbon(1);

  // ===== 6. SCULPTED HEAD, PAINTED FACE, PLATINUM HAIR & SILVER BRANCH HAIRPIN =====
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.84, 0);

  // Rotate +Math.PI/2 so texture center u=0.5 faces straight forward (-Z)!
  const headGeo = new THREE.SphereGeometry(0.245, 24, 20);
  headGeo.scale(0.92, 1.0, 0.88);
  const headMesh = new THREE.Mesh(headGeo, faceMat);
  headMesh.rotation.y = Math.PI / 2;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Hair crown dome tilted BACKWARD so the painted porcelain face is 100% open & clearly visible!
  const hairCapGeo = new THREE.SphereGeometry(0.264, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  hairCapGeo.scale(0.96, 1.0, 0.96);
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.04, 0.05);
  hairCap.rotation.x = 0.42; // tilted BACK exposing forehead, huadian, crimson eyes & coral lips!
  headGroup.add(hairCap);

  // Back hair shell covering rear of skull cleanly
  const backHairGeo = new THREE.SphereGeometry(0.262, 18, 14, 0, Math.PI, 0, Math.PI * 0.78);
  const backHair = new THREE.Mesh(backHairGeo, hairMat);
  backHair.position.set(0, -0.02, 0.01);
  headGroup.add(backHair);

  // Soft wispy layered platinum ribbon bangs sweeping naturally DOWN across top forehead (no spiky cone bases!)
  for (let i = -3; i <= 3; i++) {
    const bangW = 0.078 - Math.abs(i) * 0.006;
    const bangH = 0.16 + (Math.abs(i) === 3 ? 0.12 : 0.03);
    const bGeo = new THREE.PlaneGeometry(bangW, bangH, 1, 4);
    bGeo.translate(0, -bangH * 0.5, 0);
    const bp = bGeo.attributes.position;
    for (let k = 0; k < bp.count; k++) {
      const t = -bp.getY(k) / bangH;
      bp.setZ(k, Math.sin(t * Math.PI) * 0.024); // gentle convex forehead curve
      bp.setX(k, bp.getX(k) * (1 - t * 0.45)); // wispy tapered tip
    }
    bGeo.computeVertexNormals();
    const bang = new THREE.Mesh(bGeo, hairStrandMat);
    const a = i * 0.24;
    bang.position.set(Math.sin(a) * 0.22, 0.21 - Math.abs(i) * 0.015, -Math.cos(a) * 0.215);
    bang.rotation.y = Math.PI - a;
    bang.rotation.x = -0.18;
    headGroup.add(bang);
  }

  // Two curved face-framing side ribbon locks gently hugging cheeks & collarbone
  for (const side of [-1, 1]) {
    const sGeo = new THREE.PlaneGeometry(0.11, 0.62, 1, 8);
    sGeo.translate(0, -0.31, 0);
    const sp = sGeo.attributes.position;
    for (let k = 0; k < sp.count; k++) {
      const t = -sp.getY(k) / 0.62;
      sp.setX(k, sp.getX(k) * (1 - t * 0.55) - side * Math.sin(t * Math.PI) * 0.045);
      sp.setZ(k, Math.sin(t * Math.PI) * 0.05);
    }
    sGeo.computeVertexNormals();
    const lock = new THREE.Mesh(sGeo, hairStrandMat);
    lock.position.set(side * 0.215, 0.08, -0.05);
    lock.rotation.y = side * 0.9;
    headGroup.add(lock);
  }

  // Iconic SILVER BRANCH HAIRPIN (银枝发簪) with dangling pearl tassels on left crown!
  const pinGroup = new THREE.Group();
  pinGroup.position.set(-0.22, 0.12, 0.08);
  pinGroup.rotation.set(0.2, 0.4, 0.55);
  const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.02, 0.36, 6), silverMat);
  pinGroup.add(mainStem);
  for (let b = 0; b < 4; b++) {
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 0.16 + b * 0.02, 5), silverMat);
    twig.position.set((b % 2 === 0 ? 1 : -1) * 0.05, 0.04 + b * 0.035, -0.02);
    twig.rotation.z = (b % 2 === 0 ? -1 : 1) * 0.65;
    pinGroup.add(twig);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), pearlMat);
    bead.position.set((b % 2 === 0 ? 1 : -1) * 0.1, 0.08 + b * 0.035, -0.02);
    pinGroup.add(bead);
  }
  // Hanging pearl tassel drops
  for (let t = 0; t < 2; t++) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.22 + t * 0.06, 4), silverMat);
    chain.position.set(-0.08 - t * 0.04, -0.08, 0.02);
    chain.rotation.z = -0.45;
    pinGroup.add(chain);
    const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), pearlMat);
    drop.position.set(-0.13 - t * 0.06, -0.18 - t * 0.04, 0.02);
    pinGroup.add(drop);
  }
  headGroup.add(pinGroup);

  // Soft tapered ribbon strand texture (natural feathered bottom tip!)
  const hairPanels = [];
  for (let i = -3; i <= 3; i++) {
    const hGeo = new THREE.PlaneGeometry(0.19, 1.48 - Math.abs(i) * 0.07, 2, 14);
    hGeo.translate(0, -0.74, 0);
    const hp = new THREE.Mesh(hGeo, hairStrandMat);
    hp.position.set(i * 0.075, 0.04, 0.23 - Math.abs(i) * 0.02);
    hp.rotation.y = -i * 0.16;
    hp.rotation.x = 0.34;
    headGroup.add(hp);
    hairPanels.push({ geo: hGeo, mesh: hp, phase: i * 0.65 });
  }
  model.add(headGroup);

  // ===== 7. DREAMY DOUBLE-WINGED SPIRIT BUTTERFLIES & SOFT RIM LIGHT =====
  const butterflies = [];
  const bfShape = new THREE.Shape();
  bfShape.moveTo(0, 0);
  bfShape.quadraticCurveTo(0.11, 0.12, 0.16, 0.04);
  bfShape.quadraticCurveTo(0.13, -0.02, 0.05, -0.01);
  bfShape.quadraticCurveTo(0.12, -0.09, 0.06, -0.13);
  bfShape.quadraticCurveTo(0.01, -0.1, 0, 0);
  const bfWingGeo = new THREE.ShapeGeometry(bfShape);
  const bfMat = new THREE.MeshBasicMaterial({
    color: '#b8eaff',
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group();
    const wl = new THREE.Mesh(bfWingGeo, bfMat);
    wl.scale.x = -1;
    wl.rotation.x = -Math.PI * 0.35;
    const wr = new THREE.Mesh(bfWingGeo, bfMat);
    wr.rotation.x = -Math.PI * 0.35;
    bg.add(wl, wr);
    bg.scale.setScalar(1.25);
    model.add(bg);
    butterflies.push({ group: bg, wl, wr, phase: i * Math.PI * 0.5, rad: 0.72 + (i % 2) * 0.24, baseH: 1.48 + (i % 3) * 0.26 });
  }

  // Soft balanced beauty rim lights (never wash out the porcelain face!)
  const beautyLight = new THREE.PointLight('#fff0dc', 1.15, 11);
  beautyLight.position.set(0.4, 2.3, 1.1);
  model.add(beautyLight);
  const frontFill = new THREE.PointLight('#ffe5dc', 0.38, 7);
  frontFill.position.set(0, 1.9, -1.6);
  model.add(frontFill);

  // Ground contact drop-shadow disc + glowing projected landing reticle for crisp mid-air depth perception!
  const shadowGeo = new THREE.CircleGeometry(0.62, 18);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#0e1622',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const dropShadow = new THREE.Mesh(shadowGeo, shadowMat);
  dropShadow.visible = false;
  scene.add(dropShadow);

  const reticleGeo = new THREE.RingGeometry(0.64, 0.78, 24);
  reticleGeo.rotateX(-Math.PI / 2);
  const reticleMat = new THREE.MeshBasicMaterial({
    color: '#7ef6ff',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const landingReticle = new THREE.Mesh(reticleGeo, reticleMat);
  landingReticle.visible = false;
  scene.add(landingReticle);

  // Golden silk tether line for Aether Grapple ("牵星引")
  const tetherGeo = new THREE.BufferGeometry();
  tetherGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const tetherMat = new THREE.LineBasicMaterial({
    color: '#ffe88a',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  });
  const tetherLine = new THREE.Line(tetherGeo, tetherMat);
  tetherLine.frustumCulled = false;
  tetherLine.visible = false;
  scene.add(tetherLine);

  // Double-jump expanding wind ring effect
  const jumpRings = [];
  function spawnJumpRing(pos, color = '#ffe5dc') {
    const geo = new THREE.RingGeometry(0.35, 0.65, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + 0.12, pos.z);
    scene.add(mesh);
    jumpRings.push({ mesh, geo, mat, life: 0, maxLife: 0.44 });
  }

  // Physics state (expanded with Celestial Air-Dash, Grapple Zip & Island Terrain Walk!)
  const state = {
    position: new THREE.Vector3(0, 42.8, 48),
    velocity: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    grounded: false,
    jumpsLeft: 2,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    queuedJump: false,
    queuedDash: false,
    queuedGrapple: false,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: new THREE.Vector3(0, 0, -1),
    grappleTarget: null,
    grappleTimer: 0,
    nearGrappleOrb: null,
    onBoostStrip: false,
    respawnPos: new THREE.Vector3(0, 43.2, 48),
    lastJumpPressed: false,
    standingPlat: null,
    invulnTimer: 0,
    runCycle: 0,
    falls: 0,
    checkpointIndex: 0,
  };

  function setVisible(v) {
    root.visible = v;
    if (!v) {
      dropShadow.visible = false;
      landingReticle.visible = false;
      tetherLine.visible = false;
    }
  }

  function resetToCheckpoint(pos = state.respawnPos) {
    state.position.copy(pos);
    state.queuedJump = state.queuedDash = state.queuedGrapple = state.lastJumpPressed = false;
    state.nearGrappleOrb = null;
    state.velocity.set(0, 0, 0);
    state.grounded = false;
    state.jumpsLeft = 2;
    state.coyoteTimer = 0.12;
    state.jumpBufferTimer = 0;
    state.dashTimer = 0;
    state.dashCooldown = 0;
    state.grappleTarget = null;
    state.grappleTimer = 0;
    tetherLine.visible = false;
    state.standingPlat = null;
    state.invulnTimer = 0.4;
    root.position.copy(state.position);
  }

  function fullReset(startPos) {
    state.respawnPos.copy(startPos);
    state.checkpointIndex = 0;
    state.falls = 0;
    state.yaw = 0;
    model.rotation.y = 0;
    resetToCheckpoint(startPos);
  }

  scene.add(root);

  const PLAYER_RADIUS = 0.42;
  const GRAVITY = 38;
  const JUMP_SPEED = 14.8;
  const DOUBLE_JUMP_SPEED = 13.8;

  return {
    root,
    state,
    setVisible,
    resetToCheckpoint,
    fullReset,
    spawnJumpRing,
    update(dt, elapsed, input, camYaw, course, sound, onEvent, moveTarget = null, terrainConfig = null) {
      // Update jump rings
      for (let i = jumpRings.length - 1; i >= 0; i--) {
        const r = jumpRings[i];
        r.life += dt;
        const t = r.life / r.maxLife;
        if (t >= 1) {
          scene.remove(r.mesh);
          r.geo.dispose();
          r.mat.dispose();
          jumpRings.splice(i, 1);
          continue;
        }
        r.mesh.scale.setScalar(1 + t * 2.9);
        r.mat.opacity = 0.88 * (1 - t);
      }

      if (!root.visible) return;

      if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);

      // Find nearest Grapple Orb in Parkour mode
      state.nearGrappleOrb = null;
      if (course && course.root.visible && course.grappleOrbs) {
        let bestD = 14.8;
        for (const go of course.grappleOrbs) {
          const d = state.position.distanceTo(go.pos);
          if (d < bestD) {
            bestD = d;
            state.nearGrappleOrb = go;
          }
        }
      }

      // Trigger Aether Grapple Zip ("牵星引")
      if ((state.queuedGrapple || input.interact) && state.nearGrappleOrb && !state.grappleTarget) {
        state.queuedGrapple = false;
        state.grappleTarget = state.nearGrappleOrb.pos;
        state.grappleTimer = 0.28;
        state.grounded = false;
        state.standingPlat = null;
        spawnJumpRing(state.position, '#ffe48a');
        sound.playGrapple();
      } else {
        state.queuedGrapple = false;
      }

      // Execute active Grapple Zip
      if (state.grappleTarget && state.grappleTimer > 0) {
        state.grappleTimer = Math.max(0, state.grappleTimer - dt);
        const pull = Math.min(1, dt * 15.0);
        state.position.x += (state.grappleTarget.x - state.position.x) * pull;
        state.position.y += (state.grappleTarget.y + 0.6 - state.position.y) * pull;
        state.position.z += (state.grappleTarget.z - state.position.z) * pull;

        const tp = tetherGeo.attributes.position.array;
        tp[0] = state.position.x; tp[1] = state.position.y + 1.4; tp[2] = state.position.z;
        tp[3] = state.grappleTarget.x; tp[4] = state.grappleTarget.y; tp[5] = state.grappleTarget.z;
        tetherGeo.attributes.position.needsUpdate = true;
        tetherLine.visible = true;

        if (state.grappleTimer <= 0 || state.position.distanceTo(state.grappleTarget) < 1.2) {
          state.velocity.set(-Math.sin(state.yaw) * 11, 10.5, -Math.cos(state.yaw) * 11);
          state.jumpsLeft = 1;
          state.dashCooldown = 0;
          state.grappleTarget = null;
          tetherLine.visible = false;
          spawnJumpRing(state.position, '#8ef6ff');
        }
        root.position.copy(state.position);
        return;
      } else {
        tetherLine.visible = false;
      }

      // Ride moving platform
      if (state.standingPlat && state.grounded && state.standingPlat.solid) {
        state.position.x += state.standingPlat.dx;
        state.position.y += state.standingPlat.dy;
        state.position.z += state.standingPlat.dz;
      }

      // Camera-relative horizontal movement
      const fInput = Number(input.forward) - Number(input.back);
      const rInput = Number(input.right) - Number(input.left);
      const fwdX = -Math.sin(camYaw);
      const fwdZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);

      let wishX = fwdX * fInput + rightX * rInput;
      let wishZ = fwdZ * fInput + rightZ * rInput;
      let wishLen = Math.hypot(wishX, wishZ);
      const manualMoving = wishLen > 0.001;

      if (manualMoving) {
        wishX /= wishLen;
        wishZ /= wishLen;
      } else if (moveTarget) {
        const dx = moveTarget.x - state.position.x;
        const dz = moveTarget.z - state.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.42) {
          wishX = dx / dist;
          wishZ = dz / dist;
          wishLen = 1;
          // Auto-hop assist when click-to-move climbs stairs!
          if (state.grounded && moveTarget.y > state.position.y + 0.55 && dist < 6.5) {
            state.queuedJump = true;
          }
        } else if (onEvent) {
          onEvent('arrived');
        }
      }

      // Trigger Celestial Air-Dash ("流霞闪")
      if (state.queuedDash) {
        state.queuedDash = false;
        if (state.dashCooldown <= 0) {
          state.dashTimer = 0.21;
          state.dashCooldown = 1.05;
          if (wishLen > 0.05) {
            state.dashDir.set(wishX, 0, wishZ).normalize();
          } else {
            state.dashDir.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).normalize();
          }
          state.yaw = Math.atan2(-state.dashDir.x, -state.dashDir.z);
          spawnJumpRing(state.position, '#ffb5c8');
          sound.playDash();
          if (onEvent) onEvent('dash', state.position);
        }
      }

      // Check Wind Boost Strips on Parkour course
      state.onBoostStrip = false;
      if (course && course.root.visible && course.boostStrips && state.grounded) {
        for (const bs of course.boostStrips) {
          if (
            Math.abs(state.position.x - bs.x) <= bs.w * 0.65 &&
            Math.abs(state.position.z - bs.z) <= bs.d * 0.52 &&
            Math.abs(state.position.y - bs.y) < 1.2
          ) {
            state.onBoostStrip = true;
            break;
          }
        }
      }

      if (state.dashTimer > 0) {
        state.dashTimer = Math.max(0, state.dashTimer - dt);
        state.velocity.x = state.dashDir.x * 24.5;
        state.velocity.z = state.dashDir.z * 24.5;
        state.velocity.y = Math.max(0, state.velocity.y * 0.25);
      } else {
        const baseSpeed = (state.onBoostStrip ? 19.5 : input.boost ? 14.5 : 10.6) * Math.min(1, wishLen);
        const accel = state.grounded ? 14.0 : 8.5;
        state.velocity.x += (wishX * baseSpeed - state.velocity.x) * Math.min(1, dt * accel);
        state.velocity.z += (wishZ * baseSpeed - state.velocity.z) * Math.min(1, dt * accel);
      }

      // Jump buffer & coyote time
      const jumpJustPressed = (input.climb && !state.lastJumpPressed) || state.queuedJump;
      state.queuedJump = false;
      state.lastJumpPressed = input.climb;
      if (jumpJustPressed) state.jumpBufferTimer = 0.14;
      else state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);

      if (state.grounded) state.coyoteTimer = 0.14;
      else state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);

      if (state.jumpBufferTimer > 0) {
        if (state.coyoteTimer > 0) {
          state.velocity.y = JUMP_SPEED;
          state.grounded = false;
          state.coyoteTimer = 0;
          state.jumpBufferTimer = 0;
          state.jumpsLeft = 1;
          state.standingPlat = null;
          state.dashTimer = 0;
          spawnJumpRing(state.position, '#ffeae0');
          sound.playJump(false);
        } else if (state.jumpsLeft > 0) {
          state.velocity.y = DOUBLE_JUMP_SPEED;
          state.jumpBufferTimer = 0;
          state.jumpsLeft -= 1;
          state.dashTimer = 0;
          spawnJumpRing(state.position, '#bceeff');
          sound.playJump(true);
        }
      }

      // Gravity (suspended during dash burst!)
      if (state.dashTimer <= 0) {
        state.velocity.y -= GRAVITY * dt;
        if (state.velocity.y < -42) state.velocity.y = -42;
      }

      const prevY = state.position.y;
      state.position.addScaledVector(state.velocity, dt);

      // Platform & Island Terrain collision
      const wasGrounded = state.grounded;
      state.grounded = false;
      state.standingPlat = null;
      let shadowY = -999;

      // A. Parkour Course Platforms (when course is visible)
      if (course && course.root.visible) {
        for (const p of course.platforms) {
          if (!p.solid) continue;
          const halfW = p.w * 0.5 + PLAYER_RADIUS;
          const halfD = p.d * 0.5 + PLAYER_RADIUS;
          const insideXZ = Math.abs(state.position.x - p.x) <= halfW && Math.abs(state.position.z - p.z) <= halfD;
          if (!insideXZ) continue;

          const topY = p.y + p.h * 0.5;
          const botY = p.y - p.h * 0.5;

          if (topY <= state.position.y + 0.3 && topY > shadowY) {
            shadowY = topY;
          }

          if (state.velocity.y <= 0 && prevY >= topY - 0.55 && state.position.y <= topY + 0.08) {
            state.position.y = topY;
            if (p.type === 'bounce') {
              state.velocity.y = p.bouncePower;
              state.grounded = false;
              state.jumpsLeft = 1;
              state.dashCooldown = 0;
              spawnJumpRing(state.position, '#7ff6ff');
              sound.playBounce();
              if (onEvent) onEvent('bounce', p);
            } else {
              if (!wasGrounded && state.velocity.y < -6) sound.playLand();
              state.velocity.y = 0;
              state.grounded = true;
              state.jumpsLeft = 2;
              state.dashCooldown = 0;
              state.standingPlat = p;
              if (p.type === 'crumble' && p.crumbleState === 'solid') {
                p.crumbleState = 'shaking';
                p.crumbleTimer = 0;
              }
            }
          } else if (state.position.y > botY - 1.9 && state.position.y < topY - 0.3) {
            const penX = halfW - Math.abs(state.position.x - p.x);
            const penZ = halfD - Math.abs(state.position.z - p.z);
            if (penX < penZ) {
              state.position.x += (state.position.x > p.x ? 1 : -1) * penX;
            } else {
              state.position.z += (state.position.z > p.z ? 1 : -1) * penZ;
            }
            if (!manualMoving && moveTarget && wasGrounded) {
              state.queuedJump = true;
            }
          }
        }
      }

      // B. Sculpted Floating Islands & Rope Bridges (for Island Stroll Mode "浮岛漫步"!)
      if (terrainConfig) {
        const { islandColliders, sampleIslandTopHeight, bridgeSegs } = terrainConfig;
        for (const isl of islandColliders) {
          const lx = state.position.x - isl.x;
          const lz = state.position.z - isl.z;
          const dist = Math.hypot(lx, lz);
          if (dist < isl.radius * 0.94) {
            const groundY = isl.y + sampleIslandTopHeight(isl, lx, lz);
            if (groundY <= state.position.y + 0.8 && groundY > shadowY) {
              shadowY = groundY;
            }
            if (state.velocity.y <= 0 && prevY >= groundY - 1.2 && state.position.y <= groundY + 0.28) {
              if (!wasGrounded && state.velocity.y < -7) sound.playLand();
              state.position.y = groundY;
              state.velocity.y = 0;
              state.grounded = true;
              state.jumpsLeft = 2;
              state.dashCooldown = 0;
              // Update safe island respawn anchor whenever grounded cleanly inside plateau
              if (dist < isl.radius * 0.72) {
                state.respawnPos.set(state.position.x, groundY + 0.6, state.position.z);
              }
            }
          }
        }
        // Walkable Rope Bridges between islands & satellite islets!
        if (bridgeSegs) {
          for (const br of bridgeSegs) {
            const abX = br.b.x - br.a.x;
            const abZ = br.b.z - br.a.z;
            const lenSq = abX * abX + abZ * abZ;
            const t = Math.max(0, Math.min(1, ((state.position.x - br.a.x) * abX + (state.position.z - br.a.z) * abZ) / lenSq));
            const cx = br.a.x + abX * t;
            const cz = br.a.z + abZ * t;
            if (Math.hypot(state.position.x - cx, state.position.z - cz) < 1.35) {
              const bridgeY = br.a.y + (br.b.y - br.a.y) * t - Math.sin(t * Math.PI) * br.sag + 0.08;
              if (bridgeY <= state.position.y + 0.6 && bridgeY > shadowY) shadowY = bridgeY;
              if (state.velocity.y <= 0 && prevY >= bridgeY - 0.9 && state.position.y <= bridgeY + 0.22) {
                state.position.y = bridgeY;
                state.velocity.y = 0;
                state.grounded = true;
                state.jumpsLeft = 2;
              }
            }
          }
        }
      }

      // Drop shadow disc + glowing mid-air cyan landing reticle
      if (shadowY > -500) {
        const heightAbove = Math.max(0, state.position.y - shadowY);
        dropShadow.visible = heightAbove < 22;
        dropShadow.position.set(state.position.x, shadowY + 0.06, state.position.z);
        const s = Math.max(0.45, 1.0 - heightAbove * 0.035);
        dropShadow.scale.setScalar(s);
        shadowMat.opacity = Math.max(0.12, 0.46 - heightAbove * 0.02);

        landingReticle.visible = heightAbove > 0.4 && heightAbove < 22;
        if (landingReticle.visible) {
          landingReticle.position.set(state.position.x, shadowY + 0.08, state.position.z);
          landingReticle.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.08);
          reticleMat.opacity = Math.min(0.75, heightAbove * 0.14) * (1 - heightAbove / 24);
        }
      } else {
        dropShadow.visible = false;
        landingReticle.visible = false;
      }

      if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);

      // Parkour-specific hazards & triggers
      if (course && course.root.visible) {
        if (state.invulnTimer <= 0) {
          for (const s of course.sweepers) {
            if (Math.abs(state.position.y + 0.9 - s.y) < 1.15) {
              const dx = state.position.x - s.x;
              const dz = state.position.z - s.z;
              const cos = Math.cos(s.angle);
              const sin = Math.sin(s.angle);
              const localX = dx * cos - dz * sin;
              const localZ = dx * sin + dz * cos;
              if (Math.abs(localX) <= s.armLength + 0.3 && Math.abs(localZ) <= 0.72) {
                const pushSign = localZ >= 0 ? 1 : -1;
                state.velocity.x += sin * pushSign * 14;
                state.velocity.z += cos * pushSign * 14;
                state.velocity.y = 8.5;
                state.grounded = false;
                state.invulnTimer = 0.65;
                sound.playHit();
                break;
              }
            }
          }
        }

        if (state.invulnTimer <= 0) {
          for (const pd of course.pendulums) {
            const bx = pd.x + Math.sin(pd.angle) * pd.chainLen;
            const by = pd.pivotY - Math.cos(pd.angle) * pd.chainLen;
            const bz = pd.z;
            if (
              Math.abs(state.position.x - bx) < pd.blockW * 0.5 + PLAYER_RADIUS &&
              Math.abs(state.position.y + 0.9 - by) < pd.blockH * 0.5 + 0.7 &&
              Math.abs(state.position.z - bz) < pd.blockD * 0.5 + PLAYER_RADIUS
            ) {
              const dir = state.position.x >= bx ? 1 : -1;
              state.velocity.x = dir * 13.5;
              state.velocity.y = 7.5;
              state.grounded = false;
              state.invulnTimer = 0.7;
              sound.playHit();
              break;
            }
          }
        }

        for (const cp of course.checkpoints) {
          if (!cp.activated && state.position.distanceTo(cp.pos) < 4.6) {
            cp.activated = true;
            cp.orbMat.color.set('#fff1c2');
            cp.orbMat.emissive.set('#ffaa33');
            cp.orbMat.emissiveIntensity = 1.65;
            if (cp.index >= state.checkpointIndex) {
              state.respawnPos.copy(cp.pos).add(new THREE.Vector3(0, 0.8, 0));
              state.checkpointIndex = cp.index;
            }
            sound.playCheckpoint();
            if (onEvent) onEvent('checkpoint', cp);
          }
        }

        for (const c of course.crystals) {
          if (c.collected) continue;
          if (state.position.distanceTo(c.group.position) < 2.2) {
            c.collected = true;
            c.group.visible = false;
            state.dashCooldown = 0;
            if (onEvent) onEvent('crystal', c);
          }
        }

        if (state.position.distanceTo(course.goalPos) < 5.6) {
          if (onEvent) onEvent('goal');
        }
      }

      // Fall recovery (works cleanly in both Parkour and Island Stroll!)
      if (state.position.y < state.respawnPos.y - 28 || state.position.y < -35) {
        state.falls += 1;
        sound.playRespawn();
        resetToCheckpoint();
        spawnJumpRing(state.position, '#a8efff');
        if (onEvent) onEvent('fall');
      }

      // ===== GRACEFUL SECONDARY MOTION & ANIMATION =====
      root.position.copy(state.position);
      const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
      if (wishLen > 0.05) {
        const targetYaw = Math.atan2(-wishX, -wishZ);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.yaw += diff * Math.min(1, dt * 11);
      }
      model.rotation.y = state.yaw;

      if (state.grounded && horizSpeed > 0.6) {
        state.runCycle += dt * horizSpeed * 1.45;
        const swing = Math.sin(state.runCycle) * Math.min(0.68, horizSpeed * 0.055);
        legL.rotation.x = swing;
        legR.rotation.x = -swing;
        armL.rotation.x = -swing * 0.65;
        armR.rotation.x = swing * 0.65;
        armL.rotation.z = -0.15;
        armR.rotation.z = 0.15;
        skirtPivot.rotation.x = Math.min(0.28, horizSpeed * 0.02);
        model.position.y = Math.abs(Math.cos(state.runCycle)) * 0.08;
      } else if (!state.grounded) {
        legL.rotation.x = 0.25;
        legR.rotation.x = -0.18;
        armL.rotation.x = -0.45;
        armR.rotation.x = -0.45;
        armL.rotation.z = -0.42;
        armR.rotation.z = 0.42;
        skirtPivot.rotation.x = 0.12;
        model.position.y = 0;
      } else {
        legL.rotation.x *= 0.84;
        legR.rotation.x *= 0.84;
        armL.rotation.x *= 0.84;
        armR.rotation.x *= 0.84;
        armL.rotation.z += (-0.08 - armL.rotation.z) * 0.12;
        armR.rotation.z += (0.08 - armR.rotation.z) * 0.12;
        skirtPivot.rotation.x *= 0.85;
        model.position.y = Math.sin(elapsed * 2.1) * 0.025;
      }

      // Billowing long platinum hair strands (always flowing cleanly behind back/shoulders!)
      const stream = Math.min(0.95, horizSpeed * 0.075) + (!state.grounded ? 0.34 : 0);
      for (const hp of hairPanels) {
        hp.mesh.rotation.x = 0.34 + stream * 0.8;
        const posAttr = hp.geo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const y = posAttr.getY(i);
          const frac = Math.min(1, Math.max(0, -y / 1.48));
          posAttr.setZ(i, Math.sin(elapsed * (5.2 + horizSpeed * 0.38) - frac * 4.2 + hp.phase) * (0.12 + frac * 0.14) * frac + frac * frac * (0.12 + stream * 0.36));
        }
        posAttr.needsUpdate = true;
      }

      // Flowing translucent chiffon pi-bo silk ribbons
      for (const rb of ribbonMeshes) {
        rb.mesh.rotation.x = 0.42 + stream * 0.9;
        rb.mesh.rotation.z = rb.baseRotZ + Math.sin(elapsed * 2.5 + rb.side) * 0.08;
        const posAttr = rb.geo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const y = posAttr.getY(i);
          const frac = Math.min(1, Math.max(0, -y / 1.85));
          posAttr.setZ(i, Math.sin(elapsed * (4.8 + horizSpeed * 0.45) - frac * 4.6 + rb.side) * 0.18 * frac + frac * frac * stream * 0.4);
          posAttr.setX(i, (i % 3 - 1) * 0.14 + Math.cos(elapsed * 3.2 - frac * 3.0 + rb.side) * 0.09 * frac);
        }
        posAttr.needsUpdate = true;
      }

      // Shimmering spirit butterflies orbiting gently around shoulders & hair
      for (const bf of butterflies) {
        const a = elapsed * 0.85 + bf.phase;
        bf.group.position.set(
          Math.cos(a) * bf.rad,
          bf.baseH + Math.sin(elapsed * 2.2 + bf.phase) * 0.16,
          Math.sin(a * 1.2) * bf.rad * 0.72
        );
        bf.group.rotation.y = -a;
        const flap = Math.sin(elapsed * 14 + bf.phase) * 0.65;
        bf.wl.rotation.z = flap;
        bf.wr.rotation.z = -flap;
      }
    },
  };
}
