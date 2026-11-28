/**
 * Multipurpose Listing slider.
 *
 * - Every instance is initialised from its own root element; there are no
 *   global selectors inside an instance, so any number of sections can live
 *   on one page.
 * - The script tag is rendered by each section instance, so a guard makes
 *   sure document-level listeners are only registered once.
 * - Each instance owns an AbortController and a ResizeObserver, both
 *   released when the theme editor unloads the section.
 */
(() => {
  if (window.__mplBooted) return;
  window.__mplBooted = true;

  const SELECTOR = '[data-mpl-section]';
  const instances = new WeakMap();

  const pad = (n) => String(n).padStart(2, '0');

  function initListing(section) {
    if (instances.has(section)) return;

    const track = section.querySelector('[data-mpl-track]');
    if (!track) return;

    const list = track.querySelector('.mpl-list');
    const prev = section.querySelector('[data-mpl-prev]');
    const next = section.querySelector('[data-mpl-next]');
    const progress = section.querySelector('[data-mpl-progress]');
    const counter = section.querySelector('[data-mpl-count]');
    const cards = Array.from(track.querySelectorAll('[data-mpl-card]'));
    const isSlider = !track.hasAttribute('data-no-slider');

    const controller = new AbortController();
    const { signal } = controller;
    let frame = 0;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isRtl = () => getComputedStyle(track).direction === 'rtl';
    const scrollPosition = () => Math.abs(track.scrollLeft);
    const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);

    /** Cards fully inside the visible area of the track. */
    function visibleIndexes() {
      const box = track.getBoundingClientRect();
      const tolerance = 4;
      const result = [];

      cards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();
        if (rect.left >= box.left - tolerance && rect.right <= box.right + tolerance) {
          result.push(index);
        }
      });

      return result;
    }

    function update() {
      frame = 0;

      const max = maxScroll();
      const position = scrollPosition();
      const fits = !isSlider || max <= 2;

      section.toggleAttribute('data-mpl-static', fits);

      // Physical sides that still have hidden cards (drives the edge fades).
      const rtl = isRtl();
      const moreBefore = !fits && position > 2;
      const moreAfter = !fits && position < max - 2;
      section.toggleAttribute('data-mpl-more-left', rtl ? moreAfter : moreBefore);
      section.toggleAttribute('data-mpl-more-right', rtl ? moreBefore : moreAfter);

      if (prev) prev.disabled = fits || position <= 2;
      if (next) next.disabled = fits || position >= max - 2;

      if (progress) {
        progress.style.width = `${max > 0 ? Math.min(100, (position / max) * 100) : 100}%`;
      }

      if (counter && cards.length) {
        const visible = visibleIndexes();
        const first = visible.length ? visible[0] : 0;
        const last = visible.length ? visible[visible.length - 1] : 0;

        counter.textContent =
          first === last
            ? `${pad(first + 1)} / ${pad(cards.length)}`
            : `${pad(first + 1)}\u2013${pad(last + 1)} / ${pad(cards.length)}`;
      }
    }

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function scrollByPage(direction) {
      if (!isSlider || !cards.length) return;

      const gap = parseFloat(getComputedStyle(list || track).columnGap) || 0;
      const step = cards[0].getBoundingClientRect().width + gap;
      const pageSize = Math.max(1, visibleIndexes().length);
      const rtlFlip = isRtl() ? -1 : 1;

      track.scrollBy({
        left: step * pageSize * direction * rtlFlip,
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
    }

    prev?.addEventListener('click', () => scrollByPage(-1), { signal });
    next?.addEventListener('click', () => scrollByPage(1), { signal });
    track.addEventListener('scroll', scheduleUpdate, { passive: true, signal });

    // Drag to scroll with a mouse (touch and pen already scroll natively).
    const canDrag =
      isSlider && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (canDrag) {
      let pointerId = null;
      let startX = 0;
      let startLeft = 0;
      let dragged = false;
      let justDragged = false;

      track.addEventListener(
        'pointerdown',
        (event) => {
          if (event.pointerType !== 'mouse' || event.button !== 0) return;
          if (event.target.closest('button')) return;
          pointerId = event.pointerId;
          startX = event.clientX;
          startLeft = track.scrollLeft;
          dragged = false;
        },
        { signal }
      );

      track.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerId !== pointerId) return;
          const dx = event.clientX - startX;

          if (!dragged && Math.abs(dx) > 5) {
            dragged = true;
            track.classList.add('is-dragging');
            track.setPointerCapture(pointerId);
          }

          if (dragged) track.scrollLeft = startLeft - dx;
        },
        { signal }
      );

      const endDrag = (event) => {
        if (event.pointerId !== pointerId) return;
        pointerId = null;

        if (dragged) {
          track.classList.remove('is-dragging');
          try {
            track.releasePointerCapture(event.pointerId);
          } catch (error) {
            /* capture already released */
          }
          justDragged = true;
          setTimeout(() => {
            justDragged = false;
          }, 0);
        }
      };

      track.addEventListener('pointerup', endDrag, { signal });
      track.addEventListener('pointercancel', endDrag, { signal });

      // A drag must not count as a click on a card link.
      track.addEventListener(
        'click',
        (event) => {
          if (justDragged) {
            event.preventDefault();
            event.stopPropagation();
          }
        },
        { capture: true, signal }
      );

      track.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
    }

    let observer = null;
    if ('ResizeObserver' in window) {
      observer = new ResizeObserver(scheduleUpdate);
      observer.observe(track);
      if (list) observer.observe(list);
    } else {
      window.addEventListener('resize', scheduleUpdate, { signal });
    }

    // Images and fonts can change card sizes after first paint.
    window.addEventListener('load', scheduleUpdate, { once: true, signal });

    instances.set(section, () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      controller.abort();
    });

    update();
  }

  function destroyListing(section) {
    instances.get(section)?.();
    instances.delete(section);
  }

  function initAll(root = document) {
    if (root.matches?.(SELECTOR)) initListing(root);
    root.querySelectorAll?.(SELECTOR).forEach(initListing);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll(), { once: true });
  } else {
    initAll();
  }

  // Theme editor lifecycle
  document.addEventListener('shopify:section:load', (event) => initAll(event.target));

  document.addEventListener('shopify:section:unload', (event) => {
    event.target.querySelectorAll?.(SELECTOR).forEach(destroyListing);
  });

  document.addEventListener('shopify:block:select', (event) => {
    const card = event.target;
    const track = card.closest?.('[data-mpl-track]');
    if (track && !track.hasAttribute('data-no-slider')) {
      card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  });
})();
