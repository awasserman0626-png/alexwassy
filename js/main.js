/* ═══════════════════════════════════════════════════════════════════
   ALEXANDER WASSERMAN · main.js
   Lenis smooth scroll · GSAP reveals · viewfinder cursor ·
   click-to-enter welcome · cinematic page transitions

   ROBUSTNESS RULES:
   - Content is ALWAYS visible without JS. Animations only enhance.
   - We never cover the screen on load. The transition "curtain" is
     used ONLY for outgoing navigation.
   - Lenis runs on its own rAF loop (NOT tied into gsap.ticker) so a
     Lenis hiccup can never freeze GSAP animations.
   - Every external-library call is feature-guarded.
═══════════════════════════════════════════════════════════════════ */

const HAS_GSAP = typeof window.gsap !== 'undefined';
const HAS_ST   = HAS_GSAP && typeof window.ScrollTrigger !== 'undefined';
if (HAS_ST) gsap.registerPlugin(ScrollTrigger);

/* ── 1. LENIS (own rAF loop, fully isolated) ────────────────────── */
let lenis = null;
try {
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.15,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothTouch: false,
    });
    const raf = time => { try { lenis.raf(time); } catch (e) {} requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    if (HAS_ST) lenis.on('scroll', ScrollTrigger.update);
  }
} catch (e) { lenis = null; }

/* ── 2. VIEWFINDER CURSOR ───────────────────────────────────────── */
(function cursor() {
  const vf      = document.getElementById('vf');
  const vfDot   = document.getElementById('vfDot');
  const vfLabel = document.getElementById('vfLabel');
  if (!HAS_GSAP || !vf || !vfDot || !window.matchMedia('(pointer: fine)').matches) return;

  document.body.classList.add('js-cursor');
  gsap.set([vf, vfDot, vfLabel], { xPercent: -50, yPercent: -50 });

  const LABELS = {
    enter: 'Enter', close: 'Close', cart: 'Open Cart', add: 'Add',
    view: 'View', play: 'Play Reel', mail: 'Email', open: 'Open',
    send: 'Send', link: 'Open', inquire: 'Inquire',
  };

  window.addEventListener('mousemove', e => {
    gsap.set(vfDot,   { x: e.clientX, y: e.clientY });
    gsap.set(vfLabel, { x: e.clientX, y: e.clientY });
    gsap.to(vf, { x: e.clientX, y: e.clientY, duration: 0.45, ease: 'expo.out', overwrite: 'auto' });
  });
  document.addEventListener('mouseleave', () => vf.classList.add('is-hidden'));
  document.addEventListener('mouseenter', () => vf.classList.remove('is-hidden'));

  const sel = 'a, button, input, textarea, select, [data-cursor], .reel, .title-card, .work-item, .print';
  document.addEventListener('mouseover', e => {
    const el = e.target.closest(sel);
    if (!el) return;
    vf.classList.add('is-hover');
    const key = el.getAttribute('data-cursor');
    if (key && LABELS[key]) { vfLabel.textContent = LABELS[key]; vfLabel.classList.add('show'); }
  });
  document.addEventListener('mouseout', e => {
    const el = e.target.closest(sel);
    if (!el) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    vf.classList.remove('is-hover');
    vfLabel.classList.remove('show');
  });
})();

/* ── 3. PAGE TRANSITIONS · outgoing only, never covers on load ──── */
const curtain = document.getElementById('curtain');

function navigateTo(href) {
  if (!HAS_GSAP || !curtain) { window.location.href = href; return; }
  gsap.fromTo(curtain,
    { yPercent: 100 },
    { yPercent: 0, duration: 0.6, ease: 'expo.inOut',
      onComplete: () => { window.location.href = href; } });
  // hard safety: navigate even if the tween stalls
  setTimeout(() => { window.location.href = href; }, 900);
}

document.querySelectorAll('a[data-nav]').forEach(a => {
  a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto')) return;
    e.preventDefault();
    navigateTo(href);
  });
});

/* ── 4. WELCOME → ENTER MENU ─────────────────────────────────────── */
(function enter() {
  const enterBtn  = document.getElementById('enterBtn');
  const enterMenu = document.getElementById('enterMenu');
  const menuClose = document.getElementById('menuClose');
  if (!enterBtn || !enterMenu) return;

  // ── Email collector popup ──
  const pop      = document.getElementById('emailPop');
  const popClose = document.getElementById('emailPopClose');
  const popSkip  = document.getElementById('emailPopSkip');
  const popBack  = document.getElementById('emailPopBackdrop');
  const SEEN_KEY = 'aw_email_seen';

  const openPop  = () => { if (pop) pop.classList.add('open'); };
  const closePop = () => {
    if (!pop) return;
    pop.classList.remove('open');
    try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
  };
  if (popClose) popClose.addEventListener('click', closePop);
  if (popSkip)  popSkip.addEventListener('click', closePop);
  if (popBack)  popBack.addEventListener('click', closePop);

  const rows = enterMenu.querySelectorAll('.enter-menu__row');
  enterBtn.addEventListener('click', () => {
    enterMenu.classList.add('open');
    if (HAS_GSAP) {
      gsap.fromTo(rows, { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'expo.out', delay: 0.15 });
    }
    // welcome-gesture popup · only the first time a visitor enters
    let seen = false;
    try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
    if (!seen) setTimeout(openPop, 900);
  });

  if (menuClose) menuClose.addEventListener('click', e => { e.preventDefault(); enterMenu.classList.remove('open'); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (pop && pop.classList.contains('open')) closePop();
    else enterMenu.classList.remove('open');
  });
})();

/* ── 5. MOBILE MENU ──────────────────────────────────────────────── */
const menuToggle = document.getElementById('menuToggle');
if (menuToggle) menuToggle.addEventListener('click', () => document.body.classList.toggle('menu-open'));

/* ── 6. SCROLL REVEALS (enhancement only) ───────────────────────── */
if (HAS_ST) {
  const reveal = (sel, vars) => {
    gsap.utils.toArray(sel).forEach(el => {
      gsap.from(el, { ...vars, immediateRender: false,
        scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
  };
  reveal('.big-head',  { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out' });
  reveal('.print',     { y: 50, opacity: 0, duration: 1.0, ease: 'expo.out' });
  reveal('.work-item', { y: 36, opacity: 0, duration: 0.9, ease: 'expo.out' });
  reveal('.svc',       { y: 28, opacity: 0, duration: 0.8, ease: 'expo.out' });
  reveal('.step',      { y: 30, opacity: 0, duration: 0.85, ease: 'expo.out' });
  reveal('.reel',      { y: 40, opacity: 0, duration: 1.0, ease: 'expo.out' });
  reveal('.title-card',{ scale: 0.96, opacity: 0, duration: 1.1, ease: 'expo.out' });
  reveal('.cta-band',  { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out' });
  reveal('.contact-info > *', { y: 22, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'expo.out' });
  reveal('.contact-form .form-group, .contact-form .submit-btn', { y: 22, opacity: 0, duration: 0.7, stagger: 0.05, ease: 'expo.out' });

  const heroImg = document.querySelector('.page-hero__media img');
  if (heroImg) {
    gsap.to(heroImg, { yPercent: 14, ease: 'none',
      scrollTrigger: { trigger: '.page-hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
}

/* Entrance animations · only run when GSAP is present.
   gsap.from only hides elements while it is actively animating them
   back in, so this can never strand content invisible. */
if (HAS_GSAP) {
  const heroInner = document.querySelector('.page-hero__inner');
  if (heroInner) gsap.from(heroInner.children, { y: 36, opacity: 0, duration: 1.0, stagger: 0.1, ease: 'expo.out', delay: 0.35 });

  const welcomeInner = document.querySelector('.welcome__inner');
  if (welcomeInner) gsap.from(welcomeInner.children, { y: 40, opacity: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out', delay: 0.4 });
}

/* ── 7. FORMS (Formspree) · contact + email collector ───────────── */
function wireFormspree(form, opts = {}) {
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const action = form.getAttribute('action') || '';
    const btn = form.querySelector('.submit-btn, [type=submit]');
    const orig = btn ? btn.textContent : '';
    const setBtn = (txt, bg) => { if (btn) { btn.textContent = txt; if (bg !== undefined) btn.style.background = bg; } };
    const done = ok => {
      if (ok && typeof opts.onSuccess === 'function') opts.onSuccess();
      setTimeout(() => { setBtn(orig, ''); if (btn) btn.disabled = false; }, opts.resetMs || 4000);
    };

    setBtn('Sending…'); if (btn) btn.disabled = true;

    // No real endpoint yet → simulate so nothing 404s
    if (action.includes('YOUR_FORMSPREE_ID')) {
      await new Promise(r => setTimeout(r, 850));
      setBtn(opts.sentLabel || 'Sent ✓', 'var(--gold)'); form.reset(); done(true); return;
    }
    try {
      const res = await fetch(action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      if (!res.ok) throw new Error('send failed');
      setBtn(opts.sentLabel || 'Sent ✓', 'var(--gold)'); form.reset(); done(true);
    } catch {
      setBtn('Error, please try again'); done(false);
    }
  });
}

wireFormspree(document.getElementById('contactForm'), { sentLabel: 'Sent ✓', resetMs: 4500 });
wireFormspree(document.getElementById('emailForm'), {
  sentLabel: 'Subscribed ✓', resetMs: 2200,
  onSuccess: () => {
    try { localStorage.setItem('aw_email_seen', '1'); } catch (e) {}
    setTimeout(() => { const p = document.getElementById('emailPop'); if (p) p.classList.remove('open'); }, 1400);
  },
});

/* ── 8. FOOTER YEAR ─────────────────────────────────────────────── */
const yr = document.getElementById('yr');
if (yr) yr.textContent = new Date().getFullYear();
