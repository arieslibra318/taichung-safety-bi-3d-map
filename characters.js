import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let sharedShadowMat = null;
let sharedToonVertexMat = null;
let sharedCargoVertexMat = null;
const baseGeoCache = new Map();
const mergedGeoCache = new Map();

function cachedBaseGeo(key, factory) {
  if (baseGeoCache.has(key)) return baseGeoCache.get(key);
  const g = factory();
  baseGeoCache.set(key, g);
  return g;
}

function cachedMergedGeo(key, factory) {
  if (mergedGeoCache.has(key)) return mergedGeoCache.get(key);
  const g = factory();
  mergedGeoCache.set(key, g);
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

function getToonVertexMaterial() {
  if (sharedToonVertexMat) return sharedToonVertexMat;
  sharedToonVertexMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.05
  });
  return sharedToonVertexMat;
}

function getCargoVertexMaterial() {
  if (sharedCargoVertexMat) return sharedCargoVertexMat;
  sharedCargoVertexMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.14,
    roughness: 0.38,
    metalness: 0.04
  });
  return sharedCargoVertexMat;
}

// Bake transform + linear vertex color into a normalized non-indexed geometry for clean merging
const _tmpObj = new THREE.Object3D();
const _tmpCol = new THREE.Color();

function makeColoredPart(baseGeo, colorHex, { pos, rot, scale } = {}) {
  const g = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo.clone();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();

  _tmpObj.position.set(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0);
  _tmpObj.rotation.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
  _tmpObj.scale.set(scale ? scale[0] : 1, scale ? scale[1] : 1, scale ? scale[2] : 1);
  _tmpObj.updateMatrix();
  g.applyMatrix4(_tmpObj.matrix);

  _tmpCol.set(colorHex);
  const count = g.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = _tmpCol.r;
    colors[i * 3 + 1] = _tmpCol.g;
    colors[i * 3 + 2] = _tmpCol.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

function mergeAndDisposeParts(parts) {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}

function buildMergedHeadGeo(skinTone, hairColor, hatType, hatColor) {
  const key = `head_${skinTone}_${hairColor}_${hatType}_${hatColor}`;
  return cachedMergedGeo(key, () => {
    const parts = [];

    // Head sphere
    parts.push(
      makeColoredPart(
        cachedBaseGeo('head', () => new THREE.SphereGeometry(0.148, 16, 12)),
        skinTone
      )
    );

    // Eyes & glints
    const eyeGeo = cachedBaseGeo('eye', () => new THREE.SphereGeometry(0.025, 8, 8));
    const glintGeo = cachedBaseGeo('glint', () => new THREE.SphereGeometry(0.0085, 6, 6));
    for (const side of [-1, 1]) {
      parts.push(
        makeColoredPart(eyeGeo, '#1d1818', {
          pos: [side * 0.054, -0.004, 0.136],
          scale: [0.92, 1.18, 0.75]
        })
      );
      parts.push(
        makeColoredPart(glintGeo, '#ffffff', {
          pos: [side * 0.054 - 0.007, 0.007, 0.153]
        })
      );
    }

    // Rosy cheeks
    const cheekGeo = cachedBaseGeo('cheek', () => new THREE.SphereGeometry(0.024, 8, 8));
    for (const side of [-1, 1]) {
      parts.push(
        makeColoredPart(cheekGeo, '#f68c94', {
          pos: [side * 0.086, -0.038, 0.122],
          scale: [1.25, 0.65, 0.45]
        })
      );
    }

    // Smile
    parts.push(
      makeColoredPart(
        cachedBaseGeo('smile', () => new THREE.TorusGeometry(0.022, 0.0055, 6, 12, Math.PI)),
        '#783a34',
        { pos: [0, -0.038, 0.144], rot: [0, 0, Math.PI] }
      )
    );

    // Back hair
    parts.push(
      makeColoredPart(
        cachedBaseGeo('hairBack', () => new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
        hairColor,
        { pos: [0, 0.015, -0.01], rot: [-0.38, 0, 0] }
      )
    );

    // Headgear
    if (hatType === 'helmet' || hatType === 'cap') {
      parts.push(
        makeColoredPart(
          cachedBaseGeo('capDome', () => new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
          hatColor,
          { pos: [0, 0.025, 0] }
        ),
        makeColoredPart(
          cachedBaseGeo(
            'capVisor',
            () => new THREE.CylinderGeometry(0.16, 0.16, 0.022, 12, 1, false, -Math.PI * 0.44, Math.PI * 0.88)
          ),
          hatColor,
          { pos: [0, 0.035, 0.075] }
        ),
        makeColoredPart(
          cachedBaseGeo('capBadge', () => new THREE.SphereGeometry(0.028, 8, 8)),
          '#fcea8b',
          { pos: [0, 0.105, 0.148] }
        )
      );
    } else if (hatType === 'glasses') {
      const bangGeo = cachedBaseGeo('bang', () => new THREE.SphereGeometry(0.068, 8, 8));
      const ringGeo = cachedBaseGeo('glassRing', () => new THREE.TorusGeometry(0.042, 0.008, 6, 14));
      parts.push(
        makeColoredPart(bangGeo, hairColor, { pos: [-0.07, 0.095, 0.105] }),
        makeColoredPart(bangGeo, hairColor, { pos: [0.07, 0.095, 0.105] }),
        makeColoredPart(ringGeo, '#363130', { pos: [-0.055, -0.005, 0.145] }),
        makeColoredPart(ringGeo, '#363130', { pos: [0.055, -0.005, 0.145] }),
        makeColoredPart(
          cachedBaseGeo('glassBridge', () => new THREE.BoxGeometry(0.036, 0.01, 0.01)),
          '#363130',
          { pos: [0, 0.005, 0.148] }
        )
      );
    } else if (hatType === 'medic') {
      parts.push(
        makeColoredPart(
          cachedBaseGeo('medicCrown', () => new THREE.CylinderGeometry(0.14, 0.15, 0.1, 12)),
          '#fffaf2',
          { pos: [0, 0.105, 0] }
        ),
        makeColoredPart(
          cachedBaseGeo('medicBand', () => new THREE.CylinderGeometry(0.152, 0.154, 0.03, 12)),
          '#e03e44',
          { pos: [0, 0.075, 0] }
        ),
        makeColoredPart(
          cachedBaseGeo('medicBrim', () => new THREE.CylinderGeometry(0.185, 0.19, 0.02, 12)),
          '#fffaf2',
          { pos: [0, 0.055, 0] }
        )
      );
    } else if (hatType === 'sprout') {
      const leafGeo = cachedBaseGeo('sproutLeaf', () => new THREE.SphereGeometry(0.038, 8, 8));
      parts.push(
        makeColoredPart(
          cachedBaseGeo('sproutHat', () => new THREE.CylinderGeometry(0.14, 0.17, 0.09, 12)),
          hatColor,
          { pos: [0, 0.095, 0] }
        ),
        makeColoredPart(
          cachedBaseGeo('sproutBrim', () => new THREE.CylinderGeometry(0.20, 0.21, 0.02, 12)),
          hatColor,
          { pos: [0, 0.055, 0] }
        ),
        makeColoredPart(
          cachedBaseGeo('sproutStem', () => new THREE.CylinderGeometry(0.01, 0.012, 0.08, 6)),
          '#4ea35a',
          { pos: [0, 0.17, 0] }
        ),
        makeColoredPart(leafGeo, '#74c465', {
          pos: [-0.035, 0.21, 0],
          rot: [0, 0, 0.45],
          scale: [1.3, 0.45, 0.8]
        }),
        makeColoredPart(leafGeo, '#74c465', {
          pos: [0.035, 0.21, 0],
          rot: [0, 0, -0.45],
          scale: [1.3, 0.45, 0.8]
        })
      );
    } else {
      parts.push(
        makeColoredPart(
          cachedBaseGeo('beret', () => new THREE.SphereGeometry(0.165, 12, 10)),
          hatColor,
          { pos: [0.02, 0.135, -0.01], rot: [0, 0, -0.22], scale: [1.08, 0.42, 1.08] }
        )
      );
    }

    return mergeAndDisposeParts(parts);
  });
}

function buildMergedTorsoGeo(shirtColor, hatColor) {
  const key = `torso_${shirtColor}_${hatColor}`;
  return cachedMergedGeo(key, () =>
    mergeAndDisposeParts([
      makeColoredPart(
        cachedBaseGeo('torso', () => new THREE.CapsuleGeometry(0.115, 0.09, 6, 12)),
        shirtColor,
        { pos: [0, 0.22, 0] }
      ),
      makeColoredPart(
        cachedBaseGeo('collar', () => new THREE.TorusGeometry(0.088, 0.024, 6, 12)),
        '#fff8f4',
        { pos: [0, 0.315, 0], rot: [Math.PI / 2, 0, 0] }
      ),
      makeColoredPart(
        cachedBaseGeo('pack', () => new RoundedBoxGeometry(0.14, 0.15, 0.08, 2, 0.028)),
        hatColor,
        { pos: [0, 0.22, -0.115] }
      )
    ])
  );
}

function buildMergedLegGeo(pantsColor) {
  const key = `leg_${pantsColor}`;
  return cachedMergedGeo(key, () =>
    mergeAndDisposeParts([
      makeColoredPart(
        cachedBaseGeo('leg', () => new THREE.CapsuleGeometry(0.042, 0.055, 5, 10)),
        pantsColor,
        { pos: [0, -0.055, 0] }
      ),
      makeColoredPart(
        cachedBaseGeo('shoe', () => new THREE.SphereGeometry(0.048, 8, 8)),
        '#fff8f0',
        { pos: [0, -0.105, 0.016], scale: [0.95, 0.72, 1.25] }
      )
    ])
  );
}

function buildMergedArmGeo(shirtColor, skinTone, side) {
  const key = `arm_${shirtColor}_${skinTone}_${side}`;
  return cachedMergedGeo(key, () =>
    mergeAndDisposeParts([
      makeColoredPart(
        cachedBaseGeo('arm', () => new THREE.CapsuleGeometry(0.036, 0.065, 5, 10)),
        shirtColor,
        { pos: [0, -0.055, 0], rot: [0, 0, side * 0.22] }
      ),
      makeColoredPart(
        cachedBaseGeo('hand', () => new THREE.SphereGeometry(0.038, 8, 8)),
        skinTone,
        { pos: [side * 0.018, -0.105, 0] }
      )
    ])
  );
}

function buildMergedCargoGeo(cargoColor) {
  const key = `cargo_${cargoColor}`;
  return cachedMergedGeo(key, () =>
    mergeAndDisposeParts([
      makeColoredPart(
        cachedBaseGeo('cargoBox', () => new RoundedBoxGeometry(0.15, 0.14, 0.15, 2, 0.028)),
        cargoColor
      ),
      makeColoredPart(
        cachedBaseGeo('cargoRibA', () => new THREE.BoxGeometry(0.16, 0.148, 0.03)),
        '#fff8f0'
      ),
      makeColoredPart(
        cachedBaseGeo('cargoRibB', () => new THREE.BoxGeometry(0.03, 0.148, 0.16)),
        '#fff8f0'
      )
    ])
  );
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

  const toonMat = getToonVertexMaterial();

  const shadow = new THREE.Mesh(
    cachedBaseGeo('shadowPlane', () => new THREE.PlaneGeometry(0.42, 0.42)),
    getBlobShadowMaterial()
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Merged torso + collar + backpack (3 meshes -> 1 mesh)
  const torsoMesh = new THREE.Mesh(buildMergedTorsoGeo(shirtColor, hatColor), toonMat);
  bodyPivot.add(torsoMesh);

  // Merged legs (4 meshes -> 2 meshes)
  const legGeo = buildMergedLegGeo(pantsColor);
  const leftLeg = new THREE.Mesh(legGeo, toonMat);
  leftLeg.position.set(-0.06, 0.135, 0);
  const rightLeg = new THREE.Mesh(legGeo, toonMat);
  rightLeg.position.set(0.06, 0.135, 0);
  bodyPivot.add(leftLeg, rightLeg);

  // Merged arms (4 meshes -> 2 meshes)
  const leftArm = new THREE.Mesh(buildMergedArmGeo(shirtColor, skinTone, -1), toonMat);
  leftArm.position.set(-0.135, 0.275, 0);
  const rightArm = new THREE.Mesh(buildMergedArmGeo(shirtColor, skinTone, 1), toonMat);
  rightArm.position.set(0.135, 0.275, 0);
  bodyPivot.add(leftArm, rightArm);

  // Merged head + face + eyes + cheeks + smile + hair + headgear (12~16 meshes -> 1 mesh!)
  const headPivot = new THREE.Mesh(buildMergedHeadGeo(skinTone, hairColor, hatType, hatColor), toonMat);
  headPivot.position.y = 0.455;
  bodyPivot.add(headPivot);

  // Merged floating safety / AED / relief kit carried above head (3 meshes -> 1 mesh)
  let cargoMesh = null;
  if (cargoColor) {
    cargoMesh = new THREE.Mesh(buildMergedCargoGeo(cargoColor), getCargoVertexMaterial());
    cargoMesh.position.set(0, 0.74, 0);
    bodyPivot.add(cargoMesh);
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

      if (cargoMesh) {
        cargoMesh.position.y = 0.74 + Math.sin(elapsed * 4.5 + phase * 6) * 0.035;
        cargoMesh.rotation.y = elapsed * 1.8 + phase * 4;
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

export function disposeCharacterResources() {
  for (const g of baseGeoCache.values()) g.dispose();
  baseGeoCache.clear();
  for (const g of mergedGeoCache.values()) g.dispose();
  mergedGeoCache.clear();
  if (sharedShadowMat) {
    sharedShadowMat.map?.dispose();
    sharedShadowMat.dispose();
    sharedShadowMat = null;
  }
  if (sharedToonVertexMat) {
    sharedToonVertexMat.dispose();
    sharedToonVertexMat = null;
  }
  if (sharedCargoVertexMat) {
    sharedCargoVertexMat.dispose();
    sharedCargoVertexMat = null;
  }
}
