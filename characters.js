import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let sharedShadowMat = null;
const geoCache = new Map();
const matCache = new Map();

function cachedGeo(key, factory) {
  if (geoCache.has(key)) return geoCache.get(key);
  const g = factory();
  geoCache.set(key, g);
  return g;
}

function getBlobShadowMaterial() {
  if (sharedShadowMat) return sharedShadowMat;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(33, 29, 29, 0.36)');
  grad.addColorStop(1, 'rgba(33, 29, 29, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  sharedShadowMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false
  });
  return sharedShadowMat;
}

function toonMat(color, opts = {}) {
  const roughness = opts.roughness ?? 0.58;
  const metalness = opts.metalness ?? 0.04;
  const emissive = opts.emissive ?? '';
  const emissiveIntensity = emissive ? (opts.emissiveIntensity ?? 0.22) : 0;
  const key = `${color}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}`;
  if (matCache.has(key)) return matCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...(emissive
      ? { emissive: new THREE.Color(emissive), emissiveIntensity }
      : {})
  });
  matCache.set(key, mat);
  return mat;
}

function buildHeadgear(headPivot, hatType, hatColor, hairColor) {
  const hairMat = toonMat(hairColor, { roughness: 0.72 });
  const hatMat = toonMat(hatColor, { roughness: 0.45 });
  const whiteMat = toonMat('#fffaf2', { roughness: 0.4 });

  const hairBack = new THREE.Mesh(
    cachedGeo('hairBack', () => new THREE.SphereGeometry(0.152, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat
  );
  hairBack.rotation.x = -0.38;
  hairBack.position.set(0, 0.015, -0.01);
  headPivot.add(hairBack);

  if (hatType === 'helmet' || hatType === 'cap') {
    const dome = new THREE.Mesh(
      cachedGeo('capDome', () => new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      hatMat
    );
    dome.position.y = 0.025;
    const visor = new THREE.Mesh(
      cachedGeo('capVisor', () => new THREE.CylinderGeometry(0.16, 0.16, 0.022, 14, 1, false, -Math.PI * 0.44, Math.PI * 0.88)),
      hatMat
    );
    visor.position.set(0, 0.035, 0.075);
    const badge = new THREE.Mesh(
      cachedGeo('capBadge', () => new THREE.SphereGeometry(0.028, 8, 8)),
      toonMat('#fcea8b')
    );
    badge.position.set(0, 0.105, 0.148);
    headPivot.add(dome, visor, badge);
  } else if (hatType === 'glasses') {
    const bangGeo = cachedGeo('bang', () => new THREE.SphereGeometry(0.068, 10, 10));
    const bangL = new THREE.Mesh(bangGeo, hairMat);
    bangL.position.set(-0.07, 0.095, 0.105);
    const bangR = new THREE.Mesh(bangGeo, hairMat);
    bangR.position.set(0.07, 0.095, 0.105);
    headPivot.add(bangL, bangR);

    const frameMat = toonMat('#363130', { roughness: 0.3, metalness: 0.3 });
    const ringGeo = cachedGeo('glassRing', () => new THREE.TorusGeometry(0.042, 0.008, 8, 16));
    const lensL = new THREE.Mesh(ringGeo, frameMat);
    lensL.position.set(-0.055, -0.005, 0.145);
    const lensR = new THREE.Mesh(ringGeo, frameMat);
    lensR.position.set(0.055, -0.005, 0.145);
    const bridge = new THREE.Mesh(
      cachedGeo('glassBridge', () => new THREE.BoxGeometry(0.036, 0.01, 0.01)),
      frameMat
    );
    bridge.position.set(0, 0.005, 0.148);
    headPivot.add(lensL, lensR, bridge);
  } else if (hatType === 'medic') {
    const crown = new THREE.Mesh(
      cachedGeo('medicCrown', () => new THREE.CylinderGeometry(0.14, 0.15, 0.1, 14)),
      whiteMat
    );
    crown.position.y = 0.105;
    const band = new THREE.Mesh(
      cachedGeo('medicBand', () => new THREE.CylinderGeometry(0.152, 0.154, 0.03, 14)),
      toonMat('#e03e44')
    );
    band.position.y = 0.075;
    const brim = new THREE.Mesh(
      cachedGeo('medicBrim', () => new THREE.CylinderGeometry(0.185, 0.19, 0.02, 14)),
      whiteMat
    );
    brim.position.y = 0.055;
    headPivot.add(crown, band, brim);
  } else if (hatType === 'sprout') {
    const hat = new THREE.Mesh(
      cachedGeo('sproutHat', () => new THREE.CylinderGeometry(0.14, 0.17, 0.09, 14)),
      hatMat
    );
    hat.position.y = 0.095;
    const brim = new THREE.Mesh(
      cachedGeo('sproutBrim', () => new THREE.CylinderGeometry(0.20, 0.21, 0.02, 14)),
      hatMat
    );
    brim.position.y = 0.055;
    const stem = new THREE.Mesh(
      cachedGeo('sproutStem', () => new THREE.CylinderGeometry(0.01, 0.012, 0.08, 6)),
      toonMat('#4ea35a')
    );
    stem.position.y = 0.17;
    const leafMat = toonMat('#74c465', { roughness: 0.5 });
    const leafGeo = cachedGeo('sproutLeaf', () => new THREE.SphereGeometry(0.038, 8, 8));
    const leafL = new THREE.Mesh(leafGeo, leafMat);
    leafL.scale.set(1.3, 0.45, 0.8);
    leafL.position.set(-0.035, 0.21, 0);
    leafL.rotation.z = 0.45;
    const leafR = new THREE.Mesh(leafGeo, leafMat);
    leafR.scale.set(1.3, 0.45, 0.8);
    leafR.position.set(0.035, 0.21, 0);
    leafR.rotation.z = -0.45;
    headPivot.add(hat, brim, stem, leafL, leafR);
  } else {
    const beret = new THREE.Mesh(
      cachedGeo('beret', () => new THREE.SphereGeometry(0.165, 14, 10)),
      hatMat
    );
    beret.scale.set(1.08, 0.42, 1.08);
    beret.position.set(0.02, 0.135, -0.01);
    beret.rotation.z = -0.22;
    headPivot.add(beret);
  }
}

export function createCartoonCharacter({
  shirtColor = '#db6a41',
  pantsColor = '#3f4959',
  skinTone = '#ffdfc4',
  hairColor = '#4a352c',
  hatColor = '#fcea8b',
  hatType = 'cap',
  cargoColor = null,
  scale = 1.0
} = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const shadow = new THREE.Mesh(
    cachedGeo('shadowPlane', () => new THREE.PlaneGeometry(0.42, 0.42)),
    getBlobShadowMaterial()
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shirtMat = toonMat(shirtColor);
  const pantsMat = toonMat(pantsColor);
  const skinMat = toonMat(skinTone, { roughness: 0.65 });
  const shoeMat = toonMat('#fff8f0', { roughness: 0.5 });

  const torso = new THREE.Mesh(
    cachedGeo('torso', () => new THREE.CapsuleGeometry(0.115, 0.09, 6, 12)),
    shirtMat
  );
  torso.position.y = 0.22;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(
    cachedGeo('collar', () => new THREE.TorusGeometry(0.088, 0.024, 8, 14)),
    toonMat('#fff8f4')
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.315;
  bodyPivot.add(collar);

  const pack = new THREE.Mesh(
    cachedGeo('pack', () => new RoundedBoxGeometry(0.14, 0.15, 0.08, 2, 0.028)),
    toonMat(hatColor, { roughness: 0.55 })
  );
  pack.position.set(0, 0.22, -0.115);
  bodyPivot.add(pack);

  const legGeo = cachedGeo('leg', () => new THREE.CapsuleGeometry(0.042, 0.055, 5, 10));
  const shoeGeo = cachedGeo('shoe', () => new THREE.SphereGeometry(0.048, 10, 8));
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.06, 0.135, 0);
    const legMesh = new THREE.Mesh(legGeo, pantsMat);
    legMesh.position.y = -0.055;
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.scale.set(0.95, 0.72, 1.25);
    shoe.position.set(0, -0.105, 0.016);
    hip.add(legMesh, shoe);
    bodyPivot.add(hip);
    return hip;
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const armGeo = cachedGeo('arm', () => new THREE.CapsuleGeometry(0.036, 0.065, 5, 10));
  const handGeo = cachedGeo('hand', () => new THREE.SphereGeometry(0.038, 10, 10));
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.135, 0.275, 0);
    const armMesh = new THREE.Mesh(armGeo, shirtMat);
    armMesh.position.y = -0.055;
    armMesh.rotation.z = side * 0.22;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(side * 0.018, -0.105, 0);
    shoulder.add(armMesh, hand);
    bodyPivot.add(shoulder);
    return shoulder;
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const headPivot = new THREE.Group();
  headPivot.position.y = 0.455;
  bodyPivot.add(headPivot);

  const headSphere = new THREE.Mesh(
    cachedGeo('head', () => new THREE.SphereGeometry(0.148, 18, 14)),
    skinMat
  );
  headPivot.add(headSphere);

  const eyeMat = toonMat('#1d1818', { roughness: 0.08, metalness: 0.1 });
  const glintMat = toonMat('#ffffff', { roughness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.8 });
  const eyeGeo = cachedGeo('eye', () => new THREE.SphereGeometry(0.025, 10, 10));
  const glintGeo = cachedGeo('glint', () => new THREE.SphereGeometry(0.0085, 6, 6));
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.scale.set(0.92, 1.18, 0.75);
    eye.position.set(side * 0.054, -0.004, 0.136);
    headPivot.add(eye);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(side * 0.054 - 0.007, 0.007, 0.153);
    headPivot.add(glint);
  });

  const blushMat = toonMat('#f68c94', { roughness: 0.7 });
  const cheekGeo = cachedGeo('cheek', () => new THREE.SphereGeometry(0.024, 8, 8));
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(cheekGeo, blushMat);
    cheek.scale.set(1.25, 0.65, 0.45);
    cheek.position.set(side * 0.086, -0.038, 0.122);
    headPivot.add(cheek);
  });

  const smile = new THREE.Mesh(
    cachedGeo('smile', () => new THREE.TorusGeometry(0.022, 0.0055, 6, 12, Math.PI)),
    toonMat('#783a34')
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.038, 0.144);
  headPivot.add(smile);

  buildHeadgear(headPivot, hatType, hatColor, hairColor);

  // Floating safety / AED / relief kit carried above head
  let cargoGroup = null;
  if (cargoColor) {
    cargoGroup = new THREE.Group();
    cargoGroup.position.set(0, 0.74, 0);
    const box = new THREE.Mesh(
      cachedGeo('cargoBox', () => new RoundedBoxGeometry(0.15, 0.14, 0.15, 2, 0.028)),
      toonMat(cargoColor, { emissive: cargoColor, emissiveIntensity: 0.28, roughness: 0.38 })
    );
    const ribbonMat = toonMat('#fff8f0', { roughness: 0.4 });
    const ribA = new THREE.Mesh(
      cachedGeo('cargoRibA', () => new THREE.BoxGeometry(0.16, 0.148, 0.03)),
      ribbonMat
    );
    const ribB = new THREE.Mesh(
      cachedGeo('cargoRibB', () => new THREE.BoxGeometry(0.03, 0.148, 0.16)),
      ribbonMat
    );
    cargoGroup.add(box, ribA, ribB);
    bodyPivot.add(cargoGroup);
  }

  function animate(elapsed, phase, isWalking) {
    if (isWalking) {
      const t = elapsed * 10.5 + phase * 12;
      const stride = Math.sin(t);
      const hop = Math.abs(stride);

      bodyPivot.position.y = hop * 0.052;
      bodyPivot.rotation.z = stride * 0.12;
      headPivot.rotation.z = -stride * 0.06;
      headPivot.rotation.x = Math.sin(t * 2) * 0.04;

      leftLeg.rotation.x = stride * 0.65;
      rightLeg.rotation.x = -stride * 0.65;
      leftArm.rotation.x = -stride * 0.55;
      rightArm.rotation.x = stride * 0.55;

      shadow.scale.setScalar(1 - hop * 0.16);

      if (cargoGroup) {
        cargoGroup.position.y = 0.74 + Math.sin(elapsed * 4.5 + phase * 6) * 0.035;
        cargoGroup.rotation.y = elapsed * 1.8 + phase * 4;
      }
    } else {
      const t = elapsed * 2.8 + phase * 7;
      const bounce = Math.max(0, Math.sin(t * 0.7)) * 0.025;
      bodyPivot.position.y = bounce;
      bodyPivot.rotation.z = Math.sin(t * 0.5) * 0.04;
      headPivot.rotation.y = Math.sin(t * 0.45) * 0.22;
      rightArm.rotation.z = 0.35 + Math.sin(elapsed * 6 + phase * 5) * 0.32;
      rightArm.rotation.x = -0.6;
      leftArm.rotation.x = 0.08;
    }
  }

  return { group: root, animate };
}
