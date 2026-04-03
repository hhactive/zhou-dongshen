/* ═══════════════════════════════════════════════════════
   周东申艺术网站 · Interactions
═══════════════════════════════════════════════════════ */

'use strict';

/* ── Nav: scroll-aware background ── */
const nav = document.getElementById('nav');

const onScroll = () => {
  nav.classList.toggle('scrolled', window.scrollY > 60);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll(); // run once on load

/* ── Mobile menu ── */
const navToggle   = document.getElementById('navToggle');
const mobileMenu  = document.getElementById('mobileMenu');
const mobileLinks = document.querySelectorAll('.mobile-link');

function closeMobileMenu() {
  mobileMenu.classList.remove('open');
  navToggle.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
  mobileMenu.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

navToggle.addEventListener('click', () => {
  const isOpen = mobileMenu.classList.toggle('open');
  navToggle.classList.toggle('open', isOpen);
  navToggle.setAttribute('aria-expanded', String(isOpen));
  mobileMenu.setAttribute('aria-hidden', String(!isOpen));
  document.body.style.overflow = isOpen ? 'hidden' : '';
});

mobileLinks.forEach(link => link.addEventListener('click', closeMobileMenu));

/* ── Hero: trigger reveal-up on load ── */
window.addEventListener('load', () => {
  document.querySelectorAll('.reveal-up').forEach(el => {
    el.classList.add('visible');
  });
});

/* ── Scroll reveal: [data-animate] ── */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      // Stagger siblings for a wave effect
      const parent = entry.target.parentElement;
      const siblings = [...parent.querySelectorAll('[data-animate]')];
      const idx = siblings.indexOf(entry.target);
      const delay = idx * 90; // ms per sibling

      setTimeout(() => entry.target.classList.add('visible'), delay);
      revealObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.1, rootMargin: '0px 0px -48px 0px' }
);

document.querySelectorAll('[data-animate]').forEach(el => revealObserver.observe(el));

/* ── Stats counter animation ── */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function animateCounter(el) {
  const target   = parseInt(el.dataset.count, 10);
  const duration = target >= 1000 ? 2200 : 1600;
  const startTime = performance.now();

  function tick(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const value    = Math.round(easeOutCubic(progress) * target);

    el.textContent = value >= 1000
      ? value.toLocaleString('en-US')
      : String(value);

    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.6 }
);

document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));

/* ── Hero parallax ── */
const heroBgImg = document.querySelector('.hero-bg-img');
const heroEl    = document.querySelector('.hero');

if (heroBgImg && heroEl) {
  const parallax = () => {
    const scrollY    = window.scrollY;
    const heroHeight = heroEl.offsetHeight;
    if (scrollY < heroHeight) {
      heroBgImg.style.transform = `translateY(${scrollY * 0.28}px)`;
    }
  };
  window.addEventListener('scroll', parallax, { passive: true });
}

/* ── Smooth anchor scroll (offset for fixed nav) ── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;

    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();
    closeMobileMenu();

    const navH = parseInt(
      getComputedStyle(document.documentElement).getPropertyValue('--nav-h'),
      10
    ) || 72;

    const top = target.getBoundingClientRect().top + window.scrollY - navH;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ── Keyboard: close mobile menu on Escape ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
    closeMobileMenu();
    navToggle.focus();
  }
});
