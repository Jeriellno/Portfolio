(() => {
  'use strict';

  const root = document.documentElement;
  
  root.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

  const storage = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch {}
    },
  };

  /* ---------- Theme toggle ---------- */
  const themeToggle = document.querySelector('[data-theme-toggle]');
  const currentTheme = () => root.dataset.theme || (prefersDark.matches ? 'dark' : 'light');

  const syncThemeLabel = () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    themeToggle?.setAttribute('aria-label', `Switch to ${next} theme`);
  };

  themeToggle?.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    storage.set('theme', next);
    syncThemeLabel();
  });
  prefersDark.addEventListener('change', syncThemeLabel);
  syncThemeLabel();

  /* ---------- Header border + scroll progress ---------- */
  const header = document.querySelector('[data-header]');
  const progressBar = document.querySelector('.progress__bar');
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const max = root.scrollHeight - window.innerHeight;
      header?.classList.toggle('is-scrolled', y > 8);
      if (progressBar) progressBar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Mobile navigation ---------- */
  const navToggle = document.querySelector('[data-nav-toggle]');
  const navMenu = navToggle && document.getElementById(navToggle.getAttribute('aria-controls'));

  if (header && navToggle && navMenu) {
    const isOpen = () => navToggle.getAttribute('aria-expanded') === 'true';
    const setOpen = (open) => {
      header.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    navToggle.addEventListener('click', () => setOpen(!isOpen()));
    navMenu.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('click', (e) => {
      if (isOpen() && !header.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false);
        navToggle.focus();
      }
    });
    window.matchMedia('(min-width: 761px)').addEventListener('change', (e) => {
      if (e.matches) setOpen(false);
    });
  }

  /* ---------- Highlight the nav link for the section in view ---------- */
  const navLinks = [...document.querySelectorAll('.nav__link')];
  const spySections = ['#top', ...navLinks.map((link) => link.hash)]
    .map((hash) => document.querySelector(hash))
    .filter(Boolean);

  if ('IntersectionObserver' in window && spySections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.hash === `#${entry.target.id}`;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spySections.forEach((section) => spy.observe(section));
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');

  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const revealer = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => revealer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Project filter ---------- */
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const projects = [...document.querySelectorAll('.project')];
  const filterStatus = document.querySelector('[data-filter-status]');
  const matches = (project, filter) =>
    filter === 'all' || project.dataset.category.split(' ').includes(filter);

  filterButtons.forEach((button) => {
    const count = button.querySelector('[data-count]');
    if (count) count.textContent = projects.filter((p) => matches(p, button.dataset.filter)).length;

    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));

      let shown = 0;
      projects.forEach((project) => {
        const visible = matches(project, filter);
        project.hidden = !visible;
        if (visible) {
          shown += 1;
          project.classList.add('is-visible');
        }
      });
      if (filterStatus) filterStatus.textContent = `Showing ${shown} project${shown === 1 ? '' : 's'}`;
    });
  });

  /* ---------- Copy email ---------- */
  const copyButton = document.querySelector('[data-copy]');
  const copyStatus = document.querySelector('[data-copy-status]');
  let copyTimer;

  copyButton?.addEventListener('click', async () => {
    const label = copyButton.querySelector('[data-copy-label]');
    const value = copyButton.dataset.copy;

    try {
      await navigator.clipboard.writeText(value);
      copyButton.classList.add('is-copied');
      label.textContent = 'Copied!';
      if (copyStatus) copyStatus.textContent = 'Email address copied to clipboard';
    } catch {
      label.textContent = 'Copy failed';
      if (copyStatus) copyStatus.textContent = `Couldn't copy. The address is ${value}`;
    }

    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyButton.classList.remove('is-copied');
      label.textContent = 'Copy email';
      if (copyStatus) copyStatus.textContent = '';
    }, 2200);
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
})();
