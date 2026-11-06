const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

type Group = 'skin' | 'base' | 'core';
const GROUPS: Group[] = ['skin', 'core', 'base'];

const money = (v: number) => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);

export function setLabel(btn: HTMLElement, text: string) {
  const label = btn.querySelector<HTMLElement>('.btn-label');
  if (!label) return;
  label.dataset.text = text;
  if (label.firstElementChild) {
    label.firstElementChild.textContent = text;
  }
}

// A code segment rolls up and the new value rolls in
function rollSegment(seg: HTMLElement | null, text: string) {
  if (!seg) return;
  const inner = seg.firstElementChild as HTMLElement;
  if (!inner) return;
  seg.dataset.next = text;
  if (inner.textContent === text && !inner.getAnimations().length) return;
  inner.getAnimations().forEach((a) => a.cancel());
  if (reduce) {
    inner.textContent = text;
    return;
  }
  const out = inner.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }], {
    duration: 140,
    easing: EASE_OUT,
    fill: 'forwards',
  });
  out.onfinish = () => {
    inner.textContent = seg.dataset.next!;
    out.cancel();
    inner.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], {
      duration: 220,
      easing: EASE_OUT,
    });
  };
}

export function initBuilder() {
  const arena = document.getElementById('builder');
  if (!arena) return;

  const itemsByGroup: Record<Group, HTMLButtonElement[]> = {
    skin: [...arena.querySelectorAll<HTMLButtonElement>('.c-item[data-group="skin"]')],
    base: [...arena.querySelectorAll<HTMLButtonElement>('.c-item[data-group="base"]')],
    core: [...arena.querySelectorAll<HTMLButtonElement>('.c-item[data-group="core"]')],
  };

  if (!itemsByGroup.skin.length || !itemsByGroup.base.length || !itemsByGroup.core.length) return;

  const activeIndices: Record<Group, number> = {
    skin: Math.max(0, itemsByGroup.skin.findIndex((el) => el.getAttribute('aria-pressed') === 'true')),
    base: Math.max(0, itemsByGroup.base.findIndex((el) => el.getAttribute('aria-pressed') === 'true')),
    core: Math.max(0, itemsByGroup.core.findIndex((el) => el.getAttribute('aria-pressed') === 'true')),
  };

  // Preview: each layer holds every option's image. The chosen one drops in, the previous one leaves.
  const stage = arena.querySelector<HTMLElement>('[data-stage]');
  const parkTimers = new WeakMap<HTMLElement, number>();
  const shown: Partial<Record<Group, string>> = {};
  GROUPS.forEach((g) => {
    shown[g] = stage?.querySelector<HTMLElement>(`.pv-layer[data-layer="${g}"] .pv-img[data-state="in"]`)?.dataset.pvId;
  });

  const syncShoePreview = () => {
    if (!stage) return;
    GROUPS.forEach((g) => {
      const id = itemsByGroup[g][activeIndices[g]]?.dataset.id;
      if (!id || shown[g] === id) return;
      const imgs = stage.querySelectorAll<HTMLElement>(`.pv-layer[data-layer="${g}"] .pv-img`);
      imgs.forEach((img) => {
        clearTimeout(parkTimers.get(img));
        if (img.dataset.pvId === id) {
          img.dataset.state = 'wait'; // park out of frame, then let it fall into place
          void img.offsetWidth;
          img.dataset.state = 'in';
        } else if (img.dataset.state === 'in') {
          img.dataset.state = 'out';
          parkTimers.set(img, window.setTimeout(() => {
            if (img.dataset.state === 'out') img.dataset.state = 'wait';
          }, 500));
        }
      });
      shown[g] = id;
    });

    const names = GROUPS.map((g) => itemsByGroup[g][activeIndices[g]]?.dataset.name);
    stage.setAttribute('aria-label', `Live preview: ${names[0]} skin, ${names[1]} core, ${names[2]} base`);
  };

  const renderSummary = () => {
    GROUPS.forEach((g) => {
      const item = itemsByGroup[g][activeIndices[g]];
      if (!item) return;
      rollSegment(document.querySelector<HTMLElement>(`[data-seg="${g}"]`), item.dataset.code || '');
      const nameEl = document.querySelector<HTMLElement>(`[data-name-for="${g}"]`);
      if (nameEl) nameEl.textContent = item.dataset.name || '';
    });

    const chosen = GROUPS.map((g) => itemsByGroup[g][activeIndices[g]]);
    const barCode = document.getElementById('rb-bar-code');
    if (barCode) {
      barCode.textContent = 'RB-' + chosen.map((o) => o?.dataset.code).join('-');
    }

    // Total price
    const prices = chosen.map((o) => parseFloat(o?.dataset.price ?? ''));
    const total = document.getElementById('rb-total');
    if (total) {
      total.textContent = prices.some(isNaN) ? total.dataset.placeholder! : money(prices.reduce((a, b) => a + b, 0));
    }

    syncShoePreview();
  };

  const setGroupIndex = (group: Group, nextIdx: number) => {
    const items = itemsByGroup[group];
    const count = items.length;
    const safeIdx = (nextIdx % count + count) % count;
    activeIndices[group] = safeIdx;

    items.forEach((item, i) => {
      let state = 'hidden';
      if (i === safeIdx) {
        state = 'center';
      } else if (i === (safeIdx - 1 + count) % count) {
        state = 'left';
      } else if (i === (safeIdx + 1) % count) {
        state = 'right';
      }
      item.dataset.state = state;
      item.setAttribute('aria-pressed', String(i === safeIdx));
      item.tabIndex = i === safeIdx ? 0 : -1;
    });

    // Update dots
    const dots = document.querySelectorAll<HTMLElement>(`[data-dot-group="${group}"]`);
    dots.forEach((dot, i) => dot.classList.toggle('active', i === safeIdx));

    renderSummary();
  };

  // Attach carousel arrows
  document.querySelectorAll<HTMLButtonElement>('[data-nav-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = btn.dataset.navGroup as Group;
      const dir = parseInt(btn.dataset.dir || '1', 10);
      setGroupIndex(g, activeIndices[g] + dir);
    });
  });

  // Attach item direct click
  GROUPS.forEach((g) => {
    itemsByGroup[g].forEach((item, idx) => {
      item.addEventListener('click', () => {
        if (activeIndices[g] !== idx) {
          setGroupIndex(g, idx);
        }
      });
    });
  });

  // Attach carousel dots
  document.querySelectorAll<HTMLButtonElement>('[data-dot-group]').forEach((dot) => {
    dot.addEventListener('click', () => {
      const g = dot.dataset.dotGroup as Group;
      const idx = parseInt(dot.dataset.dotIndex || '0', 10);
      setGroupIndex(g, idx);
    });
  });

  // Touch Swipe for mobile character select
  document.querySelectorAll<HTMLElement>('[data-viewport-group]').forEach((vp) => {
    const g = vp.dataset.viewportGroup as Group;
    let startX = 0;
    let startY = 0;
    vp.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });

    vp.addEventListener('touchend', (e) => {
      const diffX = e.changedTouches[0].clientX - startX;
      const diffY = e.changedTouches[0].clientY - startY;
      if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX < 0) {
          setGroupIndex(g, activeIndices[g] + 1);
        } else {
          setGroupIndex(g, activeIndices[g] - 1);
        }
      }
    }, { passive: true });
  });

  // External tile picks from Bases section
  document.querySelectorAll<HTMLAnchorElement>('a[data-pick]').forEach((a) => {
    a.addEventListener('click', () => {
      const pickId = a.dataset.pick;
      const baseIdx = itemsByGroup.base.findIndex((o) => o.dataset.id === pickId);
      if (baseIdx !== -1) {
        setGroupIndex('base', baseIdx);
      }
    });
  });

  // Initial render
  GROUPS.forEach((g) => setGroupIndex(g, activeIndices[g]));

  // Cart logic
  const size = document.getElementById('rb-size') as HTMLSelectElement | null;
  const add = document.getElementById('rb-add');
  const barAdd = document.getElementById('rb-bar-add');
  const msg = document.getElementById('rb-cart-msg');
  // The summary wrapper has no box on small screens, so watch the totals and cart block itself
  const summary = arena.querySelector<HTMLElement>('.summary-meta');
  let timer = 0;

  if (size && msg) {
    size.addEventListener('change', () => {
      size.removeAttribute('aria-invalid');
      msg.textContent = '';
    });
  }

  const addToCart = (fromBar: boolean) => {
    if (!size || !add || !msg) return;
    if (!size.value) {
      size.setAttribute('aria-invalid', 'true');
      msg.textContent = 'Pick your size to add this pair.';
      if (fromBar && summary) {
        summary.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      }
      size.focus({ preventScroll: fromBar });
      return;
    }

    const code = 'RB-' + GROUPS.map((g) => itemsByGroup[g][activeIndices[g]]?.dataset.code).join('-');
    msg.textContent = `${code} in EU ${size.value} is in your cart.`;
    setLabel(add, 'Added');
    if (barAdd) setLabel(barAdd, 'Added');
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      setLabel(add, 'Add to cart');
      if (barAdd) setLabel(barAdd, 'Add to cart');
    }, 2400);
  };

  if (add) add.addEventListener('click', () => addToCart(false));
  if (barAdd) barAdd.addEventListener('click', () => addToCart(true));

  // Mobile bottom bar visibility sync
  const bar = document.getElementById('rb-bar');
  if (bar && summary) {
    let inBuilder = false;
    let summaryVisible = false;
    const sync = () => {
      bar.dataset.show = String(inBuilder && !summaryVisible);
    };
    new IntersectionObserver(
      ([e]) => {
        inBuilder = e.isIntersecting;
        sync();
      },
      { rootMargin: '-40% 0px -40% 0px' }
    ).observe(arena);

    new IntersectionObserver(([e]) => {
      summaryVisible = e.isIntersecting;
      sync();
    }).observe(summary);
  }
}
