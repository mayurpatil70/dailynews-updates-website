import { useEffect } from 'react';
import { isLowPerf, onLowPerf } from './perf';

/**
 * Card motion system (applies to every card already on the page AND any card rendered later,
 * e.g. new stories/ads/episodes the admin publishes). Implements the classic animation principles:
 *  - anticipation + overshoot (back-easing), squash & stretch (entrance + press), arcs (curved entrance path),
 *  - staging (siblings dim on hover), follow-through (badges lag & settle), slow-in/slow-out easing,
 *  - secondary actions (image zoom, shine sweep, arrow nudge), snappy timing, exaggerated press feedback (ripple).
 * Everything is CSS-driven (see App.css "MOTION"); this hook only adds classes. Honors prefers-reduced-motion and
 * switches itself off on low-FPS devices (utils/perf.js) so scrolling stays smooth there.
 */
export const CARD_SELECTOR = [
  '.news-card', '.news-list', '.latest-card', '.video-card', '.episode-card', '.show-card', '.widget', '.quote-hero',
  '.quote-card', '.blood-hero', '.blood-group-chip', '.district-tile', '.donor-card', '.directory-card', '.soft-card',
  '.social-card', '.ad-banner', '.ad-contact', '.stat-card', '.hero-main', '.breaking-box', '.value-card',
].join(',');
export const RIPPLE_SELECTOR = '.news-card,.news-list,.latest-card,.video-card,.episode-card,.show-card,.blood-group-chip,.district-tile,.social-card,.ad-banner,.stat-card,.bg-btn,.quote-card';

export function useCardMotion() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return undefined;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || isLowPerf()) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          io.unobserve(el);
          el.classList.remove('anim-wait');
          el.classList.add('anim-entering');
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
    );

    const onEnd = (e) => {
      const el = e.target;
      if (e.animationName === 'card-pop') el.classList.remove('anim-pop');
      if (e.animationName === 'card-in' && el.classList.contains('anim-entering')) {
        el.classList.remove('anim-entering');
        el.classList.add('anim-in');
      }
    };

    const prepare = (roots) => {
      const found = [];
      roots.forEach((root) => {
        if (root.matches && root.matches(CARD_SELECTOR)) found.push(root);
        if (root.querySelectorAll) root.querySelectorAll(CARD_SELECTOR).forEach((el) => found.push(el));
      });
      let i = 0;
      const vh = window.innerHeight || 800;
      const fresh = found.filter((el) => !el.dataset.anim);
      // Read every position first, then write classes (one layout pass instead of one per card).
      const tops = fresh.map((el) => el.getBoundingClientRect().top);
      fresh.forEach((el, k) => {
        el.dataset.anim = '1';
        // Cards already on screen when they render are shown at once (never hidden waiting for an animation):
        // that keeps the first paint fast and avoids an "empty page, then cards" flash.
        if (tops[k] < vh && tops[k] > -vh) {
          el.classList.add('anim-card', 'anim-in');
          return;
        }
        el.classList.add('anim-card', 'anim-wait');
        el.style.setProperty('--anim-delay', `${Math.min(i, 7) * 70}ms`);
        el.addEventListener('animationend', onEnd);
        io.observe(el);
        i += 1;
      });
    };

    prepare([document.body]);
    const mo = new MutationObserver((muts) => {
      const added = [];
      muts.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && added.push(n)));
      if (added.length) prepare(added);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Exaggerated feedback: ripple from the touch point on press, then a squash-and-stretch bounce
    // AFTER the click has registered (so the card never moves between press and release).
    const onClick = (e) => {
      const card = e.target.closest && e.target.closest(RIPPLE_SELECTOR);
      if (!card) return;
      if (card.classList.contains('anim-entering') || card.classList.contains('anim-wait')) {
        card.classList.remove('anim-entering', 'anim-wait');
        card.classList.add('anim-in');
      }
      card.classList.remove('anim-pop');
      // eslint-disable-next-line no-unused-expressions
      card.offsetWidth; // restart animation
      card.classList.add('anim-pop');
    };
    const onDown = (e) => {
      const card = e.target.closest && e.target.closest(RIPPLE_SELECTOR);
      if (!card) return;
      const r = card.getBoundingClientRect();
      const dot = document.createElement('span');
      dot.className = 'anim-ripple';
      const size = Math.max(r.width, r.height) * 1.4;
      dot.style.width = dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - r.left - size / 2}px`;
      dot.style.top = `${e.clientY - r.top - size / 2}px`;
      card.appendChild(dot);
      setTimeout(() => dot.remove(), 650);
    };
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('click', onClick, true);

    const teardown = () => {
      io.disconnect();
      mo.disconnect();
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('click', onClick, true);
    };
    // Device turned out to be slow: stop observing and show every card immediately, without motion.
    const offLow = onLowPerf((isLow) => {
      if (!isLow) return;
      teardown();
      document.querySelectorAll('.anim-card').forEach((el) => {
        el.classList.remove('anim-wait', 'anim-entering', 'anim-pop');
        el.classList.add('anim-in');
      });
    });

    return () => {
      offLow();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('click', onClick, true);
    };
  }, []);
}
