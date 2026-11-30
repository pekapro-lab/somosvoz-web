/* Somos Voz — Resonancia Orgánica */
(function () {
  "use strict";

  const DATA = window.SOMOSVOZ;
  const SESSION_KEY = "somosvoz_ok";
  const PHOTO = {
    mateo: "img/mateo-silva.webp",
    valeria: "img/valeria-mendoza.webp",
    diego: "img/diego-navarro.webp",
    clara: "img/clara-serrano.webp",
    lucas: "img/lucas-herrera.webp"
  };

  const els = {
    gate: document.getElementById("gate"),
    form: document.getElementById("gate-form"),
    password: document.getElementById("gate-llave"),
    error: document.getElementById("gate-error"),
    app: document.getElementById("app"),
    navToggle: document.getElementById("nav-toggle"),
    nav: document.getElementById("site-nav"),
    tracklist: document.getElementById("tracklist"),
    panel: document.getElementById("lyrics-panel"),
    panelContent: document.getElementById("lyrics-content"),
    panelClose: document.getElementById("lyrics-close")
  };

  const audio = new Audio();
  audio.preload = "none";
  let activeId = null;
  let lrcMap = [];
  let playBtn = null;
  let slider = null;
  let timeEl = null;

  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function hideGate() {
    els.gate.hidden = true;
    els.gate.classList.remove("is-revealing");
    els.gate.setAttribute("aria-hidden", "true");
  }

  function unlock(animate) {
    els.app.hidden = false;
    document.body.classList.add("is-open");
    if (!animate || prefersReducedMotion()) {
      hideGate();
      return;
    }
    els.gate.classList.add("is-revealing");
    els.gate.setAttribute("aria-hidden", "true");
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      hideGate();
    };
    els.gate.addEventListener("animationend", (ev) => {
      if (ev.animationName === "gate-veil") finish();
    });
    setTimeout(finish, 1400);
  }

  function clearGateField() {
    const el = els.password;
    if (!el || els.gate.hidden) return;
    if (document.activeElement === el && el.dataset.typed === "1") return;
    el.value = "";
  }

  function armGateField() {
    const el = els.password;
    if (!el) return;
    el.value = "";
    el.setAttribute("readonly", "readonly");
    el.setAttribute("autocomplete", "off");
    const unlockInput = () => el.removeAttribute("readonly");
    el.addEventListener("focus", unlockInput);
    el.addEventListener("pointerdown", unlockInput);
    el.addEventListener("input", () => { el.dataset.typed = "1"; });
    clearGateField();
    requestAnimationFrame(clearGateField);
    document.addEventListener("DOMContentLoaded", clearGateField);
    window.addEventListener("pageshow", clearGateField);
    // readonly solo un instante, para bloquear el autocompletado al cargar
    setTimeout(() => { unlockInput(); clearGateField(); }, 700);
  }

  async function onGateSubmit(ev) {
    ev.preventDefault();
    els.error.hidden = true;
    const typed = (els.password.value || "").trim();
    if (!typed) {
      els.password.focus();
      return;
    }
    const hash = await sha256(typed);
    if (hash === DATA.passwordSha256) {
      sessionStorage.setItem(SESSION_KEY, "1");
      unlock(true);
    } else {
      els.error.hidden = false;
      els.password.value = "";
      delete els.password.dataset.typed;
      els.password.focus();
    }
  }

  function renderConcept() {
    document.getElementById("concepto-lead").textContent = DATA.concept.lead;
    const body = document.getElementById("concepto-body");
    body.innerHTML = "";
    DATA.concept.body.forEach((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      body.appendChild(p);
    });
  }

  function renderMembers() {
    const root = document.getElementById("members");
    root.innerHTML = "";
    DATA.members.forEach((m, i) => {
      const art = document.createElement("article");
      art.className = "member";
      art.id = m.id;
      const n = String(i + 1).padStart(2, "0");
      art.innerHTML =
        '<figure class="member-photo">' +
          '<img src="' + PHOTO[m.id] + '" width="900" height="1200" alt="Retrato de ' +
            escapeHtml(m.name) + ", " + escapeHtml(m.role) + ". Somos Voz, " + n + " de 05." + '">' +
        "</figure>" +
        '<div class="member-copy">' +
          '<h3 class="sr-only">' + escapeHtml(m.name) + "</h3>" +
          '<p class="member-bio">' + escapeHtml(m.bio) + "</p>" +
          '<div class="member-register">' +
            '<p class="mono lbl">Frecuencia</p>' +
            '<p class="hz">' + escapeHtml(m.registerHz) + "</p>" +
          "</div>" +
        "</div>";
      root.appendChild(art);
    });
  }

  function renderFicha() {
    const a = DATA.album;
    const rows = [
      ["Artista", a.creditArtist],
      ["Álbum artist", a.artist],
      ["Sello", a.label],
      ["Edición", a.editionNote],
      ["Formato", a.format],
      ["Duración total", a.duration],
      ["Letras", a.letras],
      ["Género", a.genre],
      ["Origen", a.origin]
    ];
    const dl = document.getElementById("ficha-grid");
    dl.innerHTML = "";
    rows.forEach(([k, v]) => {
      const wrap = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = k;
      dd.textContent = v;
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      dl.appendChild(wrap);
    });
  }

  function renderTracklist() {
    els.tracklist.innerHTML = "";
    DATA.tracks.forEach((t) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track";
      btn.dataset.id = t.id;
      btn.setAttribute("aria-expanded", "false");
      btn.innerHTML =
        '<span class="track-num">' + t.id + "</span>" +
        '<span class="track-main">' +
          '<span class="track-title">' + escapeHtml(t.title) + "</span>" +
          '<span class="track-desc">' + escapeHtml(t.description) + "</span>" +
        "</span>" +
        '<span class="track-time">' + t.duration + "</span>";
      btn.addEventListener("click", () => openTrack(t.id));
      li.appendChild(btn);
      els.tracklist.appendChild(li);
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function catalogTime(seconds) {
    return formatTime(seconds);
  }

  async function resourceExists(url) {
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (res.ok) return true;
      if (res.status === 405 || res.status === 501) {
        const r2 = await fetch(url, { method: "GET", headers: { Range: "bytes=0-0" } });
        return r2.ok;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  function parseLrc(text) {
    const lines = [];
    text.split(/\r?\n/).forEach((raw) => {
      const matches = [...raw.matchAll(/\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]/g)];
      if (!matches.length) return;
      const lyric = raw.replace(/\[[^\]]*\]/g, "").trim();
      if (!lyric) return;
      matches.forEach((m) => {
        const time = parseInt(m[1], 10) * 60 + parseFloat(m[2]);
        lines.push({ time, text: lyric });
      });
    });
    lines.sort((a, b) => a.time - b.time);
    return lines;
  }

  function normalizeLine(s) {
    return s
      .toLowerCase()
      .replace(/\[[^\]]*\]/g, "")
      .replace(/[«»""….,;:!?¡¿()—–\-]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function applyLrcTimes(lrc) {
    lrcMap = [];
    const nodes = [...els.panelContent.querySelectorAll(".lyric-line")];
    const used = new Set();
    lrc.forEach((entry) => {
      const key = normalizeLine(entry.text);
      if (!key) return;
      const node = nodes.find((n, i) => !used.has(i) && normalizeLine(n.textContent) === key);
      if (node) {
        used.add(nodes.indexOf(node));
        node.dataset.t = String(entry.time);
        lrcMap.push({ time: entry.time, el: node });
      }
    });
  }

  function highlightLyrics(t) {
    if (!lrcMap.length) return;
    let current = null;
    for (let i = 0; i < lrcMap.length; i++) {
      if (lrcMap[i].time <= t + 0.08) current = lrcMap[i];
    }
    lrcMap.forEach((item) => item.el.classList.toggle("is-active", item === current));
    if (current && current.el.dataset.scrolled !== String(current.time)) {
      current.el.dataset.scrolled = String(current.time);
      current.el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  function renderLyrics(track, hasAudio, hasLrc) {
    const c = els.panelContent;
    c.innerHTML = "";

    const kicker = document.createElement("p");
    kicker.className = "mono lyrics-kicker";
    kicker.textContent = "Pista " + track.id + " · " + track.genre;
    c.appendChild(kicker);

    const h = document.createElement("h3");
    h.className = "lyrics-title";
    h.textContent = track.title;
    c.appendChild(h);

    const meta = document.createElement("p");
    meta.className = "mono lyrics-meta";
    meta.textContent = track.duration + " · " + track.genre;
    c.appendChild(meta);

    const desc = document.createElement("p");
    desc.className = "lyrics-desc";
    desc.textContent = track.description;
    c.appendChild(desc);

    c.appendChild(buildPlayer(track, hasAudio, hasLrc));

    track.sections.forEach((sec) => {
      const wrap = document.createElement("div");
      wrap.className = "lyric-section";
      if (sec.label) {
        const lab = document.createElement("p");
        lab.className = "lyric-label";
        lab.textContent = "«" + sec.label + "»";
        wrap.appendChild(lab);
      }
      if (sec.lines && sec.lines.length) {
        sec.lines.forEach((line) => {
          const p = document.createElement("p");
          p.className = "lyric-line";
          p.innerHTML = formatDirection(line);
          wrap.appendChild(p);
        });
      } else if (sec.reprise) {
        const p = document.createElement("p");
        p.className = "lyric-line is-empty";
        p.textContent = "…";
        wrap.appendChild(p);
      }
      c.appendChild(wrap);
    });
  }

  function formatDirection(line) {
    const m = line.match(/^(\[[^\]]+\])\s*(.*)$/);
    if (m) {
      return '<span class="dir">' + escapeHtml(m[1]) + "</span> " + escapeHtml(m[2]);
    }
    return escapeHtml(line);
  }

  function iconPlay() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6l11-6.8z"/></svg>';
  }
  function iconPause() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
  }

  function buildPlayer(track, hasAudio, hasLrc) {
    const box = document.createElement("div");
    box.className = "player";
    box.innerHTML =
      '<button type="button" class="player-btn" aria-label="Reproducir">' + iconPlay() + "</button>" +
      '<input class="player-slider" type="range" min="0" max="' + Math.round(track.seconds) +
        '" value="0" step="0.1" aria-label="Posición">' +
      '<span class="player-time">' + catalogTime(0) + " / " + catalogTime(track.seconds) + "</span>";

    playBtn = box.querySelector(".player-btn");
    slider = box.querySelector(".player-slider");
    timeEl = box.querySelector(".player-time");

    if (!hasAudio) {
      playBtn.disabled = true;
      slider.disabled = true;
      const note = document.createElement("p");
      note.className = "player-note";
      note.textContent = "Audio no disponible. Añade el archivo audio/" + track.id + ".mp3 para escuchar esta pista.";
      box.appendChild(note);
      return box;
    }

    if (hasLrc) {
      const note = document.createElement("p");
      note.className = "player-note";
      note.textContent = "Letra sincronizada (LRC) activa.";
      box.appendChild(note);
    }

    playBtn.addEventListener("click", togglePlay);
    slider.addEventListener("input", () => {
      audio.currentTime = Number(slider.value);
      updateTime();
    });
    return box;
  }

  function togglePlay() {
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }

  function syncPlayIcon() {
    if (!playBtn) return;
    playBtn.innerHTML = audio.paused ? iconPlay() : iconPause();
    playBtn.setAttribute("aria-label", audio.paused ? "Reproducir" : "Pausar");
  }

  function updateTime() {
    if (!slider || !timeEl) return;
    const dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Number(slider.max);
    if (!slider.matches(":active")) slider.value = String(audio.currentTime || 0);
    slider.max = String(dur);
    timeEl.textContent = formatTime(audio.currentTime || 0) + " / " + formatTime(dur);
    highlightLyrics(audio.currentTime || 0);
  }

  audio.addEventListener("play", syncPlayIcon);
  audio.addEventListener("pause", syncPlayIcon);
  audio.addEventListener("timeupdate", updateTime);
  audio.addEventListener("loadedmetadata", updateTime);
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    syncPlayIcon();
    updateTime();
  });

  async function openTrack(id) {
    const track = DATA.tracks.find((t) => t.id === id);
    if (!track) return;

    const switching = activeId !== id;
    if (switching) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    activeId = id;

    document.querySelectorAll(".track").forEach((b) => {
      const on = b.dataset.id === id;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-expanded", on ? "true" : "false");
    });

    const mp3 = "audio/" + id + ".mp3";
    const lrcUrl = "audio/" + id + ".lrc";
    const [hasAudio, lrcText] = await Promise.all([
      resourceExists(mp3),
      fetch(lrcUrl).then((r) => r.ok ? r.text() : null).catch(() => null)
    ]);
    const hasLrcFile = typeof lrcText === "string" && lrcText.length > 0;

    // If the user clicked another track while we were checking, abort.
    if (activeId !== id) return;

    renderLyrics(track, hasAudio, hasLrcFile);
    els.panel.hidden = false;

    lrcMap = [];
    if (hasLrcFile) applyLrcTimes(parseLrc(lrcText));
    if (hasAudio) { audio.preload = "auto"; audio.src = mp3; }

    if (window.matchMedia("(max-width: 980px)").matches) {
      els.panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function closePanel() {
    audio.pause();
    els.panel.hidden = true;
    activeId = null;
    document.querySelectorAll(".track").forEach((b) => {
      b.classList.remove("is-active");
      b.setAttribute("aria-expanded", "false");
    });
  }

  function setupNav() {
    els.navToggle.addEventListener("click", () => {
      const open = !els.nav.classList.contains("is-open");
      els.nav.classList.toggle("is-open", open);
      els.navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    els.nav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        els.nav.classList.remove("is-open");
        els.navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function render() {
    renderConcept();
    renderMembers();
    renderTracklist();
    renderFicha();
    setupNav();
    els.panelClose.addEventListener("click", closePanel);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.panel.hidden) closePanel();
    });
  }

  els.form.addEventListener("submit", onGateSubmit);
  armGateField();
  render();
  if (sessionStorage.getItem(SESSION_KEY) === "1") unlock(false);
})();
