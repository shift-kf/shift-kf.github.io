/**
 * @file
 * SHIFT-KF theme behaviours.
 *
 * Progressive enhancement only: every control works, or degrades to plain
 * markup, when JavaScript does not run. Nothing here fetches anything, so the
 * page stays usable on a slow connection.
 */
((Drupal, once) => {
  'use strict';

  const reduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * Mobile navigation drawer.
   */
  Drupal.behaviors.shiftkfDrawer = {
    attach(context) {
      once('shiftkf-drawer', '[data-drawer-toggle]', context).forEach((burger) => {
        const nav = document.getElementById(burger.getAttribute('aria-controls'));
        const scrim = document.querySelector('[data-drawer-scrim]');
        if (!nav) return;

        const close = () => {
          nav.classList.remove('open');
          if (scrim) scrim.classList.remove('on');
          document.body.classList.remove('locked');
          burger.setAttribute('aria-expanded', 'false');
        };
        const open = () => {
          nav.classList.add('open');
          if (scrim) scrim.classList.add('on');
          document.body.classList.add('locked');
          burger.setAttribute('aria-expanded', 'true');
        };

        burger.addEventListener('click', () =>
          nav.classList.contains('open') ? close() : open(),
        );
        if (scrim) scrim.addEventListener('click', close);
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') close();
        });

        const closer = nav.querySelector('[data-drawer-close]');
        if (closer) closer.addEventListener('click', close);

        // On touch widths the first tap on a parent opens its submenu
        // rather than following the link.
        nav.querySelectorAll('.navitem.has-mega').forEach((item) => {
          const link = item.querySelector(':scope > a');
          if (!link) return;
          link.addEventListener('click', (e) => {
            if (window.innerWidth <= 860 && !item.classList.contains('open')) {
              e.preventDefault();
              nav
                .querySelectorAll('.navitem.open')
                .forEach((o) => o !== item && o.classList.remove('open'));
              item.classList.add('open');
            }
          });
        });
      });
    },
  };

  /**
   * The top bar: auto-hides on the way down, returns on the way up.
   *
   * Three things are tracked:
   *  - --hdr, the bar's real height, so a page without a banner can reserve
   *    exactly the right space rather than guessing at a number;
   *  - .stuck, which swaps the transparent overlay for the solid bar once the
   *    banner has scrolled past;
   *  - .hide, which slides the bar away while the reader moves down the page.
   *
   * Near the top of the document the bar is always shown, so a short bounce
   * never leaves it hidden.
   */
  Drupal.behaviors.shiftkfHeader = {
    attach(context) {
      once('shiftkf-header', '[data-topstack]', context).forEach((stack) => {
        let ticking = false;
        let lastY = window.scrollY;
        let solidAt = 0;

        const measure = () => {
          const wasHidden = stack.classList.contains('hide');
          const wasStuck = stack.classList.contains('stuck');
          stack.classList.remove('hide', 'stuck');
          const height = stack.offsetHeight;
          document.documentElement.style.setProperty('--hdr', `${height}px`);
          // Go solid once the banner (if any) has gone by; otherwise as soon
          // as the page moves at all.
          const banner = document.querySelector('.hero, .banner');
          solidAt = banner
            ? Math.max(banner.offsetHeight - height, height)
            : Math.max(height - 2, 40);
          if (wasHidden) stack.classList.add('hide');
          if (wasStuck) stack.classList.add('stuck');
        };

        const update = () => {
          const y = Math.max(window.scrollY, 0);
          const goingDown = y > lastY;
          const movedEnough = Math.abs(y - lastY) > 6;

          stack.classList.toggle('stuck', y > solidAt);

          // Never hide while a menu is open, or the reader loses the control
          // they just used.
          const menuOpen = document.body.classList.contains('locked');
          if (!menuOpen && movedEnough) {
            stack.classList.toggle('hide', goingDown && y > solidAt + 40);
          }
          if (y <= 4) stack.classList.remove('hide');

          lastY = y;
          ticking = false;
        };

        const onScroll = () => {
          if (ticking) return;
          ticking = true;
          window.requestAnimationFrame(update);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', () => { measure(); onScroll(); }, { passive: true });
        // A focused control must never be left under a hidden bar.
        document.addEventListener('focusin', () => stack.classList.remove('hide'));

        measure();
        update();
      });
    },
  };

  /**
   * Pathway explorer — one panel open at a time.
   */
  Drupal.behaviors.shiftkfPathway = {
    attach(context) {
      once('shiftkf-pathway', '.path .step', context).forEach((btn) => {
        btn.addEventListener('click', () => {
          const body = document.getElementById(btn.getAttribute('aria-controls'));
          const isOpen = btn.getAttribute('aria-expanded') === 'true';
          btn.closest('.path').querySelectorAll('.step').forEach((b) => {
            b.setAttribute('aria-expanded', 'false');
            const t = document.getElementById(b.getAttribute('aria-controls'));
            if (t) t.style.maxHeight = null;
          });
          if (!isOpen && body) {
            btn.setAttribute('aria-expanded', 'true');
            body.style.maxHeight = `${body.scrollHeight}px`;
          }
        });
      });
    },
  };

  /**
   * Tabbed panels (programmes), with arrow-key support.
   */
  Drupal.behaviors.shiftkfTabs = {
    attach(context) {
      once('shiftkf-tabs', '[role="tablist"]', context).forEach((list) => {
        const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
        const select = (i) => {
          tabs.forEach((t, j) => {
            t.setAttribute('aria-selected', j === i ? 'true' : 'false');
            t.setAttribute('tabindex', j === i ? '0' : '-1');
            const panel = document.getElementById(t.getAttribute('aria-controls'));
            if (panel) panel.hidden = j !== i;
          });
        };
        tabs.forEach((tab, i) => {
          tab.addEventListener('click', () => select(i));
          tab.addEventListener('keydown', (e) => {
            const next =
              e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
            if (next === null) return;
            e.preventDefault();
            const n = (next + tabs.length) % tabs.length;
            select(n);
            tabs[n].focus();
          });
        });
      });
    },
  };


  /**
   * Accordion panels that open and close rather than snap.
   *
   * Exclusivity moves from the browser to here while this runs. The markup
   * uses the name attribute, which is what makes one panel close another with
   * no script at all — but the browser closes a named sibling the instant the
   * next one opens, which leaves nothing on screen to animate out. So the
   * attribute is taken off and the group is managed here, where the close and
   * the open can overlap.
   *
   * Under reduced motion none of this attaches, and the name attribute stays
   * where it is: the browser's own behaviour is the right behaviour then.
   */
  Drupal.behaviors.shiftkfAccordion = {
    attach(context) {
      if (reduced()) return;

      once('shiftkf-acc', '.acc', context).forEach((acc) => {
        const panels = Array.from(acc.querySelectorAll(':scope > details'));
        if (!panels.length) return;
        panels.forEach((panel) => panel.removeAttribute('name'));

        const DURATION = 380;
        const EASE = 'cubic-bezier(.16,1,.3,1)';
        let busy = false;

        const clear = (inner) => {
          inner.style.height = '';
          inner.style.opacity = '';
          inner.style.overflow = '';
          inner.style.transition = '';
        };

        // Resolving on transitionend alone would hang if the transition never
        // ran — a panel with no height to change, a tab switched away
        // mid-animation — and the accordion would stay locked.
        const settle = (inner, done) => {
          let finished = false;
          const finish = () => {
            if (finished) return;
            finished = true;
            clear(inner);
            done();
          };
          inner.addEventListener('transitionend', finish, { once: true });
          window.setTimeout(finish, DURATION + 120);
        };

        const expand = (panel, done) => {
          const inner = panel.querySelector('.inner');
          if (!inner) { panel.open = true; done(); return; }
          panel.open = true;
          const height = inner.scrollHeight;
          inner.style.overflow = 'hidden';
          inner.style.height = '0px';
          inner.style.opacity = '0';
          requestAnimationFrame(() => {
            inner.style.transition = `height ${DURATION}ms ${EASE}, opacity ${DURATION}ms ${EASE}`;
            inner.style.height = `${height}px`;
            inner.style.opacity = '1';
          });
          settle(inner, done);
        };

        const collapse = (panel, done) => {
          const inner = panel.querySelector('.inner');
          if (!inner || !panel.open) { panel.open = false; done(); return; }
          inner.style.overflow = 'hidden';
          inner.style.height = `${inner.scrollHeight}px`;
          requestAnimationFrame(() => {
            inner.style.transition = `height ${DURATION}ms ${EASE}, opacity ${DURATION}ms ${EASE}`;
            inner.style.height = '0px';
            inner.style.opacity = '0';
          });
          settle(inner, () => { panel.open = false; done(); });
        };

        panels.forEach((panel) => {
          const summary = panel.querySelector('summary');
          if (!summary) return;
          // Enter and Space on a summary arrive here as a click too, so the
          // keyboard is covered by the same handler.
          summary.addEventListener('click', (event) => {
            event.preventDefault();
            if (busy) return;
            busy = true;
            const release = () => { busy = false; };

            if (panel.open) {
              collapse(panel, release);
              return;
            }
            const openPanel = panels.find((p) => p !== panel && p.open);
            if (openPanel) collapse(openPanel, () => {});
            expand(panel, release);
          });
        });
      });
    },
  };

  /**
   * Key figures count up as they arrive.
   *
   * Only a figure that is genuinely a quantity is counted. A range
   * ("16-20"), a span of years ("2026 - 2030") and a date ("Jan 2027") are
   * left alone: counting up to a year suggests the year itself is the
   * measurement, and counting to the end of a range quietly drops the start
   * of it. Any prefix and suffix the editor wrote are kept, so "€3M" counts
   * through the number and stays "€3M".
   *
   * The box is pinned to its final width first. Digits here are tabular, so
   * every digit is the same width -- but 7 is narrower than 400, and without
   * the pin the figures beside it would shuffle sideways as it counted.
   */
  Drupal.behaviors.shiftkfCount = {
    attach(context) {
      if (reduced() || !('IntersectionObserver' in window)) return;

      const parse = (text) => {
        const match = text.match(/^(\D*?)(\d+(?:[.,]\d+)?)(\D*)$/);
        if (!match) return null;                       // no number, or several
        const [, prefix, digits, suffix] = match;
        const value = parseFloat(digits.replace(',', '.'));
        const decimals = (digits.split(/[.,]/)[1] || '').length;
        // A bare four-digit number in this range is a year, not a count.
        if (!decimals && value >= 1900 && value <= 2100 && !suffix.trim()) return null;
        return { prefix, suffix, value, decimals };
      };

      const run = (el, spec) => {
        const started = performance.now();
        const DURATION = 1100;
        const step = (now) => {
          const t = Math.min((now - started) / DURATION, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          const current = (spec.value * eased).toFixed(spec.decimals);
          el.textContent = spec.prefix + current + spec.suffix;
          if (t < 1) requestAnimationFrame(step);
          else { el.textContent = spec.original; el.style.minWidth = ''; }
        };
        requestAnimationFrame(step);
      };

      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          const el = entry.target;
          const spec = parse(el.textContent.trim());
          if (!spec) return;
          spec.original = el.textContent.trim();
          el.style.minWidth = `${el.getBoundingClientRect().width}px`;
          run(el, spec);
        });
      }, { threshold: 0.6 });

      once('shiftkf-count', '.fig b', context).forEach((el) => io.observe(el));
    },
  };

  /**
   * One-time reveal on scroll.
   *
   * The delay is taken from the element's position among its own siblings, so
   * a row of figures steps in one after another. Indexing across the whole
   * page instead would give the fourth block on the page a long delay for no
   * reason the reader can see.
   *
   * Skipped entirely under reduced motion, and the CSS that hides these
   * elements is scoped to html.js, so nothing is ever hidden when this does
   * not run.
   */
  Drupal.behaviors.shiftkfReveal = {
    attach(context) {
      if (reduced() || !('IntersectionObserver' in window)) return;
      const items = once('shiftkf-reveal', '.rv', context);
      if (!items.length) return;

      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
      );

      items.forEach((el) => {
        const siblings = el.parentElement
          ? Array.from(el.parentElement.children).filter((n) => n.classList.contains('rv'))
          : [el];
        const position = Math.max(siblings.indexOf(el), 0);
        el.style.transitionDelay = `${Math.min(position, 6) * 0.09}s`;
        io.observe(el);
      });
    },
  };
})(Drupal, once);
