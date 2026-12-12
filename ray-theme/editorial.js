/* Ray Logic Editorial — isolated, progressive enhancement. */
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'ray-logic-editorial-theme';
  let saved;
  try { saved = localStorage.getItem(key); } catch (_) {}
  root.dataset.rlTheme = saved === 'light' ? 'light' : 'dark';
  function ready() {
    const host = document.querySelector('.site-header .nav-right') ||
      document.querySelector('.site-header .site-nav .nav-links');
    if (host && !host.querySelector('.rl-theme-toggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rl-theme-toggle';
      function sync() {
        const dark = root.dataset.rlTheme === 'dark';
        const zh = root.lang.toLowerCase().startsWith('zh');
        btn.textContent = dark ? '\u2600' : '\u263e';
        const label = zh ? (dark ? '切换到亮色模式' : '切换到暗色模式') :
          (dark ? 'Switch to light mode' : 'Switch to dark mode');
        btn.setAttribute('aria-label', label);
        btn.title = label;
      }
      btn.addEventListener('click', () => {
        root.dataset.rlTheme = root.dataset.rlTheme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(key, root.dataset.rlTheme); } catch (_) {}
        sync();
      });
      host.appendChild(btn);
      sync();
      new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['lang','data-rl-theme'] });
      addEventListener('storage', e => {
        if (e.key === key && ['light','dark'].includes(e.newValue)) root.dataset.rlTheme = e.newValue;
      });
    }
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const obs = new IntersectionObserver(entries => {
        for (const e of entries) if (e.isIntersecting) {
          e.target.classList.add('rl-enter');
          obs.unobserve(e.target);
        }
      }, { threshold: .05 });
      document.querySelectorAll('main > section[id], .blog-index .post-list > li').forEach(el => {
        // Content is never hidden before the observer fires.
        if (el.getBoundingClientRect().top > innerHeight) obs.observe(el);
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
