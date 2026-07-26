/* MUY SECO. Scroll choreography, stamps, shelf switcher, lead capture. */
(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ---------------------------------------------------------
     Sticky nav: paper background once we leave the hero.
  --------------------------------------------------------- */
  var nav = document.getElementById('nav');
  function onNavScroll() {
    if (window.scrollY > 40) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  }
  window.addEventListener('scroll', onNavScroll, { passive: true });
  onNavScroll();

  /* ---------------------------------------------------------
     Video handling: below-fold videos only play in viewport,
     missing files fall back to their poster image gracefully.
  --------------------------------------------------------- */
  var videos = document.querySelectorAll('.brand-video');
  videos.forEach(function (video) {
    var frame = video.closest('.frame');
    function fail() {
      if (frame) frame.classList.add('video-failed');
    }
    video.addEventListener('error', fail);
    var source = video.querySelector('source');
    if (source) source.addEventListener('error', fail);

    if (reducedMotion) {
      video.removeAttribute('autoplay');
      try { video.pause(); } catch (e) { /* no-op */ }
      return;
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var p = video.play();
            if (p && p.catch) p.catch(function () { /* poster stays, fine */ });
          } else {
            video.pause();
          }
        });
      }, { threshold: 0.2 });
      io.observe(video);
    }
  });

  /* ---------------------------------------------------------
     Variant switcher: three shelf labels, page accents swap,
     sachet art swaps, motto seal re-stamps.
  --------------------------------------------------------- */
  var VARIANTS = {
    jose: {
      name: 'No Way José. Max Chill.',
      flavor: 'Menthyl-Lactate Arctic Blast',
      blurb: 'The hero of the lineup. An arctic blast that hits like walking into the beer cooler at the gas station. Dare the new guy. Watch his face. Then watch him buy his own box.',
      motto: 'Adiós, Swamp.',
      gloss: '',
      img: 'assets/variant-jose.webp',
      alt: 'No Way José foil sachet with an ornate ice blue and chili red vintage label, desert mesa behind',
      a: '#7FD3E8',
      b: '#D93A2B'
    },
    timber: {
      name: 'Timber! Pine & Cedar.',
      flavor: 'Smells Like a Fresh Cut',
      blurb: 'Pine and cedar, straight up. Smells like a fresh cut and the good aisle of the hardware store, not a perfume counter. For men whose cologne is a circular saw.',
      motto: 'Fresh Cut.',
      gloss: '',
      img: 'assets/variant-timber.webp',
      alt: 'Timber! foil sachet with a forest green and kraft brown vintage label, pine branch artwork',
      a: '#2E6B45',
      b: '#8A6118'
    },
    unleaded: {
      name: 'Unleaded. Fragrance Free.',
      flavor: 'Zero Scent, Zero Burn',
      blurb: 'No scent, no menthol, no burn, no opinions. Nobody knows your business. Pull up, fill up, drive on. The quiet professional of the family.',
      motto: 'Sin Perfume. Sin Drama.',
      gloss: 'no perfume, no drama',
      img: 'assets/variant-unleaded.webp',
      alt: 'Unleaded foil sachet with a charcoal black and white vintage label, gas-pump badge styling',
      a: '#3B3B3B',
      b: '#3B3B3B'
    }
  };

  var shelfButtons = Array.prototype.slice.call(document.querySelectorAll('.shelf-label'));
  var variantImg = document.getElementById('variant-img');
  var variantName = document.getElementById('variant-name');
  var variantFlavor = document.getElementById('variant-flavor');
  var variantBlurb = document.getElementById('variant-blurb');
  var mottoStamp = document.getElementById('motto-stamp');
  var mottoGloss = document.getElementById('motto-gloss');

  function setVariant(key, animate) {
    var v = VARIANTS[key];
    if (!v) return;

    document.documentElement.style.setProperty('--v-a', v.a);
    document.documentElement.style.setProperty('--v-b', v.b);

    shelfButtons.forEach(function (btn) {
      var active = btn.dataset.variant === key;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
    });

    variantName.textContent = v.name;
    variantFlavor.textContent = v.flavor;
    variantBlurb.textContent = v.blurb;

    /* re-stamp the motto seal */
    mottoStamp.childNodes[0].textContent = v.motto;
    mottoGloss.textContent = v.gloss || ' ';

    function swapImage() {
      variantImg.src = v.img;
      variantImg.alt = v.alt;
    }

    if (animate && hasGsap && !reducedMotion) {
      gsap.to(variantImg, {
        opacity: 0,
        duration: 0.18,
        onComplete: function () {
          swapImage();
          gsap.to(variantImg, { opacity: 1, duration: 0.3 });
        }
      });
      gsap.fromTo(mottoStamp,
        { scale: 1.6, opacity: 0, rotation: -14 },
        { scale: 1, opacity: 1, rotation: -4, duration: 0.32, ease: 'power4.in', clearProps: 'scale,opacity' }
      );
    } else {
      swapImage();
    }
  }

  shelfButtons.forEach(function (btn, i) {
    btn.addEventListener('click', function () {
      setVariant(btn.dataset.variant, true);
    });
    btn.addEventListener('keydown', function (e) {
      var dir = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') dir = 1;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') dir = -1;
      if (!dir) return;
      e.preventDefault();
      var next = (i + dir + shelfButtons.length) % shelfButtons.length;
      shelfButtons[next].focus();
      setVariant(shelfButtons[next].dataset.variant, true);
    });
  });

  /* ---------------------------------------------------------
     Lead capture: JS only, no backend. Success reveals the
     almanac link and confirms first crate access.
  --------------------------------------------------------- */
  var form = document.getElementById('lead-form');
  var success = document.getElementById('lead-success');
  var note = document.getElementById('lead-note');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = document.getElementById('email');
      if (!email.checkValidity() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        email.setAttribute('aria-invalid', 'true');
        email.focus();
        email.reportValidity();
        return;
      }
      email.removeAttribute('aria-invalid');
      form.hidden = true;
      note.hidden = true;
      success.hidden = false;
      var copy = document.getElementById('success-copy');
      if (copy) copy.focus();
      if (hasGsap && !reducedMotion) {
        var stamp = success.querySelector('.recibido');
        gsap.fromTo(stamp,
          { scale: 1.8, opacity: 0, rotation: -16 },
          { scale: 1, opacity: 1, rotation: -5, duration: 0.35, ease: 'power4.in' }
        );
        /* belt and suspenders: whatever happens to the tween,
           the stamp must end up visible */
        setTimeout(function () {
          gsap.set(stamp, { clearProps: 'all', overwrite: 'auto' });
        }, 900);
      }
    });
  }

  /* ---------------------------------------------------------
     Everything below is motion. Bail out politely without
     GSAP or when the visitor asked for less movement.
  --------------------------------------------------------- */
  if (!hasGsap || reducedMotion) return;

  /* ------------------ THE SUN JOURNEY ------------------
     Harsh noon at the top, evening calm at the close.
     The page background cools stop by stop while a small
     sun travels down the right margin and sinks. */
  /* One deterministic color ramp instead of stacked tweens, so any
     scroll position (including anchor jumps) lands on the right hue. */
  var RAMP = [
    ['#top', '#F6E5BF'],
    ['#swamp', '#F1DDB2'],
    ['#plan', '#F2E5C4'],
    ['#variants', '#EFE3C4'],
    ['#science', '#E8DFC4'],
    ['#kit', '#D8D7BF'],
    ['#crew', '#C0CEC1'],
    ['#almanac', '#A7C1BA'],
    ['#honesty', '#7EA79E'],
    ['#close', '#3A5556']
  ];
  var rampPos = [];
  var rampCol = RAMP.map(function (s) { return s[1]; });

  function refreshRamp() {
    rampPos = RAMP.map(function (s) {
      var el = document.querySelector(s[0]);
      if (!el) return 0;
      return Math.max(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.55);
    });
  }

  function paintSky(y) {
    if (!rampPos.length) return;
    var i = 0;
    while (i < rampPos.length - 1 && y > rampPos[i + 1]) i++;
    var next = Math.min(i + 1, rampCol.length - 1);
    var span = Math.max(1, rampPos[next] - rampPos[i]);
    var t = Math.min(1, Math.max(0, (y - rampPos[i]) / span));
    document.body.style.backgroundColor = gsap.utils.interpolate(rampCol[i], rampCol[next], t);
  }

  refreshRamp();
  paintSky(window.scrollY);
  ScrollTrigger.addEventListener('refresh', function () {
    refreshRamp();
    paintSky(window.scrollY);
  });
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: function (self) { paintSky(self.scroll()); }
  });
  /* direct listener too, so the sky never lags the scrollbar */
  window.addEventListener('scroll', function () { paintSky(window.scrollY); }, { passive: true });

  var sunOrb = document.querySelector('.sun-orb');
  var sunCore = document.querySelector('.sun-core');
  var sunHalo = document.querySelector('.sun-halo');
  var sunRays = document.querySelector('.sun-rays');

  var sunTl = gsap.timeline({
    scrollTrigger: {
      trigger: document.body,
      start: 'top top',
      end: 'max',
      scrub: 0.6
    }
  });
  sunTl.fromTo(sunOrb, { y: '9vh' }, { y: '82vh', ease: 'none' }, 0)
    .fromTo(sunCore, { attr: { r: 15 }, fill: '#FFD75E' }, { fill: '#F0973B', ease: 'none' }, 0)
    .to(sunCore, { fill: '#C8502A', attr: { r: 17 }, ease: 'none' }, 0.6)
    .fromTo(sunHalo, { fill: '#FFD75E', opacity: 0.22 }, { fill: '#E8742C', opacity: 0.3, ease: 'none' }, 0.3)
    .fromTo(sunRays, { stroke: '#E8A13C', opacity: 1 }, { stroke: '#B14A2C', opacity: 0.5, ease: 'none' }, 0.4);

  /* ------------------ hero choreography ------------------ */
  gsap.to('.sunburst-rays', {
    rotation: 360,
    transformOrigin: '0 0',
    duration: 150,
    ease: 'none',
    repeat: -1
  });

  /* heat shimmer on the eyebrow, wobbles then settles */
  var eyebrow = document.getElementById('eyebrow');
  if (eyebrow) {
    var shimmer = gsap.timeline({ delay: 0.4 });
    shimmer.fromTo(eyebrow, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' })
      .to(eyebrow, { skewX: 7, x: 2, duration: 0.09, ease: 'sine.inOut' })
      .to(eyebrow, { skewX: -6, x: -2, duration: 0.09, ease: 'sine.inOut' })
      .to(eyebrow, { skewX: 5, x: 1.5, duration: 0.1, ease: 'sine.inOut' })
      .to(eyebrow, { skewX: -3.5, x: -1, duration: 0.11, ease: 'sine.inOut' })
      .to(eyebrow, { skewX: 2, x: 0.5, duration: 0.12, ease: 'sine.inOut' })
      .to(eyebrow, { skewX: -1, x: 0, duration: 0.14, ease: 'sine.inOut' })
      .to(eyebrow, { skewX: 0, duration: 0.2, ease: 'sine.out' });
  }

  gsap.from('.arch-title text', {
    opacity: 0,
    y: 26,
    duration: 0.9,
    delay: 0.15,
    ease: 'power3.out'
  });
  gsap.from('.hero-frame', {
    opacity: 0,
    y: 40,
    rotation: -2.5,
    duration: 0.9,
    delay: 0.35,
    ease: 'power3.out'
  });
  gsap.from('.hero-sub, .hero .btn-primary, .hero .btn-note, .hero-plan-line, .hero-tagline', {
    opacity: 0,
    y: 18,
    duration: 0.7,
    delay: 0.55,
    stagger: 0.08,
    ease: 'power2.out'
  });

  /* Failsafe on a wall clock: if the tab loaded in the background and
     the ticker stalled mid-entrance, force the hero to its final state. */
  setTimeout(function () {
    gsap.set('#eyebrow, .arch-title text, .hero-frame, .hero-sub, .hero .btn-primary, .hero .btn-note, .hero-plan-line, .hero-tagline', {
      clearProps: 'opacity,transform',
      overwrite: 'auto'
    });
  }, 2800);

  /* ------------------ ink-stamp entrances ------------------ */
  document.querySelectorAll('[data-stamp]').forEach(function (stamp) {
    var computed = window.getComputedStyle(stamp).transform;
    gsap.set(stamp, { opacity: 0 });
    ScrollTrigger.create({
      trigger: stamp,
      start: 'top 85%',
      once: true,
      onEnter: function () {
        gsap.fromTo(stamp,
          { opacity: 0, scale: 1.7, rotation: '-=10' },
          {
            opacity: 1,
            scale: 1,
            rotation: '+=10',
            duration: 0.3,
            ease: 'power4.in',
            onComplete: function () {
              /* the paper takes the hit */
              var parent = stamp.parentElement;
              if (parent) {
                gsap.fromTo(parent, { x: 0 }, { x: 2.5, duration: 0.05, repeat: 3, yoyo: true, clearProps: 'x' });
              }
            }
          }
        );
        setTimeout(function () {
          gsap.set(stamp, { clearProps: 'opacity,transform', overwrite: 'auto' });
        }, 1200);
      }
    });
    void computed;
  });

  /* ------------------ section reveals ------------------ */
  document.querySelectorAll('[data-reveal]').forEach(function (el, i) {
    gsap.set(el, { opacity: 0, y: 34 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: function () {
        gsap.fromTo(el, { opacity: 0, y: 34 }, {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay: (i % 3) * 0.12,
          ease: 'power3.out'
        });
        setTimeout(function () {
          gsap.set(el, { clearProps: 'opacity,transform', overwrite: 'auto' });
        }, 1600);
      }
    });
  });

  /* Global failsafe: nothing that starts hidden may stay hidden.
     If the ticker is stalled (background tab, headless render), restore
     every stamp and reveal to its stylesheet state. Elements entering
     the viewport later still play their animation on a live ticker. */
  var tickCount = 0;
  gsap.ticker.add(function () { tickCount++; });
  setTimeout(function () {
    if (tickCount < 30) {
      gsap.set('[data-stamp], [data-reveal]', { clearProps: 'opacity,transform', overwrite: 'auto' });
    }
  }, 4000);

  /* long soft shadows as the day cools: frames stretch their shadows */
  gsap.to('.frame', {
    boxShadow: '0 26px 60px rgba(31, 50, 51, 0.35)',
    ease: 'none',
    scrollTrigger: {
      trigger: '#science',
      start: 'top bottom',
      end: 'bottom top',
      scrub: 0.8
    }
  });
})();
