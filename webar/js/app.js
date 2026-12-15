import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MindARThree } from 'mindar-image-three';
import { CARDS, CREATOR } from './cards-config.js';

const body = document.body;
const previewContainer = document.getElementById('preview-container');
const arContainer = document.getElementById('ar-container');

const hudCode = document.getElementById('hud-card-code');
const hudTitle = document.getElementById('hud-card-title');
const hudCat = document.getElementById('hud-card-cat');
const animSummaryText = document.getElementById('anim-summary-text');

const btnModePreview = document.getElementById('btn-mode-preview');
const btnModeAr = document.getElementById('btn-mode-ar');
const btnOpenGuide = document.getElementById('btn-open-guide');
const btnCloseGuide = document.getElementById('btn-close-guide');
const btnStartLab = document.getElementById('btn-start-lab');
const onboardingBackdrop = document.getElementById('onboarding-backdrop');
const btnToggleHud = document.getElementById('btn-toggle-hud');
const btnShowHud = document.getElementById('btn-show-hud');

const btnMobCards = document.getElementById('btn-mob-cards');
const mobCardBadge = document.getElementById('mob-card-badge');
const btnCloseSheetCards = document.getElementById('btn-close-sheet-cards');
const btnMobControls = document.getElementById('btn-mob-controls');
const btnCloseSheetControls = document.getElementById('btn-close-sheet-controls');
const btnMobXray = document.getElementById('btn-mob-xray');
const btnMobAnim = document.getElementById('btn-mob-anim');
const btnMobLock = document.getElementById('btn-mob-lock');
const mobLockText = document.getElementById('mob-lock-text');
const btnMobExplode = document.getElementById('btn-mob-explode');
const btnMobCamera = document.getElementById('btn-mob-camera');
const btnMobArAdjust = document.getElementById('btn-mob-ar-adjust');
const btnMobReset = document.getElementById('btn-mob-reset');
const btnArXray = document.getElementById('btn-ar-xray');

const statusBanner = document.getElementById('status-banner');
const statusText = document.getElementById('status-text');

const partChipsEl = document.getElementById('part-chips');
const cardTabsEl = document.getElementById('card-tabs');

const rangeTeardown = document.getElementById('range-teardown');
const valTeardownPct = document.getElementById('val-teardown-pct');
const stepChips = [...document.querySelectorAll('.step-chip')];

const btnAnimToggle = document.getElementById('btn-anim-toggle');
const btnXrayToggle = document.getElementById('btn-xray-toggle');
const btnPreviewSpin = document.getElementById('btn-preview-spin');
const btnArAdjust = document.getElementById('btn-ar-adjust');
const btnResetView = document.getElementById('btn-reset-view');

const partDrawer = document.getElementById('part-drawer');
const inspCardTag = document.getElementById('insp-card-tag');
const partTitleEl = document.getElementById('part-title');
const partDescEl = document.getElementById('part-desc');
const btnClosePart = document.getElementById('btn-close-part');

const arAdjustDrawer = document.getElementById('ar-adjust-drawer');
const btnCloseAdjust = document.getElementById('btn-close-adjust');
const btnPresetDesk = document.getElementById('btn-preset-desk');
const btnPresetUpright = document.getElementById('btn-preset-upright');
const rangeArScale = document.getElementById('range-ar-scale');
const valArScale = document.getElementById('val-ar-scale');
const rangeArTilt = document.getElementById('range-ar-tilt');
const valArTilt = document.getElementById('val-ar-tilt');
const rangeArLift = document.getElementById('range-ar-lift');
const valArLift = document.getElementById('val-ar-lift');
const btnArAutospin = document.getElementById('btn-ar-autospin');
const btnArPin = document.getElementById('btn-ar-pin');
const btnArPinLabel = document.getElementById('btn-ar-pin-label');
const btnArCamera = document.getElementById('btn-ar-camera');
const btnArCameraLabel = document.getElementById('btn-ar-camera-label');
const btnArReset = document.getElementById('btn-ar-reset');

let currentMode = 'preview';
let activeCardIndex = 0;
let teardownTarget = 0.0; // 0..1 continuous disassembly
let isAnimPlaying = true;
let isXrayOn = false;
let isAutoRotate = false;
let selectedPartName = null;

// AR state
let mindarThree = null;
let arStarted = false;
let arCurrentlyTracked = false;
let arTrackedOnce = false;
let isArPinned = false;
let arPinPivot = null;
let arUserScale = 1.0;
let arTiltDeg = 20; // Default Hadap Kamera (20 deg isometric front)
let arLift = 0.0;
let arAutoSpin = false;
let arPreferUserCam = false;
let availableVideoDevices = [];
let selectedVideoDeviceIdx = -1;
let arBootNonce = 0;
let arTapCleanup = null;

// Gyroscope & Card-Stay World Lock state
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const DEG_TO_RAD = Math.PI / 180;
const latestImuQuat = new THREE.Quaternion();
const arLockBasePos = new THREE.Vector3(0, -0.02, -1.55);
const arLockBaseQuat = new THREE.Quaternion();
let arLockImuRef = null;
let imuReady = false;
let imuListenerAttached = false;
const arLastTrackedPos = new THREE.Vector3(0, -0.02, -1.55);
const arLastTrackedQuat = new THREE.Quaternion();
let arHasLastPose = false;

function handleDeviceOrientation(e) {
  if (typeof e.alpha !== 'number' || typeof e.beta !== 'number' || typeof e.gamma !== 'number') return;
  const orientDeg = (window.screen?.orientation?.angle ?? window.orientation ?? 0);
  const orientRad = orientDeg * DEG_TO_RAD;
  const imuEuler = new THREE.Euler(e.beta * DEG_TO_RAD, e.gamma * DEG_TO_RAD, e.alpha * DEG_TO_RAD, 'ZXY');
  const qDev = new THREE.Quaternion().setFromEuler(imuEuler);
  const qScreen = new THREE.Quaternion().setFromAxisAngle(AXIS_Z, -orientRad);
  latestImuQuat.copy(qDev).multiply(qScreen);
  imuReady = true;
}

async function ensureMotionSensor() {
  if (typeof DeviceOrientationEvent === 'undefined') return false;
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const state = await DeviceOrientationEvent.requestPermission();
      if (state !== 'granted') return false;
    } catch {
      return false;
    }
  }
  if (!imuListenerAttached) {
    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
    imuListenerAttached = true;
  }
  return true;
}

function closeAllMobilePopups(except = null) {
  if (except !== 'cards') body.classList.remove('sheet-cards');
  if (except !== 'controls') body.classList.remove('sheet-controls');
  if (except !== 'adjust' && arAdjustDrawer) arAdjustDrawer.hidden = true;
  if (except !== 'part' && partDrawer && except !== 'keepPart') selectPart(null);
  syncMobileDockState();
}

function syncMobileDockState() {
  btnMobCards?.classList.toggle('is-active', body.classList.contains('sheet-cards'));
  btnMobControls?.classList.toggle('is-active', body.classList.contains('sheet-controls'));
  btnMobArAdjust?.classList.toggle('is-active', Boolean(arAdjustDrawer && !arAdjustDrawer.hidden));
  btnMobExplode?.classList.toggle('is-active', teardownTarget > 0.05);
}

const previewRigs = new Map();
const arRigs = new Map();

const gltfLoader = new GLTFLoader();

let bannerHideTimer = null;

function showBanner(msg, isOk = false, autoHideMs = 0) {
  if (bannerHideTimer) {
    clearTimeout(bannerHideTimer);
    bannerHideTimer = null;
  }
  statusText.textContent = msg;
  statusBanner.classList.toggle('is-ok', isOk);
  statusBanner.hidden = false;
  if (autoHideMs > 0) {
    bannerHideTimer = setTimeout(() => {
      statusBanner.hidden = true;
    }, autoHideMs);
  }
}

function hideBanner() {
  if (bannerHideTimer) {
    clearTimeout(bannerHideTimer);
    bannerHideTimer = null;
  }
  statusBanner.hidden = true;
}

function setGuideOpen(open) {
  onboardingBackdrop.hidden = !open;
  if (!open) {
    try { sessionStorage.setItem('ovelia_onboarded', '1'); } catch {}
  }
}

function setTeardownPercent(pct) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  teardownTarget = clamped / 100;
  rangeTeardown.value = String(clamped);
  valTeardownPct.textContent = `${clamped}%`;
  stepChips.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.td) === clamped);
  });
  syncMobileDockState();
}

function syncAnimUI() {
  btnAnimToggle.classList.toggle('is-active', isAnimPlaying);
  btnAnimToggle.setAttribute('aria-pressed', String(isAnimPlaying));
  btnAnimToggle.textContent = isAnimPlaying ? 'Animasi: ON' : 'Animasi: PAUSE';
  btnMobAnim?.classList.toggle('is-active', isAnimPlaying);
  btnMobAnim?.setAttribute('aria-pressed', String(isAnimPlaying));
}

function applyXrayToRig(rig) {
  if (!rig) return;
  for (const item of rig.xrayTargets) {
    const mat = item.mat;
    if (isXrayOn) {
      mat.transparent = true;
      mat.opacity = Math.min(item.origOpacity, 0.20);
      mat.depthWrite = false;
    } else {
      mat.transparent = item.origTransparent;
      mat.opacity = item.origOpacity;
      mat.depthWrite = item.origDepthWrite;
    }
    mat.needsUpdate = true;
  }
  btnMobXray?.classList.toggle('is-active', isXrayOn);
  btnMobXray?.setAttribute('aria-pressed', String(isXrayOn));
}

function syncXrayUI() {
  btnXrayToggle.classList.toggle('is-active', isXrayOn);
  btnXrayToggle.setAttribute('aria-pressed', String(isXrayOn));
  btnXrayToggle.textContent = isXrayOn ? 'X-Ray: ON' : 'X-Ray Casing';
  btnMobXray?.classList.toggle('is-active', isXrayOn);
  btnMobXray?.setAttribute('aria-pressed', String(isXrayOn));
  btnArXray?.classList.toggle('is-active', isXrayOn);
  btnArXray?.setAttribute('aria-pressed', String(isXrayOn));
  for (const rig of previewRigs.values()) applyXrayToRig(rig);
  for (const rig of arRigs.values()) applyXrayToRig(rig);
}

function findPartOwner(obj, partMap) {
  let cur = obj;
  while (cur) {
    if (cur.name && partMap[cur.name]) return cur.name;
    cur = cur.parent;
  }
  return null;
}

function prepareCardRig(gltf, cardDef, scaleVal) {
  const root = new THREE.Group();
  const model = gltf.scene;
  model.scale.setScalar(scaleVal);
  root.add(model);

  const partEntries = [];
  const meshToPart = new Map();
  const xrayTargets = [];
  const xraySet = new Set(cardDef.xrayNames || []);

  // Ensure matrix & unique material instances per mesh for safe highlight & X-Ray
  model.traverse((obj) => {
    if (cardDef.parts[obj.name]) {
      const def = cardDef.parts[obj.name];
      partEntries.push({
        name: obj.name,
        node: obj,
        basePos: obj.position.clone(),
        explodeOffset: new THREE.Vector3(...(def.explode || [0, 0, 0]))
      });
    }

    if (obj.isMesh) {
      const owner = findPartOwner(obj, cardDef.parts);
      if (owner) meshToPart.set(obj, owner);

      // Check if shell / X-Ray eligible
      let isShell = false;
      let cur = obj;
      while (cur && cur !== model) {
        if (cur.name.startsWith('Shell_') || xraySet.has(cur.name)) {
          isShell = true;
          break;
        }
        cur = cur.parent;
      }

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        m.userData.origEmissive = m.emissive ? m.emissive.clone() : new THREE.Color(0x000000);
        m.userData.origEmissiveIntensity = m.emissiveIntensity ?? 1.0;
        if (isShell) {
          xrayTargets.push({
            mat: m,
            origTransparent: Boolean(m.transparent),
            origOpacity: typeof m.opacity === 'number' ? m.opacity : 1.0,
            origDepthWrite: typeof m.depthWrite === 'boolean' ? m.depthWrite : true
          });
        }
      });
    }
  });

  let mixer = null;
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(model);
    gltf.animations.forEach((clip) => {
      const action = mixer.clipAction(clip);
      action.play();
    });
  }

  const rig = {
    cardDef,
    root,
    model,
    partEntries,
    meshToPart,
    xrayTargets,
    mixer,
    currentTeardown: teardownTarget
  };
  applyXrayToRig(rig);
  return rig;
}

function setPartHighlight(rig, targetPartName) {
  if (!rig) return;
  const accentCol = new THREE.Color(rig.cardDef.emissive || rig.cardDef.accent || '#22D3EE');
  rig.model.traverse((obj) => {
    if (!obj.isMesh) return;
    const owner = rig.meshToPart.get(obj);
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const active = Boolean(targetPartName && owner === targetPartName);
    mats.forEach((m) => {
      if (!m || !m.emissive) return;
      if (active) {
        m.emissive.copy(accentCol);
        m.emissiveIntensity = Math.max(m.userData.origEmissiveIntensity || 0, 0.85);
      } else {
        m.emissive.copy(m.userData.origEmissive || new THREE.Color(0x000000));
        m.emissiveIntensity = m.userData.origEmissiveIntensity ?? 1.0;
      }
    });
  });
}

function selectPart(partName) {
  selectedPartName = partName;
  const cardDef = CARDS[activeCardIndex];

  [...partChipsEl.children].forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.part === partName);
  });

  setPartHighlight(previewRigs.get(activeCardIndex), partName);
  setPartHighlight(arRigs.get(activeCardIndex), partName);

  if (!partName || !cardDef.parts[partName]) {
    partDrawer.hidden = true;
    return;
  }

  const info = cardDef.parts[partName];
  inspCardTag.textContent = `${cardDef.code} · ${cardDef.title.toUpperCase()}`;
  partTitleEl.textContent = info.title;
  partDescEl.textContent = info.description;
  if (window.innerWidth <= 760) {
    body.classList.remove('sheet-cards', 'sheet-controls');
    if (arAdjustDrawer) arAdjustDrawer.hidden = true;
    syncMobileDockState();
  }
  partDrawer.hidden = false;
}

function renderPartChips(cardDef) {
  partChipsEl.innerHTML = '';
  Object.entries(cardDef.parts).forEach(([partKey, info], i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'part-chip';
    btn.dataset.part = partKey;
    btn.textContent = `${i + 1}. ${info.title}`;
    btn.addEventListener('click', () => {
      selectPart(selectedPartName === partKey ? null : partKey);
    });
    partChipsEl.appendChild(btn);
  });
}

function syncActiveCardUI(idx) {
  activeCardIndex = idx;
  const cardDef = CARDS[idx];
  document.documentElement.style.setProperty('--accent', cardDef.accent);
  body.dataset.accent = cardDef.accent;
  hudCode.textContent = cardDef.code;
  if (mobCardBadge) mobCardBadge.textContent = cardDef.code;
  hudTitle.textContent = cardDef.title;
  hudCat.textContent = cardDef.category;
  animSummaryText.textContent = cardDef.animSummary;

  selectPart(null);
  renderPartChips(cardDef);
  [...cardTabsEl.children].forEach((tab, i) => {
    tab.classList.toggle('active', i === idx);
  });
  if (typeof floorRing !== 'undefined' && floorRing.material) {
    floorRing.material.color.set(cardDef.accent);
  }
  return cardDef;
}

// ---------- Preview 3D Scene (Dark Cleanroom Studio) ----------
const previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
previewRenderer.setSize(window.innerWidth, window.innerHeight);
previewRenderer.outputEncoding = THREE.sRGBEncoding;
previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
previewRenderer.toneMappingExposure = 1.15;
previewContainer.appendChild(previewRenderer.domElement);

const previewScene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(previewRenderer);
previewScene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const previewCam = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 50);
previewCam.position.set(1.55, 0.72, 2.78);

const controls = new OrbitControls(previewCam, previewRenderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 0.85;
controls.maxDistance = 4.6;
controls.target.set(0, 0.06, 0);

// Archival specimen plinth: warm stone grid & subtle accent ring
const gridHelper = new THREE.GridHelper(3.0, 12, 0xc4b59e, 0xe8dfd0);
gridHelper.position.y = -0.88;
if (gridHelper.material) {
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.55;
}
previewScene.add(gridHelper);

const floorRing = new THREE.Mesh(
  new THREE.RingGeometry(0.66, 0.675, 72),
  new THREE.MeshBasicMaterial({ color: 0x88293d, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
);
floorRing.rotation.x = -Math.PI / 2;
floorRing.position.y = -0.878;
previewScene.add(floorRing);

const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.55);
keyLight.position.set(2.4, 3.4, 2.8);
const rimLight = new THREE.DirectionalLight(0xe0ecff, 0.75);
rimLight.position.set(-2.6, 1.8, -2.2);
previewScene.add(keyLight, rimLight, new THREE.HemisphereLight(0xfffdf8, 0xd6ccb8, 0.90));

const previewPivot = new THREE.Group();
previewScene.add(previewPivot);

async function loadPreviewCard(idx) {
  const cardDef = syncActiveCardUI(idx);
  for (const r of previewRigs.values()) r.root.visible = false;

  let rig = previewRigs.get(idx);
  if (!rig) {
    showBanner(`Memuat model 3D ${cardDef.title}...`);
    try {
      const gltf = await gltfLoader.loadAsync(cardDef.glb);
      rig = prepareCardRig(gltf, cardDef, cardDef.previewScale);
      previewPivot.add(rig.root);
      previewRigs.set(idx, rig);
      hideBanner();
    } catch (err) {
      console.error('Failed loading GLB:', err);
      showBanner(`Gagal memuat ${cardDef.title}.`);
      return;
    }
  }
  rig.root.visible = true;
  previewPivot.rotation.set(0, 0, 0);
  setPartHighlight(rig, null);
}

CARDS.forEach((c, idx) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'card-tab' + (idx === 0 ? ' active' : '');
  btn.innerHTML = `<span class="num">${c.code}</span><span>${c.shortName}</span>`;
  btn.addEventListener('click', () => loadPreviewCard(idx));
  cardTabsEl.appendChild(btn);
});

// Raycast Tap + Drag + Pinch Handler
function bindCanvasInteractions(domEl, getCam, getRig, onDrag = null, onWheel = null, onPinch = null) {
  let downX = 0, downY = 0, lastX = 0, lastY = 0;
  let pointerActive = false, prevPinch = 0, wasMulti = false;
  const ptrs = new Map();

  const onDown = (e) => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      pointerActive = true;
      wasMulti = false;
      downX = lastX = e.clientX;
      downY = lastY = e.clientY;
    } else if (ptrs.size === 2) {
      pointerActive = false;
      wasMulti = true;
      const [a, b] = [...ptrs.values()];
      prevPinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onMove = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && onPinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (prevPinch > 12 && d > 12) onPinch(d / prevPinch);
      prevPinch = d;
      return;
    }
    if (!pointerActive || !onDrag || ptrs.size !== 1) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) onDrag(dx, dy);
  };
  const onUp = (e) => {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) prevPinch = 0;
    if (!pointerActive || wasMulti || ptrs.size > 0) {
      if (ptrs.size === 0) pointerActive = false;
      return;
    }
    pointerActive = false;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;

    const rig = getRig();
    const cam = getCam();
    if (!rig || !cam) return;
    const rect = domEl.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ndc, cam);
    const hits = rc.intersectObject(rig.model, true);
    if (!hits.length) {
      selectPart(null);
      return;
    }
    const owner = rig.meshToPart.get(hits[0].object);
    if (owner) selectPart(owner === selectedPartName ? null : owner);
  };
  const onWh = (e) => {
    if (!onWheel) return;
    e.preventDefault();
    onWheel(e.deltaY);
  };

  domEl.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  if (onWheel) domEl.addEventListener('wheel', onWh, { passive: false });

  return () => {
    domEl.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    if (onWheel) domEl.removeEventListener('wheel', onWh);
  };
}

bindCanvasInteractions(
  previewRenderer.domElement,
  () => previewCam,
  () => previewRigs.get(activeCardIndex)
);

// ---------- Continuous Teardown Interpolation & AnimationMixer Tick ----------
function stepRigPhysicsAndAnim(rig, dt) {
  if (!rig) return;
  if (rig.mixer && isAnimPlaying) {
    rig.mixer.update(dt);
  }
  const diff = teardownTarget - rig.currentTeardown;
  if (Math.abs(diff) > 0.0005) {
    rig.currentTeardown += diff * Math.min(1, dt * 11);
  } else {
    rig.currentTeardown = teardownTarget;
  }
  for (const entry of rig.partEntries) {
    entry.node.position.copy(entry.basePos).addScaledVector(entry.explodeOffset, rig.currentTeardown);
  }
}

const clock = new THREE.Clock();
function previewLoop() {
  requestAnimationFrame(previewLoop);
  if (currentMode !== 'preview') return;
  const dt = Math.min(0.05, clock.getDelta());
  if (isAutoRotate) previewPivot.rotation.y += dt * 0.45;
  const rig = previewRigs.get(activeCardIndex);
  stepRigPhysicsAndAnim(rig, dt);
  controls.update();
  previewRenderer.render(previewScene, previewCam);
}
previewLoop();

// ---------- MindAR Camera Mode (Assemblr-style Tracking & Transform) ----------
async function checkTargetsExists() {
  try {
    const res = await fetch('./markers/targets.mind', { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

async function detectCameras() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    availableVideoDevices = devices.filter((d) => d.kind === 'videoinput');
    updateCameraButtonLabel();
    return availableVideoDevices;
  } catch {
    return [];
  }
}

function getPreferredCameraIds() {
  let userDeviceId = null;
  let environmentDeviceId = null;
  const realCams = availableVideoDevices.filter(
    (d) => d.deviceId && !/(obs|virtual|snap|broadcast|ndi)/i.test(d.label || '')
  );
  const pool = realCams.length > 0 ? realCams : availableVideoDevices.filter((d) => Boolean(d.deviceId));
  for (const dev of pool) {
    const label = (dev.label || '').toLowerCase();
    if (!label) continue;
    if (!environmentDeviceId && /(back|rear|environment)/.test(label) && !/(wide|macro|depth|tele)/.test(label)) {
      environmentDeviceId = dev.deviceId;
    } else if (!userDeviceId && /(front|user|facetime|integrated|webcam|hd camera|usb)/.test(label)) {
      userDeviceId = dev.deviceId;
    }
  }
  if (!environmentDeviceId && pool.some((d) => (d.label || '').trim().length > 0) && pool.length === 1) {
    environmentDeviceId = pool[0].deviceId;
  }
  if (availableVideoDevices.length > 0 && selectedVideoDeviceIdx >= 0) {
    const chosenId = availableVideoDevices[selectedVideoDeviceIdx]?.deviceId;
    if (chosenId) {
      if (arPreferUserCam) userDeviceId = chosenId;
      else environmentDeviceId = chosenId;
    }
  }
  return { userDeviceId, environmentDeviceId };
}

function updateCameraButtonLabel(activeTrack = null) {
  const lbl = (activeTrack?.label || '').toLowerCase();
  if (availableVideoDevices.length <= 1) {
    btnArCameraLabel.textContent = arPreferUserCam ? 'Kamera Depan' : 'Kamera';
    return;
  }
  if (/(back|rear|environment)/.test(lbl)) {
    btnArCameraLabel.textContent = `Belakang (${selectedVideoDeviceIdx + 1}/${availableVideoDevices.length})`;
  } else if (/(front|user|facetime|integrated|webcam)/.test(lbl)) {
    btnArCameraLabel.textContent = `Depan (${selectedVideoDeviceIdx + 1}/${availableVideoDevices.length})`;
  } else {
    const idx = selectedVideoDeviceIdx >= 0 ? selectedVideoDeviceIdx + 1 : 1;
    btnArCameraLabel.textContent = `Kamera ${idx}/${availableVideoDevices.length}`;
  }
}

function rotateRigByScreenDelta(rig, dx, dy) {
  if (!rig) return;
  if (!rig.userQuat) rig.userQuat = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, dx * 0.0085);
  const qPitch = new THREE.Quaternion().setFromAxisAngle(AXIS_X, dy * 0.0085);
  rig.userQuat.premultiply(qYaw).premultiply(qPitch).normalize();
  applyArTransformToRig(rig);
}

function applyArTransformToRig(rig) {
  if (!rig || !rig.pivotGroup) return;
  if (!rig.userQuat) rig.userQuat = new THREE.Quaternion();
  const tiltQuat = new THREE.Quaternion().setFromAxisAngle(AXIS_X, arTiltDeg * DEG_TO_RAD);
  rig.pivotGroup.quaternion.copy(rig.userQuat).multiply(tiltQuat);
  rig.root.scale.setScalar(isArPinned ? arUserScale * 0.94 : arUserScale);
  rig.pivotGroup.position.set(0, 0, isArPinned ? 0 : arLift);
}

function syncArAdjustUI() {
  rangeArScale.value = arUserScale.toFixed(2);
  valArScale.textContent = `${arUserScale.toFixed(2)}×`;
  rangeArTilt.value = String(Math.round(arTiltDeg));
  valArTilt.textContent = `${arTiltDeg >= 0 ? '+' : ''}${Math.round(arTiltDeg)}°`;
  rangeArLift.value = arLift.toFixed(2);
  valArLift.textContent = arLift >= 0 ? `+${arLift.toFixed(2)}` : arLift.toFixed(2);
  btnPresetDesk?.classList.toggle('active', Math.abs(arTiltDeg - 20) <= 18);
  btnPresetUpright?.classList.toggle('active', arTiltDeg >= 65);
  btnArAutospin.classList.toggle('is-active', arAutoSpin);

  const canLock = arTrackedOnce || isArPinned;
  btnArPin.disabled = !canLock;
  btnArPin.classList.toggle('is-active', isArPinned);
  btnArPinLabel.textContent = isArPinned ? 'Lepas Kunci' : 'Kunci di Kartu';
  if (btnMobLock) {
    btnMobLock.disabled = !canLock;
    btnMobLock.classList.toggle('is-active', isArPinned);
    btnMobLock.setAttribute('aria-pressed', String(isArPinned));
  }
  if (mobLockText) mobLockText.textContent = isArPinned ? 'Terkunci' : 'Kunci';
  syncMobileDockState();
}

async function pinActiveAR() {
  const rig = arRigs.get(activeCardIndex);
  if (!rig || !rig.pivotGroup || !mindarThree) return;
  await ensureMotionSensor();

  if (!arPinPivot) {
    arPinPivot = new THREE.Group();
    mindarThree.scene.add(arPinPivot);
  }

  // Snapshot live card world pose or last tracked card pose
  const anchorGroup = rig.anchor?.group;
  if (anchorGroup?.visible) {
    anchorGroup.updateWorldMatrix(true, false);
    anchorGroup.matrixWorld.decompose(arLockBasePos, arLockBaseQuat, new THREE.Vector3());
    arLastTrackedPos.copy(arLockBasePos);
    arLastTrackedQuat.copy(arLockBaseQuat);
    arHasLastPose = true;
  } else if (arHasLastPose) {
    arLockBasePos.copy(arLastTrackedPos);
    arLockBaseQuat.copy(arLastTrackedQuat);
  } else {
    arLockBasePos.set(0, -0.02, -1.55);
    arLockBaseQuat.identity();
  }
  arLockImuRef = imuReady ? latestImuQuat.clone() : null;

  arPinPivot.position.copy(arLockBasePos);
  arPinPivot.quaternion.copy(arLockBaseQuat);
  arPinPivot.visible = true;

  arPinPivot.add(rig.pivotGroup);
  isArPinned = true;
  applyArTransformToRig(rig);
  body.classList.remove('is-scanning');
  syncArAdjustUI();
  showBanner(
    imuReady
      ? `${rig.cardDef.title} terkunci · Putar HP keliling untuk lihat sisi lain`
      : `${rig.cardDef.title} terkunci di kartu · Seret bebas 360°`,
    true,
    3000
  );
}

function unpinActiveAR() {
  if (!isArPinned) return;
  const rig = arRigs.get(activeCardIndex);
  if (rig && rig.pivotGroup && rig.anchor?.group) {
    rig.anchor.group.add(rig.pivotGroup);
    applyArTransformToRig(rig);
  }
  if (arPinPivot) arPinPivot.visible = false;
  isArPinned = false;
  arLockImuRef = null;
  if (!arCurrentlyTracked && currentMode === 'ar') body.classList.add('is-scanning');
  syncArAdjustUI();
  hideBanner();
}

function destroyAR() {
  unpinActiveAR();
  body.classList.remove('is-scanning');
  if (arTapCleanup) { arTapCleanup(); arTapCleanup = null; }
  if (mindarThree) {
    try { mindarThree.renderer.setAnimationLoop(null); } catch {}
    try { mindarThree.controller?.stopProcessVideo(); } catch {}
    const vid = mindarThree.video || arContainer.querySelector('video');
    if (vid?.srcObject) vid.srcObject.getTracks().forEach((t) => { try { t.stop(); } catch {} });
    arContainer.querySelectorAll('video').forEach((v) => v.remove());
    try { mindarThree.renderer.dispose(); } catch {}
    mindarThree = null;
  }
  arStarted = false;
  arCurrentlyTracked = false;
  arContainer.innerHTML = '';
  arRigs.clear();
  arPinPivot = null;
}

async function startARSession() {
  const nonce = ++arBootNonce;
  if (arStarted) return;

  if (!window.isSecureContext && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    showBanner('Kamera AR memerlukan HTTPS / localhost. Beralih ke 3D Lab...');
    switchMode('preview', activeCardIndex);
    return;
  }
  const hasTargets = await checkTargetsExists();
  if (nonce !== arBootNonce || currentMode !== 'ar') return;
  if (!hasTargets) {
    showBanner('targets.mind belum tersedia. Gunakan 3D Lab atau compile di Target.');
    switchMode('preview', activeCardIndex);
    return;
  }

  showBanner('Menyiapkan kamera & 5 model beranimasi...');
  try {
    await detectCameras();
    const { userDeviceId, environmentDeviceId } = getPreferredCameraIds();

    // Wait a layout tick so #ar-container has non-zero bounds before MindAR computes projection
    await new Promise((r) => requestAnimationFrame(r));
    if (nonce !== arBootNonce || currentMode !== 'ar') return;

    // Intercept MindAR's internal unguarded resize listener
    let mindarInternalResize = null;
    const origWinAdd = window.addEventListener.bind(window);
    window.addEventListener = function(type, listener, options) {
      if (type === 'resize') {
        mindarInternalResize = listener;
        return;
      }
      return origWinAdd(type, listener, options);
    };
    try {
      mindarThree = new MindARThree({
        container: arContainer,
        imageTargetSrc: './markers/targets.mind',
        maxTrack: 1,
        uiScanning: 'no',
        uiLoading: 'no',
        uiError: 'no',
        filterMinCF: 0.0005,
        filterBeta: 150,
        warmupTolerance: 2,
        missTolerance: 10,
        userDeviceId: userDeviceId || undefined,
        environmentDeviceId: environmentDeviceId || undefined
      });
    } finally {
      delete window.addEventListener;
    }
    mindarThree._internalResizeFn = mindarInternalResize;
    mindarThree.shouldFaceUser = arPreferUserCam;
    if (mindarThree.cssRenderer?.domElement) {
      mindarThree.cssRenderer.domElement.style.pointerEvents = 'none';
    }

    const { renderer, scene, camera } = mindarThree;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const arPmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = arPmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.add(new THREE.HemisphereLight(0xfaf6ee, 0x3d3730, 0.92));
    const dl = new THREE.DirectionalLight(0xfffdf8, 1.38);
    dl.position.set(1.5, 2.5, 2.5);
    scene.add(dl);

    await Promise.all(
      CARDS.map(async (cardDef, idx) => {
        const anchor = mindarThree.addAnchor(cardDef.targetIndex);
        const gltf = await gltfLoader.loadAsync(cardDef.glb);
        const rig = prepareCardRig(gltf, cardDef, cardDef.arScale);
        const pivotGroup = new THREE.Group();
        pivotGroup.rotation.set(0, 0, 0);
        rig.root.rotation.set(cardDef.arRotX ?? 0, 0, 0);
        pivotGroup.add(rig.root);
        anchor.group.add(pivotGroup);

        rig.pivotGroup = pivotGroup;
        rig.anchor = anchor;
        rig.userQuat = new THREE.Quaternion();
        applyArTransformToRig(rig);
        arRigs.set(idx, rig);

        anchor.onTargetFound = () => {
          arTrackedOnce = true;
          arCurrentlyTracked = true;
          body.classList.remove('is-scanning');
          syncArAdjustUI();
          if (!isArPinned) {
            syncActiveCardUI(idx);
            applyArTransformToRig(rig);
            showBanner(`${cardDef.title} aktif · Tekan Kunci untuk putar kamera`, true, 2400);
          }
        };
        anchor.onTargetLost = () => {
          if (activeCardIndex === idx) {
            arCurrentlyTracked = false;
            if (!isArPinned) {
              body.classList.add('is-scanning');
              showBanner('Arahkan kamera ke sisi depan flashcard ovelia.ar...');
            }
          }
        };
      })
    );

    if (nonce !== arBootNonce || currentMode !== 'ar') {
      destroyAR();
      return;
    }

    arTapCleanup = bindCanvasInteractions(
      arContainer,
      () => camera,
      () => arRigs.get(activeCardIndex),
      (dx, dy) => {
        const rig = arRigs.get(activeCardIndex);
        if (!rig) return;
        rotateRigByScreenDelta(rig, dx, dy);
      },
      (deltaY) => {
        arUserScale = Math.max(0.45, Math.min(2.2, arUserScale * (deltaY < 0 ? 1.07 : 0.93)));
        applyArTransformToRig(arRigs.get(activeCardIndex));
        syncArAdjustUI();
      },
      (ratio) => {
        arUserScale = Math.max(0.45, Math.min(2.2, arUserScale * ratio));
        applyArTransformToRig(arRigs.get(activeCardIndex));
        syncArAdjustUI();
      }
    );

    try {
      await mindarThree.start();
    } catch (camErr) {
      // Fallback retry without explicit deviceId filters in case mobile browser rejected an auxiliary/unnamed camera
      if (userDeviceId || environmentDeviceId) {
        mindarThree.userDeviceId = undefined;
        mindarThree.environmentDeviceId = undefined;
        await mindarThree.start();
      } else {
        throw camErr;
      }
    }
    if (nonce !== arBootNonce || currentMode !== 'ar') {
      destroyAR();
      return;
    }

    const vid = mindarThree.video || arContainer.querySelector('video');
    if (vid) {
      vid.muted = true;
      vid.playsInline = true;
      vid.play().catch(() => {});
    }
    await detectCameras();
    const activeTrack = vid?.srcObject?.getVideoTracks?.()?.[0] || null;
    const activeId = activeTrack?.getSettings?.()?.deviceId;
    if (activeId && availableVideoDevices.length > 0) {
      const fIdx = availableVideoDevices.findIndex((d) => d.deviceId === activeId);
      if (fIdx >= 0) selectedVideoDeviceIdx = fIdx;
    }
    updateCameraButtonLabel(activeTrack);
    try { mindarThree.resize(); } catch {}

    arStarted = true;
    if (!isArPinned && !arCurrentlyTracked) body.classList.add('is-scanning');
    syncArAdjustUI();
    showBanner(`Kamera aktif · Bidik kartu ${CARDS[activeCardIndex].shortName}`, true, 2600);

    const arClock = new THREE.Clock();
    const tmpScale = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const targetPinPos = new THREE.Vector3();
    const targetPinQuat = new THREE.Quaternion();
    const deltaImuQuat = new THREE.Quaternion();
    const spinQuat = new THREE.Quaternion();

    renderer.setAnimationLoop(() => {
      const dt = Math.min(0.05, arClock.getDelta());
      const activeRig = arRigs.get(activeCardIndex);

      if (activeRig?.anchor?.group?.visible) {
        activeRig.anchor.group.updateWorldMatrix(true, false);
        activeRig.anchor.group.matrixWorld.decompose(tmpPos, tmpQuat, tmpScale);
        arLastTrackedPos.copy(tmpPos);
        arLastTrackedQuat.copy(tmpQuat);
        arHasLastPose = true;

        if (isArPinned && arPinPivot) {
          arPinPivot.position.lerp(tmpPos, 0.35);
          arPinPivot.quaternion.slerp(tmpQuat, 0.35);
          arLockBasePos.copy(tmpPos);
          arLockBaseQuat.copy(tmpQuat);
          if (imuReady) {
            if (!arLockImuRef) arLockImuRef = latestImuQuat.clone();
            else arLockImuRef.copy(latestImuQuat);
          }
        }
      } else if (isArPinned && arPinPivot) {
        if (imuReady) {
          if (!arLockImuRef) arLockImuRef = latestImuQuat.clone();
          deltaImuQuat.copy(arLockImuRef).invert().multiply(latestImuQuat);
          targetPinQuat.copy(deltaImuQuat).invert().multiply(arLockBaseQuat);
          arPinPivot.quaternion.slerp(targetPinQuat, 0.36);
        }
        targetPinPos.set(
          THREE.MathUtils.clamp(arLockBasePos.x, -0.22, 0.22) * 0.45,
          THREE.MathUtils.clamp(arLockBasePos.y, -0.18, 0.18) * 0.45,
          THREE.MathUtils.clamp(arLockBasePos.z, -2.15, -1.2) + arLift * 0.35
        );
        arPinPivot.position.lerp(targetPinPos, 0.06);
      }

      for (const rig of arRigs.values()) {
        if (rig === activeRig || rig.anchor?.group?.visible) {
          stepRigPhysicsAndAnim(rig, dt);
          if (arAutoSpin && rig.pivotGroup && (isArPinned || rig.anchor?.group?.visible || arCurrentlyTracked)) {
            if (!rig.userQuat) rig.userQuat = new THREE.Quaternion();
            spinQuat.setFromAxisAngle(AXIS_Y, dt * 0.55);
            rig.userQuat.premultiply(spinQuat).normalize();
            applyArTransformToRig(rig);
          }
        }
      }
      renderer.render(scene, camera);
    });
  } catch (err) {
    let realErr = err;
    if (!err?.name && navigator.mediaDevices?.getUserMedia) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: arPreferUserCam ? 'user' : 'environment' } });
        s.getTracks().forEach((t) => t.stop());
      } catch (probeErr) {
        realErr = probeErr;
      }
    }
    const errName = realErr?.name || '';
    const errLabel = errName || realErr?.message || 'CameraUnavailable';
    console.warn(`AR standby (${errLabel}) — switching to 3D Lab fallback.`);
    destroyAR();
    const reasonHint = errName === 'NotAllowedError'
      ? 'Izin kamera diblokir browser — izinkan akses kamera di ikon gembok/kamera alamat web.'
      : errName === 'NotReadableError'
        ? 'Kamera sedang dipakai aplikasi lain — tutup aplikasi kamera lalu coba lagi.'
        : 'Kamera tidak tersedia / gagal dibuka — membuka 3D Lab.';
    await switchMode('preview', activeCardIndex);
    showBanner(`${reasonHint} (${CARDS[activeCardIndex].shortName})`);
  }
}

async function switchARCamera() {
  if (currentMode !== 'ar') return;
  await detectCameras();
  if (availableVideoDevices.length > 1) {
    selectedVideoDeviceIdx = selectedVideoDeviceIdx < 0 ? 1 : (selectedVideoDeviceIdx + 1) % availableVideoDevices.length;
  }
  arPreferUserCam = !arPreferUserCam;
  destroyAR();
  await new Promise((r) => setTimeout(r, 140));
  startARSession();
}

function switchMode(mode, cardIdxOverride = null) {
  closeAllMobilePopups();
  currentMode = mode;
  body.classList.toggle('mode-ar', mode === 'ar');
  body.classList.toggle('mode-preview', mode === 'preview');
  btnModePreview.classList.toggle('active', mode === 'preview');
  btnModeAr.classList.toggle('active', mode === 'ar');
  btnModePreview.setAttribute('aria-selected', String(mode === 'preview'));
  btnModeAr.setAttribute('aria-selected', String(mode === 'ar'));

  const targetIdx = cardIdxOverride ?? activeCardIndex;
  if (mode === 'ar') {
    arAdjustDrawer.hidden = true;
    startARSession();
  } else {
    arBootNonce++;
    destroyAR();
    loadPreviewCard(targetIdx);
  }
  syncMobileDockState();
}

// ---------- UI Wiring ----------
btnModePreview.addEventListener('click', () => switchMode('preview'));
btnModeAr.addEventListener('click', () => switchMode('ar'));
btnOpenGuide.addEventListener('click', () => setGuideOpen(true));
btnCloseGuide.addEventListener('click', () => setGuideOpen(false));
btnStartLab.addEventListener('click', () => setGuideOpen(false));
btnClosePart.addEventListener('click', () => selectPart(null));

rangeTeardown.addEventListener('input', () => setTeardownPercent(Number(rangeTeardown.value)));
stepChips.forEach((b) => b.addEventListener('click', () => setTeardownPercent(Number(b.dataset.td))));

btnAnimToggle.addEventListener('click', () => {
  isAnimPlaying = !isAnimPlaying;
  syncAnimUI();
});

btnXrayToggle.addEventListener('click', () => {
  isXrayOn = !isXrayOn;
  syncXrayUI();
});

btnPreviewSpin.addEventListener('click', () => {
  isAutoRotate = !isAutoRotate;
  btnPreviewSpin.classList.toggle('is-active', isAutoRotate);
  btnPreviewSpin.setAttribute('aria-pressed', String(isAutoRotate));
});

btnResetView.addEventListener('click', () => {
  setTeardownPercent(0);
  isXrayOn = false;
  syncXrayUI();
  isAnimPlaying = true;
  syncAnimUI();
  isAutoRotate = false;
  btnPreviewSpin.classList.remove('is-active');
  selectPart(null);
  previewPivot.rotation.set(0, 0, 0);
  controls.target.set(0, 0.06, 0);
  previewCam.position.set(1.55, 0.72, 2.78);
  controls.update();
});

btnArAdjust.addEventListener('click', () => {
  const nextOpen = arAdjustDrawer.hidden;
  closeAllMobilePopups('adjust');
  arAdjustDrawer.hidden = !nextOpen;
  if (nextOpen) syncArAdjustUI();
  syncMobileDockState();
});
btnCloseAdjust.addEventListener('click', () => { arAdjustDrawer.hidden = true; syncMobileDockState(); });
rangeArScale.addEventListener('input', () => {
  arUserScale = Number(rangeArScale.value);
  applyArTransformToRig(arRigs.get(activeCardIndex));
  syncArAdjustUI();
});
rangeArTilt.addEventListener('input', () => {
  arTiltDeg = Number(rangeArTilt.value);
  applyArTransformToRig(arRigs.get(activeCardIndex));
  syncArAdjustUI();
});
rangeArLift.addEventListener('input', () => {
  arLift = Number(rangeArLift.value);
  applyArTransformToRig(arRigs.get(activeCardIndex));
  syncArAdjustUI();
});
btnArAutospin.addEventListener('click', () => {
  arAutoSpin = !arAutoSpin;
  syncArAdjustUI();
});
btnPresetDesk?.addEventListener('click', () => {
  arTiltDeg = 20;
  for (const r of arRigs.values()) applyArTransformToRig(r);
  syncArAdjustUI();
});
btnPresetUpright?.addEventListener('click', () => {
  arTiltDeg = 90;
  for (const r of arRigs.values()) applyArTransformToRig(r);
  syncArAdjustUI();
});
btnArCamera.addEventListener('click', () => switchARCamera());
btnArPin.addEventListener('click', () => (isArPinned ? unpinActiveAR() : pinActiveAR()));
btnArXray?.addEventListener('click', () => btnXrayToggle.click());
btnArReset.addEventListener('click', () => {
  arUserScale = 1.0;
  arTiltDeg = 20;
  arLift = 0.0;
  arAutoSpin = false;
  unpinActiveAR();
  const rig = arRigs.get(activeCardIndex);
  if (rig) { rig.userQuat = new THREE.Quaternion(); applyArTransformToRig(rig); }
  syncArAdjustUI();
});

// Mobile Slim Icon Bar, Slide-Up Drawers & HUD Visibility Toggle
btnToggleHud?.addEventListener('click', () => {
  closeAllMobilePopups();
  body.classList.add('hud-hidden');
  btnToggleHud.setAttribute('aria-pressed', 'true');
});
btnShowHud?.addEventListener('click', () => {
  body.classList.remove('hud-hidden');
  btnToggleHud?.setAttribute('aria-pressed', 'false');
});
btnMobCards?.addEventListener('click', () => {
  const next = !body.classList.contains('sheet-cards');
  closeAllMobilePopups(next ? 'cards' : null);
  body.classList.toggle('sheet-cards', next);
  syncMobileDockState();
});
btnCloseSheetCards?.addEventListener('click', () => {
  body.classList.remove('sheet-cards');
  syncMobileDockState();
});
btnMobControls?.addEventListener('click', () => {
  const next = !body.classList.contains('sheet-controls');
  closeAllMobilePopups(next ? 'controls' : null);
  body.classList.toggle('sheet-controls', next);
  syncMobileDockState();
});
btnCloseSheetControls?.addEventListener('click', () => {
  body.classList.remove('sheet-controls');
  syncMobileDockState();
});
btnMobXray?.addEventListener('click', () => btnXrayToggle.click());
btnMobAnim?.addEventListener('click', () => btnAnimToggle.click());
btnMobLock?.addEventListener('click', () => (isArPinned ? unpinActiveAR() : pinActiveAR()));
btnMobExplode?.addEventListener('click', () => {
  setTeardownPercent(teardownTarget > 0.1 ? 0 : 100);
});
btnMobCamera?.addEventListener('click', () => switchARCamera());
btnMobArAdjust?.addEventListener('click', () => btnArAdjust.click());
btnMobReset?.addEventListener('click', () => {
  if (currentMode === 'ar') btnArReset.click();
  else btnResetView.click();
});

window.addEventListener('resize', () => {
  previewCam.aspect = window.innerWidth / window.innerHeight;
  previewCam.updateProjectionMatrix();
  previewRenderer.setSize(window.innerWidth, window.innerHeight);
  if (currentMode === 'ar' && mindarThree?.controller && arStarted) {
    try { mindarThree.resize(); } catch {}
  }
});

window.addEventListener('orientationchange', () => {
  if (currentMode === 'ar' && mindarThree?.controller && arStarted) {
    setTimeout(() => { try { mindarThree.resize(); } catch {} }, 220);
  }
});

// ---------- Vanity URL Boot & Routing ----------
const ROUTE_SLUGS = {
  smartphone: 0,
  fullphone: 0,
  '01': 0,
  touchscreen: 1,
  amoled: 1,
  '02': 1,
  battery: 2,
  baterai: 2,
  '03': 2,
  camera: 3,
  kamera: 3,
  '04': 3,
  wireless: 4,
  wirelesscharging: 4,
  qi: 4,
  '05': 4
};

function resolveCardIdx(raw) {
  if (!raw) return null;
  const k = raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (k in ROUTE_SLUGS) return ROUTE_SLUGS[k];
  const n = Number(k);
  return Number.isInteger(n) && n >= 1 && n <= CARDS.length ? n - 1 : null;
}

const pathSeg = window.location.pathname.replace(/^\/+|\/+$/g, '').split('/').pop().toLowerCase();
const pathHasCard = pathSeg in ROUTE_SLUGS;
const pathDirectAR = pathHasCard || pathSeg === 'ar';

const qs = new URLSearchParams(window.location.search);
const qsMode = (qs.get('mode') || '').trim().toLowerCase();
const qsCard = (qs.get('card') || '').trim();
const bootCardIdx = resolveCardIdx(qsCard) ?? (pathHasCard ? ROUTE_SLUGS[pathSeg] : 0);
const bootMode = qsMode || (pathDirectAR ? 'ar' : 'preview');

setTeardownPercent(0);
syncAnimUI();
syncXrayUI();
syncArAdjustUI();
syncActiveCardUI(bootCardIdx);

let onboarded = false;
try { onboarded = sessionStorage.getItem('ovelia_onboarded') === '1'; } catch {}

if (bootMode === 'ar') {
  setGuideOpen(false);
  switchMode('ar', bootCardIdx);
} else {
  loadPreviewCard(bootCardIdx);
  if (!onboarded && qsMode !== 'preview') {
    setGuideOpen(false); // keep canvas clear on first load; user can press Panduan anytime
  }
}

onboardingBackdrop.addEventListener('click', (e) => {
  if (e.target === onboardingBackdrop) setGuideOpen(false);
});

previewContainer.addEventListener('pointerdown', () => {
  if (body.classList.contains('sheet-cards') || body.classList.contains('sheet-controls')) {
    closeAllMobilePopups('keepPart');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!onboardingBackdrop.hidden) setGuideOpen(false);
    else if (!partDrawer.hidden) selectPart(null);
    else closeAllMobilePopups();
  }
});
