import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeInOutQuint = (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

let lenis: Lenis | null = null;

/* One frame loop for everything tied to scroll position ------------------- */

const scrollTasks: Array<() => void> = [];
let queued = false;
function runScrollTasks() {
  queued = false;
  for (const task of scrollTasks) task();
}
function requestScrollTasks() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(runScrollTasks);
}

export function initMotion() {
  initSmoothScroll();
  initNav();
  initReveals();
  initStory();
  if (!reduce) {
    initParallax();
    initReading();
    initLoopLine();
    initCounters();
    if (finePointer) initMagnetic();
    if (lenis) lenis.on('scroll', requestScrollTasks);
    else addEventListener('scroll', requestScrollTasks, { passive: true });
    addEventListener('resize', requestScrollTasks);
    requestScrollTasks();
  }
}

/* Smooth scrolling, with in-page anchors gliding on one curve ------------- */

function initSmoothScroll() {
  if (reduce) return;
  lenis = new Lenis({ autoRaf: true, lerp: 0.09 });

  document.addEventListener('click', (e) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || !lenis) return;
    const id = link.getAttribute('href')!;
    const target = id === '#' || id === '#top' ? 0 : document.querySelector<HTMLElement>(id);
    if (target === null) return;
    e.preventDefault();
    lenis.scrollTo(target, { duration: 1.6, easing: easeInOutQuint, offset: target === 0 ? 0 : -76 });
    history.pushState(null, '', id);
  });
}

/* Nav gains its hairline once the hero starts to leave -------------------- */

function initNav() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const hero = document.getElementById('top');
  if (!nav || !hero) return;
  new IntersectionObserver(([e]) => nav.toggleAttribute('data-scrolled', e.boundingClientRect.top < -8), {
    threshold: [0, 0.99, 1],
  }).observe(hero);
}

/* Reveals fire once as each element arrives ------------------------------- */

function initReveals() {
  const els = document.querySelectorAll<HTMLElement>('[data-split], [data-reveal], [data-reveal-mark]');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        // Also settle anything a jump scrolled straight past, so nothing above the reader stays hidden
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
        e.target.setAttribute('data-in', '');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  els.forEach((el) => io.observe(el));
}

/* The system: the diagram explodes as the parts list arrives, and each part
   lights up its own layer while it sits in the middle of the screen ------- */

function initStory() {
  const section = document.querySelector<HTMLElement>('#system');
  const story = document.querySelector<HTMLElement>('[data-story]');
  const fig = story?.querySelector<HTMLElement>('.fig');
  const list = story?.querySelector<HTMLElement>('.parts');
  if (!section || !story || !fig || !list) return;

  const items = [...list.querySelectorAll<HTMLElement>('[data-part]')];
  const name = story.querySelector<HTMLElement>('[data-fig-name]');
  let currentIndex = -1;

  const setActive = (index: number) => {
    if (index === currentIndex) return;
    currentIndex = index;
    const activeItem = index >= 0 && index < items.length ? items[index] : null;

    items.forEach((item, idx) => {
      item.toggleAttribute('data-active', idx === index);
    });

    if (activeItem) {
      fig.dataset.active = activeItem.dataset.part!;
      if (!reduce) fig.dataset.view = 'exploded';
      if (name) name.textContent = activeItem.dataset.name!;
    } else {
      delete fig.dataset.active;
      if (!reduce) fig.dataset.view = 'assembled';
      if (name) name.textContent = '';
    }
  };

  // Clicking an item smoothly scrolls to that layer
  items.forEach((item, idx) => {
    item.addEventListener('click', () => {
      if (window.innerWidth <= 960) {
        item.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const rect = section.getBoundingClientRect();
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const sectionTop = rect.top + scrollTop;
      const totalScroll = section.offsetHeight - window.innerHeight;
      const targetScroll = sectionTop + ((idx + 0.5) / items.length) * totalScroll;
      if (lenis) {
        lenis.scrollTo(targetScroll);
      } else {
        window.scrollTo({ top: targetScroll, behavior: 'smooth' });
      }
    });
  });

  // Mobile scroll observer
  const mobileBand = { rootMargin: '-62% 0px -28% 0px' };
  const mobileObserver = new IntersectionObserver((entries) => {
    if (window.innerWidth > 960) return;
    for (const e of entries) {
      if (e.isIntersecting) {
        const idx = items.indexOf(e.target as HTMLElement);
        if (idx !== -1) setActive(idx);
      }
    }
  }, mobileBand);
  items.forEach((li) => mobileObserver.observe(li));

  // Desktop pinned scroll tracking in rAF scroll loop
  scrollTasks.push(() => {
    if (window.innerWidth <= 960) return;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const totalScroll = rect.height - vh;
    if (totalScroll <= 0) return;

    // Progress from 0 (section top hits top of viewport) to 1 (section bottom hits bottom of viewport)
    const progress = -rect.top / totalScroll;

    if (progress < -0.08) {
      setActive(-1);
    } else if (progress > 1.05) {
      setActive(items.length - 1);
    } else {
      const clamped = Math.max(0, Math.min(0.999, progress));
      const idx = Math.floor(clamped * items.length);
      setActive(idx);
    }
  });

  // Set initial layer
  setActive(0);
}

/* Parallax: measured against the parent so the element's own motion never feeds back */

function initParallax() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  scrollTasks.push(() => {
    const vh = innerHeight;
    for (const el of els) {
      const box = el.parentElement!.getBoundingClientRect();
      if (box.bottom < -100 || box.top > vh + 100) continue;
      const offset = box.top + box.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(-offset * Number(el.dataset.parallax)).toFixed(1)}px, 0)`;
    }
  });
}

/* Manifesto: bricks fall from the sky and stack row by row as you scroll */

function initReading() {
  document.querySelectorAll<HTMLElement>('[data-read]').forEach((block) => {
    const lines = [...block.querySelectorAll<HTMLElement>('.line')];
    if (lines.length > 0) {
      const last = new Array(lines.length).fill(-1);
      scrollTasks.push(() => {
        const vh = innerHeight;
        const box = block.getBoundingClientRect();
        if (box.bottom < 0 || box.top > vh) return;
        const progress = clamp((vh * 0.82 - box.top) / (box.height + vh * 0.35));
        const lit = progress * (lines.length + 1);
        lines.forEach((line, li) => {
          const isLaid = lit >= li + 0.45;
          const state = isLaid ? 1 : 0;
          if (state !== last[li]) {
            line.classList.toggle('is-laid', isLaid);
            last[li] = state;
          }
        });
      });
    } else {
      const words = [...block.querySelectorAll<HTMLElement>('.wi')];
      const last = new Array(words.length).fill(-1);
      scrollTasks.push(() => {
        const vh = innerHeight;
        const box = block.getBoundingClientRect();
        if (box.bottom < 0 || box.top > vh) return;
        const progress = clamp((vh * 0.82 - box.top) / (box.height + vh * 0.35));
        const lit = progress * (words.length + 2);
        words.forEach((w, i) => {
          const isLaid = lit >= i + 0.35;
          const state = isLaid ? 1 : 0;
          if (state !== last[i]) {
            w.classList.toggle('is-laid', isLaid);
            last[i] = state;
          }
        });
      });
    }
  });
}

/* Loop: the orange line traces Ship, Swap, Return in order ---------------- */

function initLoopLine() {
  const list = document.querySelector<HTMLElement>('[data-loop]');
  const line = list?.querySelector<HTMLElement>('.loop-line');
  if (!list || !line) return;
  scrollTasks.push(() => {
    const box = list.getBoundingClientRect();
    const p = clamp((innerHeight * 0.62 - box.top) / box.height);
    line.style.transform = `scaleY(${p.toFixed(3)})`;
  });
}

/* Prices count up once, so the saving lands as a number, not a label ----- */

function initCounters() {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const el = e.target as HTMLElement;
        const to = Number(el.dataset.count);
        const start = performance.now();
        const tick = (now: number) => {
          const t = clamp((now - start) / 1400);
          el.textContent = String(Math.round(easeOutQuart(t) * to));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    },
    { rootMargin: '0px 0px -15% 0px' },
  );
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    el.textContent = '0';
    io.observe(el);
  });
}

/* Magnetic buttons: lean toward the pointer, settle back on leave.
   Uses the `translate` property so it composes with hover/press transforms. */

function initMagnetic() {
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const label = el.querySelector<HTMLElement>('.btn-label');
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const step = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      if (label) label.style.translate = `${(x * 0.35).toFixed(2)}px ${(y * 0.35).toFixed(2)}px`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      tx = clamp((e.clientX - (r.left + r.width / 2)) * 0.3, -10, 10);
      ty = clamp((e.clientY - (r.top + r.height / 2)) * 0.4, -8, 8);
      kick();
    });
    el.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
  });
}
