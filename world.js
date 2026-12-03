import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HEX_R, HEX_SPACING, ISLANDS } from './data.js';

export function axialToWorld(q, r) {
  const x = HEX_SPACING * Math.sqrt(3) * (q + r / 2);
  const z = HEX_SPACING * 1.5 * r;
  return new THREE.Vector3(x, 0, z);
}

function hexDist(a, b) {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

function safeNum(v, fb = 0) {
  return typeof v === 'number' && Number.isFinite(v) ? v : fb;
}

export const BI_METRICS = {
  safetyScore: {
    label: '綜合韌性',
    unit: '分',
    getVal: (m) => safeNum(m?.safetyScore, 0),
    format: (v) => (Number.isFinite(v) ? `${v.toFixed(1)}分` : '—'),
    colorFn: (ratio) => (ratio > 0.72 ? '#2e9e6d' : ratio > 0.42 ? '#d99a2b' : '#db6a41')
  },
  aedCount: {
    label: 'AED急救',
    unit: '處',
    getVal: (m) => safeNum(m?.aedCount, 0),
    format: (v) => (Number.isFinite(v) ? `${Math.round(v)} AED` : '—'),
    colorFn: (ratio) => (ratio > 0.65 ? '#e05252' : ratio > 0.30 ? '#e68a45' : '#eab668')
  },
  shelterCapacity: {
    label: '避難容量',
    unit: '人',
    getVal: (m) => safeNum(m?.shelterCapacity, 0),
    format: (v) => {
      if (!Number.isFinite(v)) return '—';
      return v >= 10000 ? `${(v / 10000).toFixed(1)}萬人` : `${Math.round(v)}人`;
    },
    colorFn: (ratio) => (ratio > 0.6 ? '#2d8bb8' : ratio > 0.25 ? '#4ca6b8' : '#85bcc7')
  },
  hydrantCount: {
    label: '消防栓',
    unit: '支',
    getVal: (m) => safeNum(m?.hydrantCount, 0),
    format: (v) => (Number.isFinite(v) ? `${Math.round(v)}支` : '—'),
    colorFn: (ratio) => (ratio > 0.6 ? '#d9483b' : ratio > 0.3 ? '#e37749' : '#e6a777')
  },
  avgPm25: {
    label: '即時PM2.5',
    unit: 'μg/m³',
    isMissing: (m) => m?.avgPm25 == null || !Number.isFinite(m.avgPm25) || m.avgPm25 <= 0,
    getVal: (m) => safeNum(m?.avgPm25, 0),
    format: (v) => (Number.isFinite(v) && v > 0 ? `${v.toFixed(1)} μg` : '無測站'),
    colorFn: (ratio) => (ratio > 0.7 ? '#d44848' : ratio > 0.42 ? '#e3963e' : '#4fa86e')
  },
  accidentCount: {
    label: '交通事故',
    unit: '件',
    getVal: (m) => safeNum(m?.accidentCount, 0),
    format: (v) => (Number.isFinite(v) ? `${Math.round(v)}件` : '—'),
    colorFn: (ratio) => (ratio > 0.6 ? '#c9384a' : ratio > 0.3 ? '#db6a41' : '#e6aa5c')
  }
};

const _ptA = new THREE.Vector3();
const _ptB = new THREE.Vector3();
function samplePointAndTangentAt(curve, u, outPos, outTan) {
  curve.getPointAt(u, outPos);
  const u1 = Math.max(0, u - 0.001);
  const u2 = Math.min(1, u + 0.001);
  curve.getPointAt(u1, _ptA);
  curve.getPointAt(u2, _ptB);
  return outTan.copy(_ptB).sub(_ptA).normalize();
}

export function createWorld(scene, env, renderer, callbacks = {}) {
  const islandCenters = new Map();
  const adjacency = new Map();
  const islandMeshes = [];
  const islandGroups = new Map();
  const islandHeights = new Map();
  const biPillars = new Map();
  const rotatingRotors = [];
  const beacons = [];
  const viaductCars = [];

  const safeIslands = Array.isArray(ISLANDS) ? ISLANDS : [];
  safeIslands.forEach((isl) => {
    islandCenters.set(isl.id, axialToWorld(isl.q, isl.r));
    adjacency.set(isl.id, []);
  });

  // Shared geometry & material caches
  const geoCache = new Map();
  function getGeo(key, factory) {
    if (geoCache.has(key)) return geoCache.get(key);
    const g = factory();
    geoCache.set(key, g);
    return g;
  }

  const matCache = new Map();
  const extraMaterials = [];
  function getMat(color, opts = {}) {
    const key = `${color}_${opts.roughness ?? 0.75}_${opts.metalness ?? 0.05}_${opts.flat ?? 1}_${opts.opacity ?? 1}`;
    if (matCache.has(key)) return matCache.get(key);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.75,
      metalness: opts.metalness ?? 0.05,
      flatShading: opts.flat !== 0,
      ...(opts.opacity !== undefined && opts.opacity < 1 ? { transparent: true, opacity: opts.opacity } : {})
    });
    matCache.set(key, mat);
    return mat;
  }

  function getBasicMat(color, opacity = 1) {
    const key = `basic_${color}_${opacity}`;
    if (matCache.has(key)) return matCache.get(key);
    const mat = new THREE.MeshBasicMaterial({
      color,
      ...(opacity < 1 ? { transparent: true, opacity } : {})
    });
    matCache.set(key, mat);
    return mat;
  }

  const winWarmMat = new THREE.MeshStandardMaterial({
    color: '#fff4d4',
    emissive: new THREE.Color('#ffbe55'),
    emissiveIntensity: 0,
    roughness: 0.35
  });
  const winCoolMat = new THREE.MeshStandardMaterial({
    color: '#d8f1ff',
    emissive: new THREE.Color('#58c7ff'),
    emissiveIntensity: 0,
    roughness: 0.25
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6cf',
    emissive: new THREE.Color('#ffd369'),
    emissiveIntensity: 0,
    roughness: 0.3
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#9fd0e6',
    transparent: true,
    opacity: 0.72,
    roughness: 0.12,
    metalness: 0.25
  });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: '#e03e44',
    emissive: new THREE.Color('#ff4d54'),
    emissiveIntensity: 0.25,
    roughness: 0.35
  });
  const hitProxyMat = new THREE.MeshBasicMaterial({ visible: false });
  extraMaterials.push(winWarmMat, winCoolMat, lampGlowMat, glassMat, redCrossMat, hitProxyMat);

  env.registerEmissive(winWarmMat, 1.9);
  env.registerEmissive(winCoolMat, 1.65);
  env.registerEmissive(lampGlowMat, 2.3);

  const rockMat = getMat('#b8987e', { roughness: 0.9 });
  const rimMat = getMat('#d9c2ab', { roughness: 0.8 });
  const creamMat = getMat('#fbf5ec', { roughness: 0.62 });
  const slateMat = getMat('#526072', { roughness: 0.6 });
  const woodMat = getMat('#a97852', { roughness: 0.85 });
  const postMat = getMat('#6e5340', { roughness: 0.88 });
  const trunkMat = getMat('#7b5740', { roughness: 0.9 });
  const leafDarkMat = getMat('#4c8d56', { roughness: 0.82 });
  const leafLightMat = getMat('#72b368', { roughness: 0.8 });
  const waterPondMat = getMat('#59b5c9', { roughness: 0.2, metalness: 0.12 });
  const asphaltMat = getMat('#6d6965', { roughness: 0.88 });
  const whiteMat = getMat('#ffffff', { roughness: 0.45 });

  // Shared base geometries
  const cliffGeo = getGeo('cliff', () => new THREE.CylinderGeometry(HEX_R * 0.98, HEX_R * 0.66, 0.56, 6));
  const deckGeo = getGeo('deck', () => new THREE.CylinderGeometry(HEX_R * 0.97, HEX_R * 1.0, 0.28, 6));
  const rimGeo = getGeo('rim', () => new THREE.CylinderGeometry(HEX_R * 1.01, HEX_R * 1.02, 0.09, 6));
  const borderRingGeo = getGeo('borderRing', () => new THREE.RingGeometry(HEX_R * 0.84, HEX_R * 0.90, 6));
  const hitProxyGeo = getGeo('hitProxy', () => new THREE.CylinderGeometry(HEX_R, HEX_R, 2.2, 6));
  const unitBoxGeo = getGeo('unitBox', () => new THREE.BoxGeometry(1, 1, 1));
  const unitCyl6Geo = getGeo('unitCyl6', () => new THREE.CylinderGeometry(0.05, 0.07, 1, 6));
  const treeTrunkGeo = getGeo('treeTrunk', () => new THREE.CylinderGeometry(0.035, 0.055, 0.24, 5));
  const treeCrownGeo = getGeo('treeCrown', () => new THREE.ConeGeometry(0.18, 0.42, 6));
  const lampPostGeo = getGeo('lampPost', () => new THREE.CylinderGeometry(0.018, 0.024, 0.36, 5));
  const lampBulbGeo = getGeo('lampBulb', () => new THREE.SphereGeometry(0.052, 8, 8));
  const pillarBaseGeo = getGeo('pillarBase', () => new THREE.CylinderGeometry(0.24, 0.28, 0.08, 6));
  const pillarMeshGeo = getGeo('pillarMesh', () => new THREE.CylinderGeometry(0.16, 0.18, 1.0, 6));
  const pillarRingGeo = getGeo('pillarRing', () => new THREE.RingGeometry(0.24, 0.32, 6));

  // Shared merged 3-blade coastal wind turbine rotor (3 meshes -> 1 mesh)
  const turbineRotorGeo = getGeo('turbineRotor', () => {
    const parts = [];
    const rotMat = new THREE.Matrix4();
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.BoxGeometry(0.055, 0.46, 0.018);
      blade.translate(0, 0.23, 0);
      rotMat.makeRotationZ((b * Math.PI * 2) / 3);
      blade.applyMatrix4(rotMat);
      parts.push(blade);
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
  });

  // Instance transform accumulators (drastically reduces Draw Calls)
  const cliffMatrices = [];
  const rimMatrices = [];
  const pillarBaseMatrices = [];
  const treeTrunkMatrices = [];
  const treeDarkCrownMatrices = [];
  const treeLightCrownMatrices = [];
  const lampPostMatrices = [];
  const lampBulbMatrices = [];
  const warmWinMatrices = [];
  const coolWinMatrices = [];

  const _dummy = new THREE.Object3D();

  function pushTransform(list, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(rx, ry, rz);
    _dummy.scale.set(sx, sy, sz);
    _dummy.updateMatrix();
    list.push(_dummy.matrix.clone());
  }

  function createInstanced(geo, mat, matrices, castShadow = false, receiveShadow = false) {
    if (matrices.length === 0) return null;
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) {
      im.setMatrixAt(i, matrices[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    return im;
  }

  function queueTree(center, x, z, scale = 1.0, useLight = false) {
    const wx = center.x + x;
    const wz = center.z + z;
    pushTransform(treeTrunkMatrices, wx, 0.30 + 0.12 * scale, wz, scale, scale, scale);
    pushTransform(
      useLight ? treeLightCrownMatrices : treeDarkCrownMatrices,
      wx,
      0.30 + 0.36 * scale,
      wz,
      scale,
      scale,
      scale
    );
  }

  function queueStreetLamp(center, x, z) {
    const wx = center.x + x;
    const wz = center.z + z;
    pushTransform(lampPostMatrices, wx, 0.48, wz);
    pushTransform(lampBulbMatrices, wx, 0.68, wz);
  }

  function queueWindowGrid(center, cx, cy, cz, w, h, d, rows, cols, isWarm) {
    const targetList = isWarm ? warmWinMatrices : coolWinMatrices;
    const winW = ((w * 0.72) / cols) * 0.68;
    const winH = ((h * 0.62) / rows) * 0.68;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = center.x + cx - w * 0.36 + (c + 0.5) * ((w * 0.72) / cols);
        const wy = cy - h * 0.32 + (r + 0.5) * ((h * 0.64) / rows);
        pushTransform(targetList, wx, wy, center.z + cz + d / 2 + 0.008, winW, winH, 0.03);
        pushTransform(targetList, wx, wy, center.z + cz - d / 2 - 0.008, winW, winH, 0.03);
      }
    }
  }

  function buildLandmark(group, isl, center) {
    const m = isl.metrics || {};
    const accentMat = getMat(isl.accentColor || '#db6a41', { roughness: 0.52 });
    const style = isl.landmarkStyle;
    // Scale hero building slightly by resilience score (safe-clamped against NaN)
    const score = safeNum(m.safetyScore, 65);
    const hFactor = THREE.MathUtils.clamp(0.85 + ((score - 45) / 50) * 0.45, 0.65, 1.45);
    const hfKey = hFactor.toFixed(2);

    if (style === 'medical_hub') {
      const towerH = 1.05 * hFactor;
      const main = new THREE.Mesh(
        getGeo(`med_main_${hfKey}`, () => new RoundedBoxGeometry(1.18, towerH, 0.74, 2, 0.05)),
        creamMat
      );
      main.position.set(-0.18, 0.30 + towerH / 2, -0.14);
      main.castShadow = true;
      main.receiveShadow = true;
      group.add(main);
      queueWindowGrid(center, -0.18, 0.30 + towerH / 2, -0.14, 1.18, towerH, 0.74, 3, 4, false);

      const wingH = 0.58 * hFactor;
      const wing = new THREE.Mesh(
        getGeo(`med_wing_${hfKey}`, () => new RoundedBoxGeometry(0.68, wingH, 0.62, 2, 0.04)),
        getMat('#eef5f9', { roughness: 0.55 })
      );
      wing.position.set(0.62, 0.30 + wingH / 2, -0.04);
      wing.castShadow = true;
      group.add(wing);

      const crossV = new THREE.Mesh(getGeo('crossV', () => new THREE.BoxGeometry(0.11, 0.34, 0.05)), redCrossMat);
      crossV.position.set(-0.18, 0.30 + towerH - 0.25, 0.25);
      const crossH = new THREE.Mesh(getGeo('crossH', () => new THREE.BoxGeometry(0.34, 0.11, 0.05)), redCrossMat);
      crossH.position.set(-0.18, 0.30 + towerH - 0.25, 0.25);
      group.add(crossV, crossH);

      const pad = new THREE.Mesh(getGeo('helipad', () => new THREE.CylinderGeometry(0.28, 0.30, 0.05, 16)), slateMat);
      pad.position.set(-0.18, 0.30 + towerH + 0.025, -0.14);
      const padRing = new THREE.Mesh(
        getGeo('helipadRing', () => new THREE.RingGeometry(0.19, 0.24, 16)),
        getMat('#fcea8b', { roughness: 0.4 })
      );
      padRing.rotation.x = -Math.PI / 2;
      padRing.position.set(-0.18, 0.30 + towerH + 0.055, -0.14);
      group.add(pad, padRing);

      if (safeNum(m.heavyHospitalCount, 0) > 0) {
        const beacon = new THREE.Mesh(getGeo('beacon', () => new THREE.SphereGeometry(0.09, 10, 10)), redCrossMat);
        beacon.position.set(0.62, 0.30 + wingH + 0.12, -0.04);
        group.add(beacon);
        beacons.push({ mesh: beacon, phase: isl.q * 0.9 + isl.r });
      }
      queueTree(center, -1.05, 0.58, 0.95, true);
      queueTree(center, 1.05, 0.62, 0.85, false);
    } else if (style === 'fire_command') {
      const hallH = 0.68 * hFactor;
      const hall = new THREE.Mesh(
        getGeo(`fire_hall_${hfKey}`, () => new RoundedBoxGeometry(1.12, hallH, 0.78, 2, 0.05)),
        creamMat
      );
      hall.position.set(-0.14, 0.30 + hallH / 2, -0.1);
      hall.castShadow = true;
      group.add(hall);
      queueWindowGrid(center, -0.14, 0.30 + hallH / 2, -0.1, 1.12, hallH, 0.78, 2, 3, true);

      const roof = new THREE.Mesh(getGeo('fireRoof', () => new THREE.BoxGeometry(1.18, 0.1, 0.84)), accentMat);
      roof.position.set(-0.14, 0.30 + hallH + 0.04, -0.1);
      group.add(roof);

      const towerH = 1.28 * hFactor;
      const watchTower = new THREE.Mesh(
        getGeo(`fire_tower_${hfKey}`, () => new RoundedBoxGeometry(0.42, towerH, 0.42, 2, 0.04)),
        accentMat
      );
      watchTower.position.set(0.56, 0.30 + towerH / 2, -0.25);
      watchTower.castShadow = true;
      group.add(watchTower);

      const obsGlass = new THREE.Mesh(getGeo('obsGlass', () => new THREE.BoxGeometry(0.45, 0.18, 0.45)), winWarmMat);
      obsGlass.position.set(0.56, 0.30 + towerH - 0.18, -0.25);
      group.add(obsGlass);

      const tank = new THREE.Mesh(
        getGeo('waterTank', () => new THREE.CylinderGeometry(0.24, 0.24, 0.44, 12)),
        getMat('#5ba4c7', { roughness: 0.4 })
      );
      tank.position.set(-0.88, 0.52, -0.35);
      tank.castShadow = true;
      group.add(tank);

      queueTree(center, -0.95, 0.55, 0.9, false);
      queueTree(center, 1.0, 0.52, 0.85, true);
    } else if (style === 'port_wind') {
      const lighthouseH = 1.22 * hFactor;
      const lighthouse = new THREE.Mesh(
        getGeo(`lighthouse_${hfKey}`, () => new THREE.CylinderGeometry(0.18, 0.28, lighthouseH, 10)),
        creamMat
      );
      lighthouse.position.set(-0.48, 0.30 + lighthouseH / 2, -0.24);
      lighthouse.castShadow = true;
      group.add(lighthouse);

      const stripe = new THREE.Mesh(
        getGeo('lhStripe', () => new THREE.CylinderGeometry(0.215, 0.245, 0.24, 10)),
        accentMat
      );
      stripe.position.set(-0.48, 0.30 + lighthouseH * 0.58, -0.24);
      const lantern = new THREE.Mesh(
        getGeo('lhLantern', () => new THREE.CylinderGeometry(0.16, 0.16, 0.18, 10)),
        lampGlowMat
      );
      lantern.position.set(-0.48, 0.30 + lighthouseH + 0.08, -0.24);
      const cap = new THREE.Mesh(getGeo('lhCap', () => new THREE.ConeGeometry(0.22, 0.2, 10)), accentMat);
      cap.position.set(-0.48, 0.30 + lighthouseH + 0.24, -0.24);
      group.add(stripe, lantern, cap);

      const containerGeo = getGeo('portContainer', () => new THREE.BoxGeometry(0.46, 0.22, 0.24));
      const cColors = ['#db6a41', '#3b88b8', '#e5a93c'];
      cColors.forEach((col, ci) => {
        const box = new THREE.Mesh(containerGeo, getMat(col, { roughness: 0.6 }));
        box.position.set(0.22 + (ci === 2 ? 0.08 : 0), 0.41 + (ci === 2 ? 0.22 : 0), -0.35 + (ci % 2) * 0.32);
        box.castShadow = true;
        group.add(box);
      });

      const mast = new THREE.Mesh(getGeo('turbineMast', () => new THREE.CylinderGeometry(0.03, 0.05, 1.15, 6)), whiteMat);
      mast.position.set(0.68, 0.87, -0.35);
      group.add(mast);

      const rotor = new THREE.Mesh(turbineRotorGeo, whiteMat);
      rotor.position.set(0.68, 1.44, -0.30);
      rotor.castShadow = false;
      group.add(rotor);
      rotatingRotors.push(rotor);

      queueTree(center, -1.0, 0.56, 0.8, true);
    } else if (style === 'mountain_rescue') {
      const peak1 = new THREE.Mesh(
        getGeo(`mtn_p1_${hfKey}`, () => new THREE.ConeGeometry(0.76, 1.38 * hFactor, 6)),
        getMat('#5b9462', { roughness: 0.88 })
      );
      peak1.position.set(-0.34, 0.30 + 0.69 * hFactor, -0.32);
      peak1.castShadow = true;
      const peak2 = new THREE.Mesh(
        getGeo(`mtn_p2_${hfKey}`, () => new THREE.ConeGeometry(0.56, 0.96 * hFactor, 6)),
        getMat('#74ab6e', { roughness: 0.86 })
      );
      peak2.position.set(0.36, 0.30 + 0.48 * hFactor, -0.45);
      peak2.castShadow = true;
      const snowCap = new THREE.Mesh(
        getGeo(`mtn_snow_${hfKey}`, () => new THREE.ConeGeometry(0.24, 0.42 * hFactor, 6)),
        creamMat
      );
      snowCap.position.set(-0.34, 0.30 + 1.17 * hFactor, -0.32);
      group.add(peak1, peak2, snowCap);

      const cabin = new THREE.Mesh(
        getGeo('mtnCabin', () => new RoundedBoxGeometry(0.64, 0.42, 0.52, 2, 0.04)),
        creamMat
      );
      cabin.position.set(0.28, 0.51, 0.22);
      cabin.castShadow = true;
      const cabinRoof = new THREE.Mesh(getGeo('mtnCabinRoof', () => new THREE.ConeGeometry(0.52, 0.28, 4)), accentMat);
      cabinRoof.rotation.y = Math.PI / 4;
      cabinRoof.position.set(0.28, 0.85, 0.22);
      group.add(cabin, cabinRoof);
      queueWindowGrid(center, 0.28, 0.52, 0.22, 0.56, 0.32, 0.52, 1, 2, true);

      queueTree(center, -0.95, 0.45, 1.1, false);
      queueTree(center, -0.58, 0.72, 0.9, true);
      queueTree(center, 0.96, 0.12, 1.0, false);
    } else if (style === 'green_park') {
      const pond = new THREE.Mesh(getGeo('parkPond', () => new THREE.CylinderGeometry(0.56, 0.56, 0.03, 14)), waterPondMat);
      pond.position.set(-0.38, 0.315, 0.14);
      group.add(pond);

      const pavH = 0.55 * hFactor;
      const pav = new THREE.Mesh(
        getGeo(`park_pav_${hfKey}`, () => new RoundedBoxGeometry(0.92, pavH, 0.62, 2, 0.05)),
        creamMat
      );
      pav.position.set(0.24, 0.30 + pavH / 2, -0.32);
      pav.castShadow = true;
      const pavRoof = new THREE.Mesh(getGeo('parkPavRoof', () => new THREE.CylinderGeometry(0.42, 0.68, 0.26, 6)), accentMat);
      pavRoof.position.set(0.24, 0.30 + pavH + 0.13, -0.32);
      pavRoof.castShadow = true;
      group.add(pav, pavRoof);
      queueWindowGrid(center, 0.24, 0.30 + pavH / 2, -0.32, 0.88, pavH, 0.62, 1, 3, true);

      queueTree(center, -0.95, -0.36, 1.15, true);
      queueTree(center, -0.68, -0.78, 0.95, false);
      queueTree(center, 0.96, 0.26, 1.05, true);
      queueTree(center, 0.62, 0.68, 0.85, false);
    } else {
      const mainH = 0.92 * hFactor;
      const main = new THREE.Mesh(
        getGeo(`civic_main_${hfKey}`, () => new RoundedBoxGeometry(0.86, mainH, 0.72, 2, 0.05)),
        creamMat
      );
      main.position.set(-0.28, 0.30 + mainH / 2, -0.18);
      main.castShadow = true;
      group.add(main);
      queueWindowGrid(center, -0.28, 0.30 + mainH / 2, -0.18, 0.86, mainH, 0.72, 3, 3, true);

      const roofCap = new THREE.Mesh(getGeo('civicRoofCap', () => new THREE.BoxGeometry(0.92, 0.11, 0.78)), accentMat);
      roofCap.position.set(-0.28, 0.30 + mainH + 0.05, -0.18);
      group.add(roofCap);

      const glassH = 0.72 * hFactor;
      const glassBldg = new THREE.Mesh(
        getGeo(`civic_glass_${hfKey}`, () => new RoundedBoxGeometry(0.56, glassH, 0.56, 2, 0.04)),
        glassMat
      );
      glassBldg.position.set(0.54, 0.30 + glassH / 2, -0.12);
      glassBldg.castShadow = true;
      group.add(glassBldg);
      queueWindowGrid(center, 0.54, 0.30 + glassH / 2, -0.12, 0.54, glassH, 0.56, 2, 2, false);

      queueTree(center, -0.96, 0.52, 0.9, true);
      queueTree(center, 0.98, 0.48, 0.85, false);
    }

    // 2 warm streetlamps along front promenade (batched into InstancedMesh)
    queueStreetLamp(center, -0.78, 0.96);
    queueStreetLamp(center, 0.42, 1.04);

    // Dynamic 3D BI Data Pillar (batched base + shared geometries)
    pushTransform(pillarBaseMatrices, center.x + 0.95, 0.34, center.z + 0.62);

    const pillarColor = isl.accentColor || '#db6a41';
    const pillarMat = new THREE.MeshStandardMaterial({
      color: pillarColor,
      emissive: new THREE.Color(pillarColor),
      emissiveIntensity: 0.28,
      roughness: 0.3,
      metalness: 0.15
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: pillarColor,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    extraMaterials.push(pillarMat, ringMat);

    const pillarMesh = new THREE.Mesh(pillarMeshGeo, pillarMat);
    pillarMesh.position.set(0.95, 0.38, 0.62);
    pillarMesh.castShadow = true;
    group.add(pillarMesh);

    const ringMesh = new THREE.Mesh(pillarRingGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(0.95, 0.325, 0.62);
    group.add(ringMesh);

    biPillars.set(isl.id, {
      mesh: pillarMesh,
      mat: pillarMat,
      ringMat,
      currentH: 0.8,
      targetH: 0.8,
      currentColor: new THREE.Color(pillarColor),
      targetColor: new THREE.Color(pillarColor)
    });
  }

  // Build all 29 hexagonal islands
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const _box = new THREE.Box3();
  safeIslands.forEach((isl) => {
    const center = islandCenters.get(isl.id);
    const grp = new THREE.Group();
    grp.name = `Island_${isl.id}`;
    grp.position.copy(center);

    // Queue static cliff & rim into shared InstancedMesh
    pushTransform(cliffMatrices, center.x, -0.26, center.z);
    pushTransform(rimMatrices, center.x, 0.06, center.z);

    // Hex Deck Top
    const deck = new THREE.Mesh(deckGeo, getMat(isl.deckColor || '#efe2d2', { roughness: 0.82 }));
    deck.position.y = 0.16;
    deck.castShadow = true;
    deck.receiveShadow = true;
    grp.add(deck);

    // Subtle colored district border inlay (shared RingGeometry + cached BasicMaterial)
    const borderRing = new THREE.Mesh(borderRingGeo, getBasicMat(isl.accentColor || '#db6a41', 0.38));
    borderRing.rotation.x = -Math.PI / 2;
    borderRing.rotation.z = Math.PI / 6;
    borderRing.position.y = 0.305;
    grp.add(borderRing);

    buildLandmark(grp, isl, center);

    worldGroup.add(grp);
    islandGroups.set(isl.id, grp);

    // Compute visual bounding box BEFORE adding invisible hit proxy so label height stays exact
    _box.setFromObject(grp);
    const safeMaxY = Number.isFinite(_box.max.y) ? _box.max.y : 1.72;
    islandHeights.set(isl.id, safeMaxY);

    // Single invisible low-poly hex proxy hitbox per island (replaces ~998 visual meshes for raycasting!)
    const hitProxy = new THREE.Mesh(hitProxyGeo, hitProxyMat);
    hitProxy.position.y = 0.85;
    hitProxy.userData.islandId = isl.id;
    grp.add(hitProxy);
    islandMeshes.push(hitProxy);
  });

  // Flush batched static island InstancedMeshes (cuts ~700+ draw calls -> 10 draw calls)
  const instancedBatch = [
    createInstanced(cliffGeo, rockMat, cliffMatrices, true, true),
    createInstanced(rimGeo, rimMat, rimMatrices, false, true),
    createInstanced(pillarBaseGeo, slateMat, pillarBaseMatrices, false, true),
    createInstanced(treeTrunkGeo, trunkMat, treeTrunkMatrices, false, false),
    createInstanced(treeCrownGeo, leafDarkMat, treeDarkCrownMatrices, true, false),
    createInstanced(treeCrownGeo, leafLightMat, treeLightCrownMatrices, true, false),
    createInstanced(lampPostGeo, slateMat, lampPostMatrices, false, false),
    createInstanced(lampBulbGeo, lampGlowMat, lampBulbMatrices, false, false),
    createInstanced(unitBoxGeo, winWarmMat, warmWinMatrices, false, false),
    createInstanced(unitBoxGeo, winCoolMat, coolWinMatrices, false, false)
  ];
  for (const im of instancedBatch) {
    if (im) worldGroup.add(im);
  }

  // Build wooden footbridges between adjacent hex neighbors (66 bridges -> 2 InstancedMeshes)
  const bridgeSpan = Math.max(0.75, HEX_SPACING * Math.sqrt(3) - HEX_R * 1.56);
  const bridgeDeckGeo = getGeo('bridgeDeck', () => new THREE.BoxGeometry(0.42, 0.06, bridgeSpan));
  const bridgeRailGeo = getGeo('bridgeRail', () => new THREE.BoxGeometry(0.03, 0.11, bridgeSpan));
  const bridgeDeckMatrices = [];
  const bridgeRailMatrices = [];

  for (let i = 0; i < safeIslands.length; i++) {
    for (let j = i + 1; j < safeIslands.length; j++) {
      const a = safeIslands[i];
      const b = safeIslands[j];
      if (hexDist(a, b) === 1) {
        adjacency.get(a.id).push(b.id);
        adjacency.get(b.id).push(a.id);

        const posA = islandCenters.get(a.id);
        const posB = islandCenters.get(b.id);
        const midX = (posA.x + posB.x) * 0.5;
        const midZ = (posA.z + posB.z) * 0.5;
        const dx = posB.x - posA.x;
        const dz = posB.z - posA.z;
        const angle = Math.atan2(dx, dz);

        pushTransform(bridgeDeckMatrices, midX, 0.24, midZ, 1, 1, 1, 0, angle, 0);

        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        for (const side of [-0.19, 0.19]) {
          pushTransform(
            bridgeRailMatrices,
            midX + side * cosA,
            0.32,
            midZ - side * sinA,
            1,
            1,
            1,
            0,
            angle,
            0
          );
        }
      }
    }
  }

  const bridgeDeckIM = createInstanced(bridgeDeckGeo, woodMat, bridgeDeckMatrices, true, true);
  const bridgeRailIM = createInstanced(bridgeRailGeo, postMat, bridgeRailMatrices, false, false);
  if (bridgeDeckIM) worldGroup.add(bridgeDeckIM);
  if (bridgeRailIM) worldGroup.add(bridgeRailIM);

  // Elevated Taiwan Blvd / Emergency Arterial Viaduct (guarded against missing district IDs)
  const viaductIds = ['wuqi', 'shalu', 'xitun', 'north', 'central', 'east', 'taiping'];
  const validViaductCenters = viaductIds.map((id) => islandCenters.get(id)).filter(Boolean);
  let viaductCurve = null;

  if (validViaductCenters.length >= 2) {
    const viaductPts = validViaductCenters.map((c, idx) => {
      const p = c.clone();
      p.y = 0.85 + (idx === 0 || idx === validViaductCenters.length - 1 ? -0.18 : 0.12);
      p.z += 0.82;
      return p;
    });
    viaductCurve = new THREE.CatmullRomCurve3(viaductPts);
    const viaductGeo = getGeo('viaductRoad', () => new THREE.TubeGeometry(viaductCurve, 72, 0.14, 6, false));
    const viaductRoad = new THREE.Mesh(viaductGeo, asphaltMat);
    viaductRoad.scale.set(1, 0.35, 1);
    viaductRoad.position.y = 0.56;
    viaductRoad.castShadow = true;
    worldGroup.add(viaductRoad);

    // Support piers along the viaduct (11 piers -> 1 InstancedMesh)
    const pierMatrices = [];
    for (let i = 1; i < 12; i++) {
      const pt = viaductCurve.getPointAt(i / 12);
      const pierH = pt.y * 0.35 + 0.72;
      pushTransform(pierMatrices, pt.x, (pt.y * 0.35 + 0.56) * 0.5 - 0.1, pt.z, 1, pierH, 1);
    }
    const pierIM = createInstanced(unitCyl6Geo, rimMat, pierMatrices, false, false);
    if (pierIM) worldGroup.add(pierIM);

    // Animated tiny emergency / commuter vehicles cruising along Taiwan Blvd viaduct
    const carBodyGeo = getGeo('carBody', () => new THREE.BoxGeometry(0.16, 0.11, 0.30));
    const carSirenGeo = getGeo('carSiren', () => new THREE.BoxGeometry(0.08, 0.045, 0.06));
    const carColors = ['#fff8f4', '#e04848', '#fcea8b', '#4fa8d8', '#db6a41', '#ffffff'];
    for (let i = 0; i < 8; i++) {
      const car = new THREE.Group();
      const isAmb = i % 3 === 0;
      const body = new THREE.Mesh(
        carBodyGeo,
        getMat(isAmb ? '#fffaf4' : carColors[i % carColors.length], { roughness: 0.4 })
      );
      car.add(body);
      if (isAmb) {
        const siren = new THREE.Mesh(carSirenGeo, redCrossMat);
        siren.position.y = 0.07;
        car.add(siren);
      }
      worldGroup.add(car);
      viaductCars.push({
        mesh: car,
        t: i / 8,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.045 + (i % 3) * 0.012,
        laneOffset: i % 2 === 0 ? 0.055 : -0.055
      });
    }
  }

  // Update 3D BI Pillars when user switches BI Metric Layer
  let currentMetricKey = 'safetyScore';
  let pillarsAnimating = false;
  let pillarAnimFrame = 0;

  function setMetricLayer(metricKey) {
    if (!BI_METRICS[metricKey]) return;
    currentMetricKey = metricKey;
    const cfg = BI_METRICS[metricKey];

    const finiteVals = [];
    for (const isl of safeIslands) {
      if (cfg.isMissing?.(isl.metrics)) continue;
      const v = cfg.getVal(isl.metrics);
      if (Number.isFinite(v)) finiteVals.push(v);
    }

    const hasRange = finiteVals.length > 0;
    const maxV = hasRange ? Math.max(...finiteVals) : 0;
    const minV = hasRange ? Math.min(...finiteVals) : 0;
    const span = maxV - minV;

    safeIslands.forEach((isl) => {
      const p = biPillars.get(isl.id);
      if (!p) return;

      if (cfg.isMissing?.(isl.metrics)) {
        p.targetH = 0.35;
        p.targetColor.set('#8e96a0');
        return;
      }

      const v = cfg.getVal(isl.metrics);
      const ratio =
        !hasRange || Math.abs(span) < 1e-6
          ? 0.5
          : THREE.MathUtils.clamp((v - minV) / span, 0, 1);
      p.targetH = 0.28 + Math.max(0.05, ratio) * 1.85;
      p.targetColor.set(cfg.colorFn(ratio));
    });

    pillarsAnimating = true;
    pillarAnimFrame = 0;
  }

  // Initialize default metric layer immediately without transition lag
  setMetricLayer('safetyScore');
  pillarsAnimating = false;
  for (const p of biPillars.values()) {
    p.currentH = p.targetH;
    p.mesh.scale.y = p.currentH;
    p.mesh.position.y = 0.36 + p.currentH / 2;
    p.currentColor.copy(p.targetColor);
    p.mat.color.copy(p.currentColor);
    p.mat.emissive.copy(p.currentColor);
    p.ringMat.color.copy(p.currentColor);
  }
  renderer.shadowMap.needsUpdate = true;

  // Highlight selected island visually (only mutates affected pillars)
  let highlightedId = null;
  function setHighlightedIsland(id) {
    if (highlightedId && highlightedId !== id) {
      const prev = biPillars.get(highlightedId);
      if (prev) prev.mat.emissiveIntensity = 0.28;
    }
    highlightedId = id;
  }

  // Notify immediately since procedural Three.js scene is synchronously ready
  if (callbacks.onLoaded) {
    requestAnimationFrame(() => callbacks.onLoaded(islandHeights));
  }

  const _carPos = new THREE.Vector3();
  const _carTan = new THREE.Vector3();
  const _sideVec = new THREE.Vector3();

  function update(dt, elapsed) {
    if (dt > 0) {
      // Wind turbines on coastal islands
      for (const r of rotatingRotors) {
        r.rotation.z -= dt * 1.9;
      }

      // Hospital emergency beacons
      for (const b of beacons) {
        const s = 0.88 + Math.sin(elapsed * 4.2 + b.phase) * 0.22;
        b.mesh.scale.setScalar(s);
      }

      // Viaduct emergency & commuter vehicles (zero-allocation tangent sampling)
      if (viaductCurve) {
        for (const vc of viaductCars) {
          vc.t += dt * vc.speed * vc.dir;
          if (vc.t > 1) vc.t -= 1;
          if (vc.t < 0) vc.t += 1;
          samplePointAndTangentAt(viaductCurve, vc.t, _carPos, _carTan);
          _sideVec.set(-_carTan.z, 0, _carTan.x).normalize();
          vc.mesh.position.set(
            _carPos.x + _sideVec.x * vc.laneOffset,
            _carPos.y * 0.35 + 0.64,
            _carPos.z + _sideVec.z * vc.laneOffset
          );
          const heading =
            vc.dir > 0 ? Math.atan2(_carTan.x, _carTan.z) : Math.atan2(-_carTan.x, -_carTan.z);
          vc.mesh.rotation.y = heading;
        }
      }
    }

    // Smoothly animate 3D BI data pillars only while transitioning; update shadow map on convergence
    if (pillarsAnimating) {
      const alpha = dt > 0 ? Math.min(1, dt * 6.5) : 0;
      if (alpha > 0) {
        let stillMoving = false;
        let heightChanged = false;
        for (const p of biPillars.values()) {
          const dh = Math.abs(p.currentH - p.targetH);
          if (dh > 0.003) {
            p.currentH += (p.targetH - p.currentH) * alpha;
            p.mesh.scale.y = p.currentH;
            p.mesh.position.y = 0.36 + p.currentH / 2;
            stillMoving = true;
            heightChanged = true;
          } else if (p.currentH !== p.targetH) {
            p.currentH = p.targetH;
            p.mesh.scale.y = p.currentH;
            p.mesh.position.y = 0.36 + p.currentH / 2;
            heightChanged = true;
          }

          const dc =
            Math.abs(p.currentColor.r - p.targetColor.r) +
            Math.abs(p.currentColor.g - p.targetColor.g) +
            Math.abs(p.currentColor.b - p.targetColor.b);
          if (dc > 0.004) {
            p.currentColor.lerp(p.targetColor, alpha);
            p.mat.color.copy(p.currentColor);
            p.mat.emissive.copy(p.currentColor);
            p.ringMat.color.copy(p.currentColor);
            stillMoving = true;
          } else if (dc > 0) {
            p.currentColor.copy(p.targetColor);
            p.mat.color.copy(p.currentColor);
            p.mat.emissive.copy(p.currentColor);
            p.ringMat.color.copy(p.currentColor);
          }
        }

        pillarAnimFrame++;
        if (!stillMoving) {
          pillarsAnimating = false;
          renderer.shadowMap.needsUpdate = true;
        } else if (heightChanged && pillarAnimFrame % 4 === 0) {
          renderer.shadowMap.needsUpdate = true;
        }
      }
    }

    // Pulse emissive only on the currently highlighted island pillar
    if (highlightedId && dt > 0) {
      const hp = biPillars.get(highlightedId);
      if (hp) {
        hp.mat.emissiveIntensity = 0.65 + Math.sin(elapsed * 5) * 0.25;
      }
    }
  }

  function dispose() {
    scene.remove(worldGroup);
    for (const g of geoCache.values()) g.dispose();
    geoCache.clear();
    for (const m of matCache.values()) m.dispose();
    matCache.clear();
    for (const m of extraMaterials) m.dispose();
    extraMaterials.length = 0;
  }

  return {
    islandCenters,
    adjacency,
    islandMeshes,
    islandGroups,
    setMetricLayer,
    setHighlightedIsland,
    getMetricKey: () => currentMetricKey,
    update,
    dispose
  };
}
