import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { CITY_SUMMARY, FLOWS, ISLANDS } from './data.js';
import { createEnvironment } from './environment.js';
import { axialToWorld, BI_METRICS, createWorld } from './world.js';
import { createSimulation } from './simulation.js';

const stageEl = document.getElementById('stage');
const canvasEl = document.getElementById('webgl-canvas');
const labelsEl = document.getElementById('labels');
const loadingOverlayEl = document.getElementById('loading-overlay');

const renderer = new THREE.WebGLRenderer({
  canvas: canvasEl,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.inset = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
labelsEl.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 340);

// Center camera neatly on the 29-district Taichung archipelago
const OVERVIEW_DIR = new THREE.Vector3(-0.04, 0.65, 0.76).normalize();
const OVERVIEW_TARGET = new THREE.Vector3(1.6, 0.2, -1.7);
function getOverviewPos() {
  const dist = Math.min(72, Math.max(38, 46.5 / Math.max(0.55, camera.aspect)));
  return OVERVIEW_TARGET.clone().addScaledVector(OVERVIEW_DIR, dist);
}
const AERIAL_CAM = {
  pos: new THREE.Vector3(1.6, 46.0, 2.2),
  target: new THREE.Vector3(1.6, 0.1, -1.7)
};

const controls = new OrbitControls(camera, canvasEl);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.46;
controls.minDistance = 4.5;
controls.maxDistance = 90;
controls.target.copy(OVERVIEW_TARGET);

function resize() {
  const rect = stageEl.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  labelRenderer.setSize(w, h);
}
window.addEventListener('resize', resize);
resize();
camera.position.copy(getOverviewPos());

// Render City-Wide KPI Summary Ribbon in right sidebar
const cityKpiStrip = document.getElementById('city-kpi-strip');
const t = CITY_SUMMARY.totals;
cityKpiStrip.innerHTML = `
  <div class="city-kpi-box"><strong>${t.aed.toLocaleString()}</strong><span>AED 急救據點 / ${t.hospitals} 醫院</span></div>
  <div class="city-kpi-box"><strong>${(t.shelter_capacity / 10000).toFixed(0)} 萬人</strong><span>${t.shelters.toLocaleString()} 處避難・${t.disaster_parks} 防災公園</span></div>
  <div class="city-kpi-box"><strong>${t.hydrants.toLocaleString()}</strong><span>消防栓水源點位</span></div>
  <div class="city-kpi-box"><strong>${CITY_SUMMARY.avgPm25} μg/m³</strong><span>均 PM2.5・${t.accidents.toLocaleString()} 事故</span></div>
`;

// Floating CSS2D District BI Pills
const labelObjects = new Map();
let activeMetric = 'safetyScore';

function formatLabelBadge(isl, metricKey) {
  const cfg = BI_METRICS[metricKey] || BI_METRICS.safetyScore;
  return cfg.format(cfg.getVal(isl.metrics));
}

ISLANDS.forEach((island) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'island-label';
  btn.innerHTML = `<span class="island-label-num">${island.num}</span><span>${island.name}</span><span class="island-label-metric">${formatLabelBadge(island, activeMetric)}</span>`;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    selectIsland(island.id);
  });

  const labelObj = new CSS2DObject(btn);
  const center = axialToWorld(island.q, island.r);
  labelObj.position.set(center.x, 2.05, center.z);
  scene.add(labelObj);
  labelObjects.set(island.id, { btn, obj: labelObj, island });
});

function refreshLabelMetrics() {
  for (const entry of labelObjects.values()) {
    const badge = entry.btn.querySelector('.island-label-metric');
    if (badge) {
      badge.textContent = formatLabelBadge(entry.island, activeMetric);
    }
  }
}

const env = createEnvironment(scene, renderer);
const world = createWorld(scene, env, renderer, {
  onLoaded(islandHeights) {
    for (const [id, maxY] of islandHeights.entries()) {
      const lbl = labelObjects.get(id);
      if (lbl) {
        lbl.obj.position.y = Math.max(1.72, maxY + 0.34);
      }
    }
    loadingOverlayEl.classList.add('hidden');
  }
});

const logListEl = document.getElementById('log-list');
const logBuffer = [];
let showLabels = true;
let showLog = false;

const sim = createSimulation(scene, world, appendCityLog);
renderer.shadowMap.needsUpdate = true;

let camGoalPos = null;
let camGoalTarget = null;

function flyCameraTo(pos, target) {
  camGoalPos = pos.clone();
  camGoalTarget = target.clone();
}

let activeTab = 'islands';
let activeCategory = 'all';
let selectedIslandId = null;
let selectedFlowId = null;
let isPaused = false;
let isAerial = false;

const searchInput = document.getElementById('search-input');
const sidebarListEl = document.getElementById('sidebar-list');
const countIslandsEl = document.getElementById('count-islands');
const countFlowsEl = document.getElementById('count-flows');
const detailCardEl = document.getElementById('detail-card');
const detailKpiGridEl = document.getElementById('detail-kpi-grid');
const detailTransitEl = document.getElementById('detail-transit');
const cityLogEl = document.getElementById('city-log');
const btnAerial = document.getElementById('btn-aerial');
const btnLog = document.getElementById('btn-log');
const btnLabels = document.getElementById('btn-labels');
const btnCouriers = document.getElementById('btn-couriers');
const btnFlows = document.getElementById('btn-flows');
const btnPause = document.getElementById('btn-pause');

controls.addEventListener('start', () => {
  camGoalPos = null;
  camGoalTarget = null;
  if (isAerial) {
    isAerial = false;
    btnAerial.classList.remove('active');
  }
});

const islandMap = new Map(ISLANDS.map((i) => [i.id, i]));
const flowMap = new Map(FLOWS.map((f) => [f.id, f]));

function renderLogList() {
  if (!showLog) return;
  logListEl.innerHTML = logBuffer
    .map(
      (entry) => `
      <li class="log-entry">
        <span class="log-time">${entry.time}</span>
        <span class="log-badge">${entry.flowId}</span>
        <span>${entry.role} 執行「${entry.resource}」：${entry.fromName} → ${entry.toName}</span>
      </li>
    `
    )
    .join('');
}

function appendCityLog(entry) {
  logBuffer.unshift(entry);
  if (logBuffer.length > 25) logBuffer.length = 25;
  if (showLog) renderLogList();
}

function setActiveTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === activeTab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
}

function renderSidebar() {
  const q = searchInput.value.trim().toLowerCase();
  const metricCfg = BI_METRICS[activeMetric] || BI_METRICS.safetyScore;

  const filteredIslands = ISLANDS.filter((isl) => {
    if (activeCategory !== 'all' && isl.category !== activeCategory) return false;
    if (!q) return true;
    return (
      isl.name.toLowerCase().includes(q) ||
      isl.subtitle.toLowerCase().includes(q) ||
      isl.district.toLowerCase().includes(q) ||
      isl.summary.toLowerCase().includes(q) ||
      isl.items.some(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.tag.toLowerCase().includes(q) ||
          it.desc.toLowerCase().includes(q)
      )
    );
  }).sort((a, b) => metricCfg.getVal(b.metrics) - metricCfg.getVal(a.metrics));

  const filteredFlows = FLOWS.filter((f) => {
    if (!q) return true;
    const fromName = islandMap.get(f.from)?.name || '';
    const toName = islandMap.get(f.to)?.name || '';
    return (
      f.id.toLowerCase().includes(q) ||
      f.title.toLowerCase().includes(q) ||
      f.role.toLowerCase().includes(q) ||
      f.resource.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q) ||
      fromName.toLowerCase().includes(q) ||
      toName.toLowerCase().includes(q)
    );
  });

  countIslandsEl.textContent = String(filteredIslands.length);
  countFlowsEl.textContent = String(filteredFlows.length);
  sidebarListEl.innerHTML = '';

  if (activeTab === 'islands') {
    if (filteredIslands.length === 0) {
      sidebarListEl.innerHTML = '<div class="empty-state">找不到符合的行政區或安全指標</div>';
      return;
    }

    filteredIslands.forEach((isl, rankIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `list-row${selectedIslandId === isl.id ? ' active' : ''}`;
      const badgeVal = metricCfg.format(metricCfg.getVal(isl.metrics));
      btn.innerHTML = `
        <div class="row-main">
          <span class="row-num">#${String(rankIdx + 1).padStart(2, '0')}</span>
          <div>
            <div class="row-title">${isl.name}</div>
            <div class="row-sub">${isl.category}・${isl.metrics.grade}級 (${isl.metrics.safetyScore})</div>
          </div>
        </div>
        <span class="row-meta">${badgeVal}</span>
      `;
      btn.addEventListener('click', () => selectIsland(isl.id));
      sidebarListEl.appendChild(btn);
    });
  } else {
    if (filteredFlows.length === 0) {
      sidebarListEl.innerHTML = '<div class="empty-state">找不到符合的跨區聯防動線</div>';
      return;
    }

    filteredFlows.forEach((f) => {
      const fromName = islandMap.get(f.from)?.name || f.from;
      const toName = islandMap.get(f.to)?.name || f.to;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `list-row${selectedFlowId === f.id ? ' active' : ''}`;
      btn.innerHTML = `
        <div class="row-main">
          <span class="row-num">${f.id}</span>
          <div>
            <div class="row-title">${f.title}</div>
            <div class="row-sub">${fromName} → ${toName}</div>
          </div>
        </div>
        <span class="row-meta">${f.resource}</span>
      `;
      btn.addEventListener('click', () => selectFlow(f.id));
      sidebarListEl.appendChild(btn);
    });
  }
}

function updateLabelHighlight() {
  for (const [id, entry] of labelObjects.entries()) {
    entry.btn.classList.toggle('active', id === selectedIslandId);
  }
  world.setHighlightedIsland(selectedIslandId);
}

function openDetailDrawer() {
  detailCardEl.classList.remove('hidden');
  detailCardEl.inert = false;
}

function closeDetailDrawer() {
  selectedIslandId = null;
  selectedFlowId = null;
  sim.highlightFlow(null);
  detailCardEl.classList.add('hidden');
  detailCardEl.inert = true;
  updateLabelHighlight();
  renderSidebar();
}

function selectIsland(id) {
  const isl = islandMap.get(id);
  if (!isl) return;
  selectedIslandId = id;
  selectedFlowId = null;
  isAerial = false;
  btnAerial.classList.remove('active');
  sim.highlightFlow(null);
  setActiveTab('islands');

  const center = axialToWorld(isl.q, isl.r);
  flyCameraTo(
    new THREE.Vector3(center.x + 3.6, 4.6, center.z + 5.0),
    new THREE.Vector3(center.x, 0.4, center.z)
  );

  const m = isl.metrics;
  document.getElementById('detail-eyebrow').textContent = `DISTRICT ${isl.num} · ${isl.category}`;
  document.getElementById('detail-title').textContent = isl.name;
  document.getElementById('detail-subtitle').textContent = isl.subtitle;
  document.getElementById('detail-summary').textContent = isl.summary;
  detailTransitEl.textContent = isl.transit;
  detailTransitEl.style.display = 'block';

  detailKpiGridEl.style.display = 'grid';
  detailKpiGridEl.innerHTML = `
    <div class="kpi-cell"><div class="kpi-val">${m.aedCount}</div><div class="kpi-label">AED 設置</div></div>
    <div class="kpi-cell"><div class="kpi-val">${m.hospitalCount} 家</div><div class="kpi-label">急救責任醫院</div></div>
    <div class="kpi-cell"><div class="kpi-val">${m.shelterCapacity >= 10000 ? (m.shelterCapacity / 10000).toFixed(1) + '萬' : m.shelterCapacity}</div><div class="kpi-label">避難容納人</div></div>
    <div class="kpi-cell"><div class="kpi-val">${m.hydrantCount.toLocaleString()}</div><div class="kpi-label">消防栓水源</div></div>
    <div class="kpi-cell"><div class="kpi-val">${m.avgPm25 ?? '—'}</div><div class="kpi-label">即時 PM2.5</div></div>
    <div class="kpi-cell"><div class="kpi-val">${m.accidentCount.toLocaleString()}</div><div class="kpi-label">9月交通事故</div></div>
  `;

  document.getElementById('detail-items-label').textContent = '跨局處實測安全指標';
  document.getElementById('detail-links-label').textContent = '串聯急救與防災聯防動線';

  const itemsEl = document.getElementById('detail-items');
  itemsEl.innerHTML = isl.items
    .map(
      (it) => `
      <li class="detail-item">
        <div class="detail-item-head">
          <span>${it.title}</span>
          <span class="detail-item-tag">${it.tag}</span>
        </div>
        <div class="detail-item-desc">${it.desc}</div>
      </li>
    `
    )
    .join('');

  const relatedFlows = FLOWS.filter((f) => f.from === id || f.to === id);
  const chipsEl = document.getElementById('detail-chips');
  chipsEl.innerHTML = '';
  if (relatedFlows.length === 0) {
    chipsEl.innerHTML = '<span class="detail-item-desc">由相鄰行政區橋樑提供即時聯防支援</span>';
  } else {
    relatedFlows.forEach((f) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'flow-chip';
      chip.innerHTML = `<span class="chip-dot" style="background:${f.color}"></span><span>${f.id} ${f.title}</span>`;
      chip.addEventListener('click', () => selectFlow(f.id));
      chipsEl.appendChild(chip);
    });
  }

  openDetailDrawer();
  updateLabelHighlight();
  renderSidebar();
}

function selectFlow(flowId) {
  const flow = flowMap.get(flowId);
  if (!flow) return;
  selectedFlowId = flowId;
  selectedIslandId = null;
  isAerial = false;
  btnAerial.classList.remove('active');
  sim.highlightFlow(flowId);
  setActiveTab('flows');

  const fromIsl = islandMap.get(flow.from);
  const toIsl = islandMap.get(flow.to);
  const pA = axialToWorld(fromIsl.q, fromIsl.r);
  const pB = axialToWorld(toIsl.q, toIsl.r);
  const mid = pA.clone().add(pB).multiplyScalar(0.5);

  flyCameraTo(
    new THREE.Vector3(mid.x + 5.2, 7.6, mid.z + 7.2),
    new THREE.Vector3(mid.x, 0.4, mid.z)
  );

  document.getElementById('detail-eyebrow').textContent = `SAFETY CORRIDOR · ${flow.id}`;
  document.getElementById('detail-title').textContent = flow.title;
  document.getElementById('detail-subtitle').textContent = `${fromIsl.name} → ${toIsl.name}`;
  document.getElementById('detail-summary').textContent = flow.description;
  detailKpiGridEl.style.display = 'none';
  detailTransitEl.style.display = 'none';
  document.getElementById('detail-items-label').textContent = '動線執勤角色與支援資源';

  document.getElementById('detail-items').innerHTML = `
    <li class="detail-item">
      <div class="detail-item-head">
        <span>執勤單位：${flow.role}</span>
        <span class="detail-item-tag">${flow.resource}</span>
      </div>
      <div class="detail-item-desc">沿跨區橋樑最短路徑由「${fromIsl.name}」聯動支援「${toIsl.name}」。</div>
    </li>
  `;

  document.getElementById('detail-links-label').textContent = '查看兩端行政區 BI';
  const chipsEl = document.getElementById('detail-chips');
  chipsEl.innerHTML = '';
  [fromIsl, toIsl].forEach((isl) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'flow-chip';
    chip.innerHTML = `<span class="chip-dot" style="background:${isl.accentColor}"></span><span>${isl.num} ${isl.name}</span>`;
    chip.addEventListener('click', () => selectIsland(isl.id));
    chipsEl.appendChild(chip);
  });

  openDetailDrawer();
  updateLabelHighlight();
  renderSidebar();
}

function resetOverview() {
  isAerial = false;
  btnAerial.classList.remove('active');
  closeDetailDrawer();
  flyCameraTo(getOverviewPos(), OVERVIEW_TARGET);
}

// Time-of-day buttons
document.querySelectorAll('[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-time]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.body.dataset.theme = btn.dataset.time;
    env.setTimePreset(btn.dataset.time);
  });
});

// BI Metric Layer buttons
document.querySelectorAll('[data-metric]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeMetric = btn.dataset.metric;
    document.querySelectorAll('[data-metric]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    world.setMetricLayer(activeMetric);
    refreshLabelMetrics();
    renderSidebar();
  });
});

btnLabels.addEventListener('click', () => {
  showLabels = btnLabels.classList.toggle('active');
  labelsEl.style.display = showLabels ? 'block' : 'none';
});

btnCouriers.addEventListener('click', () => {
  const on = btnCouriers.classList.toggle('active');
  sim.setShowCouriers(on);
});

btnFlows.addEventListener('click', () => {
  const on = btnFlows.classList.toggle('active');
  sim.setShowFlows(on);
});

btnPause.addEventListener('click', () => {
  isPaused = btnPause.classList.toggle('active');
  btnPause.innerHTML = isPaused
    ? '<span class="icon">▶</span><span>繼續</span>'
    : '<span class="icon">⏸</span><span>暫停</span>';
});

btnAerial.addEventListener('click', () => {
  isAerial = btnAerial.classList.toggle('active');
  if (isAerial) {
    flyCameraTo(AERIAL_CAM.pos, AERIAL_CAM.target);
  } else {
    flyCameraTo(getOverviewPos(), OVERVIEW_TARGET);
  }
});

function setLogVisibility(visible) {
  showLog = visible;
  btnLog.classList.toggle('active', visible);
  cityLogEl.classList.toggle('hidden', !visible);
  cityLogEl.inert = !visible;
  if (visible) renderLogList();
}

btnLog.addEventListener('click', () => setLogVisibility(!showLog));
document.getElementById('btn-close-log').addEventListener('click', () => setLogVisibility(false));
document.getElementById('btn-close-detail').addEventListener('click', closeDetailDrawer);
document.getElementById('btn-overview').addEventListener('click', resetOverview);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (document.activeElement === searchInput) {
      searchInput.blur();
      return;
    }
    resetOverview();
  }
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveTab(btn.dataset.tab);
    renderSidebar();
  });
});

document.querySelectorAll('.cat-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeCategory = btn.dataset.cat;
    document.querySelectorAll('.cat-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === activeCategory);
    });
    setActiveTab('islands');
    renderSidebar();
  });
});

searchInput.addEventListener('input', renderSidebar);

// 3D Raycasting click-to-focus
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function raycastIsland(clientX, clientY) {
  const rect = canvasEl.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(world.islandMeshes, false);
  return hits.length > 0 ? hits[0].object.userData.islandId : null;
}

canvasEl.addEventListener('pointerdown', (e) => {
  if (e.button === 0) {
    downPos = { x: e.clientX, y: e.clientY };
  }
});

canvasEl.addEventListener('pointermove', (e) => {
  if (e.buttons !== 0) return;
  const hitId = raycastIsland(e.clientX, e.clientY);
  canvasEl.style.cursor = hitId ? 'pointer' : 'grab';
});

canvasEl.addEventListener('pointerup', (e) => {
  if (e.button !== 0) return;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  if (dist > 6) return;

  const hitId = raycastIsland(e.clientX, e.clientY);
  if (hitId) {
    selectIsland(hitId);
  } else if (selectedIslandId || selectedFlowId) {
    closeDetailDrawer();
  }
});

renderSidebar();

const clock = new THREE.Clock();
let simElapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), 0.05);
  const simDt = isPaused ? 0 : rawDt;
  simElapsed += simDt;

  env.update(rawDt, simDt, simElapsed);
  world.update(simDt, simElapsed);
  sim.update(simDt, simElapsed);

  if (camGoalPos && camGoalTarget) {
    const lerpAlpha = 1 - Math.exp(-rawDt * 5.2);
    camera.position.lerp(camGoalPos, lerpAlpha);
    controls.target.lerp(camGoalTarget, lerpAlpha);
    if (
      camera.position.distanceTo(camGoalPos) < 0.03 &&
      controls.target.distanceTo(camGoalTarget) < 0.03
    ) {
      camGoalPos = null;
      camGoalTarget = null;
    }
  }

  controls.update();
  renderer.render(scene, camera);
  if (showLabels) {
    labelRenderer.render(scene, camera);
  }
}

animate();
