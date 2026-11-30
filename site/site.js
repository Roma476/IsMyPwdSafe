(() => {
  window.__impsSiteReady = true;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const nav = document.querySelector('.nav');
  const progress = document.querySelector('.scroll-progress i');
  const scene = document.querySelector('[data-scene]');
  const toast = document.querySelector('.toast');
  let toastTimer = 0;
  let ticking = false;

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  function onScrollFrame() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progress) progress.style.width = `${clamp(y / max, 0, 1) * 100}%`;
    if (nav) nav.classList.toggle('is-scrolled', y > 18);

    if (scene && !reduce.matches) {
      const rect = scene.getBoundingClientRect();
      const start = window.innerHeight * 0.95;
      const end = window.innerHeight * 0.15;
      const p = clamp((start - rect.top) / (start - end), 0, 1);
      scene.style.setProperty('--p', p.toFixed(3));
    }
  }

  function requestScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(onScrollFrame);
  }

  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  onScrollFrame();

  const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reduce.matches) {
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    revealItems.forEach((el) => reveal.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('in'));
  }

  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const active = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        navLinks.forEach((a) => {
          a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`);
        });
      }
    }, { rootMargin: '-40% 0px -54% 0px', threshold: 0 });
    sections.forEach((section) => active.observe(section));
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('shown');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('shown'), 1600);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      area.remove();
      return ok;
    }
  }

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const text = button.getAttribute('data-copy') || '';
      if (!text) return;
      const ok = await copyText(text);
      if (!ok) {
        showToast('Copy failed. Select the command manually.');
        return;
      }
      button.classList.add('copied');
      showToast(`Copied: ${text}`);
      window.setTimeout(() => button.classList.remove('copied'), 1200);
    });
  });

  const tilt = document.querySelector('[data-tilt]');
  if (tilt && !reduce.matches && window.matchMedia('(pointer: fine)').matches) {
    tilt.addEventListener('pointermove', (event) => {
      const rect = tilt.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      tilt.style.setProperty('--ry', `${(x * 4).toFixed(2)}deg`);
      tilt.style.setProperty('--rx', `${(-y * 4).toFixed(2)}deg`);
    });
    tilt.addEventListener('pointerleave', () => {
      tilt.style.setProperty('--ry', '0deg');
      tilt.style.setProperty('--rx', '0deg');
    });
  }

  const year = document.querySelector('.js-year');
  if (year) year.textContent = String(new Date().getFullYear());

  if (reduce.matches) {
    revealItems.forEach((el) => el.classList.add('in'));
    if (scene) scene.style.setProperty('--p', '1');
  }
})();
