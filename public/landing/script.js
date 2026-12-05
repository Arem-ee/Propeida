/**
 * EdTech Nigeria Landing Page - Vanilla JavaScript
 */

function init() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================================================
     1. NAVBAR: Scroll 40px Border + Mobile Menu + Smooth Scroll
     ========================================================================== */
  const navbar = document.getElementById('navbar');
  const navHamburger = document.getElementById('navHamburger');
  const navMobilePanel = document.getElementById('navMobilePanel');

  function handleNavbarScroll() {
    if (!navbar) return;
    if (window.scrollY > 40) {
      navbar.classList.add('is-scrolled');
    } else {
      navbar.classList.remove('is-scrolled');
    }
  }

  window.addEventListener('scroll', handleNavbarScroll, { passive: true });
  handleNavbarScroll();

  function closeMobileNav() {
    if (!navHamburger || !navMobilePanel) return;
    navHamburger.setAttribute('aria-expanded', 'false');
    navMobilePanel.classList.remove('is-open');
    navMobilePanel.setAttribute('aria-hidden', 'true');
  }

  function toggleMobileNav() {
    if (!navHamburger || !navMobilePanel) return;
    const isExpanded = navHamburger.getAttribute('aria-expanded') === 'true';
    if (isExpanded) {
      closeMobileNav();
    } else {
      navHamburger.setAttribute('aria-expanded', 'true');
      navMobilePanel.classList.add('is-open');
      navMobilePanel.setAttribute('aria-hidden', 'false');
    }
  }

  if (navHamburger) {
    navHamburger.addEventListener('click', toggleMobileNav);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMobileNav();
    }
  });

  if (navMobilePanel) {
    const mobileLinks = navMobilePanel.querySelectorAll('a');
    mobileLinks.forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });
  }

  /* ==========================================================================
     2. HERO: Word-by-Word Headline Reveal
     ========================================================================== */
  const heroHeadline = document.getElementById('heroHeadline');

  if (heroHeadline) {
    const rawText = heroHeadline.textContent.trim();
    if (!heroHeadline.querySelector('.hero-word')) {
      const words = rawText.split(/\s+/);
      heroHeadline.innerHTML = '';

      words.forEach((word, index) => {
        const span = document.createElement('span');
        span.className = 'hero-word is-revealed';
        span.textContent = word;
        heroHeadline.appendChild(span);
        // Real spaces keep the sentence readable for screen readers and
        // copy/paste; the visual gap is the space itself, not a margin.
        if (index < words.length - 1) {
          heroHeadline.appendChild(document.createTextNode(' '));
        }
      });
      heroHeadline.setAttribute('aria-label', rawText);
    }
  }

  /* ==========================================================================
     3. 3D APPLE-STYLE INTERACTIVE SHOWCASE CONTROLLER
     ========================================================================== */
  const showcaseViewport = document.getElementById('showcaseViewport');

  // The phone never moves: only the UI inside the screen advances, so the
  // render reads like a product demo instead of a tilting toy.
  if (showcaseViewport) {
    let currentPhase = 1;
    const totalPhases = 4;
    const phaseDurations = [3000, 2400, 4200, 3600]; // Duration per phase in ms
    let phaseStartTime = Date.now();
    let animFrame = null;
    let showcaseVisible = true;

    function setPhase(phase) {
      currentPhase = phase;
      showcaseViewport.setAttribute('data-active', String(phase));
      phaseStartTime = Date.now();
    }

    function nextPhase() {
      setPhase(currentPhase >= totalPhases ? 1 : currentPhase + 1);
    }

    // Pause the UI loop while the stage is off-screen.
    if ('IntersectionObserver' in window) {
      const visibilityObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { showcaseVisible = entry.isIntersecting })
      }, { threshold: 0.05 })
      visibilityObserver.observe(showcaseViewport)
    }

    // Main Animation Loop
    function updateShowcaseLoop() {
      // Off-screen: keep the frame chain alive but do no work.
      if (!showcaseVisible) {
        animFrame = requestAnimationFrame(updateShowcaseLoop);
        return;
      }

      const currentDuration = phaseDurations[currentPhase - 1] || 3200;
      if (Date.now() - phaseStartTime >= currentDuration) {
        nextPhase();
      }

      animFrame = requestAnimationFrame(updateShowcaseLoop);
    }

    if (prefersReducedMotion) {
      // Show the explanatory state once, with no motion.
      setPhase(3);
    } else {
      setPhase(1);
      animFrame = requestAnimationFrame(updateShowcaseLoop);
    }
  }

  /* ==========================================================================
     4. REVEAL BEHAVIORS: DEFAULT VISIBLE EVERYWHERE
     ========================================================================== */
  const revealElements = [
    document.querySelector('.map-stage'),
    ...document.querySelectorAll('.story-block'),
    ...document.querySelectorAll('.exam-card'),
    ...document.querySelectorAll('.blog-card'),
    ...document.querySelectorAll('.table-row'),
    ...document.querySelectorAll('.js-reveal-item')
  ].filter(Boolean);

  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const viewportHeight = window.innerHeight;

    revealElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top >= viewportHeight) {
        el.classList.add('js-will-reveal');
      } else {
        el.classList.add('is-revealed');
        if (el.classList.contains('map-stage')) {
          el.classList.add('has-sway');
        }
      }
    });

    document.body.classList.add('js-observer-ready');

    const observer = new IntersectionObserver((entries, obs) => {
      const arriving = entries.filter((entry) => entry.isIntersecting);
      arriving.forEach((entry, index) => {
        const target = entry.target;
        // Elements that arrive in the same batch stagger in. The timing is
        // inline only for the reveal, then cleared so later hover motion is
        // immediate again.
        const delay = arriving.length > 1 ? Math.min(index, 6) * 90 : 0;
        target.style.transition =
          `opacity 800ms var(--ease-standard) ${delay}ms, transform 900ms var(--ease-standard) ${delay}ms`;
        void target.offsetWidth;
        target.classList.remove('js-will-reveal');
        target.classList.add('is-revealed');
        window.setTimeout(() => {
          target.style.transition = '';
        }, 1000 + delay);

        if (target.classList.contains('map-stage')) {
          setTimeout(() => {
            target.classList.add('has-sway');
          }, 1150 + delay);
        }

        obs.unobserve(target);
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.js-will-reveal').forEach(el => observer.observe(el));
  } else {
    revealElements.forEach(el => el.classList.add('is-revealed'));
  }
}

// Support both already-loaded DOM (modules / deferred scripts) and DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
