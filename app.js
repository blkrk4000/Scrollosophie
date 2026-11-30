(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  const thema = (params.get("thema") || "schopenhauer").replace(/[^a-z0-9-]/gi, "");
  const $ = (id) => document.getElementById(id);
  const feed = $("feed"), toast = $("toast"), merk = $("merk"), themeBtn = $("theme");
  const KEY = "ws-likes-" + thema;
  const HUES = { "Glück":"#f2b45c","Gesundheit":"#6fd08c","Geld":"#e0b341","Ansehen":"#ff9e64","Arbeit":"#6fd08c","Zeit":"#8aa4ff","Leben":"#c792ea","Einsamkeit":"#7cc4ff",
                 "Menschen":"#ff8fa3","Gelassenheit":"#5fd3c4" };
  let daten = null, reihenfolge = [], filter = "Alle", likes = new Set();

  try { likes = new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch (e) {}
  const saveLikes = () => { try { localStorage.setItem(KEY, JSON.stringify([...likes])); } catch (e) {} };

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const say = (msg) => {
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove("show"), 1800);
  };

  function sichtbar() {
    return reihenfolge.filter(k =>
      filter === "Gemerkt" ? likes.has(k.id) : true);
  }

  async function teilen(k) {
    const text = "„" + k.original + "“\n– " + daten.autor;
    const url = location.href.split("#")[0].split("?")[0] + "#" + k.id;
    try {
      if (navigator.share) { await navigator.share({ title: daten.titel, text, url }); return; }
      await navigator.clipboard.writeText(text + "\n" + url);
      say("Zitat kopiert");
    } catch (e) { /* abgebrochen */ }
  }

  function karte(k, i, n) {
    const c = el("article", "card");
    c.id = k.id;
    c.style.setProperty("--hue", HUES[k.thema] || "#f2b45c");
    c.append(el("span", "pill", k.thema));
    c.append(el("p", "quote", k.original));
    c.append(el("p", "src", daten.autor + " · " + k.kapitel));

    const h = el("section", "heute");
    h.append(el("h2", null, "Einfach erklärt"), el("p", null, k.heute));
    c.append(h);

    const f = el("section", "frage");
    f.append(el("h2", null, "Denkanstoß"), el("p", null, k.frage));
    c.append(f);

    c.append(el("span", "count", (i + 1) + "/" + n));

    const a = el("div", "actions");
    const herz = el("button", "act", "♥");
    herz.type = "button"; herz.setAttribute("aria-label", "Merken");
    herz.setAttribute("aria-pressed", String(likes.has(k.id)));
    herz.addEventListener("click", () => {
      likes.has(k.id) ? likes.delete(k.id) : likes.add(k.id);
      herz.setAttribute("aria-pressed", String(likes.has(k.id)));
      saveLikes(); zahl();
      say(likes.has(k.id) ? "Gemerkt" : "Entfernt");
    });
    const share = el("button", "act", "↗");
    share.type = "button"; share.setAttribute("aria-label", "Teilen");
    share.addEventListener("click", () => teilen(k));
    const q = el("a", "act", "§");
    q.href = daten.quelle_basis + k.seite; q.target = "_blank"; q.rel = "noopener";
    q.setAttribute("aria-label", "Originaltext lesen");
    a.append(herz, share, q);
    c.append(a);
    return c;
  }

  function renderFeed() {
    const liste = sichtbar();
    feed.replaceChildren();
    if (!liste.length) {
      feed.append(el("div", "leer", filter === "Gemerkt"
        ? "Noch nichts gemerkt. Tippe bei einem Zitat auf das Herz." : "Keine Zitate."));
      return;
    }
    liste.forEach((k, i) => feed.append(karte(k, i, liste.length)));
    feed.scrollTop = 0;
  }

  function zahl() { $("merkzahl").textContent = likes.size; }

  merk.addEventListener("click", () => {
    filter = filter === "Gemerkt" ? "Alle" : "Gemerkt";
    merk.setAttribute("aria-pressed", String(filter === "Gemerkt"));
    renderFeed();
  });
  const icon = () => { themeBtn.textContent = document.documentElement.dataset.theme === "light" ? "☾" : "☀"; };
  icon();
  themeBtn.addEventListener("click", () => {
    const t = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = t; icon();
    try { localStorage.setItem("ws-theme", t); } catch (e) {}
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = t === "light" ? "#f6f3ec" : "#0e1116";
  });

  async function start() {
    try {
      const r = await fetch("data/" + thema + ".json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      daten = await r.json();
    } catch (e) {
      feed.append(el("div", "leer", "Daten konnten nicht geladen werden."));
      return;
    }
    reihenfolge = daten.karten.slice();
    for (let i = reihenfolge.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [reihenfolge[i], reihenfolge[j]] = [reihenfolge[j], reihenfolge[i]];
    }
    document.title = daten.titel + " · Wissensscrolling";
    $("titel").textContent = daten.titel;
    zahl(); renderFeed();
    const ziel = location.hash.slice(1);
    if (ziel && document.getElementById(ziel)) document.getElementById(ziel).scrollIntoView();
  }
  start();
})();
