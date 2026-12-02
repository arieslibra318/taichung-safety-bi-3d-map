import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DAY_PRESETS, HEX_R, HEX_SPACING, ISLANDS } from './data.js';

export function createEnvironment(scene, renderer) {
  const emissiveTargets = [];
  const registeredMatIds = new Set();
  const animatedBoats = [];
  const animatedClouds = [];
  const animatedTurbines = [];
  const foamRings = [];

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
  scene.environment = envTex;
  roomEnv.dispose();
  pmrem.dispose();

  const skyUniforms = {
    uZenith: { value: new THREE.Color(DAY_PRESETS.day.zenith) },
    uHorizon: { value: new THREE.Color(DAY_PRESETS.day.horizon) },
    uGround: { value: new THREE.Color(DAY_PRESETS.day.ground) }
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizon, uGround, clamp(-h * 3.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), skyMat);
  scene.add(skyDome);

  const waterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DAY_PRESETS.day.waterColor),
    roughness: 0.30,
    metalness: 0.12,
    envMapIntensity: 0.55
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(155, 64), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.18;
  water.receiveShadow = true;
  scene.add(water);

  // Shoreline hex foam rings for all 29 district islands
  const sharedFoamGeo = new THREE.RingGeometry(HEX_R * 1.04, HEX_R * 1.12, 6);
  ISLANDS.forEach((isl, idx) => {
    const x = HEX_SPACING * Math.sqrt(3) * (isl.q + isl.r / 2);
    const z = HEX_SPACING * 1.5 * isl.r;
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    const foam = new THREE.Mesh(sharedFoamGeo, foamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.rotation.z = Math.PI / 6;
    foam.position.set(x, -0.165, z);
    scene.add(foam);
    foamRings.push({ mesh: foam, mat: foamMat, phase: idx * 0.55 });
  });

  // Concentric radar/sea ripple rings around the archipelago
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });
  for (let i = 0; i < 6; i++) {
    const r = 16 + i * 6.5;
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.07, 72), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(1.5, -0.168, -1.8);
    scene.add(ring);
  }

  const hemiLight = new THREE.HemisphereLight(
    DAY_PRESETS.day.hemiSky,
    DAY_PRESETS.day.hemiGround,
    DAY_PRESETS.day.hemiIntensity
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(
    DAY_PRESETS.day.sunColor,
    DAY_PRESETS.day.sunIntensity
  );
  sunLight.position.set(...DAY_PRESETS.day.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 125;
  const shadowExtent = 30;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Outer coastal islets with wind turbines & pine trees
  const isletPositions = [
    [-22.5, -14.0, 1.5],
    [24.0, 10.0, 1.45],
    [-16.0, 18.5, 1.35],
    [21.5, -18.5, 1.5]
  ];
  const sandMat = new THREE.MeshStandardMaterial({ color: '#e6d8be', roughness: 0.88, flatShading: true });
  const hillMat = new THREE.MeshStandardMaterial({ color: '#9ac684', roughness: 0.85, flatShading: true });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f9f6f0', roughness: 0.5, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#8a624a', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#6ea65e', roughness: 0.8, flatShading: true });

  isletPositions.forEach(([x, z, scale], idx) => {
    const grp = new THREE.Group();
    grp.position.set(x, -0.12, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(scale * 1.1, scale * 1.35, 0.35, 8), sandMat);
    base.castShadow = true;
    base.receiveShadow = true;
    grp.add(base);

    const hill = new THREE.Mesh(new THREE.CylinderGeometry(scale * 0.72, scale * 0.96, 0.25, 8), hillMat);
    hill.position.y = 0.22;
    hill.castShadow = true;
    hill.receiveShadow = true;
    grp.add(hill);

    if (idx % 2 === 0) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.35, 6), whiteMat);
      mast.position.set(0, 0.95, 0);
      mast.castShadow = true;
      grp.add(mast);

      const rotor = new THREE.Group();
      rotor.position.set(0, 1.58, 0.05);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.02), whiteMat);
        blade.position.y = 0.28;
        const pivot = new THREE.Group();
        pivot.rotation.z = (b * Math.PI * 2) / 3;
        pivot.add(blade);
        rotor.add(pivot);
      }
      grp.add(rotor);
      animatedTurbines.push(rotor);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 5), trunkMat);
      trunk.position.y = 0.5;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.78, 6), leafMat);
      crown.position.y = 0.96;
      crown.castShadow = true;
      grp.add(trunk, crown);
    }

    scene.add(grp);
  });

  // Outer patrol / coast-guard sailboats
  const hullGeo = new THREE.BoxGeometry(0.30, 0.13, 0.66);
  const mastGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.65, 5);
  const sailGeo = new THREE.ConeGeometry(0.24, 0.52, 3);
  const hullMat = new THREE.MeshStandardMaterial({ color: '#d87a52', roughness: 0.7, flatShading: true });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.5, side: THREE.DoubleSide });
  const mastMat = new THREE.MeshStandardMaterial({ color: '#7a5946', roughness: 0.9 });

  for (let i = 0; i < 4; i++) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, hullMat);
    const mast = new THREE.Mesh(mastGeo, mastMat);
    mast.position.y = 0.36;
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.set(0, 0.42, 0.04);
    sail.scale.set(0.18, 1, 1);
    boat.add(hull, mast, sail);
    const radius = 21.5 + i * 1.7;
    const phase = i * 1.65;
    boat.position.set(1.5 + Math.cos(phase) * radius, -0.1, -1.8 + Math.sin(phase) * radius);
    scene.add(boat);
    animatedBoats.push({ mesh: boat, radius, phase, speed: 0.028 + i * 0.006 });
  }

  // Drifting low-poly clouds
  const cloudPuffGeo = new THREE.IcosahedronGeometry(1, 1);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.95,
    flatShading: true,
    transparent: true,
    opacity: 0.86
  });
  for (let i = 0; i < 10; i++) {
    const cloud = new THREE.Group();
    const puffs = [
      [0, 0, 0, 0.92],
      [0.72, -0.08, 0.1, 0.68],
      [-0.66, -0.1, -0.1, 0.64]
    ];
    puffs.forEach(([px, py, pz, r]) => {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(r, r * 0.58, r);
      cloud.add(puff);
    });
    const baseZ = -18 + i * 3.8;
    const baseX = -28 + ((i * 7.5) % 52);
    cloud.position.set(baseX, 9.5 + (i % 3) * 0.9, baseZ);
    scene.add(cloud);
    animatedClouds.push({ mesh: cloud, speed: 0.24 + (i % 3) * 0.08 });
  }

  let currentKey = 'day';
  let transitionProgress = 1;
  let fromState = clonePreset(DAY_PRESETS.day);
  let targetState = clonePreset(DAY_PRESETS.day);
  let nightFactor = 0;

  function clonePreset(p) {
    return {
      zenith: new THREE.Color(p.zenith),
      horizon: new THREE.Color(p.horizon),
      ground: new THREE.Color(p.ground),
      sunPos: new THREE.Vector3(...p.sunPos),
      sunColor: new THREE.Color(p.sunColor),
      sunIntensity: p.sunIntensity,
      hemiSky: new THREE.Color(p.hemiSky),
      hemiGround: new THREE.Color(p.hemiGround),
      hemiIntensity: p.hemiIntensity,
      waterColor: new THREE.Color(p.waterColor),
      nightFactor: p.nightFactor
    };
  }

  function applyEmissives() {
    const glowFactor = THREE.MathUtils.smoothstep(nightFactor, 0.28, 0.95);
    for (const item of emissiveTargets) {
      item.material.emissiveIntensity = glowFactor * item.maxIntensity;
    }
  }

  function setTimePreset(key) {
    if (!DAY_PRESETS[key] || key === currentKey) return;
    currentKey = key;
    fromState = {
      zenith: skyUniforms.uZenith.value.clone(),
      horizon: skyUniforms.uHorizon.value.clone(),
      ground: skyUniforms.uGround.value.clone(),
      sunPos: sunLight.position.clone(),
      sunColor: sunLight.color.clone(),
      sunIntensity: sunLight.intensity,
      hemiSky: hemiLight.color.clone(),
      hemiGround: hemiLight.groundColor.clone(),
      hemiIntensity: hemiLight.intensity,
      waterColor: waterMat.color.clone(),
      nightFactor
    };
    targetState = clonePreset(DAY_PRESETS[key]);
    transitionProgress = 0;
  }

  function registerEmissive(material, maxIntensity = 1.6) {
    if (!material || registeredMatIds.has(material.uuid)) return;
    registeredMatIds.add(material.uuid);
    emissiveTargets.push({ material, maxIntensity });
    const glowFactor = THREE.MathUtils.smoothstep(nightFactor, 0.28, 0.95);
    material.emissiveIntensity = glowFactor * maxIntensity;
  }

  function update(rawDt, simDt, simElapsed) {
    for (const f of foamRings) {
      const wave = Math.sin(simElapsed * 1.8 + f.phase);
      const s = 1.0 + wave * 0.018;
      f.mesh.scale.set(s, s, 1);
      f.mat.opacity = 0.20 + (wave * 0.5 + 0.5) * 0.14;
    }

    for (const b of animatedBoats) {
      const a = b.phase + simElapsed * b.speed;
      const nx = 1.5 + Math.cos(a) * b.radius;
      const nz = -1.8 + Math.sin(a) * b.radius;
      b.mesh.position.set(nx, -0.1 + Math.sin(simElapsed * 2.1 + b.phase) * 0.025, nz);
      b.mesh.rotation.y = -a;
    }

    for (const c of animatedClouds) {
      c.mesh.position.x += c.speed * simDt;
      if (c.mesh.position.x > 28) c.mesh.position.x = -28;
    }

    for (const rotor of animatedTurbines) {
      rotor.rotation.z -= simDt * 1.45;
    }

    if (transitionProgress < 1) {
      transitionProgress = Math.min(1, transitionProgress + rawDt * 1.25);
      const t = 1 - Math.pow(1 - transitionProgress, 3);

      skyUniforms.uZenith.value.copy(fromState.zenith).lerp(targetState.zenith, t);
      skyUniforms.uHorizon.value.copy(fromState.horizon).lerp(targetState.horizon, t);
      skyUniforms.uGround.value.copy(fromState.ground).lerp(targetState.ground, t);

      sunLight.position.copy(fromState.sunPos).lerp(targetState.sunPos, t);
      sunLight.color.copy(fromState.sunColor).lerp(targetState.sunColor, t);
      sunLight.intensity = THREE.MathUtils.lerp(fromState.sunIntensity, targetState.sunIntensity, t);

      hemiLight.color.copy(fromState.hemiSky).lerp(targetState.hemiSky, t);
      hemiLight.groundColor.copy(fromState.hemiGround).lerp(targetState.hemiGround, t);
      hemiLight.intensity = THREE.MathUtils.lerp(fromState.hemiIntensity, targetState.hemiIntensity, t);

      waterMat.color.copy(fromState.waterColor).lerp(targetState.waterColor, t);
      nightFactor = THREE.MathUtils.lerp(fromState.nightFactor, targetState.nightFactor, t);

      renderer.shadowMap.needsUpdate = true;
      applyEmissives();
    }
  }

  return {
    update,
    setTimePreset,
    registerEmissive
  };
}
