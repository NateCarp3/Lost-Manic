import Lenis from "lenis";

/* Lost Maniac intro. Layout, scroll story and scene rig from the GetLayers template Laocoon.
   The statue is replaced by the Lost Maniac logo, extruded with the GetLayers "SVG to 3D" recipe. */

/* ============================================================ motion helpers */
const cubicBezier = (x1, y1, x2, y2) => {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const solveT = (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) return t;
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    while (lo < hi) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-6) return t;
      if (x > v) lo = t; else hi = t;
      if (hi - lo < 1e-7) break;
      t = (lo + hi) / 2;
    }
    return t;
  };
  return (p) => (p <= 0 ? 0 : p >= 1 ? 1 : sampleY(solveT(p)));
};
const EASE_OUT_EXPO = cubicBezier(0.16, 1, 0.3, 1);
/* react-spring's named easings, exact */
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;

/* Reduced motion — react-spring's skipAnimation: every DOM animation jumps to its end. */
const rmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const applyRm = () => document.documentElement.classList.toggle("rm", rmQuery.matches);
applyRm();
rmQuery.addEventListener("change", applyRm);
const reduced = () => rmQuery.matches;

/* A duration tween over a set of keys, retargeted from the current values (a duration spring). */
const tweens = new Set();
let tweenRaf = 0;
const tweenTick = (now) => {
  tweenRaf = 0;
  tweens.forEach((tw) => tw.step(now));
  if (tweens.size) tweenRaf = requestAnimationFrame(tweenTick);
};
const animate = (state, to, { duration, ease, delay = 0 }, apply, onRest) => {
  if (state._tw) tweens.delete(state._tw);
  const from = {};
  for (const k in to) from[k] = state[k];
  const start = performance.now() + (reduced() ? 0 : delay);
  const dur = reduced() ? 0 : duration;
  const tw = {
    step(now) {
      if (now < start) return;
      const p = dur <= 0 ? 1 : Math.min(1, (now - start) / dur);
      const e = ease(p);
      for (const k in to) state[k] = from[k] + (to[k] - from[k]) * e;
      apply(state);
      if (p >= 1) { tweens.delete(tw); state._tw = null; if (onRest) onRest(); }
    },
  };
  state._tw = tw;
  tweens.add(tw);
  if (!tweenRaf) tweenRaf = requestAnimationFrame(tweenTick);
};

/* ============================================================ scroll (Lenis) + lock */
window.scrollTo(0, 0);
const lenis = new Lenis({ smoothWheel: true });
window.lenis = lenis;
const lenisRaf = (time) => { lenis.raf(time); requestAnimationFrame(lenisRaf); };
requestAnimationFrame(lenisRaf);

const html = document.documentElement;
const lockScroll = () => {
  lenis.stop();
  html.style.position = "relative"; html.style.overflow = "hidden"; html.style.height = "100%";
};
const unlockScroll = () => {
  lenis.start();
  html.style.removeProperty("position"); html.style.removeProperty("overflow"); html.style.removeProperty("height");
};

/* ============================================================ the story driver */
const SLIDE_RANGES = { bronze: [-0.1, 0.12], marble: [0.28, 0.4], fluid: [0.56, 0.68], digital: [0.84, 1.05] };
const NAV_TARGETS = [0.0, 0.34, 0.62, 0.94];
const isActive = (s, [a, b]) => s >= a && s <= b;
const dashProgress = (s, i) => Math.max(0, Math.min(1, (s - i * 0.25) / 0.25));
const dotTop = (s, i) => {
  const startY = ((i * 17) % 80) + 10;
  let speed = 90 + ((i * 55) % 180);
  if (i % 2 === 0) speed = -speed;
  const y = startY + s * speed;
  return ((y % 100) + 100) % 100;
};

let target = 0, current = 0;
const listeners = new Set();

// The story runs over the page's scroll minus a short tail. Scrolling on through the tail fades
// the stage to white and carries on into the store.
const tailLength = () => document.documentElement.scrollHeight * 0.0625; // 60vh of the 960vh page
const storyMax = () => document.documentElement.scrollHeight - window.innerHeight - tailLength();
const veilEl = document.getElementById("veil");
const storeUrl = document.querySelector(".cta").href;
let leaving = false;
const leaveCheck = (maxScroll) => {
  const t = Math.max(0, Math.min(1, (window.scrollY - maxScroll) / tailLength()));
  veilEl.style.opacity = leaving ? 1 : t;
  if (t >= 0.97 && !leaving) { leaving = true; window.location.href = storeUrl; }
};
// Coming back with the browser's Back button: land on the last chapter, not on the white veil.
window.addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  leaving = false;
  window.scrollTo(0, storyMax() * 0.94);
});
const tick = () => {
  requestAnimationFrame(tick);
  const maxScroll = storyMax();
  target = maxScroll > 0 ? Math.min(1, window.scrollY / maxScroll) : 0;
  current += (target - current) * 0.025;
  leaveCheck(maxScroll);
  listeners.forEach((fn) => fn(current));
};
requestAnimationFrame(tick);
const story = { get target() { return target; }, get current() { return current; } };

const scrollToStory = (index) => {
  const targetY = storyMax() * (NAV_TARGETS[index] ?? 0);
  if (lenis) lenis.scrollTo(targetY);
  else window.scrollTo({ top: targetY, behavior: "smooth" });
};
document.querySelectorAll("[data-story]").forEach((a) => {
  a.addEventListener("click", (e) => { e.preventDefault(); scrollToStory(+a.dataset.story); });
});

/* ============================================================ the intro: loader → reveal */
const INTRO = { scene: 0, lines: 120, lineStagger: 90, header: 380, headerStagger: 90, slides: 700, dots: 1000 };
const MIN_MS = 700, CAP_MS = 8000, FILL_CLOSE_MS = 300;

const loaderEl = document.getElementById("loader");
const contentEl = document.getElementById("loader-content");
const fillEl = loaderEl.querySelector(".ld-fill");
const dotEl = loaderEl.querySelector(".ld-dot");
const pctEl = loaderEl.querySelector(".ld-pct");

let phase = "loading", progress = 0, sceneReady = false, revealTimer = 0, slidesOpen = false;
const t0 = performance.now();
lockScroll();

const fill = { p: 0 };
let shownLast = 0;
const writeFill = (s) => {
  fillEl.style.width = `${s.p * 100}%`;
  dotEl.style.left = `${s.p * 100}%`;
  pctEl.textContent = `${Math.round(s.p * 100)}%`;
};
const updateFill = () => {
  const shown = sceneReady || phase === "revealing" ? 1 : progress * 0.92;
  if (shown === shownLast) return;
  shownLast = shown;
  animate(fill, { p: shown }, { duration: 500, ease: easeOutCubic }, writeFill);
};

const content = { opacity: 0, y: 8 };
const writeContent = (s) => { contentEl.style.opacity = s.opacity; contentEl.style.transform = `translate3d(0,${s.y}px,0)`; };
animate(content, { opacity: 1, y: 0 }, { duration: 900, ease: EASE_OUT_EXPO }, writeContent);

const schedule = () => {
  if (phase === "revealing") return;
  clearTimeout(revealTimer);
  const elapsed = performance.now() - t0;
  const wait = sceneReady ? Math.max(MIN_MS - elapsed, FILL_CLOSE_MS) : Math.max(CAP_MS - elapsed, 0);
  revealTimer = setTimeout(reveal, wait);
};
schedule();

const loader = {
  setProgress(p) { progress = p; updateFill(); },
  setSceneReady() { sceneReady = true; progress = 1; updateFill(); schedule(); },
};

const at = (ms, fn) => setTimeout(fn, ms);
function reveal() {
  if (phase === "revealing") return;
  phase = "revealing";
  unlockScroll();
  updateFill();
  loaderEl.setAttribute("aria-busy", "false");
  loaderEl.classList.add("leaving");
  animate(content, { opacity: 0, y: -14 }, { duration: 450, ease: easeInOutCubic }, writeContent);
  const veil = { opacity: 1 };
  animate(veil, { opacity: 0 }, { duration: 950, ease: easeInOutSine, delay: 100 },
    (s) => { loaderEl.style.opacity = s.opacity; }, () => loaderEl.remove());

  // the beats, all timed from this instant
  at(INTRO.scene, () => document.getElementById("webgl").classList.add("on"));
  document.querySelectorAll("[data-beat]").forEach((el) => at(+el.dataset.beat, () => el.classList.add("on")));
  at(INTRO.slides, () => { slidesOpen = true; });
  at(INTRO.dots, () => document.querySelectorAll(".gdots").forEach((el) => el.classList.add("on")));
  document.querySelectorAll(".cur").forEach((el) => el.classList.add("on"));
}

/* ============================================================ the chapters — letters, copy, image */
document.querySelectorAll(".title[data-lines]").forEach((title) => {
  const lines = title.dataset.lines.split("|");
  let n = 0;
  lines.forEach((line, li) => {
    if (li > 0) title.appendChild(document.createElement("br"));
    Array.from(`${line}${li < lines.length - 1 ? " " : ""}`).forEach((ch) => {
      if (ch === " ") { title.appendChild(document.createTextNode(" ")); return; }
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = ch;
      s.style.transitionDelay = `${n++ * 35}ms`;
      title.appendChild(s);
    });
  });
  title.removeAttribute("data-lines");
});

const slideEls = (id) => {
  const sec = document.getElementById(id);
  return { title: sec.querySelector(".title"), copies: [...sec.querySelectorAll(".copy")] };
};
const slides = [
  { range: SLIDE_RANGES.bronze, ...slideEls("slide-1") },
  { range: SLIDE_RANGES.marble, ...slideEls("slide-2"), image: document.getElementById("slide-2-img") },
  { range: SLIDE_RANGES.fluid, ...slideEls("slide-3") },
  { range: SLIDE_RANGES.digital, ...slideEls("slide-4") },
].map((s) => ({ ...s, active: false, played: false }));

const setSlide = (s, on) => {
  s.active = on;
  if (on && !s.played) {
    // First play: the letters gain their blur at the out state, without a transition.
    s.played = true;
    s.title.classList.add("played", "notrans");
    void s.title.offsetWidth;
    s.title.classList.remove("notrans");
  }
  s.title.classList.toggle("on", on);
  s.copies.forEach((p) => p.classList.toggle("on", on));
  if (s.image) s.image.classList.toggle("on", on);
};
listeners.add((scroll) => {
  for (const s of slides) {
    const on = isActive(scroll, s.range) && slidesOpen;
    if (on !== s.active) setSlide(s, on);
  }
});

/* ============================================================ grid dots + story dashes */
const dots = [...document.querySelectorAll(".gdot")];
const dashFills = [...document.querySelectorAll(".dash-fill")];
const writeGrid = (scroll) => {
  dots.forEach((d, i) => { d.style.top = `${dotTop(scroll, i)}%`; });
  dashFills.forEach((f, i) => { f.style.height = `${dashProgress(scroll, i) * 100}%`; });
};
writeGrid(0);
listeners.add(writeGrid);

/* ============================================================ the cursor */
{
  const inner = document.querySelector(".cur-inner");
  const outer = document.querySelector(".cur-outer");
  const tgt = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const ring = { ...tgt };
  inner.style.left = "0px"; inner.style.top = "0px";
  window.addEventListener("mousemove", (e) => {
    tgt.x = e.clientX; tgt.y = e.clientY;
    inner.style.left = `${e.clientX}px`; inner.style.top = `${e.clientY}px`;
  });
  listeners.add(() => {
    ring.x += (tgt.x - ring.x) * 0.2;
    ring.y += (tgt.y - ring.y) * 0.2;
    outer.style.left = `${ring.x}px`; outer.style.top = `${ring.y}px`;
  });
}

/* ============================================================ phone chapter menu */
{
  const panel = document.getElementById("menu-panel");
  const buttons = [...document.querySelectorAll(".mm-btn")];
  const items = [...panel.querySelectorAll(".mp-item")];
  const vals = items.map(() => ({ opacity: 0, y: 18 }));
  let open = false, trailRaf = 0;

  const writeItem = (el, v) => { el.style.opacity = v.opacity; el.style.transform = `translate3d(0,${v.y}px,0)`; };
  // useTrail: item 0 tweens to the target, every later item tweens toward the LIVE value of the one before it.
  const runTrail = () => {
    cancelAnimationFrame(trailRaf);
    const to = open ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 };
    const from = vals.map((v) => ({ ...v }));
    const start = performance.now() + (reduced() ? 0 : open ? 120 : 0);
    const dur = reduced() ? 0 : 900;
    const step = (now) => {
      const p = now < start ? 0 : dur <= 0 ? 1 : Math.min(1, (now - start) / dur);
      const e = EASE_OUT_EXPO(p);
      vals.forEach((v, i) => {
        const goal = i === 0 ? to : vals[i - 1];
        v.opacity = from[i].opacity + (goal.opacity - from[i].opacity) * e;
        v.y = from[i].y + (goal.y - from[i].y) * e;
        writeItem(items[i], v);
      });
      if (p < 1) trailRaf = requestAnimationFrame(step);
    };
    trailRaf = requestAnimationFrame(step);
  };

  const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
  const setOpen = (v) => {
    if (v === open) return;
    open = v;
    buttons.forEach((b) => {
      b.classList.toggle("mm-open", open);
      b.setAttribute("aria-expanded", String(open));
      b.setAttribute("aria-label", open ? "Close chapters" : "Open chapters");
    });
    panel.classList.toggle("open", open);
    panel.setAttribute("aria-hidden", String(!open));
    panel.inert = !open;
    if (open) { lockScroll(); window.addEventListener("keydown", onKey); }
    else { window.removeEventListener("keydown", onKey); unlockScroll(); }
    runTrail();
  };
  buttons.forEach((b) => b.addEventListener("click", () => setOpen(!open)));
  panel.querySelectorAll("[data-chapter]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      setOpen(false);
      // glide once the scroll lock is released
      setTimeout(() => scrollToStory(+a.dataset.chapter), 80);
    });
  });
}

/* ============================================================ the WebGL scene (src/lib/scene/laocoon.ts) */
// If WebGL or the 3D logo fails, the page still opens: the loader hands over and the copy shows.
const sceneFail = (err) => {
  console.error("[intro] 3D scene failed:", err);
  loader.setSceneReady();
};

const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));

// Portrait framing: t = 0 at aspect >= 1.3 (every landscape screen renders the base camera),
// rising to 1 at a phone's 0.46 — the orbit pulls back x1.8, the first screen's left shift fades
// out, and the statue lifts so the bottom-anchored copy has room.
const portraitFraming = (aspect) => {
  const t = Math.min(1, Math.max(0, (1.3 - aspect) / (1.3 - 0.46)));
  return { radius: 1 + 0.8 * t, shiftX: 1 - t, lookY: -0.55 * t };
};

function initLaocoon(THREE, SVGLoader, RoomEnvironment, canvas, story, hooks = {}) {
  let modelPivot, mixer;
  const timer = new THREE.Timer();

  let mouseX = 0;
  let mouseY = 0;
  let targetMouseX = 0;
  let targetMouseY = 0;

  const shaderUniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uScroll: { value: 0 },
  };

  let sparkParticles;
  const sparkCount = 450;
  const sparkData = [];

  const sizes = { width: window.innerWidth, height: window.innerHeight };

  let rafId = 0;
  let disposed = false;
  let modelInScene = false;
  let readySent = false;

  // 1. Scene — deep black, thin exponential fog
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#000000");
  scene.fog = new THREE.FogExp2("#000000", 0.01);

  // 2. Camera
  const camera = new THREE.PerspectiveCamera(50, sizes.width / sizes.height, 0.1, 100);
  camera.position.set(0, 0.2, 3.0);
  scene.add(camera);

  const background = createBackgroundShader();

  // 3. Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 2.2;

  createDramaticLighting();
  createSparks();
  loadModel();

  const onMouseMove = (event) => {
    targetMouseX = (event.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = (event.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("resize", onWindowResize);
  window.addEventListener("mousemove", onMouseMove);

  // Compile the background + sparks programs off the first frame, then start the loop.
  void nextTask()
    .then(() => renderer.compileAsync(scene, camera))
    .then(() => {
      if (!disposed) animate();
    });

  // Chiaroscuro rig
  function createDramaticLighting() {
    const ambientLight = new THREE.AmbientLight("#ffffff", 0.1);
    scene.add(ambientLight);

    const keyLight = new THREE.SpotLight("#ffffff", 18.0);
    keyLight.position.set(4, 6, 3);
    keyLight.angle = Math.PI / 4;
    keyLight.penumbra = 0.9;
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 15;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#ff5a4d", 10.0);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight("#ffe9e6", 0.8);
    fillLight.position.set(-2, -4, 2);
    scene.add(fillLight);
  }

  // Forge sparks
  function createSparkTexture() {
    const sparkCanvas = document.createElement("canvas");
    sparkCanvas.width = 16;
    sparkCanvas.height = 16;
    const ctx = sparkCanvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.25, "rgba(255, 255, 255, 0.85)");
      gradient.addColorStop(0.6, "rgba(255, 255, 255, 0.3)");
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 16, 16);
    }
    return new THREE.CanvasTexture(sparkCanvas);
  }

  function createSparks() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(sparkCount * 3);
    const colors = new Float32Array(sparkCount * 3);

    for (let i = 0; i < sparkCount; i++) {
      const x = (Math.random() - 0.5) * 6.5;
      const y = (Math.random() - 0.5) * 5.0 - 0.5;
      const z = (Math.random() - 0.5) * 6.5;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      if (Math.random() < 0.6) {
        // brand red
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.08 + Math.random() * 0.12;
        colors[i * 3 + 2] = 0.04 + Math.random() * 0.06;
      } else {
        // white
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.9 + Math.random() * 0.1;
        colors[i * 3 + 2] = 0.88 + Math.random() * 0.12;
      }

      sparkData.push({
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: 0.15 + Math.random() * 0.3,
        speedZ: (Math.random() - 0.5) * 0.4,
        swaySpeed: 0.5 + Math.random() * 1.5,
        swayRadius: 0.05 + Math.random() * 0.15,
        phase: Math.random() * Math.PI * 2,
      });
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.025,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: createSparkTexture(),
    });

    sparkParticles = new THREE.Points(geometry, material);
    scene.add(sparkParticles);
  }

  // Logo size in scene units: 3.1 wide on landscape screens, down to 2.6 on a phone.
  function logoSize(aspect) {
    const t = Math.min(1, Math.max(0, (1.3 - aspect) / (1.3 - 0.46)));
    return 3.1 - 0.5 * t;
  }

  // The Lost Maniac logo in 3D, built from the page's own SVG symbol with the GetLayers
  // "SVG to 3D" recipe (ExtrudeGeometry, bevel clamped to the smallest hole, flat caps and smooth
  // walls, a caps + walls material pair). The traced logo is a dark plate with the lettering cut
  // out of it, so it becomes two layers: the plate (with the crosshair emblem), and the letters
  // raised out of it.
  function loadModel() {
    try {
      const d = document.querySelector("#lm path").getAttribute("d");
      const data = new SVGLoader().parse(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 784 336"><path fill="#ffffff" fill-rule="evenodd" d="${d}"/></svg>`,
      );
      const traced = [];
      data.paths.forEach((p) => traced.push(...SVGLoader.createShapes(p)));

      const LETTERS_FROM_X = 285; // holes right of the emblem are letters
      const box = (path) => {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        const pts = path.getPoints(12);
        pts.forEach((pt) => { x0 = Math.min(x0, pt.x); x1 = Math.max(x1, pt.x); y0 = Math.min(y0, pt.y); y1 = Math.max(y1, pt.y); });
        return { x0, y0, x1, y1, pts, w: x1 - x0, h: y1 - y0 };
      };
      const inside = (pt, poly) => {
        let hit = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const a = poly[i], b = poly[j];
          if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
        }
        return hit;
      };
      const asShape = (path) => { const s = new THREE.Shape(); THREE.Path.prototype.copy.call(s, path); return s; };

      // 1. letters = the plate's holes right of the emblem
      const letters = [];
      const plateHoles = new Map();
      traced.forEach((shape) => {
        const kept = [];
        shape.holes.forEach((hole) => {
          const b = box(hole);
          if ((b.x0 + b.x1) / 2 > LETTERS_FROM_X) letters.push({ shape: asShape(hole), poly: b.pts });
          else kept.push(hole);
        });
        plateHoles.set(shape, kept);
      });
      // 2. a traced shape sitting inside a letter is that letter's counter; the rest is plate
      const plate = [];
      traced.forEach((shape) => {
        const b = box(shape);
        const owner = letters.find((l) => inside(b.pts[0], l.poly));
        if (owner) { owner.shape.holes.push(shape); return; }
        const p = asShape(shape);
        p.holes = plateHoles.get(shape);
        plate.push(p);
      });
      const letterShapes = letters.map((l) => l.shape);

      const whole = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      plate.forEach((s) => { const b = box(s); whole.x0 = Math.min(whole.x0, b.x0); whole.x1 = Math.max(whole.x1, b.x1); whole.y0 = Math.min(whole.y0, b.y0); whole.y1 = Math.max(whole.y1, b.y1); });
      const scaleFactor = 200 / Math.max(whole.x1 - whole.x0, whole.y1 - whole.y0);
      const cx = (whole.x0 + whole.x1) / 2, cy = (whole.y0 + whole.y1) / 2;

      const build = (shapes, depth, bevel, inset) => {
        let complexity = 0, smallestHole = Infinity;
        shapes.forEach((s) => {
          complexity += s.curves.length;
          s.holes.forEach((h) => { complexity += h.curves.length; const b = box(h); smallestHole = Math.min(smallestHole, b.w, b.h); });
        });
        const bevelSegments = complexity > 900 ? 8 : complexity > 450 ? 14 : complexity > 160 ? 24 : 32;
        const curveSegments = complexity > 900 ? 8 : complexity > 450 ? 12 : complexity > 160 ? 16 : 20;
        const bevelSize = Math.max(0.18 / scaleFactor, Math.min(bevel / scaleFactor, smallestHole * 0.38));
        const geometry = new THREE.ExtrudeGeometry(shapes, {
          depth: depth / scaleFactor,
          steps: complexity > 900 ? 1 : 2,
          curveSegments,
          bevelEnabled: true,
          bevelSegments,
          bevelSize,
          bevelThickness: bevelSize * (2.4 / 1.45),
          bevelOffset: -inset * bevelSize, // keeps the bevel's widest point on (or near) the traced outline
        });
        geometry.translate(-cx, -cy, 0);
        geometry.scale(scaleFactor, -scaleFactor, scaleFactor);

        // SVG Y is down, so the flip above turned every triangle inside out: swap vertices 1 and 2.
        const pos = geometry.attributes.position.array;
        for (let i = 0; i < pos.length; i += 9) {
          for (let k = 0; k < 3; k++) {
            const tmp = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = tmp;
          }
        }

        // Normals: caps flat (0, 0, ±1); bevel and walls angle-weighted and welded by position.
        const count = pos.length / 3;
        const normals = new Float32Array(pos.length);
        const isCap = new Uint8Array(count);
        const sums = new Map();
        const key = (i) => `${Math.round(pos[i * 3] * 1e4)},${Math.round(pos[i * 3 + 1] * 1e4)},${Math.round(pos[i * 3 + 2] * 1e4)}`;
        const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
        const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
        const corners = [vA, vB, vC];
        for (let t = 0; t < count; t += 3) {
          vA.fromArray(pos, t * 3); vB.fromArray(pos, t * 3 + 3); vC.fromArray(pos, t * 3 + 6);
          fn.crossVectors(e1.subVectors(vB, vA), e2.subVectors(vC, vA));
          if (fn.lengthSq() === 0) continue;
          fn.normalize();
          if (Math.abs(fn.z) > 0.94) {
            for (let j = 0; j < 3; j++) { isCap[t + j] = 1; normals[(t + j) * 3 + 2] = Math.sign(fn.z); }
            continue;
          }
          for (let j = 0; j < 3; j++) {
            const here = corners[j], next = corners[(j + 1) % 3], prev = corners[(j + 2) % 3];
            const angle = e1.subVectors(next, here).angleTo(e2.subVectors(prev, here)) || 0;
            const k = key(t + j);
            let sum = sums.get(k);
            if (!sum) { sum = new THREE.Vector3(); sums.set(k, sum); }
            sum.addScaledVector(fn, angle);
          }
        }
        for (let i = 0; i < count; i++) {
          if (isCap[i]) continue;
          const sum = sums.get(key(i));
          if (!sum) continue;
          fn.copy(sum).normalize();
          normals[i * 3] = fn.x; normals[i * 3 + 1] = fn.y; normals[i * 3 + 2] = fn.z;
        }
        geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
        return geometry;
      };

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      const metal = (hex, roughness, env) => new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hex), metalness: 0.94, roughness, clearcoat: 1, clearcoatRoughness: 0.08,
        envMap, envMapIntensity: env,
      });

      // plate: black chrome. letters: polished silver faces on brand-red walls.
      const plateMesh = new THREE.Mesh(build(plate, 16, 0.7, 0.8), [metal("#1b1b1d", 0.2, 0.9), metal("#2a2a2e", 0.26, 0.8)]);
      const letterMesh = new THREE.Mesh(build(letterShapes, 34, 1.4, 1), [metal("#e9e9ee", 0.14, 0.75), metal("#d9201a", 0.22, 0.6)]);
      const logo = new THREE.Group();
      logo.add(plateMesh, letterMesh);
      logo.position.z = -12; // centre the 34-deep stack on the pivot

      modelPivot = new THREE.Group();
      modelPivot.add(logo);
      modelPivot.scale.setScalar(logoSize(sizes.width / sizes.height) / 200);
      modelPivot.position.y = 0.4;
      hooks.onProgress?.(1);
      void addStatue(modelPivot);
    } catch (error) {
      console.error(error);
      hooks.onError?.(error);
    }
  }

  // The statue joins the scene only after each texture is uploaded in its own task and its
  // programs are compiled — so no frame stalls on it.
  async function addStatue(pivot) {
    const textures = new Set();
    pivot.traverse((child) => {
      if (!child.isMesh) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((m) => {
        Object.values(m).forEach((v) => {
          if (v && v.isTexture) textures.add(v);
        });
      });
    });
    for (const texture of textures) {
      await nextTask();
      if (disposed) return;
      renderer.initTexture(texture);
    }
    await nextTask();
    if (disposed) return;
    await renderer.compileAsync(pivot, camera, scene);
    if (disposed) return;
    scene.add(pivot);
    modelInScene = true;
  }

  function onWindowResize() {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;

    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    shaderUniforms.uResolution.value.set(sizes.width, sizes.height);
  }

  function animate(timestamp) {
    rafId = requestAnimationFrame(animate);
    timer.update(timestamp);

    const deltaTime = timer.getDelta();

    if (mixer) {
      mixer.update(deltaTime);
    }

    // Story progress for this frame (computed by the story driver, which runs first)
    const targetScroll = story.target;
    const currentScroll = story.current;

    // Pointer inertia → gentle statue tilt
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    if (modelPivot) {
      // The logo turns with the camera so the wordmark stays readable, then swings either side of
      // it (front-on at each chapter) so the extruded depth shows. Pointer tilt as in the template.
      const facing = Math.atan2(camera.position.x, camera.position.z);
      const swing = Math.sin(currentScroll * Math.PI * 3.0) * 0.85 + Math.sin(timer.getElapsed() * 0.45) * 0.14;
      modelPivot.rotation.y = facing - swing + mouseX * 0.25;
      modelPivot.rotation.x = mouseY * 0.15;
      const want = logoSize(sizes.width / sizes.height) / 200;
      if (modelPivot.scale.x !== want) modelPivot.scale.setScalar(want);
    }

    // Sparks: rise, sway, and speed up with scroll velocity
    if (sparkParticles) {
      const positionAttr = sparkParticles.geometry.attributes.position;
      const positions = positionAttr.array;
      const time = timer.getElapsed();

      const scrollVelocity = Math.abs(targetScroll - currentScroll);
      const speedMultiplier = 1.0 + scrollVelocity * 9.0;
      const turbulence = scrollVelocity * 0.8;

      for (let i = 0; i < sparkCount; i++) {
        const idx = i * 3;
        const data = sparkData[i];

        positions[idx] += data.speedX * deltaTime * speedMultiplier;
        positions[idx + 1] += data.speedY * deltaTime * speedMultiplier;
        positions[idx + 2] += data.speedZ * deltaTime * speedMultiplier;

        const currentSway = data.swayRadius * (1.0 + turbulence * 4.0);
        positions[idx] += Math.sin(time * data.swaySpeed + data.phase) * currentSway * deltaTime;
        positions[idx + 2] += Math.cos(time * data.swaySpeed + data.phase) * currentSway * deltaTime;

        if (positions[idx + 1] > 3.0 || Math.abs(positions[idx]) > 3.5 || Math.abs(positions[idx + 2]) > 3.5) {
          positions[idx + 1] = -2.5;
          positions[idx] = (Math.random() - 0.5) * 3.0;
          positions[idx + 2] = (Math.random() - 0.5) * 3.0;
        }
      }
      positionAttr.needsUpdate = true;
    }

    // Camera: a 360° orbit over the whole scroll
    const phi = currentScroll * Math.PI * 2.0;
    const y = 0.35 + Math.sin(currentScroll * Math.PI) * 0.8;
    const radius = 4.2 - Math.sin(currentScroll * Math.PI) * 0.6;

    const framing = portraitFraming(sizes.width / sizes.height);
    const x = radius * framing.radius * Math.sin(phi);
    const z = radius * framing.radius * Math.cos(phi);

    // First screen: aim left of the statue (room for the left text column), cosine-eased out by 0.28
    const transitionProgress = Math.min(1.0, currentScroll / 0.28);
    const easeFactor = (Math.cos(transitionProgress * Math.PI) + 1.0) * 0.5;
    const lookAtXOffset = -0.9 * easeFactor * framing.shiftX;
    const targetLookAt = new THREE.Vector3(lookAtXOffset, -0.15 + framing.lookY, 0);
    const targetPos = new THREE.Vector3(x, y, z);
    camera.position.lerp(targetPos, 0.025);

    camera.lookAt(targetLookAt);

    shaderUniforms.uTime.value = timer.getElapsed();
    shaderUniforms.uMouse.value.set(mouseX, -mouseY);
    shaderUniforms.uScroll.value = currentScroll;

    renderer.render(scene, camera);

    // First frame with the statue drawn → the loader may hand over
    if (modelInScene && !readySent) {
      readySent = true;
      hooks.onReady?.();
    }
  }

  // Background liquid-metal shader — VERBATIM from the project
  function createBackgroundShader() {
    const vertexShader = `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `;

    const fragmentShader = `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec2 uResolution;
        uniform vec2 uMouse;
        uniform float uScroll;

        // 3D Noise function for organic warping (high performance hash-based noise)
        float hash(float n) { return fract(sin(n) * 43758.5453123); }
        float noise(in vec3 x) {
            vec3 p = floor(x);
            vec3 f = fract(x);
            f = f*f*(3.0-2.0*f);
            float n = p.x + p.y*57.0 + 113.0*p.z;
            return mix(mix(mix(hash(n+  0.0), hash(n+  1.0), f.x),
                           mix(hash(n+ 57.0), hash(n+ 58.0), f.x), f.y),
                       mix(mix(hash(n+113.0), hash(n+114.0), f.x),
                           mix(hash(n+170.0), hash(n+171.0), f.x), f.y), f.z);
        }

        void main() {
            // Normalize UV coordinates
            vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;
            float aspect = uResolution.x / uResolution.y;

            float time = uTime * 0.08; // Extremely slow, calm breathing speed
            float scroll = uScroll;

            // --- 1. Constant Wave Parameters (Perfect Scroll Stability) ---
            // Keep frequencies and angles constant to prevent compressing/speeding waves on scroll
            float angle1 = 0.6;
            float angle2 = -0.7;
            float angle3 = 1.2;

            float freq1 = 2.4;  // Higher frequency = significantly more lines on screen
            float freq2 = 3.2;
            float freq3 = 4.0;

            // --- 2. Coordinates Distortion (Smooth Rounded Arcs & Scroll Deformation) ---
            vec2 warpedUv = uv;

            // Scroll directly drives the deformation of the wave shapes!
            // As you scroll, the phase of the distortion shifts, smoothly bending the rounded lines.
            float scrollDeform = scroll * 5.0; // 5 radians of smooth sweeping deformation

            // Large scale, perfectly smooth sine-wave distortions for clean, even, rounded arcs
            warpedUv.x += sin(uv.y * 2.5 + time * 0.2 + scrollDeform) * 0.35;
            warpedUv.y += cos(uv.x * 2.5 - time * 0.15 - scrollDeform * 0.8) * 0.35;

            // Secondary clean curve to create elegant, topographical intersections
            warpedUv.x += sin(uv.y * 1.2 - time * 0.1 - scrollDeform * 1.5) * 0.25;
            warpedUv.y += cos(uv.x * 1.2 + time * 0.18 + scrollDeform * 1.2) * 0.25;

            // Soft global sliding shift based on scroll parallax and mouse movement
            // Keep drift multipliers tiny so scroll motion remains extremely gentle
            vec2 scrollDrift = vec2(scroll * 0.04, -scroll * 0.02);
            vec2 mouseShift = vec2(uMouse.x * aspect * 0.05, uMouse.y * 0.05);
            warpedUv += scrollDrift + mouseShift;

            // --- 3. Layered Wave Computations ---
            // Wave directions
            vec2 dir1 = vec2(cos(angle1), sin(angle1));
            vec2 dir2 = vec2(cos(angle2), sin(angle2));
            vec2 dir3 = vec2(cos(angle3), sin(angle3));

            // Layered sine wave calculations with self-warping
            float w1 = sin(dot(warpedUv, dir1) * freq1 + time * 1.0);
            float w2 = cos(dot(warpedUv, dir2) * freq2 - time * 1.4 + w1 * 0.4);
            float w3 = sin(dot(warpedUv, dir3) * freq3 + time * 1.8 + w2 * 0.5);

            // Combine layers into a seamless wave scalar field in [-1.0, 1.0]
            float waveField = w1 * 0.50 + w2 * 0.35 + w3 * 0.15;

            // --- 4. Crisp Metallic Lustre ---
            // Wide satin sheen (gives defined body to the folds without haze)
            float wideSheen = pow(max(0.0, 1.0 - abs(waveField - 0.1)), 2.5);

            // Crisp, thicker specular reflection (defined metallic shine, ensuring thickness with more lines)
            float crispSpecular = pow(max(0.0, 1.0 - abs(waveField - 0.15)), 8.0);

            // Highlight blend: crisp, defined glowing folds
            float crest = wideSheen * 0.5 + crispSpecular * 0.9;

            // --- 5. Scroll-Driven Color Palettes: Pure Bronze to Pure Blue ---
            // Top Palette (Scroll = 0.0): Rich Molten Bronze
            vec3 c0_shadow = vec3(0.0012, 0.0002, 0.0002); // deepest red shadow
            vec3 c0_wave1  = vec3(0.090, 0.008, 0.006);    // brand red
            vec3 c0_wave2  = vec3(0.055, 0.005, 0.004);    // deep red body
            vec3 c0_crest  = vec3(0.34, 0.05, 0.035);     // hot red sheen

            // Bottom palette (scroll = 1.0): cold steel
            vec3 c1_shadow = vec3(0.0006, 0.0006, 0.0007);
            vec3 c1_wave1  = vec3(0.030, 0.031, 0.034);
            vec3 c1_wave2  = vec3(0.014, 0.014, 0.016);
            vec3 c1_crest  = vec3(0.26, 0.27, 0.30);

            // Interpolate colors smoothly based on scroll progress
            float t = smoothstep(0.0, 1.0, scroll);
            vec3 colShadow = mix(c0_shadow, c1_shadow, t);
            vec3 colWave1  = mix(c0_wave1, c1_wave1, t);
            vec3 colWave2  = mix(c0_wave2, c1_wave2, t);
            vec3 colCrest  = mix(c0_crest, c1_crest, t);

            // --- 6. Final Composition ---
            // Blend wave details and wave bodies with deep shadow background
            vec3 color = colShadow;
            color = mix(color, colWave2, smoothstep(-0.6, 0.2, waveField));
            color = mix(color, colWave1, smoothstep(0.0, 0.8, waveField));

            // Add the soft satinated crest highlights with rich metallic multiplier
            color += colCrest * crest * 1.4;

            // Apply a gentle vignette to match cinematic design
            float vignette = 1.0 - dot(uv, uv) * 0.12;
            color *= vignette;

            gl_FragColor = vec4(color, 1.0);
        }
    `;

    const bgMaterial = new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      uniforms: shaderUniforms,
      depthWrite: false,
      depthTest: false,
    });

    const bgGeometry = new THREE.PlaneGeometry(30, 30);
    const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
    bgMesh.position.set(0.0, 0.0, -8.0); // in camera space
    bgMesh.renderOrder = -10;

    camera.add(bgMesh);
    return { bgMaterial, bgGeometry };
  }
}

// The scene's modules load after the page (the project imports its scene chunk after mount and
// builds it in a task of its own).
const startScene = () => {
  Promise.all([
    import("three"),
    import("three/addons/SVGLoader.js"),
    import("three/addons/RoomEnvironment.js"),
  ]).then(([THREE, { SVGLoader }, { RoomEnvironment }]) => {
    setTimeout(() => {
      try {
        initLaocoon(THREE, SVGLoader, RoomEnvironment, document.getElementById("webgl"), story, {
          onProgress: (p) => loader.setProgress(p),
          onReady: () => loader.setSceneReady(),
          onError: sceneFail,
        });
      } catch (err) {
        console.error(err);
        sceneFail(err);
      }
    }, 0);
  }, sceneFail);
};
if (document.readyState === "complete") startScene();
else window.addEventListener("load", startScene, { once: true });
