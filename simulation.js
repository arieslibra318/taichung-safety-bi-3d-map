import * as THREE from 'three';
import { FLOWS, ISLANDS } from './data.js';
import { createCartoonCharacter, disposeCharacterResources } from './characters.js';

function findShortestPath(adjacency, startId, endId) {
  if (!startId || !endId) return [];
  if (startId === endId) return [startId];
  const queue = [[startId]];
  let head = 0;
  const visited = new Set([startId]);
  while (head < queue.length) {
    const path = queue[head++];
    const last = path[path.length - 1];
    if (last === endId) return path;
    for (const next of adjacency?.get(last) || []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }
  return [startId, endId];
}

const ROLE_HATS = ['medic', 'helmet', 'glasses', 'sprout', 'cap', 'beret'];

function buildPromenadeWalkCurve(pathIds, islandCenters) {
  const validIds = pathIds.filter((id) => islandCenters.has(id));
  if (validIds.length < 2) return null;

  const pts = [];
  for (let i = 0; i < validIds.length - 1; i++) {
    const posA = islandCenters.get(validIds[i]);
    const posB = islandCenters.get(validIds[i + 1]);
    if (!posA || !posB) continue;

    const dir = posB.clone().sub(posA);
    if (dir.lengthSq() < 1e-6) continue;
    dir.normalize();
    const mid = posA.clone().add(posB).multiplyScalar(0.5);

    if (i === 0) {
      const startPt = posA.clone().addScaledVector(dir, 1.18);
      startPt.y = 0.30;
      pts.push(startPt);
    } else {
      const prevA = islandCenters.get(validIds[i - 1]);
      if (prevA) {
        const inDir = posA.clone().sub(prevA).normalize();
        const detourDir = dir.clone().sub(inDir);
        if (detourDir.lengthSq() < 0.08) {
          detourDir.set(-dir.z, 0, dir.x);
        } else {
          detourDir.normalize();
        }
        const detourPt = posA.clone().addScaledVector(detourDir, 1.48);
        detourPt.y = 0.30;
        pts.push(detourPt);
      }
    }

    const entryPt = posA.clone().addScaledVector(dir, 1.62);
    entryPt.y = 0.285;
    const bridgePt = mid.clone();
    bridgePt.y = 0.255;
    const exitPt = posB.clone().addScaledVector(dir, -1.62);
    exitPt.y = 0.285;
    pts.push(entryPt, bridgePt, exitPt);

    if (i === validIds.length - 2) {
      const endPt = posB.clone().addScaledVector(dir, -1.18);
      endPt.y = 0.30;
      pts.push(endPt);
    }
  }
  return pts.length >= 2 ? new THREE.CatmullRomCurve3(pts) : null;
}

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

export function createSimulation(scene, world, onLog) {
  const safeIslands = Array.isArray(ISLANDS) ? ISLANDS : [];
  const safeFlows = Array.isArray(FLOWS) ? FLOWS : [];
  const islandMap = new Map(safeIslands.map((i) => [i.id, i]));
  const flowGroup = new THREE.Group();
  const courierGroup = new THREE.Group();
  scene.add(flowGroup, courierGroup);

  const flowEntries = [];
  const couriers = [];
  const idleCitizens = [];
  let activeFlowEntry = null;

  const _pos = new THREE.Vector3();
  const _tan = new THREE.Vector3();

  safeFlows.forEach((flow, idx) => {
    if (!flow || !world?.islandCenters?.has(flow.from) || !world?.islandCenters?.has(flow.to)) {
      return;
    }

    const pathIds = findShortestPath(world.adjacency, flow.from, flow.to);
    const waypoints = pathIds
      .map((id) => world.islandCenters.get(id))
      .filter(Boolean)
      .map((c) => {
        const pt = c.clone();
        pt.y = 0.30;
        return pt;
      });
    if (waypoints.length < 2) return;

    const arcPoints = [];
    for (let i = 0; i < waypoints.length; i++) {
      const pt = waypoints[i].clone();
      pt.y += i > 0 && i < waypoints.length - 1 ? 1.15 : 0.45;
      arcPoints.push(pt);
    }
    if (arcPoints.length === 2) {
      const mid = arcPoints[0].clone().add(arcPoints[1]).multiplyScalar(0.5);
      mid.y += 1.05 + (idx % 3) * 0.22;
      arcPoints.splice(1, 0, mid);
    }

    const arcCurve = new THREE.CatmullRomCurve3(arcPoints);
    const tubeGeo = new THREE.TubeGeometry(arcCurve, 36, 0.044, 8, false);
    const flowColor = flow.color || '#db6a41';
    const tubeMat = new THREE.MeshStandardMaterial({
      color: flowColor,
      emissive: new THREE.Color(flowColor),
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.80,
      roughness: 0.4
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    flowGroup.add(tubeMesh);

    const walkCurve = buildPromenadeWalkCurve(pathIds, world.islandCenters);
    flowEntries.push({ flow, tubeMesh, tubeGeo, tubeMat, walkCurve, arcCurve });

    if (walkCurve) {
      spawnResponder(flow, walkCurve, idx * 0.13, idx);
    }
  });

  // Place one friendly district safety guardian on each island's front plaza
  safeIslands.forEach((isl, idx) => {
    const center = world?.islandCenters?.get(isl.id);
    if (!center) return;
    const hatType =
      isl.landmarkStyle === 'medical_hub'
        ? 'medic'
        : isl.landmarkStyle === 'fire_command'
        ? 'helmet'
        : isl.landmarkStyle === 'green_park' || isl.landmarkStyle === 'mountain_rescue'
        ? 'sprout'
        : ROLE_HATS[idx % ROLE_HATS.length];

    const char = createCartoonCharacter({
      hatType,
      shirtColor: isl.accentColor || '#db6a41',
      hatColor: '#fcea8b',
      scale: 0.92
    });
    char.group.position.set(center.x - 0.18, 0.30, center.z + 1.02);
    char.group.rotation.y = idx % 2 === 0 ? 0.2 : -0.2;
    courierGroup.add(char.group);
    idleCitizens.push({ char, phase: idx * 0.37 });
  });

  function spawnResponder(flow, walkCurve, initialProgress, idx) {
    const flowColor = flow.color || '#db6a41';
    const char = createCartoonCharacter({
      hatType: ROLE_HATS[idx % ROLE_HATS.length],
      shirtColor: flowColor,
      hatColor: '#fcea8b',
      pantsColor: '#374254',
      cargoColor: flowColor,
      scale: 1.04
    });
    courierGroup.add(char.group);

    couriers.push({
      flow,
      walkCurve,
      char,
      baseScale: 1.04,
      progress: initialProgress % 1,
      phase: initialProgress,
      speed: 0.095 + (idx % 4) * 0.015
    });
  }

  function emitDispatchLog(flow) {
    if (!onLog || !flow) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    onLog({
      time: `${hh}:${mm}:${ss}`,
      flowId: flow.id || '',
      role: flow.role || '',
      resource: flow.resource || '',
      fromName: islandMap.get(flow.from)?.name || flow.from || '',
      toName: islandMap.get(flow.to)?.name || flow.to || ''
    });
  }

  function highlightFlow(flowId) {
    activeFlowEntry = null;
    for (const entry of flowEntries) {
      const isSelected = flowId === null || entry.flow.id === flowId;
      entry.tubeMat.opacity = isSelected ? 0.94 : 0.16;
      const isActive = entry.flow.id === flowId;
      entry.tubeMat.emissiveIntensity = isActive ? 0.85 : 0.24;
      if (isActive) activeFlowEntry = entry;
    }
  }

  function setShowFlows(visible) {
    flowGroup.visible = Boolean(visible);
  }

  function setShowCouriers(visible) {
    courierGroup.visible = Boolean(visible);
  }

  // Safely seed initial dispatch logs without hardcoding unchecked indices
  [0, 2, 10].forEach((i) => {
    if (safeFlows[i]) emitDispatchLog(safeFlows[i]);
  });

  function update(dt, elapsed) {
    if (dt === 0) return;

    const couriersVisible = courierGroup.visible;

    for (const c of couriers) {
      c.progress += dt * c.speed;
      if (c.progress >= 1) {
        c.progress -= 1;
        emitDispatchLog(c.flow);
      }

      // Skip curve sampling, matrix transforms, and skeletal animation when hidden
      if (!couriersVisible) continue;

      samplePointAndTangentAt(c.walkCurve, c.progress, _pos, _tan);

      c.char.group.position.copy(_pos);
      c.char.group.rotation.y = Math.atan2(_tan.x, _tan.z);

      const fade =
        c.progress < 0.06
          ? c.progress / 0.06
          : c.progress > 0.94
          ? (1 - c.progress) / 0.06
          : 1;
      c.char.group.scale.setScalar(Math.max(0.01, fade) * c.baseScale);
      c.char.animate(elapsed, c.phase, true);
    }

    if (couriersVisible) {
      for (const citizen of idleCitizens) {
        citizen.char.animate(elapsed, citizen.phase, false);
      }
    }

    if (activeFlowEntry && flowGroup.visible) {
      activeFlowEntry.tubeMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 4) * 0.22;
    }
  }

  function dispose() {
    scene.remove(flowGroup, courierGroup);
    for (const entry of flowEntries) {
      entry.tubeGeo.dispose();
      entry.tubeMat.dispose();
    }
    flowEntries.length = 0;
    couriers.length = 0;
    idleCitizens.length = 0;
    activeFlowEntry = null;
    disposeCharacterResources();
  }

  return {
    setShowFlows,
    setShowCouriers,
    highlightFlow,
    update,
    dispose
  };
}
