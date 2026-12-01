(() => {
  document.documentElement.classList.add('js');
  window.__impsSiteReady = true;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const staticScan = window.matchMedia('(max-width: 1119px)');
  const progress = document.querySelector('.progress i');
  const topbar = document.querySelector('.topbar');
  const hero = document.querySelector('.hero');
  const scan = document.querySelector('[data-scan]');
  const scanSteps = scan ? Array.from(scan.querySelectorAll('[data-step]')) : [];
  const counters = scan ? Array.from(scan.querySelectorAll('[data-count]')) : [];
  const scanHint = scan ? scan.querySelector('.scan-hint-label') : null;
  const flow = document.querySelector('[data-flow]');
  const flowSteps = flow ? Array.from(flow.querySelectorAll('.flow-steps li')) : [];
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const sectionEls = Array.from(document.querySelectorAll('main > section[id]'));
  const toast = document.querySelector('.toast');
  const copyButtons = Array.from(document.querySelectorAll('[data-copy]'));
  let ticking = false;
  let toastTimer = 0;
  let scanStep = -1;

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const pad = (n) => String(n).padStart(2, '0');

  function setScan(p) {
    if (!scan) return;
    scan.style.setProperty('--sp', p.toFixed(4));

    const active = p < .24 ? 0 : p < .49 ? 1 : p < .74 ? 2 : 3;
    if (active !== scanStep) {
      scanStep = active;
      scanSteps.forEach((step, i) => {
        step.classList.toggle('is-active', i === active);
      });
    }

    counters.forEach((el, i) => {
      const starts = [.04, .16, .5, .78];
      const value = Number(el.dataset.count || 0);
      const local = clamp((p - starts[i]) / .12, 0, 1);
      el.textContent = pad(Math.round(value * local));
    });

    if (scanHint) {
      const label = p >= .92 ? 'Redaction complete' : 'Scroll to redact';
      if (scanHint.textContent !== label) scanHint.textContent = label;
    }
  }

  function setFlow(p) {
    if (!flow) return;
    flow.style.setProperty('--fp', p.toFixed(4));
    const starts = [0, .22, .44, .66, .88];
    flowSteps.forEach((step, i) => {
      step.classList.toggle('is-active', p >= starts[i]);
    });
  }

  function setActiveSection() {
    if (!navLinks.length) return;
    let current = '';
    sectionEls.forEach((section) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * .38) {
        current = section.id;
      }
    });
    navLinks.forEach((link) => {
      const active = link.getAttribute('href') === `#${current}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function onScrollFrame() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (progress) progress.style.width = `${clamp(y / max, 0, 1) * 100}%`;
    if (topbar) topbar.classList.toggle('is-scrolled', y > 14);

    if (hero) {
      const hp = reduce.matches ? 0 : clamp(y / Math.max(1, hero.offsetHeight), 0, 1);
      hero.style.setProperty('--hp', hp.toFixed(3));
    }

    if (scan) {
      if (reduce.matches || staticScan.matches) {
        setScan(1);
      } else {
        const rect = scan.getBoundingClientRect();
        const total = Math.max(1, scan.offsetHeight - window.innerHeight);
        setScan(clamp(-rect.top / total, 0, 1));
      }
    }

    if (flow) {
      if (reduce.matches) {
        setFlow(1);
      } else {
        const rect = flow.getBoundingClientRect();
        setFlow(clamp((window.innerHeight * .92 - rect.top) / (window.innerHeight * .62), 0, 1));
      }
    }

    setActiveSection();
  }

  function requestFrame() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(onScrollFrame);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
      } catch (err) {
        reject(err);
      } finally {
        area.remove();
      }
    });
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('shown');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('shown'), 1800);
  }

  copyButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const original = button.innerHTML;
      copyText(button.dataset.copy || '')
        .then(() => {
          showToast('Copied to clipboard');
          if (button.classList.contains('command-btn')) {
            const label = button.querySelector('.copy-label');
            if (label) label.textContent = 'copied';
          } else {
            button.textContent = 'copied';
          }
          window.setTimeout(() => {
            button.innerHTML = original;
          }, 1600);
        })
        .catch(() => showToast('Could not copy'));
    });
  });

  const autoReveal = document.querySelectorAll(
    '.section-content > h2, .section-content > .section-lede, .report-points, .privacy-lists, .flow-track, .install-grid'
  );
  autoReveal.forEach((el) => {
    if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
  });

  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reduce.matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  const year = document.querySelector('.js-year');
  if (year) year.textContent = String(new Date().getFullYear());

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });
  window.addEventListener('orientationchange', requestFrame, { passive: true });
  reduce.addEventListener('change', requestFrame);
  staticScan.addEventListener('change', requestFrame);

  onScrollFrame();
})();
