/* =========================================================
   RM13 — Portfólio | main.js
   GSAP + ScrollTrigger + Lenis (via CDN). Se as libs não
   carregarem, o site continua 100% visível e navegável.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- 0. Ambiente ---------- */
  const root = document.documentElement;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const animate = hasGSAP && !prefersReduced;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  /* ---------- 1. Smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (!prefersReduced && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(time => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  const scrollToTarget = target => {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { duration: 1.6 });
    else target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };

  /* ---------- 2. Split text (chars e linhas) ---------- */
  function splitText(el) {
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    const words = text.split(' ');
    words.forEach((w, i) => {
      const word = document.createElement('span');
      word.className = 'word';
      Array.from(w).forEach(c => {
        const ch = document.createElement('span');
        ch.className = 'char';
        ch.textContent = c;
        word.appendChild(ch);
      });
      vis.appendChild(word);
      if (i < words.length - 1) vis.appendChild(document.createTextNode(' '));
    });
    el.textContent = '';
    el.append(sr, vis);
    return $$('.char', vis);
  }

  // Quebra um parágrafo em linhas reais (após as fontes carregarem)
  function splitLines(el) {
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    el.textContent = '';
    const spans = text.split(' ').map((w, i, arr) => {
      const s = document.createElement('span');
      s.textContent = w;
      el.appendChild(s);
      if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
      return s;
    });
    const lines = [];
    let top = null;
    spans.forEach(s => {
      const t = s.offsetTop;
      if (top === null || Math.abs(t - top) > 4) { lines.push([]); top = t; }
      lines[lines.length - 1].push(s.textContent);
    });
    el.textContent = '';
    lines.forEach(words => {
      const line = document.createElement('span');
      line.className = 'line';
      const inner = document.createElement('span');
      inner.className = 'line__inner';
      inner.textContent = words.join(' ');
      line.appendChild(inner);
      el.appendChild(line);
    });
    return { text, inners: $$('.line__inner', el) };
  }

  const hero = $('.hero');
  const heroTitle = $('.hero__title', hero);
  const heroWords = $$('.hero__word', heroTitle);
  const heroChars = heroWords.flatMap(splitText);
  const heroMid = (heroChars.length - 1) / 2;
  heroChars.forEach((char, index) => {
    const glyph = document.createElement('span');
    glyph.className = 'hero__glyph';
    glyph.style.setProperty('--hero-letter-offset', index - heroMid);
    char.before(glyph);
    glyph.append(char);
  });
  const splitTargets = $$('[data-split]').map(el => ({ el, chars: splitText(el) }));

  /* ---------- 3. Loader + intro do hero ---------- */
  const loader = $('.loader');

  function heroIntro() {
    if (hero.classList.contains('is-intro-visible')) return;
    hero.classList.add('is-intro-visible');
    if (!animate) return;
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from(heroChars, { yPercent: 70, opacity: 0, duration: 1.3, stagger: 0.035 }, 0)
      .from('.hero__photo', { y: 120, opacity: 0, duration: 1.6 }, 0.1)
      .from('.hero__num', { y: 200, opacity: 0, duration: 1.6 }, 0.2)
      .from(['.hero__top', '.hero__bottom'], { y: 24, opacity: 0, duration: 1, stagger: 0.1 }, 0.5);
  }

  const loaderStyle = loader && getComputedStyle(loader);
  if (!prefersReduced && loaderStyle?.animationName === 'loaderOut' && loaderStyle.display !== 'none' && loaderStyle.visibility !== 'hidden') {
    root.classList.add('is-loading');
    if (lenis) lenis.stop();

    const isLoaderExit = event => event.target === loader && event.animationName === 'loaderOut';
    const finishLoading = () => {
      if (!root.classList.contains('is-loading')) return;
      clearTimeout(loaderTimeout);
      window.removeEventListener('pageshow', finishRestoredIntro);
      root.classList.remove('is-loading');
      loader.remove();
      if (lenis) lenis.start();
      if (hasGSAP) ScrollTrigger.refresh();
    };
    const finishRestoredIntro = event => { if (event.persisted) finishLoading(); };
    const loaderTimeout = setTimeout(finishLoading, 3000);

    window.addEventListener('pageshow', finishRestoredIntro);
    loader.addEventListener('animationstart', event => { if (isLoaderExit(event)) heroIntro(); });
    ['animationend', 'animationcancel'].forEach(type => {
      loader.addEventListener(type, event => { if (isLoaderExit(event)) finishLoading(); });
    });
  } else {
    loader?.remove();
  }

  /* ---------- 4. Hero: letras se aproximam no scroll ---------- */
  if (animate) {
    const fitTitle = () => {
      const title = heroTitle.getBoundingClientRect();
      const first = heroWords[0].getBoundingClientRect();
      const last = heroWords[heroWords.length - 1].getBoundingClientRect();
      const room = Math.min(first.left - title.left, title.right - last.right) - 12;
      const spread = Math.max(0, Math.min(title.width * 0.03, 52, room / heroMid));
      hero.style.setProperty('--hero-letter-spread', `${spread}px`);
    };
    fitTitle();
    if ('ResizeObserver' in window) {
      const titleObserver = new ResizeObserver(fitTitle);
      titleObserver.observe(heroTitle);
      heroWords.forEach(word => titleObserver.observe(word));
    } else {
      window.addEventListener('resize', fitTitle);
      document.fonts?.ready.then(fitTitle);
    }

    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 }
    })
      .fromTo(heroTitle, { '--hero-spread-progress': 1 }, { '--hero-spread-progress': 0 }, 0)
      .to(hero, { '--hero-halo-opacity': 0.32 }, 0);
    gsap.to('.hero__photo', { yPercent: 10, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__num', { yPercent: -35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- 5. Stack: entrada das logos ---------- */
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const revealLogos = new IntersectionObserver((entries, observer) => {
      entries.filter(entry => entry.isIntersecting).forEach(({ target }, index) => {
        target.style.setProperty('--logo-delay', `${Math.min(index * 40, 280)}ms`);
        target.classList.add('is-revealed');
        observer.unobserve(target);
      });
    }, { threshold: 0.25 });
    $$('.stack__mark').forEach(logo => revealLogos.observe(logo));
  }

  /* ---------- 6. Reveals (títulos e blocos) ---------- */
  if (animate) {
    splitTargets.forEach(({ el, chars }) => {
      gsap.from(chars, {
        yPercent: 115, duration: 1.05, ease: 'expo.out',
        stagger: 0.022,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    $$('[data-reveal]').forEach(el => {
      gsap.from(el, {
        y: 50, opacity: 0, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });
  }

  /* ---------- 7. Transições das seções ---------- */
  if (animate) {
    gsap.from('.bio', {
      '--bio-accent-progress': 0, '--bio-art-opacity': 0.35,
      duration: 0.85, ease: 'power2.out',
      scrollTrigger: { trigger: '.bio', start: 'top 88%', once: true }
    });

    $$('.project__media').forEach((media, index) => {
      gsap.fromTo(media, {
        clipPath: index % 2 === 0 ? 'inset(0% 74% 0% 0%)' : 'inset(0% 0% 0% 74%)'
      }, {
        clipPath: 'inset(0% 0% 0% 0%)', clearProps: 'clipPath',
        duration: 0.8, delay: (index % 2) * 0.1, ease: 'power3.out',
        scrollTrigger: { trigger: media, start: 'top 90%', once: true }
      });
    });

    gsap.fromTo('.numero__wrap', { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.numero', start: 'top bottom', end: 'bottom top', scrub: 0.65 } });
    gsap.fromTo('.numero__13--fill', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(58% 0 0 0)', ease: 'none', scrollTrigger: { trigger: '.numero', start: 'top 70%', end: 'center center', scrub: 0.65 } });
    gsap.from('.numero__cite', {
      y: 10, opacity: 0.4, duration: 0.65, ease: 'power2.out',
      scrollTrigger: { trigger: '.numero__cite', start: 'top 90%', once: true }
    });

    const contactLinks = $('.contact__links');
    gsap.timeline({
      defaults: { ease: 'power2.out' },
      scrollTrigger: { trigger: contactLinks, start: 'top 92%', once: true }
    })
      .from(contactLinks, { '--contact-rule-progress': 0, duration: 0.7 })
      .from($$('.contact__link', contactLinks), {
        y: 12, opacity: 0.6, stagger: 0.085, duration: 0.55, clearProps: 'transform,opacity'
      }, 0.12);
    gsap.fromTo('.contact__watermark', { xPercent: -42 }, { xPercent: -58, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom bottom', scrub: 0.7 } });
  }

  // Bio: reveal linha a linha (depois das fontes, para quebrar certo)
  const runLineReveals = () => {
    $$('[data-lines]').forEach(el => {
      if (!animate) return;
      const { text, inners } = splitLines(el);
      gsap.from(inners, {
        yPercent: 110, duration: 0.8, ease: 'power3.out', stagger: 0.075,
        scrollTrigger: { trigger: el, start: 'top 87%', once: true },
        onComplete: () => { el.textContent = text; } // volta a texto puro (responsivo)
      });
    });
    if (hasGSAP) ScrollTrigger.refresh();
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(runLineReveals);
  window.addEventListener('load', () => { if (hasGSAP) ScrollTrigger.refresh(); });

  /* ---------- 8. Marquee com direção ligada ao scroll ---------- */
  const marquees = $$('.marquee').map(m => ({
    el: m, track: $('.marquee__track', m), group: $('.marquee__group', m),
    dir: m.dataset.direction === 'right' ? -1 : 1, x: 0, w: 0, visible: true
  }));
  const measure = () => marquees.forEach(m => {
    m.w = m.group.offsetWidth;
    if (!m.w) return;
    const groupCount = Math.ceil(m.el.clientWidth / m.w) + 1;
    while (m.track.childElementCount < groupCount) m.track.append(m.group.cloneNode(true));
    while (m.track.childElementCount > groupCount) m.track.lastElementChild.remove();
    m.x %= m.w;
  });
  measure();
  window.addEventListener('resize', measure);
  if (document.fonts) document.fonts.ready.then(measure);

  let scrollDir = 1;
  let velocity = 0;
  if (lenis) {
    lenis.on('scroll', l => { if (l.direction) scrollDir = l.direction; velocity = l.velocity; });
  } else {
    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y !== lastY) scrollDir = y > lastY ? 1 : -1;
      velocity = y - lastY;
      lastY = y;
    }, { passive: true });
  }

  if (!prefersReduced && marquees.length) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => entries.forEach(en => {
        const m = marquees.find(q => q.el === en.target);
        if (m) m.visible = en.isIntersecting;
      }));
      marquees.forEach(m => io.observe(m.el));
    }
    const tick = () => {
      const boost = Math.min(Math.abs(velocity) * 0.12, 6);
      velocity *= 0.92;
      marquees.forEach(m => {
        if (!m.visible || !m.w) return;
        m.x -= (0.7 + boost) * m.dir * scrollDir;
        if (m.x <= -m.w) m.x += m.w;
        if (m.x > 0) m.x -= m.w;
        m.track.style.transform = `translate3d(${m.x}px,0,0)`;
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- 9. Navegação e menu mobile ---------- */
  const menuBtn = $('.menu-btn');
  const nav = $('#site-nav');
  const menuLabel = $('.menu-btn__label');
  const previews = $$('.nav__preview img');
  const capsuleLinks = $$('.header__link');
  const menuLinks = $$('.nav__link');
  const navigationLinks = [...capsuleLinks, ...menuLinks];
  const navigationSections = capsuleLinks.map(link => $(link.hash)).filter(Boolean).reverse();
  let currentLocation;

  function updateCurrentLocation() {
    const marker = window.innerHeight * 0.3;
    const section = navigationSections.find(target => target.getBoundingClientRect().top <= marker) || hero;
    const hash = '#' + section.id;
    if (hash === currentLocation) return;
    currentLocation = hash;
    root.classList.toggle('contact-active', hash === '#contato');
    navigationLinks.forEach(link => {
      if (link.hash === hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', updateCurrentLocation, { passive: true });
  window.addEventListener('resize', updateCurrentLocation);
  window.addEventListener('load', updateCurrentLocation);
  updateCurrentLocation();

  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuLabel.textContent = open ? 'Fechar' : 'Menu';
    nav.setAttribute('aria-hidden', String(!open));
    nav.inert = !open;
    $$('[data-inert-on-menu]').forEach(el => { el.inert = open; });
    if (open) {
      if (lenis) lenis.stop();
      setTimeout(() => {
        if (root.classList.contains('menu-open')) $('.nav__link', nav)?.focus();
      }, prefersReduced ? 0 : 450);
    } else if (lenis) {
      lenis.start();
    }
  }
  if (menuBtn && nav) {
    const mobileMenu = window.matchMedia('(max-width: 640px)');
    menuBtn.addEventListener('click', () => {
      if (mobileMenu.matches) setMenu(!root.classList.contains('menu-open'));
    });
    mobileMenu.addEventListener('change', ({ matches }) => {
      if (matches || !root.classList.contains('menu-open')) return;
      setMenu(false);
      $('.header__link[aria-current="location"]')?.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
    });
    menuLinks.forEach(link => {
      const show = () => previews.forEach((img, i) => img.classList.toggle('is-active', i === Number(link.dataset.preview)));
      link.addEventListener('mouseenter', show);
      link.addEventListener('focus', show);
    });
  }

  // Âncoras internas (com smooth scroll)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id === '#') return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (root.classList.contains('menu-open')) setMenu(false);
    scrollToTarget(target);
  });
  $$('[data-scroll-top]').forEach(b => b.addEventListener('click', () => scrollToTarget($('#top'))));

  /* ---------- 10. Overlay de projetos ---------- */
  const PROJECTS = [
    {
      "kicker": "Aplicativo móvel",
      "title": "RaioXApp",
      "desc": "Aplicativo para equipes de campo que centraliza indicadores de desempenho e dados de execução das lojas. Reúne consultas, assistência por IA e atalhos para ferramentas de trabalho.",
      "stack": [
        "React Native",
        "Expo",
        "Gemini"
      ],
      "img": "assets/raiox-app-tela-de-acesso.jpg",
      "alt": "Tela inicial de acesso do RaioXApp, com a marca Raio-X Score 5",
      "links": [
        {
          "label": "Abrir página do app",
          "href": "https://raio-x-app.vercel.app/"
        }
      ]
    },
    {
      "kicker": "Ferramenta de precificação",
      "title": "Calculadora 3D",
      "desc": "Uma calculadora 3D para estimar o valor de serviços de design freelancer. Os botões e seletores configuram o tipo de serviço e o perfil do trabalho. A configuração pode ser compartilhada por URL.",
      "stack": [
        "React",
        "TypeScript",
        "Three.js",
        "Vite"
      ],
      "img": "assets/projeto-calculadora-3d.jpg",
      "alt": "Interface com os controles da Calculadora 3D",
      "links": [
        {
          "label": "Abrir demonstração",
          "href": "https://robsonmarcolino.github.io/Calculadora3D/"
        },
        {
          "label": "Ver no GitHub",
          "href": "https://github.com/RobsonMarcolino/Calculadora3D"
        }
      ]
    },
    {
      "kicker": "E-commerce demonstrativo",
      "title": "Marvel Comics Store",
      "desc": "Loja virtual de quadrinhos com filtros por personagem, favoritos e visualização rápida dos produtos. O carrinho é salvo no navegador, e a interface usa animações para apresentar o catálogo.",
      "stack": [
        "React",
        "TypeScript",
        "Tailwind CSS",
        "Framer Motion",
        "Vite"
      ],
      "img": "assets/projeto-marvel-store.jpg",
      "alt": "Catálogo de quadrinhos da Marvel Comics Store com filtros por personagem",
      "links": [
        {
          "label": "Abrir demonstração",
          "href": "https://robsonmarcolino.github.io/marvel-store/"
        },
        {
          "label": "Ver no GitHub",
          "href": "https://github.com/RobsonMarcolino/marvel-store"
        }
      ]
    },
    {
      "kicker": "E-commerce demonstrativo",
      "title": "Nexus Store",
      "desc": "Loja virtual voltada ao público gamer, com vitrine de produtos, navegação por categorias e layout responsivo.",
      "stack": [
        "React",
        "TypeScript",
        "Vite",
        "Tailwind CSS"
      ],
      "img": "assets/projeto-nexus.jpg",
      "alt": "Página inicial da loja virtual Nexus Store",
      "links": [
        {
          "label": "Abrir demonstração",
          "href": "https://nexus-store-zeta.vercel.app/"
        },
        {
          "label": "Ver no GitHub",
          "href": "https://github.com/RobsonMarcolino/Nexus-store"
        }
      ]
    }
  ];

  const dialog = $('#project-dialog');
  let lastTrigger = null;
  let closeTimer = null;

  function openProject(i, trigger) {
    const p = PROJECTS[i];
    if (!p || !dialog || dialog.open) return;
    lastTrigger = trigger;
    const img = $('.pdialog__media img', dialog);
    img.src = p.img;
    img.alt = p.alt;
    $('.pdialog__kicker', dialog).textContent = p.kicker;
    $('.pdialog__title', dialog).textContent = p.title;
    $('.pdialog__desc', dialog).textContent = p.desc;
    const list = $('.pdialog__stack', dialog);
    list.replaceChildren(...p.stack.map(s => { const li = document.createElement('li'); li.textContent = s; return li; }));
    const links = $('.pdialog__links', dialog);
    links.replaceChildren(...p.links.map(l => {
      const a = document.createElement('a');
      a.className = 'btn';
      a.href = l.href;
      a.textContent = l.label + ' ↗';
      a.target = '_blank';
      a.rel = 'noopener';
      return a;
    }));
    dialog.showModal();
    $('.pdialog__body', dialog).scrollTop = 0;
    if (lenis) lenis.stop();
    // Calcula a máscara inicial assim que o diálogo entra na tela.
    dialog.getBoundingClientRect();
    dialog.classList.add('is-open');
  }

  function closeProject() {
    if (!dialog || !dialog.open || closeTimer !== null) return;
    dialog.classList.remove('is-open');
    const done = () => {
      closeTimer = null;
      dialog.close();
      if (lenis) lenis.start();
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
    };
    if (prefersReduced) done(); else closeTimer = setTimeout(done, 800);
  }

  $$('[data-project]').forEach(btn => btn.addEventListener('click', () => openProject(Number(btn.dataset.project), btn)));
  if (dialog) {
    $('.pdialog__close', dialog).addEventListener('click', closeProject);
    dialog.addEventListener('cancel', e => { e.preventDefault(); closeProject(); });
  }

  $('[data-year]').textContent = new Date().getFullYear();

  /* ---------- 11. Cursor, botões magnéticos e tilt 3D ---------- */
  if (finePointer) {
    const cursor = $('.cursor');
    const label = $('.cursor__label', cursor);
    root.classList.add('has-cursor');
    let mx = -100, my = -100, cx = -100, cy = -100;
    const k = prefersReduced ? 1 : 0.2;
    window.addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      cursor.classList.add('is-visible');
    }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
    const loop = () => {
      cx += (mx - cx) * k;
      cy += (my - cy) * k;
      cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    document.addEventListener('pointerover', e => {
      const withLabel = e.target.closest('[data-cursor]');
      if (withLabel) {
        label.textContent = withLabel.dataset.cursor;
        cursor.classList.add('is-active');
        cursor.classList.remove('is-link');
      } else if (e.target.closest('a, button')) {
        cursor.classList.add('is-link');
        cursor.classList.remove('is-active');
      } else {
        cursor.classList.remove('is-active', 'is-link');
      }
    });

    if (!prefersReduced) {
      $$('[data-magnetic]').forEach(el => {
        const s = parseFloat(el.dataset.magnetic) || 0.3;
        el.addEventListener('pointermove', e => {
          const r = el.getBoundingClientRect();
          el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * s}px, ${(e.clientY - r.top - r.height / 2) * s}px)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      });
    }
  }
})();
