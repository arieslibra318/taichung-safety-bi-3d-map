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
const srAnnouncerEl = document.getElementById('sr-announcer');

const SAFE_ISLANDS = Array.isArray(ISLANDS) ? ISLANDS : [];
const SAFE_FLOWS = Array.isArray(FLOWS) ? FLOWS : [];
const SAFE_SUMMARY = CITY_SUMMARY && typeof CITY_SUMMARY === 'object' ? CITY_SUMMARY : {};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtNum(val, fallback = '0') {
  const n = Number(val);
  return Number.isFinite(n) ? n.toLocaleString() : fallback;
}

function announce(msg) {
  if (!srAnnouncerEl || !msg) return;
  srAnnouncerEl.textContent = '';
  requestAnimationFrame(() => {
    srAnnouncerEl.textContent = msg;
  });
}

function getMaxDpr() {
  return window.innerWidth <= 900 ? 1.25 : 1.75;
}

const renderer = new THREE.WebGLRenderer({
  canvas: canvasEl,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getMaxDpr()));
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

let cachedCanvasRect = canvasEl.getBoundingClientRect();
let lastStageW = 0;
let lastStageH = 0;
let resizeRafId = 0;
let labelRenderDirty = true;

function performResize() {
  resizeRafId = 0;
  const rect = stageEl.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  cachedCanvasRect = canvasEl.getBoundingClientRect();

  const nextDpr = Math.min(window.devicePixelRatio || 1, getMaxDpr());
  if (renderer.getPixelRatio() !== nextDpr) {
    renderer.setPixelRatio(nextDpr);
  }

  if (w === lastStageW && h === lastStageH) return;
  lastStageW = w;
  lastStageH = h;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  labelRenderer.setSize(w, h);
  cachedCanvasRect = canvasEl.getBoundingClientRect();
  labelRenderDirty = true;
}

function scheduleResize() {
  if (resizeRafId) return;
  resizeRafId = requestAnimationFrame(performResize);
}

window.addEventListener('resize', scheduleResize, { passive: true });
if (typeof ResizeObserver !== 'undefined') {
  const stageResizeObserver = new ResizeObserver(scheduleResize);
  stageResizeObserver.observe(stageEl);
}
performResize();
camera.position.copy(getOverviewPos());

// Render City-Wide KPI Summary Ribbon in right sidebar
const cityKpiStrip = document.getElementById('city-kpi-strip');
const totals = SAFE_SUMMARY?.totals ?? {};
const shelterCapMan = Number.isFinite(Number(totals.shelter_capacity))
  ? (Number(totals.shelter_capacity) / 10000).toFixed(0)
  : '0';
const avgPm25Text = Number.isFinite(Number(SAFE_SUMMARY?.avgPm25))
  ? String(SAFE_SUMMARY.avgPm25)
  : '—';

if (cityKpiStrip) {
  cityKpiStrip.innerHTML = `
    <div class="city-kpi-box"><strong>${escapeHtml(fmtNum(totals.aed))}</strong><span>AED 急救據點 / ${escapeHtml(fmtNum(totals.hospitals))} 醫院</span></div>
    <div class="city-kpi-box"><strong>${escapeHtml(shelterCapMan)} 萬人</strong><span>${escapeHtml(fmtNum(totals.shelters))} 處避難・${escapeHtml(fmtNum(totals.disaster_parks))} 防災公園</span></div>
    <div class="city-kpi-box"><strong>${escapeHtml(fmtNum(totals.hydrants))}</strong><span>消防栓水源點位</span></div>
    <div class="city-kpi-box"><strong>${escapeHtml(avgPm25Text)} μg/m³</strong><span>均 PM2.5・${escapeHtml(fmtNum(totals.accidents))} 事故</span></div>
  `;
}

// Floating CSS2D District BI Pills grouped under labelGroup
const labelGroup = new THREE.Group();
scene.add(labelGroup);

const labelObjects = new Map();
let activeMetric = 'safetyScore';

function formatLabelBadge(isl, metricKey) {
  const cfg = BI_METRICS?.[metricKey] || BI_METRICS?.safetyScore;
  if (!cfg) return '—';
  try {
    const val = cfg.getVal(isl?.metrics ?? {});
    return cfg.format(val);
  } catch {
    return '—';
  }
}

SAFE_ISLANDS.forEach((island) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'island-label';
  btn.tabIndex = -1;
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', `${island?.name ?? ''} 詳情`);

  const numSpan = document.createElement('span');
  numSpan.className = 'island-label-num';
  numSpan.textContent = island?.num ?? '';

  const nameSpan = document.createElement('span');
  nameSpan.textContent = island?.name ?? '';

  const badgeEl = document.createElement('span');
  badgeEl.className = 'island-label-metric';
  badgeEl.textContent = formatLabelBadge(island, activeMetric);

  btn.append(numSpan, nameSpan, badgeEl);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    selectIsland(island.id, btn);
  });

  const labelObj = new CSS2DObject(btn);
  const center = axialToWorld(island.q, island.r);
  labelObj.position.set(center.x, 2.05, center.z);
  labelGroup.add(labelObj);
  labelObjects.set(island.id, { btn, badgeEl, obj: labelObj, island });
});

function refreshLabelMetrics() {
  for (const entry of labelObjects.values()) {
    entry.badgeEl.textContent = formatLabelBadge(entry.island, activeMetric);
  }
  labelRenderDirty = true;
}

const env = createEnvironment(scene, renderer);
const world = createWorld(scene, env, renderer, {
  onLoaded(islandHeights) {
    if (islandHeights && typeof islandHeights.entries === 'function') {
      for (const [id, maxY] of islandHeights.entries()) {
        const lbl = labelObjects.get(id);
        if (lbl && Number.isFinite(maxY)) {
          lbl.obj.position.y = Math.max(1.72, maxY + 0.34);
        }
      }
    }
    labelRenderDirty = true;
    loadingOverlayEl?.classList.add('hidden');
  }
});

const MAX_LOG_ENTRIES = 25;
const logListEl = document.getElementById('log-list');
const logBuffer = [];
let showLabels = true;
let showLog = false;

const sim = createSimulation(scene, world, appendCityLog);
renderer.shadowMap.needsUpdate = true;

// Reduced Motion support
const reducedMotionQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false, addEventListener: null };

let camGoalPos = null;
let camGoalTarget = null;

function flyCameraTo(pos, target) {
  if (reducedMotionQuery.matches) {
    camGoalPos = null;
    camGoalTarget = null;
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
    labelRenderDirty = true;
    return;
  }
  camGoalPos = pos.clone();
  camGoalTarget = target.clone();
}

let activeTab = 'islands';
let activeCategory = 'all';
let selectedIslandId = null;
let selectedFlowId = null;
let isPaused = Boolean(reducedMotionQuery.matches);
let isAerial = false;
let lastDetailTriggerEl = null;
let lastLogTriggerEl = null;

const searchInput = document.getElementById('search-input');
const sidebarListEl = document.getElementById('sidebar-list');
const sidebarDescEl = document.getElementById('sidebar-desc');
const countIslandsEl = document.getElementById('count-islands');
const countFlowsEl = document.getElementById('count-flows');
const detailCardEl = document.getElementById('detail-card');
const detailTitleEl = document.getElementById('detail-title');
const detailKpiGridEl = document.getElementById('detail-kpi-grid');
const detailTransitEl = document.getElementById('detail-transit');
const cityLogEl = document.getElementById('city-log');
const logTitleEl = document.getElementById('log-title');
const btnAerial = document.getElementById('btn-aerial');
const btnLog = document.getElementById('btn-log');
const btnLabels = document.getElementById('btn-labels');
const btnCouriers = document.getElementById('btn-couriers');
const btnFlows = document.getElementById('btn-flows');
const btnPause = document.getElementById('btn-pause');
const btnSheetToggle = document.getElementById('btn-sheet-toggle');
const sheetToggleLabelEl = document.getElementById('sheet-toggle-label');

function syncPauseButtonUI() {
  if (!btnPause) return;
  btnPause.classList.toggle('active', isPaused);
  btnPause.setAttribute('aria-pressed', String(isPaused));
  btnPause.innerHTML = isPaused
    ? '<span class="icon" aria-hidden="true">▶</span><span>繼續</span>'
    : '<span class="icon" aria-hidden="true">⏸</span><span>暫停</span>';
  btnPause.title = isPaused ? '繼續模擬' : '暫停模擬';
}

syncPauseButtonUI();

function setMobileSheetState(expanded) {
  const state = expanded ? 'expanded' : 'collapsed';
  document.body.dataset.sheet = state;
  if (btnSheetToggle) {
    btnSheetToggle.setAttribute('aria-expanded', String(expanded));
  }
  if (sheetToggleLabelEl) {
    sheetToggleLabelEl.textContent = expanded ? '收合清單' : '展開清單';
  }
}

btnSheetToggle?.addEventListener('click', () => {
  const isExpanded = document.body.dataset.sheet === 'expanded';
  setMobileSheetState(!isExpanded);
});

controls.addEventListener('start', () => {
  camGoalPos = null;
  camGoalTarget = null;
  if (isAerial) {
    isAerial = false;
    btnAerial?.classList.remove('active');
    btnAerial?.setAttribute('aria-pressed', 'false');
  }
});

const islandMap = new Map(SAFE_ISLANDS.map((i) => [i.id, i]));
const flowMap = new Map(SAFE_FLOWS.map((f) => [f.id, f]));

// Incremental O(1) DOM node recycling for SAFETY LOG
function populateLogLi(li, entry) {
  li.className = 'log-entry';
  let timeSpan = li.children[0];
  let badgeSpan = li.children[1];
  let textSpan = li.children[2];
  if (!timeSpan || !badgeSpan || !textSpan) {
    li.textContent = '';
    timeSpan = document.createElement('span');
    timeSpan.className = 'log-time';
    badgeSpan = document.createElement('span');
    badgeSpan.className = 'log-badge';
    textSpan = document.createElement('span');
    li.append(timeSpan, badgeSpan, textSpan);
  }
  timeSpan.textContent = entry?.time ?? '';
  badgeSpan.textContent = entry?.flowId ?? '';
  textSpan.textContent = `${entry?.role ?? ''} 執行「${entry?.resource ?? ''}」：${entry?.fromName ?? ''} → ${entry?.toName ?? ''}`;
}

function renderLogListFull() {
  if (!showLog || !logListEl) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < logBuffer.length; i++) {
    const li = document.createElement('li');
    populateLogLi(li, logBuffer[i]);
    frag.appendChild(li);
  }
  logListEl.replaceChildren(frag);
}

function prependLogDom(entry) {
  if (!logListEl) return;
  const li =
    logListEl.children.length >= MAX_LOG_ENTRIES
      ? logListEl.lastElementChild
      : document.createElement('li');
  populateLogLi(li, entry);
  logListEl.prepend(li);
}

function appendCityLog(entry) {
  if (!entry) return;
  logBuffer.unshift(entry);
  if (logBuffer.length > MAX_LOG_ENTRIES) logBuffer.length = MAX_LOG_ENTRIES;
  if (showLog) prependLogDom(entry);
}

function setActiveTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === activeTab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
    b.tabIndex = active ? 0 : -1;
  });
  if (sidebarListEl) {
    sidebarListEl.setAttribute('aria-labelledby', activeTab === 'islands' ? 'tab-islands' : 'tab-flows');
  }
}

function updateSidebarSelection() {
  if (!sidebarListEl) return;
  sidebarListEl.querySelectorAll('.list-row').forEach((row) => {
    const isSelected =
      (row.dataset.islandId && row.dataset.islandId === selectedIslandId) ||
      (row.dataset.flowId && row.dataset.flowId === selectedFlowId);
    row.classList.toggle('active', Boolean(isSelected));
    row.setAttribute('aria-pressed', String(Boolean(isSelected)));
  });
}

function renderSidebar(shouldAnnounce = false) {
  if (!sidebarListEl) return;
  const q = (searchInput?.value ?? '').trim().toLowerCase();
  const metricCfg = BI_METRICS?.[activeMetric] || BI_METRICS?.safetyScore;

  const filteredIslands = SAFE_ISLANDS.filter((isl) => {
    if (activeCategory !== 'all' && isl?.category !== activeCategory) return false;
    if (!q) return true;
    return (
      String(isl?.name ?? '').toLowerCase().includes(q) ||
      String(isl?.subtitle ?? '').toLowerCase().includes(q) ||
      String(isl?.district ?? '').toLowerCase().includes(q) ||
      String(isl?.summary ?? '').toLowerCase().includes(q) ||
      (Array.isArray(isl?.items) &&
        isl.items.some(
          (it) =>
            String(it?.title ?? '').toLowerCase().includes(q) ||
            String(it?.tag ?? '').toLowerCase().includes(q) ||
            String(it?.desc ?? '').toLowerCase().includes(q)
        ))
    );
  }).sort((a, b) => {
    const va = Number(metricCfg?.getVal(a?.metrics ?? {}));
    const vb = Number(metricCfg?.getVal(b?.metrics ?? {}));
    return (Number.isFinite(vb) ? vb : -Infinity) - (Number.isFinite(va) ? va : -Infinity);
  });

  const filteredFlows = SAFE_FLOWS.filter((f) => {
    if (!q) return true;
    const fromName = islandMap.get(f?.from)?.name || '';
    const toName = islandMap.get(f?.to)?.name || '';
    return (
      String(f?.id ?? '').toLowerCase().includes(q) ||
      String(f?.title ?? '').toLowerCase().includes(q) ||
      String(f?.role ?? '').toLowerCase().includes(q) ||
      String(f?.resource ?? '').toLowerCase().includes(q) ||
      String(f?.description ?? '').toLowerCase().includes(q) ||
      fromName.toLowerCase().includes(q) ||
      toName.toLowerCase().includes(q)
    );
  });

  if (countIslandsEl) countIslandsEl.textContent = String(filteredIslands.length);
  if (countFlowsEl) countFlowsEl.textContent = String(filteredFlows.length);

  const frag = document.createDocumentFragment();

  if (activeTab === 'islands') {
    if (filteredIslands.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '找不到符合的行政區或安全指標';
      frag.appendChild(empty);
    } else {
      filteredIslands.forEach((isl, rankIdx) => {
        const isSelected = selectedIslandId === isl.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `list-row${isSelected ? ' active' : ''}`;
        btn.dataset.islandId = isl.id;
        btn.setAttribute('aria-pressed', String(isSelected));
        const badgeVal = formatLabelBadge(isl, activeMetric);
        const grade = isl?.metrics?.grade ?? '—';
        const score = isl?.metrics?.safetyScore ?? '—';
        btn.innerHTML = `
          <div class="row-main">
            <span class="row-num">#${String(rankIdx + 1).padStart(2, '0')}</span>
            <div>
              <div class="row-title">${escapeHtml(isl?.name)}</div>
              <div class="row-sub">${escapeHtml(isl?.category)}・${escapeHtml(grade)}級 (${escapeHtml(score)})</div>
            </div>
          </div>
          <span class="row-meta">${escapeHtml(badgeVal)}</span>
        `;
        frag.appendChild(btn);
      });
    }
    if (shouldAnnounce) {
      announce(`行政區列表已更新，共 ${filteredIslands.length} 筆結果`);
    }
  } else {
    if (filteredFlows.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '找不到符合的跨區聯防動線';
      frag.appendChild(empty);
    } else {
      filteredFlows.forEach((f) => {
        const isSelected = selectedFlowId === f.id;
        const fromName = islandMap.get(f?.from)?.name || f?.from || '—';
        const toName = islandMap.get(f?.to)?.name || f?.to || '—';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `list-row${isSelected ? ' active' : ''}`;
        btn.dataset.flowId = f.id;
        btn.setAttribute('aria-pressed', String(isSelected));
        btn.innerHTML = `
          <div class="row-main">
            <span class="row-num">${escapeHtml(f?.id)}</span>
            <div>
              <div class="row-title">${escapeHtml(f?.title)}</div>
              <div class="row-sub">${escapeHtml(fromName)} → ${escapeHtml(toName)}</div>
            </div>
          </div>
          <span class="row-meta">${escapeHtml(f?.resource)}</span>
        `;
        frag.appendChild(btn);
      });
    }
    if (shouldAnnounce) {
      announce(`聯防動線列表已更新，共 ${filteredFlows.length} 筆結果`);
    }
  }

  sidebarListEl.replaceChildren(frag);
}

// Single event delegation for sidebar rows
sidebarListEl?.addEventListener('click', (e) => {
  const row = e.target.closest('.list-row');
  if (!row) return;
  if (row.dataset.islandId) {
    selectIsland(row.dataset.islandId, row);
  } else if (row.dataset.flowId) {
    selectFlow(row.dataset.flowId, row);
  }
});

function updateLabelHighlight() {
  for (const [id, entry] of labelObjects.entries()) {
    const active = id === selectedIslandId;
    entry.btn.classList.toggle('active', active);
    entry.btn.setAttribute('aria-pressed', String(active));
  }
  world.setHighlightedIsland(selectedIslandId);
}

function openDetailDrawer(triggerEl = null) {
  if (triggerEl && triggerEl instanceof HTMLElement) {
    lastDetailTriggerEl = triggerEl;
  } else if (document.activeElement instanceof HTMLElement && !detailCardEl?.contains(document.activeElement)) {
    lastDetailTriggerEl = document.activeElement;
  }

  // Mutual exclusion with SAFETY LOG on tablet/mobile & collapse mobile sheet for clear 3D view
  if (window.innerWidth <= 1080 && showLog) {
    setLogVisibility(false, { restoreFocus: false });
  }
  if (window.innerWidth <= 900) {
    setMobileSheetState(false);
  }

  detailCardEl?.classList.remove('hidden');
  if (detailCardEl) detailCardEl.inert = false;
  detailTitleEl?.focus({ preventScroll: true });
}

function closeDetailDrawer({ restoreFocus = true } = {}) {
  const wasOpen = detailCardEl && !detailCardEl.classList.contains('hidden');
  selectedIslandId = null;
  selectedFlowId = null;
  sim.highlightFlow(null);

  if (restoreFocus && wasOpen && lastDetailTriggerEl && document.contains(lastDetailTriggerEl)) {
    lastDetailTriggerEl.focus({ preventScroll: true });
  }
  lastDetailTriggerEl = null;

  detailCardEl?.classList.add('hidden');
  if (detailCardEl) detailCardEl.inert = true;
  updateLabelHighlight();
  updateSidebarSelection();
}

function selectIsland(id, triggerEl = null) {
  const isl = islandMap.get(id);
  if (!isl) return;
  selectedIslandId = id;
  selectedFlowId = null;
  isAerial = false;
  btnAerial?.classList.remove('active');
  btnAerial?.setAttribute('aria-pressed', 'false');
  sim.highlightFlow(null);

  const tabChanged = activeTab !== 'islands';
  if (tabChanged) setActiveTab('islands');

  const center = axialToWorld(isl.q, isl.r);
  flyCameraTo(
    new THREE.Vector3(center.x + 3.6, 4.6, center.z + 5.0),
    new THREE.Vector3(center.x, 0.4, center.z)
  );

  const m = isl?.metrics ?? {};
  const eyebrowEl = document.getElementById('detail-eyebrow');
  const subtitleEl = document.getElementById('detail-subtitle');
  const summaryEl = document.getElementById('detail-summary');
  const itemsLabelEl = document.getElementById('detail-items-label');
  const linksLabelEl = document.getElementById('detail-links-label');

  if (eyebrowEl) eyebrowEl.textContent = `DISTRICT ${isl?.num ?? ''} · ${isl?.category ?? ''}`;
  if (detailTitleEl) detailTitleEl.textContent = isl?.name ?? '';
  if (subtitleEl) subtitleEl.textContent = isl?.subtitle ?? '';
  if (summaryEl) summaryEl.textContent = isl?.summary ?? '';
  if (detailTransitEl) {
    detailTransitEl.textContent = isl?.transit ?? '';
    detailTransitEl.style.display = isl?.transit ? 'block' : 'none';
  }

  const shelterCap = Number(m.shelterCapacity);
  const shelterText = Number.isFinite(shelterCap)
    ? shelterCap >= 10000
      ? `${(shelterCap / 10000).toFixed(1)}萬`
      : shelterCap.toLocaleString()
    : '—';

  if (detailKpiGridEl) {
    detailKpiGridEl.style.display = 'grid';
    detailKpiGridEl.innerHTML = `
      <div class="kpi-cell"><div class="kpi-val">${escapeHtml(fmtNum(m.aedCount, '—'))}</div><div class="kpi-label">AED 設置</div></div>
      <div class="kpi-cell"><div class="kpi-val">${escapeHtml(fmtNum(m.hospitalCount, '0'))} 家</div><div class="kpi-label">急救責任醫院</div></div>
      <div class="kpi-cell"><div class="kpi-val">${escapeHtml(shelterText)}</div><div class="kpi-label">避難容納人</div></div>
      <div class="kpi-cell"><div class="kpi-val">${escapeHtml(fmtNum(m.hydrantCount, '—'))}</div><div class="kpi-label">消防栓水源</div></div>
      <div class="kpi-cell"><div class="kpi-val">${escapeHtml(m.avgPm25 ?? '—')}</div><div class="kpi-label">即時 PM2.5</div></div>
      <div class="kpi-cell"><div class="kpi-val">${escapeHtml(fmtNum(m.accidentCount, '—'))}</div><div class="kpi-label">9月交通事故</div></div>
    `;
  }

  if (itemsLabelEl) itemsLabelEl.textContent = '跨局處實測安全指標';
  if (linksLabelEl) linksLabelEl.textContent = '串聯急救與防災聯防動線';

  const itemsEl = document.getElementById('detail-items');
  const items = Array.isArray(isl?.items) ? isl.items : [];
  if (itemsEl) {
    itemsEl.innerHTML = items
      .map(
        (it) => `
        <li class="detail-item">
          <div class="detail-item-head">
            <span>${escapeHtml(it?.title)}</span>
            <span class="detail-item-tag">${escapeHtml(it?.tag)}</span>
          </div>
          <div class="detail-item-desc">${escapeHtml(it?.desc)}</div>
        </li>
      `
      )
      .join('');
  }

  const relatedFlows = SAFE_FLOWS.filter((f) => f?.from === id || f?.to === id);
  const chipsEl = document.getElementById('detail-chips');
  if (chipsEl) {
    chipsEl.innerHTML = '';
    if (relatedFlows.length === 0) {
      chipsEl.innerHTML = '<span class="detail-item-desc">由相鄰行政區橋樑提供即時聯防支援</span>';
    } else {
      relatedFlows.forEach((f) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'flow-chip';
        const dot = document.createElement('span');
        dot.className = 'chip-dot';
        dot.style.background = f?.color || '#b5451d';
        const txt = document.createElement('span');
        txt.textContent = `${f?.id ?? ''} ${f?.title ?? ''}`;
        chip.append(dot, txt);
        chip.addEventListener('click', () => selectFlow(f.id, chip));
        chipsEl.appendChild(chip);
      });
    }
  }

  openDetailDrawer(triggerEl);
  updateLabelHighlight();
  if (tabChanged) {
    renderSidebar();
  } else {
    updateSidebarSelection();
  }
  announce(`已開啟 ${isl?.name ?? ''} 詳情，綜合韌性 ${m?.safetyScore ?? '—'} 分`);
}

function selectFlow(flowId, triggerEl = null) {
  const flow = flowMap.get(flowId);
  if (!flow) return;
  const fromIsl = islandMap.get(flow.from);
  const toIsl = islandMap.get(flow.to);
  if (!fromIsl || !toIsl) return;

  selectedFlowId = flowId;
  selectedIslandId = null;
  isAerial = false;
  btnAerial?.classList.remove('active');
  btnAerial?.setAttribute('aria-pressed', 'false');
  sim.highlightFlow(flowId);

  const tabChanged = activeTab !== 'flows';
  if (tabChanged) setActiveTab('flows');

  const pA = axialToWorld(fromIsl.q, fromIsl.r);
  const pB = axialToWorld(toIsl.q, toIsl.r);
  const mid = pA.clone().add(pB).multiplyScalar(0.5);

  flyCameraTo(
    new THREE.Vector3(mid.x + 5.2, 7.6, mid.z + 7.2),
    new THREE.Vector3(mid.x, 0.4, mid.z)
  );

  const eyebrowEl = document.getElementById('detail-eyebrow');
  const subtitleEl = document.getElementById('detail-subtitle');
  const summaryEl = document.getElementById('detail-summary');
  const itemsLabelEl = document.getElementById('detail-items-label');
  const linksLabelEl = document.getElementById('detail-links-label');

  if (eyebrowEl) eyebrowEl.textContent = `SAFETY CORRIDOR · ${flow.id}`;
  if (detailTitleEl) detailTitleEl.textContent = flow?.title ?? '';
  if (subtitleEl) subtitleEl.textContent = `${fromIsl.name} → ${toIsl.name}`;
  if (summaryEl) summaryEl.textContent = flow?.description ?? '';
  if (detailKpiGridEl) detailKpiGridEl.style.display = 'none';
  if (detailTransitEl) detailTransitEl.style.display = 'none';
  if (itemsLabelEl) itemsLabelEl.textContent = '動線執勤角色與支援資源';

  const itemsEl = document.getElementById('detail-items');
  if (itemsEl) {
    itemsEl.innerHTML = `
      <li class="detail-item">
        <div class="detail-item-head">
          <span>執勤單位：${escapeHtml(flow?.role)}</span>
          <span class="detail-item-tag">${escapeHtml(flow?.resource)}</span>
        </div>
        <div class="detail-item-desc">沿跨區橋樑最短路徑由「${escapeHtml(fromIsl.name)}」聯動支援「${escapeHtml(toIsl.name)}」。</div>
      </li>
    `;
  }

  if (linksLabelEl) linksLabelEl.textContent = '查看兩端行政區 BI';
  const chipsEl = document.getElementById('detail-chips');
  if (chipsEl) {
    chipsEl.innerHTML = '';
    [fromIsl, toIsl].forEach((isl) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'flow-chip';
      const dot = document.createElement('span');
      dot.className = 'chip-dot';
      dot.style.background = isl?.accentColor || '#b5451d';
      const txt = document.createElement('span');
      txt.textContent = `${isl?.num ?? ''} ${isl?.name ?? ''}`;
      chip.append(dot, txt);
      chip.addEventListener('click', () => selectIsland(isl.id, chip));
      chipsEl.appendChild(chip);
    });
  }

  openDetailDrawer(triggerEl);
  updateLabelHighlight();
  if (tabChanged) {
    renderSidebar();
  } else {
    updateSidebarSelection();
  }
  announce(`已開啟跨區聯防動線 ${flow?.title ?? ''}，${fromIsl.name} 至 ${toIsl.name}`);
}

function resetOverview() {
  isAerial = false;
  btnAerial?.classList.remove('active');
  btnAerial?.setAttribute('aria-pressed', 'false');
  closeDetailDrawer();
  flyCameraTo(getOverviewPos(), OVERVIEW_TARGET);
  announce('已回到全景視角');
}

// Time-of-day buttons
const TIME_LABELS = { dawn: '清晨 06:00', day: '白天 12:00', dusk: '黃昏 18:00', night: '夜晚 21:00' };
document.querySelectorAll('[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tKey = btn.dataset.time;
    document.querySelectorAll('[data-time]').forEach((b) => {
      const isCurrent = b === btn;
      b.classList.toggle('active', isCurrent);
      b.setAttribute('aria-pressed', String(isCurrent));
    });
    document.body.dataset.theme = tKey;
    document.body.dataset.ui = tKey === 'night' || tKey === 'dusk' ? 'dark' : 'light';
    env.setTimePreset(tKey);
    announce(`已切換時段為 ${TIME_LABELS[tKey] || tKey}`);
  });
});

// BI Metric Layer buttons
const METRIC_DESCRIPTIONS = {
  safetyScore: '目前圖層：綜合生活安全韌性評分（0–100 分），整合臺中 8 筆跨局處實測資料。',
  aedCount: `目前圖層：臺中市 AED 救助設置地點（全市共 ${fmtNum(totals.aed)} 處）。`,
  shelterCapacity: `目前圖層：防空疏散避難容納人數（全市共 ${shelterCapMan} 萬人）。`,
  hydrantCount: `目前圖層：消防栓水源位置數量（全市共 ${fmtNum(totals.hydrants)} 支）。`,
  avgPm25: `目前圖層：環保局微型空品感測即時 PM2.5（全市均值 ${avgPm25Text} μg/m³）。`,
  accidentCount: `目前圖層：警察局 115 年 9 月交通事故件數（全市共 ${fmtNum(totals.accidents)} 件）。`
};

document.querySelectorAll('[data-metric]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeMetric = btn.dataset.metric;
    document.querySelectorAll('[data-metric]').forEach((b) => {
      const isCurrent = b === btn;
      b.classList.toggle('active', isCurrent);
      b.setAttribute('aria-pressed', String(isCurrent));
    });
    world.setMetricLayer(activeMetric);
    if (isPaused || reducedMotionQuery.matches) {
      // Snap pillars immediately when simulation is paused or reduced-motion is enabled
      world.update(1.0, simElapsed);
    }
    refreshLabelMetrics();
    renderSidebar();
    if (sidebarDescEl && METRIC_DESCRIPTIONS[activeMetric]) {
      sidebarDescEl.textContent = METRIC_DESCRIPTIONS[activeMetric];
    }
    announce(METRIC_DESCRIPTIONS[activeMetric] || `已切換 BI 圖層`);
  });
});

btnLabels?.addEventListener('click', () => {
  showLabels = btnLabels.classList.toggle('active');
  btnLabels.setAttribute('aria-pressed', String(showLabels));
  labelGroup.visible = showLabels;
  labelsEl.style.display = showLabels ? 'block' : 'none';
  if (showLabels) labelRenderDirty = true;
});

btnCouriers?.addEventListener('click', () => {
  const on = btnCouriers.classList.toggle('active');
  btnCouriers.setAttribute('aria-pressed', String(on));
  sim.setShowCouriers(on);
});

btnFlows?.addEventListener('click', () => {
  const on = btnFlows.classList.toggle('active');
  btnFlows.setAttribute('aria-pressed', String(on));
  sim.setShowFlows(on);
});

btnPause?.addEventListener('click', () => {
  isPaused = !isPaused;
  syncPauseButtonUI();
  announce(isPaused ? '已暫停模擬動畫' : '已繼續模擬動畫');
});

btnAerial?.addEventListener('click', () => {
  isAerial = btnAerial.classList.toggle('active');
  btnAerial.setAttribute('aria-pressed', String(isAerial));
  if (isAerial) {
    flyCameraTo(AERIAL_CAM.pos, AERIAL_CAM.target);
    announce('已切換至鳥瞰視角');
  } else {
    flyCameraTo(getOverviewPos(), OVERVIEW_TARGET);
    announce('已回到全景視角');
  }
});

function setLogVisibility(visible, { restoreFocus = true } = {}) {
  const wasVisible = showLog;
  showLog = visible;
  btnLog?.classList.toggle('active', visible);
  btnLog?.setAttribute('aria-pressed', String(visible));

  if (visible) {
    if (document.activeElement instanceof HTMLElement && !cityLogEl?.contains(document.activeElement)) {
      lastLogTriggerEl = document.activeElement;
    }
    if (window.innerWidth <= 1080 && detailCardEl && !detailCardEl.classList.contains('hidden')) {
      closeDetailDrawer({ restoreFocus: false });
    }
    if (window.innerWidth <= 900) {
      setMobileSheetState(false);
    }
    cityLogEl?.classList.remove('hidden');
    if (cityLogEl) cityLogEl.inert = false;
    renderLogListFull();
    logTitleEl?.focus({ preventScroll: true });
  } else {
    if (restoreFocus && wasVisible && lastLogTriggerEl && document.contains(lastLogTriggerEl)) {
      lastLogTriggerEl.focus({ preventScroll: true });
    }
    lastLogTriggerEl = null;
    cityLogEl?.classList.add('hidden');
    if (cityLogEl) cityLogEl.inert = true;
  }
}

btnLog?.addEventListener('click', () => setLogVisibility(!showLog));
document.getElementById('btn-close-log')?.addEventListener('click', () => setLogVisibility(false));
document.getElementById('btn-close-detail')?.addEventListener('click', () => closeDetailDrawer());
document.getElementById('btn-overview')?.addEventListener('click', resetOverview);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (document.activeElement === searchInput) {
      searchInput.blur();
      return;
    }
    if (showLog) {
      setLogVisibility(false);
      return;
    }
    if (window.innerWidth <= 900 && document.body.dataset.sheet === 'expanded') {
      setMobileSheetState(false);
      btnSheetToggle?.focus({ preventScroll: true });
      return;
    }
    resetOverview();
  }
});

// WAI-ARIA Tabs: click & ArrowLeft/ArrowRight/Home/End keyboard navigation
const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
tabButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    setActiveTab(btn.dataset.tab);
    renderSidebar();
  });
  btn.addEventListener('keydown', (e) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabButtons.length - 1;
    if (nextIdx !== -1) {
      e.preventDefault();
      const targetBtn = tabButtons[nextIdx];
      targetBtn.focus();
      setActiveTab(targetBtn.dataset.tab);
      renderSidebar();
    }
  });
});

document.querySelectorAll('.cat-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeCategory = btn.dataset.cat;
    document.querySelectorAll('.cat-pill').forEach((b) => {
      const active = b.dataset.cat === activeCategory;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    setActiveTab('islands');
    renderSidebar(true);
  });
});

// Debounced search input (120ms)
let searchDebounceTimer = 0;
searchInput?.addEventListener('input', () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = window.setTimeout(() => {
    renderSidebar(true);
  }, 120);
});

// Horizontal scroll-end fade indicator for mobile toolbars
document.querySelectorAll('[data-scroll-row]').forEach((row) => {
  const updateScrollMask = () => {
    const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
    row.classList.toggle('scrolled-end', atEnd);
  };
  row.addEventListener('scroll', updateScrollMask, { passive: true });
  window.addEventListener('resize', updateScrollMask, { passive: true });
  requestAnimationFrame(updateScrollMask);
});

// 3D Raycasting click-to-focus with rAF hover throttle & multi-touch pinch guard
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const activePointers = new Map();
let wasMultiTouch = false;
let downPos = { x: 0, y: 0 };
let pendingHoverX = null;
let pendingHoverY = null;

function raycastIsland(clientX, clientY) {
  const rect = cachedCanvasRect;
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(world.islandMeshes, false);
  return hits.length > 0 ? hits[0].object?.userData?.islandId ?? null : null;
}

canvasEl.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size > 1) {
    wasMultiTouch = true;
  } else {
    wasMultiTouch = false;
    downPos = { x: e.clientX, y: e.clientY };
  }
});

canvasEl.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'touch' || e.buttons !== 0) return;
    pendingHoverX = e.clientX;
    pendingHoverY = e.clientY;
  },
  { passive: true }
);

function handlePointerEnd(e, isCancel) {
  const hadPointer = activePointers.has(e.pointerId);
  activePointers.delete(e.pointerId);

  const isMulti = wasMultiTouch || activePointers.size > 0;
  if (activePointers.size === 0) {
    wasMultiTouch = false;
  }

  if (isCancel || !hadPointer || isMulti) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;

  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  if (dist > 8) return;

  const hitId = raycastIsland(e.clientX, e.clientY);
  if (hitId) {
    selectIsland(hitId, canvasEl);
  } else if (selectedIslandId || selectedFlowId) {
    closeDetailDrawer({ restoreFocus: false });
  }
}

canvasEl.addEventListener('pointerup', (e) => handlePointerEnd(e, false));
canvasEl.addEventListener('pointercancel', (e) => handlePointerEnd(e, true));

renderSidebar();

// Track camera matrix changes to skip redundant CSS2DRenderer DOM writes when idle
const prevCamMatrix = new THREE.Matrix4();
const curCamMatrix = new THREE.Matrix4();

function hasCameraMoved() {
  curCamMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const a = prevCamMatrix.elements;
  const b = curCamMatrix.elements;
  for (let i = 0; i < 16; i++) {
    if (Math.abs(a[i] - b[i]) > 1e-5) {
      prevCamMatrix.copy(curCamMatrix);
      return true;
    }
  }
  return false;
}

const clock = new THREE.Clock();
let simElapsed = 0;
let animRafId = 0;

function animate() {
  animRafId = requestAnimationFrame(animate);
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

  if (pendingHoverX !== null && pendingHoverY !== null) {
    const hitId = raycastIsland(pendingHoverX, pendingHoverY);
    canvasEl.style.cursor = hitId ? 'pointer' : 'grab';
    pendingHoverX = null;
    pendingHoverY = null;
  }

  controls.update();
  renderer.render(scene, camera);

  if (showLabels && (labelRenderDirty || hasCameraMoved())) {
    labelRenderer.render(scene, camera);
    labelRenderDirty = false;
  }
}

animate();

window.addEventListener('pagehide', () => {
  if (animRafId) cancelAnimationFrame(animRafId);
  if (resizeRafId) cancelAnimationFrame(resizeRafId);
  env.dispose?.();
  renderer.dispose();
});
