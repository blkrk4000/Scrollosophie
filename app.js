(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);
  const feed = $("feed"), toast = $("toast"), merk = $("merk"), themeBtn = $("theme"), titel = $("titel");
  const KEY = "ws-likes";
  const HUES = { "Glück":"#f2b45c","Gesundheit":"#6fd08c","Geld":"#e0b341","Ansehen":"#ff9e64","Arbeit":"#6fd08c",
    "Zeit":"#8aa4ff","Leben":"#c792ea","Einsamkeit":"#7cc4ff","Menschen":"#ff8fa3","Gelassenheit":"#5fd3c4",
    "Wahrheit":"#9ad1ff" };
  let alle = [], autoren = [], autorFilter = (params.get("autor") || "").toLowerCase(), nurGemerkt = false;
  let likes = new Set();

  try { likes = new Set(JSON.parse(localStorage.getItem(KEY) || localStorage.getItem("ws-likes-schopenhauer") || "[]")); } catch (e) {}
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
  const zahl = () => { $("merkzahl").textContent = likes.size; };

  function sichtbar() {
    return alle.filter(k => (!autorFilter || k.autorId === autorFilter) && (!nurGemerkt || likes.has(k.id)));
  }
  function kopf() {
    const a = autoren.find(x => x.id === autorFilter);
    titel.textContent = a ? a.name + " ✕" : "Wissensscrolling";
    titel.setAttribute("aria-label", a ? "Autorenfilter aufheben" : "Wissensscrolling");
    document.title = a ? a.name + " · Wissensscrolling" : "Wissensscrolling";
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
      if (navigator.share) { await navigator.share({ title: "Wissensscrolling", text, url }); return; }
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
    const src = el("button", "src", k.autor + " · " + (k.werk ? k.werk + " · " : "") + k.kapitel);
    src.type = "button";
    src.setAttribute("aria-label", "Nur Zitate von " + k.autor + " zeigen");
    src.addEventListener("click", () => setAutor(k.autorId));
    c.append(src);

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
    q.href = k.quelleUrl; q.target = "_blank"; q.rel = "noopener";
    q.setAttribute("aria-label", "Originaltext lesen");
    a.append(herz, share, q);
    c.append(a);
    return c;
  }

  function renderFeed() {
    const liste = sichtbar();
    feed.replaceChildren();
    if (!liste.length) {
      feed.append(el("div", "leer", nurGemerkt
        ? "Noch nichts gemerkt. Tippe bei einem Zitat auf das Herz." : "Keine Zitate."));
      return;
    }
    liste.forEach((k, i) => feed.append(karte(k, i, liste.length)));
    feed.scrollTop = 0;
  }

  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  merk.addEventListener("click", () => {
    nurGemerkt = !nurGemerkt;
    merk.setAttribute("aria-pressed", String(nurGemerkt));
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
  titel.addEventListener("click", () => { if (autorFilter) setAutor(""); });

  async function start() {
    try {
      const idx = await (await fetch("data/index.json", { cache: "no-cache" })).json();
      const dateien = await Promise.all(idx.autoren.map(async (id) => {
        const r = await fetch("data/" + id + ".json", { cache: "no-cache" });
        if (!r.ok) throw new Error(id);
        return [id, await r.json()];
      }));
      for (const [id, d] of dateien) {
        autoren.push({ id, name: d.autor });
        for (const k of d.karten) {
          const seite = k.seite || "";
          alle.push(Object.assign({}, k, {
            autorId: id, autor: d.autor,
            werk: k.werk || "",
            quelleUrl: /^https?:/.test(seite) ? seite : (d.quelle_basis || "") + seite
          }));
        }
      }
    } catch (e) {
      feed.append(el("div", "leer", "Daten konnten nicht geladen werden."));
      return;
    }
    if (!autoren.some(a => a.id === autorFilter)) autorFilter = "";
    shuffle(alle);
    kopf(); zahl(); renderFeed();
    const ziel = location.hash.slice(1);
    if (ziel && document.getElementById(ziel)) document.getElementById(ziel).scrollIntoView();
  }
  start();
})();
