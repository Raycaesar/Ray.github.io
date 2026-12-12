/* Hyperspace-inspired navigation; independent from existing theme switch. */
(() => {
  'use strict';
  const root = document.documentElement;
  function init() {
    const header = document.querySelector('.site-header');
    const nav = header?.querySelector('.nav-right');
    const links = nav?.querySelector('.nav-links');
    const main = document.querySelector('main#top');
    if (!header || !nav || !links || !main || root.hasAttribute('data-rl-hyper')) return;
    root.setAttribute('data-rl-hyper','');
    if (!root.dataset.rlTheme) root.dataset.rlTheme = 'dark';
    const small = matchMedia('(max-width: 1100px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const menu = document.createElement('button');
    menu.type = 'button'; menu.className = 'hy-menu';
    if (!links.id) links.id = 'hy-nav-links';
    menu.setAttribute('aria-controls', links.id);
    nav.prepend(menu);
    const zh = () => root.lang.toLowerCase().startsWith('zh');
    function setMenu(open) {
      root.dataset.rlMenu = open ? 'open' : 'closed';
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = (open ? '− ' : '+ ') + (zh() ? '导航' : 'Menu');
    }
    setMenu(false);
    menu.addEventListener('click', () => setMenu(root.dataset.rlMenu !== 'open'));
    small.addEventListener('change', () => setMenu(false));
    new MutationObserver(() => setMenu(root.dataset.rlMenu === 'open')).observe(root,{attributes:true,attributeFilter:['lang']});
    const targets = [...main.querySelectorAll(':scope > section[id]')];
    const anchors = [...links.querySelectorAll('a[href^="#"]')];
    links.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a || !small.matches) return;
      setMenu(false);
      if (a.hash && a.origin === location.origin && a.pathname === location.pathname) {
        const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
        if (target) {e.preventDefault(); history.pushState(null,'',a.hash); target.scrollIntoView({behavior:reduced.matches?'auto':'smooth'});}
      }
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&small.matches&&root.dataset.rlMenu==='open'){setMenu(false);menu.focus();}});
    let queued = false;
    function update() {
      queued = false;
      const offset = small.matches ? header.getBoundingClientRect().height : 0;
      const threshold = offset + Math.min(120,innerHeight*.15);
      let current = 'top';
      for (const s of targets) if(s.getBoundingClientRect().top <= threshold) current=s.id;
      if (targets.length && scrollY > 0 && scrollY+innerHeight >= document.documentElement.scrollHeight-5) current=targets.at(-1).id;
      anchors.forEach(a=>{
        const active=a.getAttribute('href')==='#'+current;
        a.classList.toggle('rl-here',active);
        if(active)a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
      });
    }
    function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
    addEventListener('scroll',schedule,{passive:true}); addEventListener('resize',schedule);
    schedule();
    // Reveal individual headings, entries and cards, not whole long sections.
    // Do not hide anything if motion is disabled or IntersectionObserver is unavailable.
    if ('IntersectionObserver' in window && !reduced.matches) {
      const candidates = new Set();
      const selectors = '.section-head, .topic, .project, .resource-card, .entry, .details-grid > details, .plain-list, .mini-heading';
      for (const section of targets) {
        section.querySelectorAll(selectors).forEach(el => candidates.add(el));
        // Include ordinary paragraphs and unclassified lists in the bilingual blocks.
        section.querySelectorAll(':scope > .i18n-block > :is(p,ul,ol,blockquote), :scope > :is(p,ul,ol,blockquote)').forEach(el => {
          if (!el.querySelector(selectors)) candidates.add(el);
        });
      }
      // Never animate both a parent and its child (which would double the fade).
      const items = [...candidates].filter(el => {
        for (let parent = el.parentElement; parent && parent !== main; parent = parent.parentElement) {
          if (candidates.has(parent)) return false;
        }
        return true;
      });
      const show = (el, delay = 0) => {
        if (el.dataset.hyReveal !== 'pending') return;
        el.style.setProperty('--hy-delay', delay + 'ms');
        el.dataset.hyReveal = 'shown';
        observer.unobserve(el);
        // Remove the animation after completion so hover and normal styles take over.
        const clear = () => {
          delete el.dataset.hyReveal;
          el.style.removeProperty('--hy-delay');
        };
        el.addEventListener('animationend', clear, { once: true });
        setTimeout(clear, 1400);
      };
      const observer = new IntersectionObserver(entries => {
        let count = 0;
        for (const entry of entries) if (entry.isIntersecting) show(entry.target, Math.min(count++ * 90, 270));
      }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
      for (const el of items) {
        // Already visible content is left untouched on load; hidden language blocks
        // will be observed as soon as language switching makes them visible.
        const rect = el.getBoundingClientRect();
        if (rect.height && rect.top < innerHeight) continue;
        el.dataset.hyReveal = 'pending';
        observer.observe(el);
      }
      // Keyboard navigation must never focus invisible content.
      main.addEventListener('focusin', e => {
        const el = e.target.closest('[data-hy-reveal="pending"]');
        if (el) show(el);
      });
      reduced.addEventListener('change', e => {
        if (e.matches) for (const el of items) {
          observer.unobserve(el);
          delete el.dataset.hyReveal;
          el.style.removeProperty('--hy-delay');
        }
      });
      // Ensure anchor jumps and browser find can expose content that was skipped.
      function showPassed() {
        for (const el of items) {
          if (el.dataset.hyReveal !== 'pending') continue;
          const rect = el.getBoundingClientRect();
          if (rect.height && rect.bottom < 0) {
            observer.unobserve(el);
            delete el.dataset.hyReveal;
          }
        }
      }
      addEventListener('scroll', showPassed, { passive: true });
      new MutationObserver(showPassed).observe(root,{attributes:true,attributeFilter:['lang']});
      addEventListener('beforeprint',()=>{for (const el of items) {observer.unobserve(el);delete el.dataset.hyReveal;}});
    }
  }
  // The existing theme registers its own DOMContentLoaded handler first.
  if (document.readyState === 'complete') init(); else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
