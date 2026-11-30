(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);
  const feed = $("feed"), toast = $("toast"), merk = $("merk"), themeBtn = $("theme"), titel = $("titel"), kopfEl = $("kopf"), balken = $("balken");
  const KEY = "ws-likes", JETZT = new Date().getFullYear();
  let alle = [], autoren = [], autorFilter = (params.get("autor") || "").toLowerCase(), nurGemerkt = false;
  let likes = new Set(), io = null;
  try { likes = new Set(JSON.parse(localStorage.getItem(KEY) || localStorage.getItem("ws-likes-schopenhauer") || "[]")); } catch (e) {}
  const saveLikes = () => { try { localStorage.setItem(KEY, JSON.stringify([...likes])); } catch (e) {} };

  const SVG = {
    herz: '<path d="M12 20.5s-7.5-4.6-9.2-9.4C1.700 7.700 3.900 4.800 7 4.800c2 0 3.800 1.100 5 3 1.200-1.900 3-3 5-3 3.100 0 5.300 2.900 4.200 6.300-1.700 4.800-9.200 9.400-9.200 9.400z"/>',
    teilen: '<path d="M12 15V3M7.500 7.500 12 3l4.500 4.500M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    buch: '<path d="M4 5.500A2.500 2.500 0 0 1 6.500 3H20v16H6.500A2.500 2.500 0 0 0 4 21.500zM4 19V5.500M8 7h8"/>',
    mond: '<path d="M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z"/>',
    sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>'
  };
  const icon = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + SVG[n].replace(/(\d)\.(\d)00/g, "$1.$2") + "</svg>";
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const say = (m) => { toast.textContent = m; toast.classList.add("show"); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove("show"), 1800); };
  const zahl = () => { $("merkzahl").textContent = likes.size; merk.setAttribute("aria-pressed", String(nurGemerkt)); };
  const sichtbar = () => alle.filter(k => (!autorFilter || k.autorId === autorFilter) && (!nurGemerkt || likes.has(k.id)));

  function theme() { return document.documentElement.dataset.theme; }
  function meta() {
    const on = feed.querySelector(".card.an") || feed.querySelector(".card");
    const c = on ? getComputedStyle(on).backgroundColor : "#131a2a";
    document.querySelector('meta[name="theme-color"]').setAttribute("content", c);
  }
  function themeIcon() { $("themeicon").innerHTML = SVG[theme() === "dark" ? "sonne" : "mond"]; }

  function kopf() {
    const a = autoren.find(x => x.id === autorFilter);
    titel.textContent = a ? a.name + " ✕" : "Wissensscrolling";
    if (a) titel.dataset.filter = "1"; else delete titel.dataset.filter;
    titel.setAttribute("aria-label", a ? "Filter „" + a.name + "“ aufheben" : "Wissensscrolling");
    document.title = a ? a.name + " – Wissensscrolling" : "Wissensscrolling";
  }
  function setAutor(id) {
    autorFilter = id; kopf(); renderFeed();
    const u = new URL(location.href); id ? u.searchParams.set("autor", id) : u.searchParams.delete("autor");
    history.replaceState(null, "", u.pathname + u.search);
  }
  async function teilen(k) {
    const text = "„" + k.original + "“\n– " + k.autor;
    const url = location.href.split("#")[0].split("?")[0] + "#" + k.id;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(text + "\n" + url); say("Kopiert"); }
    } catch (e) {}
  }

  function karte(k) {
    const c = el("article", "card pal-" + k.autorId); c.id = k.id;
    const o = el("div", "oben");
    o.append(el("span", "thema", k.thema));
    o.append(el("blockquote", "zitat", k.original));
    const q = el("button", "quelle"); q.type = "button";
    q.setAttribute("aria-label", "Nur Zitate von " + k.autor + " zeigen");
    if (k.bild) { const im = el("img", "avatar"); im.src = k.bild; im.alt = ""; im.width = im.height = 44; q.append(im); }
    const qt = el("span", "qtext"); qt.append(el("b", null, k.autor), el("span", null, k.werk + ", " + k.jahr));
    if (k.kapitel) qt.append(el("span", null, k.kapitel));
    q.append(qt);
    q.onclick = () => setAutor(k.autorId);
    o.append(q);

    const b = el("section", "blatt");
    const alter = JETZT - k.jahr;
    b.append(el("span", "naht", "Einfach erklärt, " + alter + " Jahre später"));
    b.append(el("p", "erklaert", k.heute));
    const f = el("div", "frage"); f.append(el("span", "fz", "?"), el("p", null, k.frage)); b.append(f);

    const a = el("div", "aktionen");
    const h = el("button", "akt"); h.type = "button";
    const hz = () => { h.setAttribute("aria-pressed", String(likes.has(k.id))); h.innerHTML = icon("herz") + "<span>" + (likes.has(k.id) ? "Gemerkt" : "Merken") + "</span>"; };
    hz();
    h.onclick = () => {
      likes.has(k.id) ? likes.delete(k.id) : likes.add(k.id);
      saveLikes(); hz(); zahl(); h.classList.remove("herz-pop"); void h.offsetWidth; h.classList.add("herz-pop");
      say(likes.has(k.id) ? "Gemerkt" : "Entfernt");
    };
    const t = el("button", "akt"); t.type = "button"; t.innerHTML = icon("teilen") + "<span>Teilen</span>"; t.onclick = () => teilen(k);
    const s = el("a", "akt"); s.href = k.quelleUrl; s.target = "_blank"; s.rel = "noopener";
    s.setAttribute("aria-label", "Original lesen" + (k.ausgabe ? " (" + k.ausgabe + ")" : ""));
    s.innerHTML = icon("buch") + "<span>Original</span>";
    a.append(h, t, s); b.append(a);
    c.append(o, b);
    return c;
  }

  function renderFeed() {
    if (io) io.disconnect();
    feed.textContent = ""; feed.scrollTop = 0;
    const liste = sichtbar();
    if (!liste.length) {
      feed.append(el("div", "leer", nurGemerkt ? "Noch nichts gemerkt. Tippe unter einem Zitat auf Merken." : "Keine Zitate gefunden."));
      kopfEl.className = "kopf"; balken.style.width = "0"; return;
    }
    liste.forEach(k => feed.append(karte(k)));
    io = new IntersectionObserver((es) => es.forEach(e => {
      if (!e.isIntersecting) return;
      feed.querySelectorAll(".card.an").forEach(n => n.classList.remove("an"));
      e.target.classList.add("an");
      kopfEl.className = "kopf " + [...e.target.classList].find(x => x.startsWith("pal-"));
      const i = [...feed.children].indexOf(e.target);
      balken.style.width = ((i + 1) / liste.length * 100) + "%";
      meta();
    }), { root: feed, threshold: 0.6 });
    [...feed.children].forEach(n => io.observe(n));
    const first = feed.firstElementChild; first.classList.add("an");
    kopfEl.className = "kopf " + ([...first.classList].find(x => x.startsWith("pal-")) || "");
    requestAnimationFrame(() => document.documentElement.classList.add("anim"));
    if (location.hash.length > 1) { const z = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (z && z.parentNode === feed) z.scrollIntoView(); }
    meta();
  }

  merk.onclick = () => { nurGemerkt = !nurGemerkt; zahl(); renderFeed(); };
  titel.onclick = () => { if (autorFilter) setAutor(""); else { feed.scrollTo({ top: 0, behavior: "smooth" }); } };
  themeBtn.onclick = () => {
    const n = theme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = n;
    try { localStorage.setItem("ws-theme", n); } catch (e) {}
    themeIcon(); meta();
  };

  async function laden() {
    const idx = await (await fetch("data/index.json?v=0.8.1")).json();
    for (const id of idx.autoren) {
      const d = await (await fetch("data/" + id + ".json?v=0.8.1")).json();
      autoren.push({ id, name: d.autor });
      d.karten.forEach(k => alle.push(Object.assign({}, k, {
        autorId: id, autor: d.autor, bild: d.bild, werk: k.werk || d.werk, jahr: k.jahr || d.jahr,
        quelleUrl: /^http/.test(k.seite) ? k.seite : d.quelle_basis + k.seite
      })));
    }
    for (let i = alle.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [alle[i], alle[j]] = [alle[j], alle[i]]; }
    if (!autoren.some(a => a.id === autorFilter)) autorFilter = "";
    kopf(); zahl(); themeIcon(); renderFeed();
  }
  laden().catch(() => { feed.textContent = ""; feed.append(el("div", "leer", "Zitate konnten nicht geladen werden. Seite neu laden.")); });
})();
