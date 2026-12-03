import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY_PRESETS, HEX_R, HEX_SPACING, ISLANDS } from './data.js';

export function createEnvironment(scene, renderer) {
  const emissiveTargets = [];
  const registeredMatIds = new Set();
  const animatedBoats = [];
  const animatedClouds = [];
  const animatedTurbines = [];
  const foamData = [];
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  const disposableGeos = [];
  const disposableMats = [];
  const trackGeo = (g) => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    disposableMats.push(m);
    return m;
  };

  // Retain PMREM RenderTarget so dispose() can release GPU VRAM cleanly
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();
  pmrem.dispose();

  const defaultPreset = DAY_PRESETS.day;

  const skyUniforms = {
    uZenith: { value: new THREE.Color(defaultPreset.zenith) },
    uHorizon: { value: new THREE.Color(defaultPreset.horizon) },
    uGround: { value: new THREE.Color(defaultPreset.ground) }
  };

  const skyMat = trackMat(
    new THREE.ShaderMaterial({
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
    })
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(180, 32, 20)), skyMat);
  envGroup.add(skyDome);

  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(defaultPreset.waterColor),
      roughness: 0.30,
      metalness: 0.12,
      envMapIntensity: 0.55
    })
  );
  const water = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(155, 64)), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.18;
  water.receiveShadow = true;
  envGroup.add(water);

  // Shoreline hex foam rings batched into 1 InstancedMesh (29 draw calls + 29 materials -> 1)
  const safeIslands = Array.isArray(ISLANDS) ? ISLANDS : [];
  const sharedFoamGeo = trackGeo(new THREE.RingGeometry(HEX_R * 1.04, HEX_R * 1.12, 6));
  const sharedFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.27,
      depthWrite: false
    })
  );
  const foamInstanced =
    safeIslands.length > 0
      ? new THREE.InstancedMesh(sharedFoamGeo, sharedFoamMat, safeIslands.length)
      : null;

  const _dummy = new THREE.Object3D();
  if (foamInstanced) {
    safeIslands.forEach((isl, idx) => {
      const x = HEX_SPACING * Math.sqrt(3) * (isl.q + isl.r / 2);
      const z = HEX_SPACING * 1.5 * isl.r;
      foamData.push({ x, z, phase: idx * 0.55 });
      _dummy.position.set(x, -0.165, z);
      _dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 6);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      foamInstanced.setMatrixAt(idx, _dummy.matrix);
    });
    foamInstanced.instanceMatrix.needsUpdate = true;
    envGroup.add(foamInstanced);
  }

  // Concentric radar/sea ripple rings merged into 1 single Mesh (6 draw calls -> 1)
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      depthWrite: false
    })
  );
  const seaRingParts = [];
  for (let i = 0; i < 6; i++) {
    const r = 16 + i * 6.5;
    const g = new THREE.RingGeometry(r, r + 0.07, 72);
    g.rotateX(-Math.PI / 2);
    seaRingParts.push(g);
  }
  const mergedSeaRingsGeo = trackGeo(mergeGeometries(seaRingParts, false));
  seaRingParts.forEach((g) => g.dispose());
  const seaRingsMesh = new THREE.Mesh(mergedSeaRingsGeo, ringMat);
  seaRingsMesh.position.set(1.5, -0.168, -1.8);
  envGroup.add(seaRingsMesh);

  const hemiLight = new THREE.HemisphereLight(
    defaultPreset.hemiSky,
    defaultPreset.hemiGround,
    defaultPreset.hemiIntensity
  );
  envGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(defaultPreset.sunColor, defaultPreset.sunIntensity);
  sunLight.position.set(...defaultPreset.sunPos);
  sunLight.castShadow = true;
  const isMobileViewport = typeof window !== 'undefined' && window.innerWidth <= 900;
  const shadowSize = isMobileViewport ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 125;
  const shadowExtent = 30;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0005;
  envGroup.add(sunLight);

  // Outer coastal islets with shared geometries & merged 3-blade turbine rotors
  const isletPositions = [
    [-22.5, -14.0, 1.5],
    [24.0, 10.0, 1.45],
    [-16.0, 18.5, 1.35],
    [21.5, -18.5, 1.5]
  ];
  const sandMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e6d8be', roughness: 0.88, flatShading: true }));
  const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9ac684', roughness: 0.85, flatShading: true }));
  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f9f6f0', roughness: 0.5, flatShading: true }));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8a624a', roughness: 0.9 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6ea65e', roughness: 0.8, flatShading: true }));

  const isletBaseGeo = trackGeo(new THREE.CylinderGeometry(1.1, 1.35, 0.35, 8));
  const isletHillGeo = trackGeo(new THREE.CylinderGeometry(0.72, 0.96, 0.25, 8));
  const isletMastGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.05, 1.35, 6));
  const isletTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 5));
  const isletCrownGeo = trackGeo(new THREE.ConeGeometry(0.34, 0.78, 6));

  const rotorBladeParts = [];
  const bladeRot = new THREE.Matrix4();
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.BoxGeometry(0.06, 0.58, 0.02);
    blade.translate(0, 0.28, 0);
    bladeRot.makeRotationZ((b * Math.PI * 2) / 3);
    blade.applyMatrix4(bladeRot);
    rotorBladeParts.push(blade);
  }
  const isletRotorGeo = trackGeo(mergeGeometries(rotorBladeParts, false));
  rotorBladeParts.forEach((g) => g.dispose());

  isletPositions.forEach(([x, z, scale], idx) => {
    const grp = new THREE.Group();
    grp.position.set(x, -0.12, z);

    const base = new THREE.Mesh(isletBaseGeo, sandMat);
    base.scale.set(scale, 1, scale);
    base.castShadow = true;
    base.receiveShadow = true;
    grp.add(base);

    const hill = new THREE.Mesh(isletHillGeo, hillMat);
    hill.scale.set(scale, 1, scale);
    hill.position.y = 0.22;
    hill.castShadow = true;
    hill.receiveShadow = true;
    grp.add(hill);

    if (idx % 2 === 0) {
      const mast = new THREE.Mesh(isletMastGeo, whiteMat);
      mast.position.set(0, 0.95, 0);
      mast.castShadow = true;
      grp.add(mast);

      const rotor = new THREE.Mesh(isletRotorGeo, whiteMat);
      rotor.position.set(0, 1.58, 0.05);
      grp.add(rotor);
      animatedTurbines.push(rotor);
    } else {
      const trunk = new THREE.Mesh(isletTrunkGeo, trunkMat);
      trunk.position.y = 0.5;
      const crown = new THREE.Mesh(isletCrownGeo, leafMat);
      crown.position.y = 0.96;
      crown.castShadow = true;
      grp.add(trunk, crown);
    }

    envGroup.add(grp);
  });

  // Outer patrol / coast-guard sailboats
  const hullGeo = trackGeo(new THREE.BoxGeometry(0.30, 0.13, 0.66));
  const mastGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 5));
  const sailGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.52, 3));
  const hullMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d87a52', roughness: 0.7, flatShading: true }));
  const sailMat = trackMat(new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.5, side: THREE.DoubleSide }));
  const mastMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7a5946', roughness: 0.9 }));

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
    envGroup.add(boat);
    animatedBoats.push({ mesh: boat, radius, phase, speed: 0.028 + i * 0.006 });
  }

  // Drifting low-poly clouds: merge 3 puffs -> 1 geometry, batch 10 clouds -> 1 InstancedMesh (30 draw calls -> 1)
  const puffSpecs = [
    [0, 0, 0, 0.92],
    [0.72, -0.08, 0.1, 0.68],
    [-0.66, -0.1, -0.1, 0.64]
  ];
  const puffParts = puffSpecs.map(([px, py, pz, r]) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    g.scale(r, r * 0.58, r);
    g.translate(px, py, pz);
    return g;
  });
  const mergedCloudGeo = trackGeo(mergeGeometries(puffParts, false));
  puffParts.forEach((g) => g.dispose());

  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      flatShading: true,
      transparent: true,
      opacity: 0.86
    })
  );
  const cloudCount = 10;
  const cloudsInstanced = new THREE.InstancedMesh(mergedCloudGeo, cloudMat, cloudCount);
  for (let i = 0; i < cloudCount; i++) {
    const z = -18 + i * 3.8;
    const x = -28 + ((i * 7.5) % 52);
    const y = 9.5 + (i % 3) * 0.9;
    animatedClouds.push({ x, y, z, speed: 0.24 + (i % 3) * 0.08 });
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    cloudsInstanced.setMatrixAt(i, _dummy.matrix);
  }
  cloudsInstanced.instanceMatrix.needsUpdate = true;
  envGroup.add(cloudsInstanced);

  // Pre-allocated state structs for zero-allocation day/night preset transitions
  function createPresetState(p) {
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

  function copyPresetInto(p, out) {
    out.zenith.set(p.zenith);
    out.horizon.set(p.horizon);
    out.ground.set(p.ground);
    out.sunPos.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);
    out.sunColor.set(p.sunColor);
    out.sunIntensity = p.sunIntensity;
    out.hemiSky.set(p.hemiSky);
    out.hemiGround.set(p.hemiGround);
    out.hemiIntensity = p.hemiIntensity;
    out.waterColor.set(p.waterColor);
    out.nightFactor = p.nightFactor;
  }

  let currentKey = 'day';
  let transitionProgress = 1;
  let transitionFrameCount = 0;
  const fromState = createPresetState(defaultPreset);
  const targetState = createPresetState(defaultPreset);
  let nightFactor = 0;

  function applyEmissives() {
    const glowFactor = THREE.MathUtils.smoothstep(nightFactor, 0.28, 0.95);
    for (const item of emissiveTargets) {
      item.material.emissiveIntensity = glowFactor * item.maxIntensity;
    }
  }

  function setTimePreset(key) {
    if (!DAY_PRESETS[key] || key === currentKey) return;
    currentKey = key;
    // Copy current live state into pre-allocated fromState (zero heap allocations)
    fromState.zenith.copy(skyUniforms.uZenith.value);
    fromState.horizon.copy(skyUniforms.uHorizon.value);
    fromState.ground.copy(skyUniforms.uGround.value);
    fromState.sunPos.copy(sunLight.position);
    fromState.sunColor.copy(sunLight.color);
    fromState.sunIntensity = sunLight.intensity;
    fromState.hemiSky.copy(hemiLight.color);
    fromState.hemiGround.copy(hemiLight.groundColor);
    fromState.hemiIntensity = hemiLight.intensity;
    fromState.waterColor.copy(waterMat.color);
    fromState.nightFactor = nightFactor;

    copyPresetInto(DAY_PRESETS[key], targetState);
    transitionProgress = 0;
    transitionFrameCount = 0;
  }

  function registerEmissive(material, maxIntensity = 1.6) {
    if (!material || registeredMatIds.has(material.uuid)) return;
    registeredMatIds.add(material.uuid);
    emissiveTargets.push({ material, maxIntensity });
    const glowFactor = THREE.MathUtils.smoothstep(nightFactor, 0.28, 0.95);
    material.emissiveIntensity = glowFactor * maxIntensity;
  }

  function update(rawDt, simDt, simElapsed) {
    if (simDt > 0) {
      if (foamInstanced) {
        for (let i = 0; i < foamData.length; i++) {
          const f = foamData[i];
          const s = 1.0 + Math.sin(simElapsed * 1.8 + f.phase) * 0.018;
          _dummy.position.set(f.x, -0.165, f.z);
          _dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 6);
          _dummy.scale.set(s, s, 1);
          _dummy.updateMatrix();
          foamInstanced.setMatrixAt(i, _dummy.matrix);
        }
        foamInstanced.instanceMatrix.needsUpdate = true;
      }

      for (const b of animatedBoats) {
        const a = b.phase + simElapsed * b.speed;
        const nx = 1.5 + Math.cos(a) * b.radius;
        const nz = -1.8 + Math.sin(a) * b.radius;
        b.mesh.position.set(nx, -0.1 + Math.sin(simElapsed * 2.1 + b.phase) * 0.025, nz);
        b.mesh.rotation.y = -a;
      }

      for (let i = 0; i < animatedClouds.length; i++) {
        const c = animatedClouds[i];
        c.x += c.speed * simDt;
        if (c.x > 28) c.x = -28;
        _dummy.position.set(c.x, c.y, c.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        cloudsInstanced.setMatrixAt(i, _dummy.matrix);
      }
      cloudsInstanced.instanceMatrix.needsUpdate = true;

      for (const rotor of animatedTurbines) {
        rotor.rotation.z -= simDt * 1.45;
      }
    }

    if (transitionProgress < 1) {
      transitionProgress = Math.min(1, transitionProgress + rawDt * 1.25);
      transitionFrameCount++;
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

      // Throttle shadow map rebuilds during transition: every 4th frame + final completion frame
      if (transitionProgress >= 1 || transitionFrameCount % 4 === 0) {
        renderer.shadowMap.needsUpdate = true;
      }
      applyEmissives();
    }
  }

  function dispose() {
    scene.environment = null;
    envRT.dispose();
    scene.remove(envGroup);
    for (const g of disposableGeos) g.dispose();
    disposableGeos.length = 0;
    for (const m of disposableMats) m.dispose();
    disposableMats.length = 0;
    emissiveTargets.length = 0;
    registeredMatIds.clear();
  }

  return {
    update,
    setTimePreset,
    registerEmissive,
    dispose
  };
}
