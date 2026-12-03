/* ─────────────────────────────────────────────
   Andrea Rossi — Portfolio v2
   Plexus canvas + IDE typewriter + mini terminal
───────────────────────────────────────────── */

/* ─── Plexus canvas (kept from original, refined) ─── */
(function () {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const AREA_PER_POINT = 9000; // px² CSS: stessa densità su ogni schermo
  const MIN_POINTS = 25;
  const MAX_POINTS = 180;
  const SPEED = 0.28;
  const FRAME_MS = 1000 / 60; // SPEED è riferita a 60 fps
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let pts = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let maxDist = 150;
  let frameId = 0;
  let lastTime = null;

  function newPoint() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * SPEED,
      vy: (Math.random() - 0.5) * SPEED,
      r: Math.random() * 1.3 + 0.6,
    };
  }

  function resize() {
    const oldWidth = width;
    const oldHeight = height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    // disegna alla risoluzione reale dello schermo (limitata a 2x per le prestazioni)
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maxDist = width <= 700 ? 110 : 150;

    // riadatta i punti esistenti invece di rigenerarli
    if (oldWidth && oldHeight) {
      for (const p of pts) {
        p.x *= width / oldWidth;
        p.y *= height / oldHeight;
      }
    }

    // il numero cambia solo con la larghezza: la barra del browser mobile modifica solo l'altezza
    if (width !== oldWidth) {
      const wanted = Math.round((width * height) / AREA_PER_POINT);
      const count = Math.min(MAX_POINTS, Math.max(MIN_POINTS, wanted));
      while (pts.length < count) pts.push(newPoint());
      pts.length = count;
    }

    draw();
  }

  function move(step) {
    for (const p of pts) {
      p.x += p.vx * step;
      p.y += p.vy * step;
      if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx); }
      if (p.x > width) { p.x = width; p.vx = -Math.abs(p.vx); }
      if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy); }
      if (p.y > height) { p.y = height; p.vy = -Math.abs(p.vy); }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 0.6;
    for (let i = 0; i < pts.length - 1; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const d = Math.hypot(dx, dy);
        if (d > maxDist) continue;
        const alpha = (1 - d / maxDist) * 0.42;
        ctx.strokeStyle = `rgba(230, 57, 70, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      }
    }
    ctx.shadowBlur = 6 * dpr; // l'ombra non segue la trasformazione del canvas
    ctx.shadowColor = "#e63946";
    ctx.fillStyle = "#ff5a6a";
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  function tick(now) {
    // movimento in base al tempo trascorso, uguale a 60 e a 120 Hz
    const step = lastTime === null ? 0 : Math.min((now - lastTime) / FRAME_MS, 3);
    lastTime = now;
    move(step);
    draw();
    frameId = requestAnimationFrame(tick);
  }

  // con "riduci movimento" attivo lo sfondo resta fermo
  function applyMotionPreference() {
    cancelAnimationFrame(frameId);
    lastTime = null;
    if (reducedMotion.matches) draw();
    else frameId = requestAnimationFrame(tick);
  }

  resize();
  applyMotionPreference();

  window.addEventListener("resize", resize);
  reducedMotion.addEventListener("change", applyMotionPreference);
})();

/* ─── Scroll reveal ─── */
(function () {
  const obs = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add("in-view");
      }),
    { threshold: 0.1 }
  );
  document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
})();

/* ─── Active nav link on scroll ─── */
(function () {
  const tabs = document.querySelectorAll(".nav a[href^='#']");
  const sections = document.querySelectorAll("section[id]");
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        tabs.forEach((t) => {
          t.classList.toggle(
            "active",
            t.getAttribute("href") === "#" + entry.target.id
          );
        });
      });
    },
    { threshold: 0.45, rootMargin: "-64px 0px 0px 0px" }
  );
  sections.forEach((s) => obs.observe(s));
})();

/* ─── Copy email button ─── */
(function () {
  const btn = document.getElementById("copy-email");
  if (!btn) return;
  const icon = btn.querySelector("svg");
  const label = btn.querySelector("[data-i18n]");
  const copyIcon = icon.innerHTML;
  let resetTimer;

  // cambia la chiave i18n dell'etichetta, così il cambio lingua vale in entrambi gli stati
  function setCopied(copied) {
    icon.innerHTML = copied ? '<path d="M20 6L9 17l-5-5"/>' : copyIcon;
    label.dataset.i18n = copied ? "copy-email-done" : "copy-email-btn";
    label.textContent = window.__t(label.dataset.i18n);
    btn.style.color = copied ? "#3ddc84" : "";
    btn.style.borderColor = copied ? "rgba(61,220,132,0.35)" : "";
  }

  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.email);
      clearTimeout(resetTimer);
      setCopied(true);
      resetTimer = setTimeout(() => setCopied(false), 1800);
    } catch (e) {}
  });
})();

/* ─── Manifesto: rotating word, counters ─── */
(function () {
  const rotator = document.getElementById("m-rotator");
  if (rotator) {
    const words = rotator.querySelectorAll(".m-word");
    let idx = 0;
    setInterval(() => {
      const current = words[idx];
      idx = (idx + 1) % words.length;
      const next = words[idx];
      current.classList.remove("active");
      current.classList.add("leaving");
      next.classList.remove("leaving");
      next.classList.add("active");
      // clear "leaving" after transition so it can re-enter from bottom next cycle
      setTimeout(() => current.classList.remove("leaving"), 800);
    }, 2400);
  }

  // Counters tick up
  function tick(el, to, dur, prefix) {
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = prefix + Math.round(to * eased);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  document.querySelectorAll(".m-counter .num[data-to]").forEach((el, i) => {
    const to = parseInt(el.dataset.to, 10);
    const prefix = el.dataset.prefix || '';
    setTimeout(() => tick(el, to, 1400 + i * 200, prefix), 900 + i * 180);
  });
})();

/* ─── Language toggle ─── */
(function () {
  const T = {
    'hero-subline': {
      it: '<span class="red">//</span> Digital developer. Costruisco interfacce <strong>pulite</strong>, sistemi <strong>solidi</strong> e prodotti web che hanno un\'<strong>identità</strong>, con particolare attenzione anche alla <strong>sicurezza</strong>.',
      en: '<span class="red">//</span> Digital developer. I build <strong>clean</strong> interfaces, <strong>solid</strong> systems and web products with a distinct <strong>identity</strong>, with particular attention to <strong>security</strong> as well.',
    },
    'btn-primary':   { it: 'Scopri di più', en: 'Learn more' },
    'btn-ghost':     { it: 'Contattami',          en: 'Contact me' },
    'm-prefix':      { it: '// Costruisco',        en: '// I build' },
    'mword-0': { it: 'interfacce', en: 'interfaces' },
    'mword-1': { it: 'esperienze', en: 'experiences' },
    'mword-2': { it: 'prodotti',   en: 'products' },
    'mword-3': { it: 'strumenti',  en: 'tools' },
    'mword-4': { it: 'storie',     en: 'stories' },
    'about-h2': {
      it: 'Costruisco<br>prodotti digitali<span class="accent">.</span>',
      en: 'I build<br>digital products<span class="accent">.</span>',
    },
    'about-p1': {
      it: 'Studente presso <strong>ITS Digital Academy</strong>. Costruisco interfacce e sistemi web curati, unendo <strong>estetica</strong>, <strong>funzionalità</strong> e <strong>sicurezza</strong>.',
      en: 'Student at <strong>ITS Digital Academy</strong>. I build polished web interfaces and systems, blending <strong>aesthetics</strong>, <strong>functionality</strong> and <strong>security</strong>.',
    },
    'about-p2': {
      it: 'Appassionato di <strong>offensive security</strong>, penetration testing ed exploit development.',
      en: 'Passionate about <strong>offensive security</strong>, penetration testing and exploit development.',
    },
    'contacts-h2': {
      it: 'Parliamo<span class="accent">.</span><br>Costruiamo<br>qualcosa.',
      en: 'Let\'s talk<span class="accent">.</span><br>Let\'s build<br>something.',
    },
    'contacts-p': {
      it: 'Sono disponibile per <strong style="color:var(--fg)">collaborazioni</strong>, <strong style="color:var(--fg)">stage</strong> e nuove opportunità. Rispondo sempre entro 24h.',
      en: 'I\'m available for <strong style="color:var(--fg)">collaborations</strong>, <strong style="color:var(--fg)">internships</strong> and new opportunities. I always reply within 24h.',
    },
    'copy-email-btn': { it: 'Copia email', en: 'Copy email' },
    'copy-email-done': { it: 'Copiata!', en: 'Copied!' },
  };

  window.__t = (key) => T[key][window.__lang];

  function applyLang(l) {
    window.__lang = l;
    localStorage.setItem('lang', l);
    document.documentElement.lang = l;
    const activeEl   = document.getElementById('lang-active');
    const inactiveEl = document.getElementById('lang-inactive');
    if (activeEl)   activeEl.textContent   = l.toUpperCase();
    if (inactiveEl) inactiveEl.textContent = l === 'it' ? 'EN' : 'IT';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const t = T[el.dataset.i18n];
      if (t) el.innerHTML = t[l];
    });
  }

  window.__lang = localStorage.getItem('lang') || 'it';
  const btn = document.getElementById('lang-toggle');
  if (btn) btn.addEventListener('click', () => applyLang(window.__lang === 'it' ? 'en' : 'it'));
  applyLang(window.__lang);
})();

/* ─── Hero title glitch ─── */
(function () {
  setTimeout(() => {
    const spans = Array.from(document.querySelectorAll(".hero h1 .name-line span"));

    // amber (#ffb700) vs electric blue (#00cfff) — uncommon split, pops on dark navy
    const frames = [
      { opacity: "1",   transform: "translate(-14px,0) skewX(-12deg)", textShadow: "14px 0 rgba(0,207,255,1),  -14px 0 #ffb700",  filter: "blur(1px)" },
      { opacity: "0",   transform: "translate(0,0)",                   textShadow: "none",                                         filter: "" },
      { opacity: "1",   transform: "translate(12px,0) skewX(10deg)",   textShadow: "-12px 0 rgba(0,207,255,1),  12px 0 #ffb700",   filter: "" },
      { opacity: "0",   transform: "translate(-4px,0)",                textShadow: "none",                                         filter: "" },
      { opacity: "1",   transform: "translate(-10px,0) skewX(-8deg)",  textShadow: "10px 0 rgba(0,207,255,.9), -10px 0 #ffb700",   filter: "blur(2px)" },
      { opacity: "0.2", transform: "translate(6px,0)",                 textShadow: "none",                                         filter: "" },
      { opacity: "1",   transform: "translate(-8px,0) skewX(6deg)",    textShadow: "8px 0 rgba(0,207,255,.7),  -8px 0 #ffb700",    filter: "" },
      { opacity: "0",   transform: "translate(0,0)",                   textShadow: "none",                                         filter: "" },
      { opacity: "1",   transform: "translate(-5px,0) skewX(-4deg)",   textShadow: "5px 0 rgba(0,207,255,.5),  -5px 0 #ffb700",    filter: "" },
      { opacity: "0.7", transform: "translate(3px,0)",                 textShadow: "none",                                         filter: "" },
      { opacity: "1",   transform: "translate(-2px,0) skewX(-2deg)",   textShadow: "2px 0 rgba(0,207,255,.3)",                     filter: "" },
      { opacity: "1",   transform: "translate(0,0)",                   textShadow: "none",                                         filter: "" },
    ];

    const busy = new Set();

    function glitch() {
      const available = spans.filter((s) => !busy.has(s));
      if (available.length) {
        const span = available[Math.floor(Math.random() * available.length)];
        busy.add(span);
        let fi = 0;
        const timer = setInterval(() => {
          const f = frames[fi];
          span.style.opacity    = f.opacity;
          span.style.transform  = f.transform;
          span.style.textShadow = f.textShadow;
          span.style.filter     = f.filter;
          fi++;
          if (fi >= frames.length) {
            clearInterval(timer);
            span.style.opacity    = "";
            span.style.transform  = "";
            span.style.textShadow = "";
            span.style.filter     = "";
            busy.delete(span);
          }
        }, 45);
      }

      setTimeout(glitch, 4000 + Math.random() * 3000);
    }

    glitch();
  }, 2200);
})();
