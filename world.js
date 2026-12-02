import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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

export const BI_METRICS = {
  safetyScore: {
    label: '綜合韌性',
    unit: '分',
    getVal: (m) => m.safetyScore,
    format: (v) => `${v.toFixed(1)}分`,
    colorFn: (ratio) => (ratio > 0.72 ? '#2e9e6d' : ratio > 0.42 ? '#d99a2b' : '#db6a41')
  },
  aedCount: {
    label: 'AED急救',
    unit: '處',
    getVal: (m) => m.aedCount,
    format: (v) => `${v} AED`,
    colorFn: (ratio) => (ratio > 0.65 ? '#e05252' : ratio > 0.30 ? '#e68a45' : '#eab668')
  },
  shelterCapacity: {
    label: '避難容量',
    unit: '人',
    getVal: (m) => m.shelterCapacity,
    format: (v) => (v >= 10000 ? `${(v / 10000).toFixed(1)}萬人` : `${v}人`),
    colorFn: (ratio) => (ratio > 0.6 ? '#2d8bb8' : ratio > 0.25 ? '#4ca6b8' : '#85bcc7')
  },
  hydrantCount: {
    label: '消防栓',
    unit: '支',
    getVal: (m) => m.hydrantCount,
    format: (v) => `${v}支`,
    colorFn: (ratio) => (ratio > 0.6 ? '#d9483b' : ratio > 0.3 ? '#e37749' : '#e6a777')
  },
  avgPm25: {
    label: '即時PM2.5',
    unit: 'μg/m³',
    getVal: (m) => m.avgPm25 ?? 0,
    format: (v) => (v > 0 ? `${v.toFixed(1)} μg` : '無測站'),
    colorFn: (ratio) => (ratio > 0.7 ? '#d44848' : ratio > 0.42 ? '#e3963e' : '#4fa86e')
  },
  accidentCount: {
    label: '交通事故',
    unit: '件',
    getVal: (m) => m.accidentCount,
    format: (v) => `${v}件`,
    colorFn: (ratio) => (ratio > 0.6 ? '#c9384a' : ratio > 0.3 ? '#db6a41' : '#e6aa5c')
  }
};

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

  ISLANDS.forEach((isl) => {
    islandCenters.set(isl.id, axialToWorld(isl.q, isl.r));
    adjacency.set(isl.id, []);
  });

  // Shared materials (with architectural emissive conventions)
  const matCache = new Map();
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

  // Shared geometries
  const cliffGeo = new THREE.CylinderGeometry(HEX_R * 0.98, HEX_R * 0.66, 0.56, 6);
  const deckGeo = new THREE.CylinderGeometry(HEX_R * 0.97, HEX_R * 1.0, 0.28, 6);
  const rimGeo = new THREE.CylinderGeometry(HEX_R * 1.01, HEX_R * 1.02, 0.09, 6);
  const treeTrunkGeo = new THREE.CylinderGeometry(0.035, 0.055, 0.24, 5);
  const treeCrownGeo = new THREE.ConeGeometry(0.18, 0.42, 6);
  const bushGeo = new THREE.IcosahedronGeometry(0.14, 0);
  const lampPostGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.36, 5);
  const lampBulbGeo = new THREE.SphereGeometry(0.052, 8, 8);

  function addTree(parent, x, z, scale = 1.0, useLight = false) {
    const t = new THREE.Group();
    t.position.set(x, 0.30, z);
    t.scale.setScalar(scale);
    const trunk = new THREE.Mesh(treeTrunkGeo, trunkMat);
    trunk.position.y = 0.12;
    const crown = new THREE.Mesh(treeCrownGeo, useLight ? leafLightMat : leafDarkMat);
    crown.position.y = 0.36;
    crown.castShadow = true;
    t.add(trunk, crown);
    parent.add(t);
  }

  function addStreetLamp(parent, x, z) {
    const post = new THREE.Mesh(lampPostGeo, slateMat);
    post.position.set(x, 0.48, z);
    const bulb = new THREE.Mesh(lampBulbGeo, lampGlowMat);
    bulb.position.set(x, 0.68, z);
    parent.add(post, bulb);
  }

  function addWindowGrid(parent, cx, cy, cz, w, h, d, rows, cols, mat) {
    const winW = (w * 0.72) / cols;
    const winH = (h * 0.62) / rows;
    const geo = new THREE.BoxGeometry(winW * 0.68, winH * 0.68, 0.03);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = cx - (w * 0.36) + (c + 0.5) * (w * 0.72 / cols);
        const wy = cy - (h * 0.32) + (r + 0.5) * (h * 0.64 / rows);
        const mFront = new THREE.Mesh(geo, mat);
        mFront.position.set(wx, wy, cz + d / 2 + 0.008);
        const mBack = new THREE.Mesh(geo, mat);
        mBack.position.set(wx, wy, cz - d / 2 - 0.008);
        parent.add(mFront, mBack);
      }
    }
  }

  function buildLandmark(group, isl) {
    const m = isl.metrics;
    const accentMat = getMat(isl.accentColor, { roughness: 0.52 });
    const style = isl.landmarkStyle;
    // Scale hero building slightly by resilience score so richer hubs read visually
    const hFactor = 0.85 + ((m.safetyScore - 45) / 50) * 0.45;

    if (style === 'medical_hub') {
      // Main Hospital Tower
      const towerH = 1.05 * hFactor;
      const main = new THREE.Mesh(new RoundedBoxGeometry(1.18, towerH, 0.74, 2, 0.05), creamMat);
      main.position.set(-0.18, 0.30 + towerH / 2, -0.14);
      main.castShadow = true;
      main.receiveShadow = true;
      group.add(main);
      addWindowGrid(group, -0.18, 0.30 + towerH / 2, -0.14, 1.18, towerH, 0.74, 3, 4, winCoolMat);

      // Side Emergency Wing
      const wingH = 0.58 * hFactor;
      const wing = new THREE.Mesh(new RoundedBoxGeometry(0.68, wingH, 0.62, 2, 0.04), getMat('#eef5f9', { roughness: 0.55 }));
      wing.position.set(0.62, 0.30 + wingH / 2, -0.04);
      wing.castShadow = true;
      group.add(wing);

      // Red Medical Cross Emblem on main facade
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.05), redCrossMat);
      crossV.position.set(-0.18, 0.30 + towerH - 0.25, 0.25);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.05), redCrossMat);
      crossH.position.set(-0.18, 0.30 + towerH - 0.25, 0.25);
      group.add(crossV, crossH);

      // Rooftop Helipad
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.05, 16), slateMat);
      pad.position.set(-0.18, 0.30 + towerH + 0.025, -0.14);
      const padRing = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.24, 16), getMat('#fcea8b', { roughness: 0.4 }));
      padRing.rotation.x = -Math.PI / 2;
      padRing.position.set(-0.18, 0.30 + towerH + 0.055, -0.14);
      group.add(pad, padRing);

      // Heavy-grade hospital gets an extra beacon dome
      if (m.heavyHospitalCount > 0) {
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), redCrossMat);
        beacon.position.set(0.62, 0.30 + wingH + 0.12, -0.04);
        group.add(beacon);
        beacons.push({ mesh: beacon, phase: isl.q * 0.9 + isl.r });
      }
      addTree(group, -1.05, 0.58, 0.95, true);
      addTree(group, 1.05, 0.62, 0.85, false);
    } else if (style === 'fire_command') {
      // Fire & Emergency Command Station
      const hallH = 0.68 * hFactor;
      const hall = new THREE.Mesh(new RoundedBoxGeometry(1.12, hallH, 0.78, 2, 0.05), creamMat);
      hall.position.set(-0.14, 0.30 + hallH / 2, -0.1);
      hall.castShadow = true;
      group.add(hall);
      addWindowGrid(group, -0.14, 0.30 + hallH / 2, -0.1, 1.12, hallH, 0.78, 2, 3, winWarmMat);

      // Red Apparatus Roof Trim
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.84), accentMat);
      roof.position.set(-0.14, 0.30 + hallH + 0.04, -0.1);
      group.add(roof);

      // Tall Hose / Watch Tower
      const towerH = 1.28 * hFactor;
      const watchTower = new THREE.Mesh(new RoundedBoxGeometry(0.42, towerH, 0.42, 2, 0.04), accentMat);
      watchTower.position.set(0.56, 0.30 + towerH / 2, -0.25);
      watchTower.castShadow = true;
      group.add(watchTower);

      const obsGlass = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.45), winWarmMat);
      obsGlass.position.set(0.56, 0.30 + towerH - 0.18, -0.25);
      group.add(obsGlass);

      // Water Supply Tank (represents hydrant density)
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 12), getMat('#5ba4c7', { roughness: 0.4 }));
      tank.position.set(-0.88, 0.52, -0.35);
      tank.castShadow = true;
      group.add(tank);

      addTree(group, -0.95, 0.55, 0.9, false);
      addTree(group, 1.0, 0.52, 0.85, true);
    } else if (style === 'port_wind') {
      // Coastal Harbor Control & Wind Energy Hub
      const lighthouseH = 1.22 * hFactor;
      const lighthouse = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, lighthouseH, 10), creamMat);
      lighthouse.position.set(-0.48, 0.30 + lighthouseH / 2, -0.24);
      lighthouse.castShadow = true;
      group.add(lighthouse);

      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.245, 0.24, 10), accentMat);
      stripe.position.set(-0.48, 0.30 + lighthouseH * 0.58, -0.24);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 10), lampGlowMat);
      lantern.position.set(-0.48, 0.30 + lighthouseH + 0.08, -0.24);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 10), accentMat);
      cap.position.set(-0.48, 0.30 + lighthouseH + 0.24, -0.24);
      group.add(stripe, lantern, cap);

      // Port Containers
      const cColors = ['#db6a41', '#3b88b8', '#e5a93c'];
      cColors.forEach((col, ci) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.24), getMat(col, { roughness: 0.6 }));
        box.position.set(0.22 + (ci === 2 ? 0.08 : 0), 0.41 + (ci === 2 ? 0.22 : 0), -0.35 + (ci % 2) * 0.32);
        box.castShadow = true;
        group.add(box);
      });

      // Animated Coastal Wind Turbine (castShadow = false to avoid frozen shadows!)
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.15, 6), whiteMat);
      mast.position.set(0.68, 0.87, -0.35);
      group.add(mast);
      const rotor = new THREE.Group();
      rotor.position.set(0.68, 1.44, -0.30);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.018), whiteMat);
        blade.position.y = 0.23;
        blade.castShadow = false;
        const piv = new THREE.Group();
        piv.rotation.z = (b * Math.PI * 2) / 3;
        piv.add(blade);
        rotor.add(piv);
      }
      group.add(rotor);
      rotatingRotors.push(rotor);
      addTree(group, -1.0, 0.56, 0.8, true);
    } else if (style === 'mountain_rescue') {
      // Mountain Peaks + Disaster Rescue Outpost
      const peak1 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.38 * hFactor, 6), getMat('#5b9462', { roughness: 0.88 }));
      peak1.position.set(-0.34, 0.30 + 0.69 * hFactor, -0.32);
      peak1.castShadow = true;
      const peak2 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.96 * hFactor, 6), getMat('#74ab6e', { roughness: 0.86 }));
      peak2.position.set(0.36, 0.30 + 0.48 * hFactor, -0.45);
      peak2.castShadow = true;
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42 * hFactor, 6), creamMat);
      snowCap.position.set(-0.34, 0.30 + 1.17 * hFactor, -0.32);
      group.add(peak1, peak2, snowCap);

      // Rescue Station Cabin
      const cabin = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.42, 0.52, 2, 0.04), creamMat);
      cabin.position.set(0.28, 0.51, 0.22);
      cabin.castShadow = true;
      const cabinRoof = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.28, 4), accentMat);
      cabinRoof.rotation.y = Math.PI / 4;
      cabinRoof.position.set(0.28, 0.85, 0.22);
      group.add(cabin, cabinRoof);
      addWindowGrid(group, 0.28, 0.52, 0.22, 0.56, 0.32, 0.52, 1, 2, winWarmMat);

      addTree(group, -0.95, 0.45, 1.1, false);
      addTree(group, -0.58, 0.72, 0.9, true);
      addTree(group, 0.96, 0.12, 1.0, false);
    } else if (style === 'green_park') {
      // Disaster Prevention Park + Emergency Shelter Pavilion
      const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.03, 14), waterPondMat);
      pond.position.set(-0.38, 0.315, 0.14);
      group.add(pond);

      const pavH = 0.55 * hFactor;
      const pav = new THREE.Mesh(new RoundedBoxGeometry(0.92, pavH, 0.62, 2, 0.05), creamMat);
      pav.position.set(0.24, 0.30 + pavH / 2, -0.32);
      pav.castShadow = true;
      const pavRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 0.26, 6), accentMat);
      pavRoof.position.set(0.24, 0.30 + pavH + 0.13, -0.32);
      pavRoof.castShadow = true;
      group.add(pav, pavRoof);
      addWindowGrid(group, 0.24, 0.30 + pavH / 2, -0.32, 0.88, pavH, 0.62, 1, 3, winWarmMat);

      // Park trees & bushes
      addTree(group, -0.95, -0.36, 1.15, true);
      addTree(group, -0.68, -0.78, 0.95, false);
      addTree(group, 0.96, 0.26, 1.05, true);
      addTree(group, 0.62, 0.68, 0.85, false);
    } else {
      // civic_core: Urban Core Hall + Glass Mid-rise + Air Quality Sensor Mast
      const mainH = 0.92 * hFactor;
      const main = new THREE.Mesh(new RoundedBoxGeometry(0.86, mainH, 0.72, 2, 0.05), creamMat);
      main.position.set(-0.28, 0.30 + mainH / 2, -0.18);
      main.castShadow = true;
      group.add(main);
      addWindowGrid(group, -0.28, 0.30 + mainH / 2, -0.18, 0.86, mainH, 0.72, 3, 3, winWarmMat);

      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.11, 0.78), accentMat);
      roofCap.position.set(-0.28, 0.30 + mainH + 0.05, -0.18);
      group.add(roofCap);

      const glassH = 0.72 * hFactor;
      const glassBldg = new THREE.Mesh(new RoundedBoxGeometry(0.56, glassH, 0.56, 2, 0.04), glassMat);
      glassBldg.position.set(0.54, 0.30 + glassH / 2, -0.12);
      glassBldg.castShadow = true;
      group.add(glassBldg);
      addWindowGrid(group, 0.54, 0.30 + glassH / 2, -0.12, 0.54, glassH, 0.56, 2, 2, winCoolMat);

      addTree(group, -0.96, 0.52, 0.9, true);
      addTree(group, 0.98, 0.48, 0.85, false);
    }

    // Add 2 warm streetlamps along the front promenade
    addStreetLamp(group, -0.78, 0.96);
    addStreetLamp(group, 0.42, 1.04);

    // Dynamic 3D BI Data Pillar (front-right corner of every island, scales smoothly per metric!)
    const pillarMat = new THREE.MeshStandardMaterial({
      color: isl.accentColor,
      emissive: new THREE.Color(isl.accentColor),
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.15
    });
    const pillarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 6), slateMat);
    pillarBase.position.set(0.95, 0.34, 0.62);
    group.add(pillarBase);

    const pillarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.0, 6), pillarMat);
    pillarMesh.position.set(0.95, 0.38, 0.62);
    pillarMesh.castShadow = true;
    group.add(pillarMesh);

    const ringMat = new THREE.MeshBasicMaterial({
      color: isl.accentColor,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.32, 6), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(0.95, 0.325, 0.62);
    group.add(ringMesh);

    biPillars.set(isl.id, {
      mesh: pillarMesh,
      mat: pillarMat,
      ringMat,
      currentH: 0.8,
      targetH: 0.8,
      currentColor: new THREE.Color(isl.accentColor),
      targetColor: new THREE.Color(isl.accentColor)
    });
  }

  // Build all 29 hexagonal islands
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  ISLANDS.forEach((isl) => {
    const center = islandCenters.get(isl.id);
    const grp = new THREE.Group();
    grp.name = `Island_${isl.id}`;
    grp.position.copy(center);

    // Underside cliff
    const cliff = new THREE.Mesh(cliffGeo, rockMat);
    cliff.position.y = -0.26;
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    grp.add(cliff);

    // Outer terracotta/stone trim
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.y = 0.06;
    rim.receiveShadow = true;
    grp.add(rim);

    // Hex Deck Top
    const deck = new THREE.Mesh(deckGeo, getMat(isl.deckColor, { roughness: 0.82 }));
    deck.position.y = 0.16;
    deck.castShadow = true;
    deck.receiveShadow = true;
    grp.add(deck);

    // Subtle colored district border inlay
    const borderRing = new THREE.Mesh(
      new THREE.RingGeometry(HEX_R * 0.84, HEX_R * 0.90, 6),
      new THREE.MeshBasicMaterial({ color: isl.accentColor, transparent: true, opacity: 0.38 })
    );
    borderRing.rotation.x = -Math.PI / 2;
    borderRing.rotation.z = Math.PI / 6;
    borderRing.position.y = 0.305;
    grp.add(borderRing);

    buildLandmark(grp, isl);

    // Bind raycast islandId to every child mesh
    grp.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.islandId = isl.id;
        islandMeshes.push(obj);
      }
    });

    worldGroup.add(grp);
    islandGroups.set(isl.id, grp);

    // Compute bounding box height for floating CSS2D label placement
    const box = new THREE.Box3().setFromObject(grp);
    islandHeights.set(isl.id, box.max.y);
  });

  // Build wooden footbridges between every adjacent hex neighbor (dist === 1)
  const bridgeGroup = new THREE.Group();
  scene.add(bridgeGroup);
  for (let i = 0; i < ISLANDS.length; i++) {
    for (let j = i + 1; j < ISLANDS.length; j++) {
      const a = ISLANDS[i];
      const b = ISLANDS[j];
      if (hexDist(a, b) === 1) {
        adjacency.get(a.id).push(b.id);
        adjacency.get(b.id).push(a.id);

        const posA = islandCenters.get(a.id);
        const posB = islandCenters.get(b.id);
        const mid = posA.clone().add(posB).multiplyScalar(0.5);
        const delta = posB.clone().sub(posA);
        const span = Math.max(0.75, delta.length() - HEX_R * 1.56);
        const angle = Math.atan2(delta.x, delta.z);

        const br = new THREE.Group();
        br.position.set(mid.x, 0.24, mid.z);
        br.rotation.y = angle;

        const deckPlank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, span), woodMat);
        deckPlank.castShadow = true;
        deckPlank.receiveShadow = true;
        br.add(deckPlank);

        [-0.19, 0.19].forEach((side) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, span), postMat);
          rail.position.set(side, 0.08, 0);
          br.add(rail);
        });

        bridgeGroup.add(br);
      }
    }
  }

  // Elevated Taiwan Blvd / Emergency Arterial Viaduct spanning Wuqi -> Shalu -> Xitun -> North -> Central -> East -> Taiping
  const viaductIds = ['wuqi', 'shalu', 'xitun', 'north', 'central', 'east', 'taiping'];
  const viaductPts = viaductIds.map((id, idx) => {
    const p = islandCenters.get(id).clone();
    p.y = 0.85 + (idx === 0 || idx === viaductIds.length - 1 ? -0.18 : 0.12);
    p.z += 0.82;
    return p;
  });
  const viaductCurve = new THREE.CatmullRomCurve3(viaductPts);
  const viaductRoad = new THREE.Mesh(
    new THREE.TubeGeometry(viaductCurve, 72, 0.14, 6, false),
    asphaltMat
  );
  viaductRoad.scale.set(1, 0.35, 1);
  viaductRoad.position.y = 0.56;
  viaductRoad.castShadow = true;
  scene.add(viaductRoad);

  // Support piers along the viaduct
  for (let i = 1; i < 12; i++) {
    const pt = viaductCurve.getPointAt(i / 12);
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, pt.y * 0.35 + 0.72, 6), rimMat);
    pier.position.set(pt.x, (pt.y * 0.35 + 0.56) * 0.5 - 0.1, pt.z);
    scene.add(pier);
  }

  // Animated tiny emergency / commuter vehicles cruising along Taiwan Blvd viaduct
  const carColors = ['#fff8f4', '#e04848', '#fcea8b', '#4fa8d8', '#db6a41', '#ffffff'];
  for (let i = 0; i < 8; i++) {
    const car = new THREE.Group();
    const isAmb = i % 3 === 0;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.11, 0.30),
      getMat(isAmb ? '#fffaf4' : carColors[i % carColors.length], { roughness: 0.4 })
    );
    car.add(body);
    if (isAmb) {
      const siren = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.06), redCrossMat);
      siren.position.y = 0.07;
      car.add(siren);
    }
    scene.add(car);
    viaductCars.push({
      mesh: car,
      t: i / 8,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 0.045 + (i % 3) * 0.012,
      laneOffset: i % 2 === 0 ? 0.055 : -0.055
    });
  }

  // Update 3D BI Pillars when user switches BI Metric Layer
  let currentMetricKey = 'safetyScore';
  function setMetricLayer(metricKey) {
    if (!BI_METRICS[metricKey]) return;
    currentMetricKey = metricKey;
    const cfg = BI_METRICS[metricKey];
    const vals = ISLANDS.map((isl) => cfg.getVal(isl.metrics));
    const maxV = Math.max(...vals, 1);
    const minV = Math.min(...vals.filter((v) => v > 0), 0);

    ISLANDS.forEach((isl) => {
      const p = biPillars.get(isl.id);
      if (!p) return;
      const v = cfg.getVal(isl.metrics);
      const ratio = maxV > minV ? Math.max(0.05, (v - minV) / (maxV - minV)) : 0.5;
      p.targetH = 0.28 + ratio * 1.85;
      p.targetColor.set(cfg.colorFn(ratio));
    });
    renderer.shadowMap.needsUpdate = true;
  }

  // Initialize default metric layer
  setMetricLayer('safetyScore');
  for (const p of biPillars.values()) {
    p.currentH = p.targetH;
    p.mesh.scale.y = p.currentH;
    p.mesh.position.y = 0.36 + p.currentH / 2;
    p.currentColor.copy(p.targetColor);
    p.mat.color.copy(p.currentColor);
    p.mat.emissive.copy(p.currentColor);
    p.ringMat.color.copy(p.currentColor);
  }

  // Highlight selected island visually
  let highlightedId = null;
  function setHighlightedIsland(id) {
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
    // Wind turbines on coastal islands
    for (const r of rotatingRotors) {
      r.rotation.z -= dt * 1.9;
    }

    // Hospital emergency beacons
    for (const b of beacons) {
      const s = 0.88 + Math.sin(elapsed * 4.2 + b.phase) * 0.22;
      b.mesh.scale.setScalar(s);
    }

    // Viaduct emergency & commuter vehicles
    for (const vc of viaductCars) {
      vc.t += dt * vc.speed * vc.dir;
      if (vc.t > 1) vc.t -= 1;
      if (vc.t < 0) vc.t += 1;
      viaductCurve.getPointAt(vc.t, _carPos);
      viaductCurve.getTangentAt(vc.t, _carTan);
      _sideVec.set(-_carTan.z, 0, _carTan.x).normalize();
      vc.mesh.position.set(
        _carPos.x + _sideVec.x * vc.laneOffset,
        _carPos.y * 0.35 + 0.64,
        _carPos.z + _sideVec.z * vc.laneOffset
      );
      const heading = vc.dir > 0 ? Math.atan2(_carTan.x, _carTan.z) : Math.atan2(-_carTan.x, -_carTan.z);
      vc.mesh.rotation.y = heading;
    }

    // Smoothly animate 3D BI data pillars when switching metric layers
    const alpha = Math.min(1, dt * 6.5 || 0.15);
    for (const [id, p] of biPillars.entries()) {
      if (Math.abs(p.currentH - p.targetH) > 0.004) {
        p.currentH += (p.targetH - p.currentH) * alpha;
        p.mesh.scale.y = p.currentH;
        p.mesh.position.y = 0.36 + p.currentH / 2;
      }
      p.currentColor.lerp(p.targetColor, alpha);
      p.mat.color.copy(p.currentColor);
      p.mat.emissive.copy(p.currentColor);
      p.ringMat.color.copy(p.currentColor);
      const pulse = id === highlightedId ? 0.65 + Math.sin(elapsed * 5) * 0.25 : 0.28;
      p.mat.emissiveIntensity = pulse;
    }
  }

  return {
    islandCenters,
    adjacency,
    islandMeshes,
    islandGroups,
    setMetricLayer,
    setHighlightedIsland,
    getMetricKey: () => currentMetricKey,
    update
  };
}
