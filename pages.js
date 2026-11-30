document.documentElement.classList.add("js");

const SITE = window.SITE || {};
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let lenis = null;
let loaderHidden = false;

function digitsOf(value) {
  return String(value || "").replace(/\D/g, "");
}

function applySite() {
  const phoneDigits = digitsOf(SITE.phone);
  const phoneReady = phoneDigits.length >= 8 && !String(SITE.phone).includes("[ADD");
  const waDigits = digitsOf(SITE.whatsapp) || (phoneReady ? phoneDigits : "");
  const waUrl = waDigits
    ? "https://wa.me/" + waDigits + "?text=" + encodeURIComponent("Hello The Noble Crown Cafe, ")
    : "";

  document.querySelectorAll("[data-field='address']").forEach((el) => {
    el.textContent = SITE.address || "";
    el.classList.toggle("is-placeholder", String(SITE.address || "").includes("[ADD"));
  });
  document.querySelectorAll("[data-field='hours']").forEach((el) => {
    el.textContent = SITE.hours || "";
    el.classList.toggle("is-placeholder", String(SITE.hours || "").includes("[ADD"));
  });
  document.querySelectorAll("[data-field='phone']").forEach((el) => {
    el.textContent = SITE.phone || "";
    el.classList.toggle("is-placeholder", !phoneReady);
    if (el.tagName === "A") {
      if (phoneReady) {
        el.href = "tel:+" + phoneDigits;
        el.removeAttribute("aria-disabled");
      } else {
        el.removeAttribute("href");
        el.setAttribute("aria-disabled", "true");
      }
    }
  });

  document.querySelectorAll("[data-wa]").forEach((el) => {
    if (waUrl) {
      el.href = waUrl;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    } else if (!document.getElementById("whatsapp")) {
      el.href = "contact.html#whatsapp";
      el.removeAttribute("target");
    }
  });

  const ig = document.getElementById("ig-link");
  if (ig && SITE.instagram) {
    ig.href = SITE.instagram;
    ig.target = "_blank";
    ig.rel = "noopener noreferrer";
    ig.classList.remove("is-disabled");
    ig.removeAttribute("aria-disabled");
    ig.removeAttribute("tabindex");
  }

  const query = String(SITE.address || "").includes("[ADD") ? "The Noble Crown Cafe" : SITE.address;
  const mapsHref = SITE.mapsLink || ("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query || "The Noble Crown Cafe"));
  document.querySelectorAll("[data-maps]").forEach((el) => { el.href = mapsHref; });

  if (SITE.mapsEmbed) {
    const iframe = document.getElementById("map-iframe");
    const frame = document.getElementById("map-frame");
    if (iframe && frame) {
      iframe.src = SITE.mapsEmbed;
      iframe.hidden = false;
      frame.classList.add("has-map");
    }
  }

  const notes = Array.isArray(SITE.notes) ? SITE.notes : [];
  document.querySelectorAll("[data-note]").forEach((card) => {
    const note = notes[Number(card.getAttribute("data-note"))];
    if (!note) return;
    const quote = card.querySelector(".note-quote");
    const name = card.querySelector(".note-name");
    const detail = card.querySelector(".note-detail");
    const blank = (value) => String(value || "").includes("[");
    if (quote) {
      quote.textContent = note.quote;
      quote.classList.toggle("is-placeholder", blank(note.quote));
    }
    if (name) {
      name.textContent = note.name;
      name.classList.toggle("is-placeholder", blank(note.name));
    }
    if (detail) {
      detail.textContent = note.detail;
      detail.classList.toggle("is-placeholder", blank(note.detail));
    }
  });

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
}

function setBackgroundInert(on) {
  document.querySelectorAll("main, .footer, .side-index, .wa-float").forEach((el) => {
    if (!document.body.classList.contains("lb-open") || on) el.inert = on;
  });
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function driveLenis(instance) {
  let last = 0;
  let virtual = 0;
  const tick = (now) => {
    if (!last) last = now;
    const delta = Math.min(48, Math.max(0, now - last));
    last = now;
    virtual += delta;
    instance.raf(virtual);
  };
  if (window.gsap) {
    gsap.ticker.add((time) => tick(time * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const loop = (now) => {
      tick(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

function scrollAnchor(target, immediate) {
  if (!target) return;
  const finish = () => document.documentElement.classList.remove("is-link-scroll");
  let y = 0;
  if (target.id !== "top") {
    const pinned = target.parentElement && target.parentElement.classList.contains("pin-spacer");
    const node = pinned ? target.parentElement : target;
    let offset = 0;
    if (!pinned) {
      const bar = document.getElementById("nav");
      const navH = bar ? bar.getBoundingClientRect().height : 0;
      const pad = parseFloat(getComputedStyle(target).paddingTop) || 0;
      offset = Math.min(0, pad - navH - 8);
    }
    y = Math.max(0, Math.round(node.getBoundingClientRect().top + window.scrollY + offset));
  }
  document.documentElement.classList.add("is-link-scroll");
  if (lenis) {
    lenis.scrollTo(y, {
      duration: 1.1,
      easing: easeOut,
      force: true,
      immediate: !!immediate,
      onComplete: finish
    });
  } else {
    window.scrollTo({ top: y, behavior: immediate || reduce ? "auto" : "smooth" });
    finish();
  }
}

function closeNav() {
  document.body.classList.remove("nav-open");
  const burger = document.querySelector(".burger");
  const panel = document.getElementById("nav-panel");
  if (burger) {
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
  }
  if (panel) panel.inert = true;
  if (!document.body.classList.contains("lb-open")) setBackgroundInert(false);
  if (lenis) lenis.start();
}

function bindUI() {
  const burger = document.querySelector(".burger");
  const nav = document.getElementById("nav");
  const panel = document.getElementById("nav-panel");
  if (burger && panel) {
    burger.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      panel.inert = !open;
      if (open) {
        const first = panel.querySelector("a");
        if (first) first.focus();
        setBackgroundInert(true);
        if (lenis) lenis.stop();
      } else {
        if (!document.body.classList.contains("lb-open")) setBackgroundInert(false);
        if (lenis) lenis.start();
      }
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
      closeNav();
      return;
    }
    if (event.key !== "Tab" || !document.body.classList.contains("nav-open")) return;
    const panel = document.getElementById("nav-panel");
    const burger = document.querySelector(".burger");
    if (!panel || !burger) return;
    const items = [burger, ...panel.querySelectorAll("a")];
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  window.addEventListener("scroll", () => {
    if (nav) nav.classList.toggle("is-compact", window.scrollY > 24);
  }, { passive: true });

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    const id = link.getAttribute("href");
    if (!id || id === "#") {
      event.preventDefault();
      return;
    }
    const target = document.querySelector(id);
    if (!target) return;
    event.preventDefault();
    closeNav();
    scrollAnchor(target, false);
  });

  const floatBtn = document.querySelector(".wa-float");
  const footer = document.querySelector(".footer");
  if (floatBtn && footer && "IntersectionObserver" in window) {
    const hideFloat = new IntersectionObserver((entries) => {
      floatBtn.classList.toggle("is-hidden", entries[0].isIntersecting);
    }, { threshold: 0.15 });
    hideFloat.observe(footer);
  }

  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      const frame = img.closest(".frame, .mcard, .g-item, .shot");
      if (frame) frame.classList.add("is-fallback");
      img.remove();
    }, { once: true });
  });

  const supportsCssScrollTimeline = window.CSS && CSS.supports && CSS.supports("animation-timeline", "scroll()");
  const bar = document.getElementById("progress-bar");
  if (bar && !supportsCssScrollTimeline && !reduce) {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }
}

function bindCursor() {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!fine || reduce) return;
  const dot = document.querySelector(".cursor-dot");
  const ring = document.querySelector(".cursor-ring");
  if (!dot || !ring) return;
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let rx = x;
  let ry = y;
  let running = false;
  function loop() {
    rx += (x - rx) * 0.18;
    ry += (y - ry) * 0.18;
    ring.style.transform = "translate(" + rx + "px," + ry + "px)";
    if (Math.abs(x - rx) > 0.3 || Math.abs(y - ry) > 0.3) requestAnimationFrame(loop);
    else running = false;
  }
  window.addEventListener("mousemove", (event) => {
    x = event.clientX;
    y = event.clientY;
    document.documentElement.classList.add("has-cursor");
    dot.style.transform = "translate(" + x + "px," + y + "px)";
    if (!running) {
      running = true;
      requestAnimationFrame(loop);
    }
  });
  document.querySelectorAll("a, button, .mcard, .shot").forEach((el) => {
    el.addEventListener("mouseenter", () => document.documentElement.classList.add("cursor-hot"));
    el.addEventListener("mouseleave", () => document.documentElement.classList.remove("cursor-hot"));
  });
}

function bindMagnetic() {
  if (!window.gsap || reduce) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.querySelectorAll(".magnetic").forEach((btn) => {
    const qx = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power3.out" });
    const qy = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power3.out" });
    btn.addEventListener("mousemove", (event) => {
      const rect = btn.getBoundingClientRect();
      qx((event.clientX - rect.left - rect.width / 2) * 0.28);
      qy((event.clientY - rect.top - rect.height / 2) * 0.4);
    });
    btn.addEventListener("mouseleave", () => { qx(0); qy(0); });
  });
  document.querySelectorAll(".mcard").forEach((card) => {
    const inner = card.querySelector(".mcard-inner");
    if (!inner) return;
    const rx = gsap.quickTo(inner, "rotateX", { duration: 0.45, ease: "power3.out" });
    const ry = gsap.quickTo(inner, "rotateY", { duration: 0.45, ease: "power3.out" });
    card.addEventListener("mousemove", (event) => {
      const rect = card.getBoundingClientRect();
      ry(((event.clientX - rect.left) / rect.width - 0.5) * 8);
      rx(((event.clientY - rect.top) / rect.height - 0.5) * -8);
    });
    card.addEventListener("mouseleave", () => { rx(0); ry(0); });
  });
}

function hideLoader() {
  if (loaderHidden) return;
  loaderHidden = true;
  const loader = document.getElementById("loader");
  document.body.classList.remove("loading");
  if (location.hash) {
    const target = document.querySelector(location.hash);
    if (target) requestAnimationFrame(() => scrollAnchor(target, true));
  }
  if (!loader) return;
  if (reduce) {
    loader.remove();
    return;
  }
  loader.classList.add("is-done");
  window.setTimeout(() => loader.remove(), 950);
}

function initLenis() {
  if (!window.Lenis || reduce) return;
  lenis = new Lenis({ duration: 1.08, smoothWheel: true, smoothTouch: false, wheelMultiplier: 0.92 });
  driveLenis(lenis);
}

function playIntro() {
  if (!window.gsap || reduce) return;
  gsap.from(".page-hero .kicker, .page-hero h1, .page-hero .lede, .page-hero .page-actions, .page-hero .filters", {
    y: 28,
    opacity: 0,
    duration: 0.9,
    stagger: 0.08,
    ease: "power3.out"
  });
}

function bindFilters() {
  const buttons = document.querySelectorAll("[data-filter]");
  const groups = document.querySelectorAll("[data-group]");
  if (!buttons.length || !groups.length) return;
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.getAttribute("data-filter");
      buttons.forEach((item) => {
        const on = item === button;
        item.classList.toggle("is-on", on);
        item.setAttribute("aria-pressed", on ? "true" : "false");
      });
      groups.forEach((group) => {
        group.hidden = !(key === "all" || group.getAttribute("data-group") === key);
      });
    });
  });
}

function bindGallery() {
  const shots = Array.from(document.querySelectorAll(".shot"));
  const box = document.getElementById("lightbox");
  if (!shots.length || !box) return;
  const img = box.querySelector("img");
  const cap = box.querySelector("figcaption");
  let index = 0;
  let last = null;

  function setLightboxInert(on) {
    document.querySelectorAll("header, main, .footer, .side-index, .wa-float").forEach((el) => {
      el.inert = on;
    });
  }

  function show(i) {
    index = (i + shots.length) % shots.length;
    const source = shots[index].querySelector("img");
    if (source) {
      img.src = source.currentSrc || source.src;
      img.alt = source.alt || "";
    }
    cap.textContent = shots[index].getAttribute("data-label") || "";
    box.hidden = false;
    document.body.classList.add("lb-open");
    setLightboxInert(true);
    if (lenis) lenis.stop();
    box.querySelector(".lb-close").focus();
  }

  function close() {
    box.hidden = true;
    document.body.classList.remove("lb-open");
    setLightboxInert(false);
    if (lenis && !document.body.classList.contains("nav-open")) lenis.start();
    if (last) last.focus();
  }

  shots.forEach((shot, i) => {
    shot.addEventListener("click", () => { last = shot; show(i); });
  });
  box.querySelector(".lb-close").addEventListener("click", close);
  box.querySelector(".lb-nav.prev").addEventListener("click", () => show(index - 1));
  box.querySelector(".lb-nav.next").addEventListener("click", () => show(index + 1));
  box.addEventListener("click", (event) => { if (event.target === box) close(); });
  document.addEventListener("keydown", (event) => {
    if (box.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      show(index + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(index - 1);
    }
    if (event.key !== "Tab") return;
    const items = [...box.querySelectorAll("button")];
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

function initWaParticles() {
  const section = document.getElementById("whatsapp");
  const canvas = document.getElementById("wa-particles");
  if (!section || !canvas || reduce) return;
  const ctx = canvas.getContext("2d");
  const total = window.matchMedia("(min-width: 700px)").matches ? 90 : 40;
  const dots = [];
  const palette = ["#FFD32A", "#F5F0E6", "#C9A227"];
  const sprites = palette.map((color) => {
    const dot = document.createElement("canvas");
    dot.width = 32;
    dot.height = 32;
    const g = dot.getContext("2d");
    const glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, color);
    glow.addColorStop(0.45, color);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(16, 16, 16, 0, Math.PI * 2);
    g.fill();
    return dot;
  });

  function make() {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.random() * Math.max(rect.width, 1),
      y: Math.random() * Math.max(rect.height, 1),
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.25 - Math.random() * 0.55,
      r: 1.2 + Math.random() * 2.4,
      a: 0.35 + Math.random() * 0.5,
      wobble: Math.random() * Math.PI * 2,
      img: sprites[Math.floor(Math.random() * sprites.length)]
    };
  }

  function resize() {
    const rect = section.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * ratio));
    canvas.height = Math.max(1, Math.floor(rect.height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  resize();
  for (let i = 0; i < total; i++) dots.push(make());
  let visible = true;
  const watch = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0.2 });
  watch.observe(section);
  window.addEventListener("resize", resize);

  function frame() {
    requestAnimationFrame(frame);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    ctx.clearRect(0, 0, width, height);
    if (!visible) return;
    dots.forEach((dot) => {
      dot.wobble += 0.02;
      dot.x += dot.vx + Math.sin(dot.wobble) * 0.22;
      dot.y += dot.vy;
      if (dot.y < -12) {
        dot.y = height + 8;
        dot.x = Math.random() * width;
      }
      if (dot.x < -12) dot.x = width + 8;
      if (dot.x > width + 12) dot.x = -8;
      ctx.globalAlpha = dot.a;
      ctx.drawImage(dot.img, dot.x - dot.r, dot.y - dot.r, dot.r * 2, dot.r * 2);
    });
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}

function bindScrollReveals() {
  if (reduce) return;
  const assign = (selector, dir) => {
    document.querySelectorAll(selector).forEach((el, index) => {
      if (el.hasAttribute("data-reveal")) return;
      const side = dir === "alternate" ? (index % 2 === 0 ? "left" : "right") : dir;
      el.setAttribute("data-reveal", side);
    });
  };

  assign(".about-copy, .ritual-head, .notes-head, .band-head, .notice > div:first-child, .visit-grid > div:first-child, .whatsapp .kicker, .whatsapp h2, .whatsapp .lede, .next-page", "left");
  assign(".about-images, .note-lead, .notice > div:last-child, .map-frame, .whatsapp .wa-link, .whatsapp .wa-hint", "right");
  assign(".belief, .step, .note-slip, .menu-board .mcard, .shot-board .g-item, .footer-main > div", "alternate");

  const supportsViewTimeline = window.CSS && CSS.supports && CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
  if (supportsViewTimeline) return;

  const targets = document.querySelectorAll("body.subpage [data-reveal]");
  if (!targets.length || !("IntersectionObserver" in window)) return;
  document.body.classList.add("reveal-fallback");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  targets.forEach((el) => observer.observe(el));
}

applySite();
bindUI();
bindCursor();
bindScrollReveals();
window.addEventListener("load", hideLoader);
window.setTimeout(hideLoader, 700);
try {
  bindFilters();
  bindGallery();
  initLenis();
  bindMagnetic();
  playIntro();
  initWaParticles();
} catch (error) {
  console.error(error);
}
