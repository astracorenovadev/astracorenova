/* Small progressive enhancements: the page content works without JavaScript. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('hamburger'), menu = document.getElementById('mobileMenu');
  const openLabel = toggle.getAttribute('aria-label');
  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? toggle.dataset.closeLabel : openLabel);
  }
  function closeMenu() { setMenu(false); }
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { closeMenu(); toggle.focus(); } });
  document.addEventListener('click', event => { if (!menu.hidden && !menu.contains(event.target) && !toggle.contains(event.target)) closeMenu(); });

  document.querySelector('.skip-link')?.addEventListener('click',()=>{const main=document.getElementById('main');main.tabIndex=-1;main.focus({preventScroll:true});});

  const activeScrambles = new Map();
  document.querySelectorAll('[data-scramble]').forEach(node => {
    const original = node.textContent;
    node.dataset.original = original;
    const trigger = node.closest('.section-heading') || node.parentElement;
    trigger.addEventListener('pointerenter', () => {
      if (reduced.matches || activeScrambles.has(node)) return;
      const start = performance.now();
      function frame(now) {
        if (reduced.matches || now - start >= 600) { node.textContent = original; activeScrambles.delete(node); return; }
        const reveal = Math.floor((now-start)/600*original.length);
        node.textContent = [...original].map((letter,index) => letter === ' ' || index < reveal ? letter : '01ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random()*28)]).join('');
        activeScrambles.set(node, requestAnimationFrame(frame));
      }
      activeScrambles.set(node, requestAnimationFrame(frame));
    });
  });
  reduced.addEventListener('change', () => { if (reduced.matches) { activeScrambles.forEach((id,node) => { cancelAnimationFrame(id); node.textContent = node.dataset.original; }); activeScrambles.clear(); } });

  // Keep the first paint on the temple poster. Start WebGL on engagement or after the initial page load settles.
  if (window.ACN_SCENE_ALLOWED) {
    const signals = new AbortController();
    const listen = {passive: true, signal: signals.signal};
    const fallback = setTimeout(scheduleScene, 8000);
    function scheduleScene() {
      clearTimeout(fallback);
      signals.abort();
      const start = () => {
        if (reduced.matches || navigator.connection?.saveData) {
          document.documentElement.classList.remove('scene-preview');
          return;
        }
        import(`./temple-journey.js?v=${encodeURIComponent(window.ACN_ASSET_VERSION||'current')}`)
          .catch(error => {
            document.documentElement.classList.remove('scene-preview');
            console.warn('ACN scene entry failed', error);
          });
      };
      if ('requestIdleCallback' in window) requestIdleCallback(start, {timeout: 1200});
      else setTimeout(start, 120);
    }
    for (const event of ['wheel', 'touchmove', 'pointerdown', 'keydown']) {
      addEventListener(event, scheduleScene, listen);
    }
  }
  const rooms=[...document.querySelectorAll('[data-room-link]')];
  if (rooms.length) {
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){rooms.forEach(link=>{if(link.dataset.roomLink===entry.target.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}}),{rootMargin:'-15% 0px -55% 0px'});
    rooms.forEach(link=>{const section=document.getElementById(link.dataset.roomLink);if(section)observer.observe(section);});
  }
})();
