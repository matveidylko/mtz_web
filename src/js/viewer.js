/* 3D-вьюер: только GLB, без процедурных моделей и без импорта FBX. */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PLACEHOLDER_MODELS } from "./config.js";

const $ = (selector, root = document) => root.querySelector(selector);

/* Подписи вьюера приходят из JSON страницы (RU/EN). */
const V = (window.__MTZ_I18N__ && window.__MTZ_I18N__.viewer) || {};
const v = (key, fallback) => V[key] || fallback;

/* Слоты техники: target — желаемая длина по X/Z в метрах, anchor — смещение
   относительно трактора, rotationY — доводка ориентации после экспорта. */
const SLOTS = {
  tractor: { file: "tractor.glb", target: 4.3, anchor: [0, 0, 0], rotationY: 0 },
  plow: { file: "plow.glb", target: 2.65, anchor: [0, 0, -2.25], rotationY: 0 },
  blade: { file: "blade.glb", target: 2.65, anchor: [0, 0, 2.45], rotationY: 0 },
  trailer: { file: "trailer.glb", target: 3.8, anchor: [0, 0, -3.15], rotationY: 0 },
  mower: { file: "mower.glb", target: 2.25, anchor: [1.55, 0, -0.18], rotationY: 0 },
};

const COLORS = { red: 0xb7202e, blue: 0x1f4e8c };
const BACKGROUNDS = {
  studio: 0xdcd9d0,
  paper: 0xf3efe6,
  dark: 0x16181c,
  olive: 0x66713f,
  white: 0xffffff,
};
const EXPLODE_NAMES = /^(cabin|hood|wheels?|fenders?|exhaust)/i;

const frame = $("#viewerFrame");
const canvas = $("#tractor-canvas");

function init() {
  const fallback = $("#viewerFallback");
  const fallbackText = $("#viewerFallbackText");
  const loading = $("#viewerLoading");
  const loadingText = $("#viewerLoadingText");
  const retryButton = $("#viewerRetry");
  const status = $("#viewerStatus");
  const attachmentSelect = $("#attachmentSelect");
  const cameraSelect = $("#cameraSelect");
  const colorSelect = $("#colorSelect");
  const colorControl = $("#colorControl");
  const explodeControl = $("#explodeControl");
  const explodeRange = $("#explodeRange");
  const backgroundSelect = $("#backgroundSelect");
  const autoRotate = $("#autoRotate");
  const rotateSpeed = $("#rotateSpeed");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isMobile = window.matchMedia("(max-width: 850px)").matches;

  const demo = $("#viewerDemo");
  if (demo && PLACEHOLDER_MODELS) demo.hidden = false;

  const setStatus = (text, mode = "ok") => {
    if (!status) return;
    status.textContent = text;
    status.classList.toggle("is-error", mode === "error");
    status.classList.toggle("is-loading", mode === "loading");
  };

  const setLoadingState = (text, percent = null, canRetry = false) => {
    if (loading) loading.hidden = false;
    if (loadingText) loadingText.textContent = percent === null ? text : `${text}${percent !== undefined ? ` ${percent}` : ""}`;
    if (retryButton) retryButton.hidden = !canRetry;
  };

  const showFallback = (text) => {
    if (fallbackText && text) fallbackText.textContent = text;
    if (fallback) fallback.style.display = "flex";
    if (canvas) canvas.style.display = "none";
    setLoadingState(text || v("model_error", "ОШИБКА ЗАГРУЗКИ МОДЕЛИ"), null, true);
    setStatus(v("unavailable", "3D-МОДЕЛЬ НЕДОСТУПНА"), "error");
    [attachmentSelect, cameraSelect, colorSelect, autoRotate, rotateSpeed].forEach((element) => {
      if (element) element.disabled = true;
    });
  };
  retryButton?.addEventListener("click", () => window.location.reload());

  /* ------------------------------------------------------------- сцена */

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (error) {
    showFallback(v("webgl", "Браузер не поддерживает WebGL. Показана статичная схема трактора."));
    return;
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    running = false;
    showFallback(v("webgl", "Графический контекст WebGL прерван. Показана статичная схема трактора."));
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BACKGROUNDS.studio);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(5.2, 3.1, 6.4);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.5;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.target.set(0, 1, 0);
  controls.autoRotate = !reducedMotion.matches;
  controls.autoRotateSpeed = 0.6;

  if (autoRotate) autoRotate.checked = controls.autoRotate;

  /* Свет и окружение */
  const hemi = new THREE.HemisphereLight(0xffffff, 0x54595e, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
  keyLight.position.set(6, 9, 5);
  keyLight.castShadow = !isMobile;
  keyLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 40;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -9;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdfe7ff, 0.9);
  rimLight.position.set(-6, 5, -6);
  scene.add(rimLight);

  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  } catch (error) {
    // Без окружения сцена остаётся рабочей: есть hemisphere и два directional.
  }

  /* Подиум и сетка */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.ShadowMaterial({ opacity: 0.24 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(24, 24, 0x6a7076, 0x9aa0a6);
  grid.material.transparent = true;
  grid.material.opacity = 0.32;
  grid.position.y = 0.003;
  scene.add(grid);

  /* ------------------------------------------------------------- загрузка */

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(`${window.__MTZ_ROOT__ || "./"}assets/draco/`);
  dracoLoader.setDecoderConfig({ type: "wasm" });
  dracoLoader.setWorkerLimit(isMobile ? 1 : 2);
  const loader = new GLTFLoader().setDRACOLoader(dracoLoader);

  const cache = new Map();
  const tractorGroup = new THREE.Group();
  const attachmentGroup = new THREE.Group();
  scene.add(tractorGroup, attachmentGroup);

  let ready = false;
  let bodyMaterials = [];
  let dracoPreloadPromise = null;

  function preloadDraco() {
    if (dracoPreloadPromise) return dracoPreloadPromise;
    const start = performance.now();
    dracoLoader.preload();
    dracoPreloadPromise = true;
    window.requestAnimationFrame(() => {
      console.info(`[MTZ 3D] Draco preload initiated: ${(performance.now() - start).toFixed(1)} ms`);
    });
    return dracoPreloadPromise;
  }

  function loadModel(key) {
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    const slot = SLOTS[key];
    return new Promise((resolve, reject) => {
      const loadStart = performance.now();
      let downloadEnd = null;
      const parseStart = loadStart;
      console.info(`[MTZ 3D] GLB download start: ${loadStart.toFixed(1)} ms`);
      setLoadingState(v("loading_file", "ЗАГРУЗКА ФАЙЛА"));
      setStatus(v("loading_file", "ЗАГРУЗКА ФАЙЛА"), "loading");
      preloadDraco();
      loader.load(
        `${window.__MTZ_ROOT__ || "./"}models/${slot.file}`,
        (gltf) => {
          const parseEnd = performance.now();
          console.info(`[MTZ 3D] GLTF parse/decode: ${(parseEnd - parseStart).toFixed(1)} ms`);
          setLoadingState(v("preparing_scene", "ПОДГОТОВКА СЦЕНЫ"));
          setStatus(v("preparing_scene", "ПОДГОТОВКА СЦЕНЫ"), "loading");
          const prepareStart = performance.now();
          const root = gltf.scene;
          root.rotation.y = slot.rotationY;
          const bboxStart = performance.now();
          fitSlot(root, slot);
          console.info(`[MTZ 3D] Bounding Box + scaling: ${(performance.now() - bboxStart).toFixed(1)} ms`);
          root.traverse((child) => {
            if (!child.isMesh) return;
            child.castShadow = true;
            child.receiveShadow = true;
            if (Array.isArray(child.material)) child.material = child.material.map((m) => m.clone());
            else if (child.material) child.material = child.material.clone();
          });
          cache.set(key, root);
          console.info(`[MTZ 3D] Material/object preparation: ${(performance.now() - prepareStart).toFixed(1)} ms`);
          resolve(root);
        },
        (event) => {
          if (!event.lengthComputable) {
            setLoadingState(v("loading_file", "ЗАГРУЗКА ФАЙЛА"));
            return;
          }
          const percent = Math.round((event.loaded / event.total) * 100);
          const safePercent = Math.min(99, Math.max(0, percent));
          downloadEnd = downloadEnd ?? (safePercent === 99 ? performance.now() : null);
          if (event.loaded >= event.total) console.info(`[MTZ 3D] GLB download: ${(performance.now() - loadStart).toFixed(1)} ms`);
          if (safePercent >= 99) setLoadingState(v("decoding", "ДЕКОДИРОВАНИЕ МОДЕЛИ"));
          else setLoadingState(v("loading_file", "ЗАГРУЗКА ФАЙЛА"), `${safePercent}%`);
          setStatus(v("loading_percent", "ЗАГРУЗКА {percent}%").replace("{percent}", safePercent), "loading");
        },
        (error) => {
          console.error("[MTZ 3D] Model load failed", error);
          setLoadingState(v("model_error", "ОШИБКА ЗАГРУЗКИ МОДЕЛИ"), null, true);
          setStatus(v("model_error", "ОШИБКА ЗАГРУЗКИ МОДЕЛИ"), "error");
          reject(error);
        }
      );
    });
  }

  function fitSlot(root, slot) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const scale = slot.target / Math.max(size.x, size.z, 0.0001);
    root.scale.multiplyScalar(scale);
    root.updateMatrixWorld(true);

    box.setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box.min.y;

    root.position.x += slot.anchor[0];
    root.position.y += slot.anchor[1];
    root.position.z += slot.anchor[2];
    root.updateMatrixWorld(true);
  }

  /* ------------------------------------------------------------- управление */

  function collectBodyMaterials(root) {
    const found = [];
    root.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        if (/mtz[_\s-]?body/i.test(material.name || "")) found.push(material);
      });
    });
    return found;
  }

  function applyColor(name) {
    const color = COLORS[name] ?? COLORS.red;
    bodyMaterials.forEach((material) => {
      if (material.color) material.color.setHex(color);
    });
  }

  function prepareExplode(root) {
    const modelBox = new THREE.Box3().setFromObject(root);
    const center = modelBox.getCenter(new THREE.Vector3());
    const nodes = [];
    root.traverse((child) => {
      if (child === root || !child.name) return;
      if (!EXPLODE_NAMES.test(child.name)) return;
      const nodeBox = new THREE.Box3().setFromObject(child);
      const nodeCenter = nodeBox.getCenter(new THREE.Vector3());
      const direction = nodeCenter.sub(center);
      if (direction.lengthSq() < 1e-4) direction.set(0, 1, 0);
      child.userData.basePosition = child.position.clone();
      child.userData.explodeDirection = direction.normalize();
      nodes.push(child);
    });
    return nodes;
  }

  let explodeNodes = [];

  function applyExplode(value) {
    const amount = Number(value) * 1.1;
    explodeNodes.forEach((node) => {
      const base = node.userData.basePosition;
      const direction = node.userData.explodeDirection;
      node.position.copy(base).addScaledVector(direction, amount);
    });
  }

  function frameAll(preset = "three") {
    const box = new THREE.Box3();
    const targets = [tractorGroup, attachmentGroup].filter((group) => group.children.length);
    if (!targets.length) return;
    targets.forEach((group) => box.expandByObject(group));

    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, 0.8);
    const center = sphere.center.clone();
    const distance = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.08;

    const directions = {
      three: new THREE.Vector3(0.78, 0.42, 1),
      front: new THREE.Vector3(0, 0.16, 1),
      side: new THREE.Vector3(1, 0.16, 0),
      top: new THREE.Vector3(0.001, 1, 0.001),
      cabin: new THREE.Vector3(0.6, 0.4, 0.75),
    };
    const direction = (directions[preset] ?? directions.three).clone().normalize();

    const target = center.clone();
    let distanceFinal = distance;
    if (preset === "cabin") {
      target.y += radius * 0.35;
      distanceFinal = distance * 0.55;
    }

    camera.position.copy(target).addScaledVector(direction, distanceFinal);
    controls.target.copy(target);
    controls.minDistance = radius * 0.6;
    controls.maxDistance = radius * 6;
    controls.update();
  }

  function setBackground(name) {
    const color = BACKGROUNDS[name] ?? BACKGROUNDS.studio;
    scene.background = new THREE.Color(color);
    const isDark = name === "dark";
    frame.classList.toggle("is-dark", isDark);
    grid.material.opacity = isDark ? 0.22 : 0.32;
    ground.material.opacity = isDark ? 0.4 : 0.24;
  }

  async function selectAttachment(key) {
    if (!ready) return;
    attachmentGroup.clear();
    if (key === "tractor") {
      if (loading) loading.hidden = true;
      setStatus(v("active", "3D-МОДЕЛЬ АКТИВНА"));
      frameAll(cameraSelect?.value ?? "three");
      return;
    }
    try {
      const model = await loadModel(key);
      attachmentGroup.add(model);
      if (loading) loading.hidden = true;
      setStatus(v("active", "3D-МОДЕЛЬ АКТИВНА"));
      frameAll(cameraSelect?.value ?? "three");
    } catch (error) {
      setStatus(v("attachment_missing", "АГРЕГАТ НЕ ЗАГРУЖЕН"), "error");
      if (loading) {
        loading.hidden = false;
        loading.textContent = v("attachment_nofile", "НЕТ ФАЙЛА АГРЕГАТА");
      }
    }
  }

  /* ------------------------------------------------------------- рендер */

  let onScreen = true;
  let running = false;
  let renderDirty = true;

  function tick() {
    if (!running) return;
    const controlsChanged = controls.update();
    if (renderDirty || controlsChanged || controls.autoRotate) {
      renderer.render(scene, camera);
      renderDirty = false;
    }
    requestAnimationFrame(tick);
  }

  function sync() {
    const shouldRun = onScreen && !document.hidden;
    if (shouldRun && !running) {
      running = true;
      requestAnimationFrame(tick);
    } else if (!shouldRun) {
      running = false;
    }
  }

  function resize() {
    const width = Math.max(1, frame.clientWidth);
    const height = Math.max(1, frame.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderDirty = true;
  }

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(frame);
  else window.addEventListener("resize", resize);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { threshold: 0.02 }
    ).observe(frame);
  }
  document.addEventListener("visibilitychange", sync);

  /* ------------------------------------------------------------- события */

  attachmentSelect?.addEventListener("change", (event) => selectAttachment(event.target.value));
  cameraSelect?.addEventListener("change", (event) => frameAll(event.target.value));
  colorSelect?.addEventListener("change", (event) => applyColor(event.target.value));
  backgroundSelect?.addEventListener("change", (event) => setBackground(event.target.value));
  explodeRange?.addEventListener("input", (event) => applyExplode(event.target.value));
  autoRotate?.addEventListener("change", (event) => {
    controls.autoRotate = event.target.checked;
  });
  rotateSpeed?.addEventListener("input", (event) => {
    controls.autoRotateSpeed = Number(event.target.value);
  });

  $("#resetView")?.addEventListener("click", () => {
    if (attachmentSelect) attachmentSelect.value = "tractor";
    if (cameraSelect) cameraSelect.value = "three";
    if (colorSelect) colorSelect.value = "red";
    if (explodeRange) explodeRange.value = "0";
    if (autoRotate) autoRotate.checked = !reducedMotion.matches;
    if (rotateSpeed) rotateSpeed.value = "0.6";
    if (backgroundSelect) backgroundSelect.value = "studio";
    applyColor("red");
    applyExplode(0);
    setBackground("studio");
    controls.autoRotate = !reducedMotion.matches;
    controls.autoRotateSpeed = 0.6;
    selectAttachment("tractor");
  });

  $("#screenshotBtn")?.addEventListener("click", () => {
    renderer.render(scene, camera);

    /* Плашка с названием проекта и адресом сайта в правом нижнем углу. */
    const stamp = (source) => {
      const out = document.createElement("canvas");
      out.width = source.width;
      out.height = source.height;
      const ctx = out.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(source, 0, 0);

      const base = Math.min(out.width, out.height);
      const pad = Math.round(base * 0.028);
      const titleSize = Math.round(base * 0.036);
      const subSize = Math.round(base * 0.022);
      const host = location.hostname.replace(/^www\./, "");
      const title = "МТЗ 82.1 · VR";

      ctx.font = `700 ${titleSize}px "Golos Text", sans-serif`;
      const titleWidth = ctx.measureText(title).width;
      ctx.font = `500 ${subSize}px "JetBrains Mono", monospace`;
      const hostWidth = host ? ctx.measureText(host).width : 0;

      const boxWidth = Math.max(titleWidth, hostWidth) + pad * 2 + Math.round(titleSize * 0.5);
      const boxHeight = pad * 2 + titleSize + (host ? subSize + Math.round(pad * 0.5) : 0);
      const x = out.width - boxWidth - pad;
      const y = out.height - boxHeight - pad;

      ctx.fillStyle = "rgba(22,24,28,.82)";
      ctx.fillRect(x, y, boxWidth, boxHeight);
      ctx.fillStyle = "#B7202E";
      ctx.fillRect(x, y, Math.max(4, Math.round(titleSize * 0.34)), boxHeight);

      ctx.textBaseline = "top";
      ctx.fillStyle = "#F2EFE6";
      ctx.font = `700 ${titleSize}px "Golos Text", sans-serif`;
      ctx.fillText(title, x + pad + Math.round(titleSize * 0.55), y + pad);
      if (host) {
        ctx.fillStyle = "#B9B5A9";
        ctx.font = `500 ${subSize}px "JetBrains Mono", monospace`;
        ctx.fillText(host, x + pad + Math.round(titleSize * 0.55), y + pad + titleSize + Math.round(pad * 0.4));
      }
      return out;
    };

    const stamped = stamp(canvas);
    (stamped || canvas).toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = v("screenshot", "MTZ-82-1.png");
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    }, "image/png");
  });

  $("#fullscreenBtn")?.addEventListener("click", () => {
    if (!document.fullscreenElement) frame.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  });

  /* Клавиатура: стрелки — поворот, плюс/минус — масштаб. */
  canvas.addEventListener("keydown", (event) => {
    const step = 0.12;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? 1 : -1;
      controls.rotateLeft(direction * step * 2);
      controls.update();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      controls.rotateUp((event.key === "ArrowUp" ? 1 : -1) * step);
      controls.update();
    } else if (event.key === "+" || event.key === "=" || event.key === "-") {
      event.preventDefault();
      const factor = event.key === "-" ? 1.12 : 0.89;
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    }
  });

  /* ------------------------------------------------------------- старт */

  resize();
  sync();

  (async () => {
    setStatus(v("loading_model", "ЗАГРУЗКА МОДЕЛИ"), "loading");
    try {
      const tractor = await loadModel("tractor");
      tractorGroup.add(tractor);
      bodyMaterials = collectBodyMaterials(tractor);
      if (!bodyMaterials.length && colorControl) colorControl.hidden = true;
      applyColor("red");

      explodeNodes = prepareExplode(tractor);
      if (explodeNodes.length && explodeControl) explodeControl.hidden = false;

      if (loading) loading.hidden = true;
      ready = true;
      setStatus(v("active", "3D-МОДЕЛЬ АКТИВНА"));
      frameAll("three");
      renderer.render(scene, camera);
      const firstFrameStart = performance.now();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          console.info(`[MTZ 3D] Model added + first frame: ${(performance.now() - firstFrameStart).toFixed(1)} ms`);
          setLoadingState(v("ready", "ГОТОВО"));
          setStatus(v("active", "3D-МОДЕЛЬ АКТИВНА"));
          window.setTimeout(() => {
            if (loading) loading.hidden = true;
          }, 350);
        });
      });
    } catch (error) {
      showFallback(v("model_error", "Файл tractor.glb не найден или не загрузился. Показана статичная схема трактора."));
    }
  })();
}

if (frame && canvas) init();
