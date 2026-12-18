/* Fyra menyböcker på en hylla. Texten hämtas från listan i sidan, så att menyn bara finns på ett ställe
   och går att läsa även utan JavaScript. Sidorna fylls efter hur mycket som får plats. */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const ny = (tag, klass = "", ...barn) => { const e = document.createElement(tag); if (klass) e.className = klass; e.append(...barn); return e; };

function startaMeny() {
  const rum = $("[data-bok]"), bok = $(".bok"), lista = $("[data-lista-vy]"), flikar = $$("[role=tab]"), vegan = $("[data-vegan-val]"), lage = $("[data-lage]");
  const namn = Object.fromEntries(flikar.map((f) => [f.getAttribute("aria-controls"), f.textContent]));
  let sidor = [], blad = [], vant = 0, enkel = false, rulla = false, latt = false, spar = null, mal = null, somBok = false, rord = false, kap = flikar[0].getAttribute("aria-controls");
  const T = { sv: ["Som bok", "Som lista", (a, b) => `Sida ${a} av ${b}`], en: ["As a book", "As a list", (a, b) => `Page ${a} of ${b}`], zh: ["书本显示", "列表显示", (a, b) => `第 ${a} 页，共 ${b} 页`] }[document.documentElement.lang.slice(0, 2)];

  /* ---- Sidorna i den bok som är öppen ---- */
  const bildsida = (e) => { const u = $(".uppdukas", e); if (u) return ny("div", "sida platt uppdukad", ny("div", "ram"), ny("div", "dukning", u.content.cloneNode(true))); const s = ny("div", "sida platt", bild(e)); if (e.dataset.text) s.append(ny("p", "", e.dataset.text)); s.append(ny("div", "ram")); return s; };
  const bild = (e, klass) => { const b = ny("img", klass); b.src = e.dataset.platt; b.alt = e.dataset.alt; return b; };
  const kopia = (l) => { const k = l.cloneNode(true); $$("img", k).forEach((b) => { b.loading = "eager"; }); return k; };

  function fyll() {
    const kort = document.getElementById(kap), prov = ny("div", "sida"), ut = [];
    prov.style.cssText = "visibility:hidden;width:var(--bw)"; bok.append(prov);
    let inne;
    const oppna = () => { inne = ny("div", "inne"); prov.replaceChildren(inne); };
    let dukat = null;
    const klar = (klass = "") => { const s = ny("div", "sida " + klass, inne, ny("div", "ram")); if (dukat) { s.classList.add("dukad"); s.append(ny("div", "dukning", dukat)); dukat = null; } ut.push(s); inne = null; };
    const ryms = () => inne.scrollHeight <= inne.clientHeight;
    const forsok = (...e) => { inne.append(...e); if (ryms()) return true; e.forEach((x) => x.remove()); return false; };
    const vanster = () => ut.length % 2 === 0;

    const val = $(".menyval", kort);
    if (val && !veganNu()) { ut.push(bildsida(val)); oppna(); inne.append(val.cloneNode(true)); klar(); }
    for (const g of $$(".grupp", kort)) {
      const rader = $$("li", g).filter((l) => !veganNu() || "vegan" in l.dataset); if (!rader.length) continue;
      const huvud = () => { const d = ny("div", "huvud", ny("h3", "", $("h3", g).textContent)), z = ny("span", "", $("header span", g).textContent); z.lang = "zh"; z.ariaHidden = "true"; d.append(z); const om = $("header p", g); if (om) d.append(ny("p", "om", om.textContent)); return d; };
      const listan = (l) => ny("ul", l.length < 5 && !g.dataset.platt ? "luftig" : "", ...l.map(kopia));
      const harBild = g.dataset.platt && (!veganNu() || g.id === "vegan");
      // Tallrikarna ställs under rätterna om det finns plats kvar på sidan.
      const mall = !veganNu() && $(".dukas", g);
const duka = (...fore) => mall && [1, 0.88, 0.76].some((d) => {
        // Tallrikarna når 48 px mindre in i textytan än sin fulla höjd, eftersom de börjar vid papperskanten.
        const plats = ny("div"); plats.style.height = `calc(var(--bw)*${(mall.dataset.hojd * d) / 100} - 40px)`;
        inne.classList.add("tat"); if (!forsok(...fore, plats)) { inne.classList.remove("tat"); return false; }
        dukat = mall.content.cloneNode(true); $$("img", dukat).forEach((b) => b.style.setProperty("--d", d)); return true;
      });
      // En liten avdelning utan egen bild får dela sida med den förra.
      if (inne) { if (!harBild && forsok(huvud(), listan(rader))) continue; klar(); }
      // Stor bild på vänstersidan med rätterna mitt emot. Annars ligger bilden överst på sidan, om den får plats.
      const stor = harBild && (enkel || vanster()) && rader.length > 4;
      if (stor) ut.push(bildsida(g));
      oppna();
      if (duka(huvud(), listan(rader))) continue;
      if (harBild && !stor && forsok(bild(g, "band"), huvud(), listan(rader))) continue;
      if (harBild && !stor && enkel) ut.push(bildsida(g));
      if (forsok(huvud(), listan(rader))) continue;
      inne.append(huvud());
      let ul = ny("ul"); inne.append(ul);
      rader.forEach((l, n) => {
        const k = kopia(l); ul.append(k); if (ryms()) return;
        // Den sista rätten tar med sig den före, så att ingen rätt står ensam.
        const med = n === rader.length - 1 && ul.children.length > 3 ? ul.children[ul.children.length - 2] : null;
        k.remove(); med?.remove(); klar(); oppna(); ul = ny("ul", "", ...(med ? [med] : []), k); inne.append(ul);
      });
      duka();
    }
    // Slutar boken jämnt får sista sidan avslutningen längst ner, annars en egen sida.
    if (inne && (enkel || ut.length % 2) && !dukat) forsok(ny("div", "avslut", $("#slutsida").content.cloneNode(true)));
    if (inne) klar();
    if (!enkel && ut.length % 2) { inne = ny("div", "inne", $("#slutsida").content.cloneNode(true)); klar("slutsida"); }
    prov.remove();
    return ut;
  }

  function bygg(behall) {
    const vw = document.documentElement.clientWidth, hojd = innerHeight, andel = behall && blad.length ? vant / blad.length : 0;
    enkel = vw <= 1180;
    const mobil = enkel && (vw <= 900 || matchMedia("(pointer:coarse)").matches);
    // Två sätt att bläddra på mobilen, för att jämföra: svep i sidled (standard) eller ?bok=vand, där sidan vänds
    // som i en bok men lätt: bara de närmaste sidorna finns, och ingenting ritas om medan sidan vänds.
    latt = mobil && new URLSearchParams(location.search).get("bok") === "vand";
    rulla = mobil && !latt;
    // På mobilen ska hela sidan och knapparna under den synas utan att man skrollar.
    const ledigt = hojd - (rum.getBoundingClientRect().top + scrollY) - 92;
    // Uppslagen har ett fast format, som en tryckt meny, och skalas till fönstret. Då ser de likadana ut på alla datorer.
    // På mindre skärmar visas en sida i taget och texten får flöda efter skärmen.
    const bh = rulla ? Math.round(Math.max(460, Math.min(ledigt, 760))) : enkel ? Math.round(Math.max(480, Math.min(hojd - 222, 760))) : 676, bw = enkel ? Math.min(vw - 48, 540) : 540;
    const skala = enkel ? 1 : Math.max(0.84, Math.min((hojd - 226) / bh, (vw - 274) / 2 / bw, 1.25));
    bok.style.zoom = skala;
    rum.style.setProperty("--bw", bw + "px"); rum.style.setProperty("--bh", bh + "px");
    bok.className = `bok stilla o-${kap}${enkel ? " enkel" : ""}${latt ? " latt" : ""}`;
    const kanter = [ny("div", "kant v"), ny("div", "kant h")]; bok.replaceChildren(...kanter);
    const inre = fyll();
    const fram = ny("div", "sida parm", $("#omslag-" + kap).content.cloneNode(true)), baksida = ny("div", "sida parm", $("#omslag-" + kap).content.cloneNode(true));
    $$(".slip,.titel", baksida).forEach((e) => e.remove());
    // Eget id på baksidans mönster, annars försvinner det när framsidan göms.
    const m = $("pattern", baksida); m.id += "-bak"; $(".vagg>rect", baksida).setAttribute("fill", `url(#${m.id})`);
    sidor = [fram, ...inre, baksida]; fram.onclick = () => ga(1, true);
    const tecken = document.getElementById(kap).dataset.tecken;
    sidor.forEach((s, i) => { if (s.matches(".parm,.platt,.slutsida")) return; const m = ny("span", "marg", tecken); m.lang = "zh"; m.ariaHidden = "true"; s.append(m, ny("span", "nr", String(i))); });
    // På mobilen bläddrar man genom att svepa i sidled, som i en bildkarusell. Webbläsaren sköter rörelsen själv,
    // så den följer fingret utan att hacka, och bilderna ritas inte om i 3D medan sidan vänds.
    if (rulla) {
      bok.classList.add("rulla"); kanter[0].remove();
      spar = ny("div", "spar", ...sidor); bok.append(spar); blad = sidor;
      vant = behall ? Math.min(Math.round(andel * blad.length), sist()) : 0; mal = null;
      spar.scrollLeft = vant * spar.clientWidth;
      spar.addEventListener("scroll", () => { const n = Math.round(spar.scrollLeft / spar.clientWidth); if (mal !== null) { if (n === mal) mal = null; return; } if (n !== vant) { vant = n; markera(); } }, { passive: true });
      spar.addEventListener("touchstart", () => { rord = true; mal = null; }, { passive: true });
      markera(); requestAnimationFrame(() => bok.classList.remove("stilla"));
      return;
    }
    spar = null;
    blad = [];
    if (enkel) blad = sidor.map((s) => ny("div", "blad", s, ny("div", "sida bak")));
    else for (let i = 0; i < sidor.length; i += 2) { sidor[i + 1].classList.add("bak"); blad.push(ny("div", "blad", sidor[i], sidor[i + 1])); }
    bok.append(...blad);
    vant = behall ? Math.round(andel * blad.length) : 0; if (behall && vant > sist()) vant = sist();
    lagg(); bok.offsetWidth; requestAnimationFrame(() => bok.classList.remove("stilla"));
  }

  /* ---- Bläddra ---- */
  const sist = () => blad.length - (enkel ? 1 : 0);
  const synliga = () => enkel ? [sidor[vant]] : [sidor[vant * 2 - 1], sidor[vant * 2]].filter(Boolean);
  const lutning = (b, i, v) => { b.style.transform = latt ? `rotateY(${v}deg)` : `translateZ(${(i < vant ? i : blad.length - i) * 0.4}px) rotateY(${v}deg)`; };
  // Den lätta boken ligger platt, så ordningen mellan bladen sätts med z-index. Bladet som vänds ligger överst tills det landat.
  const lager = (i) => String(i < vant ? i + 1 : blad.length - i + 1);
  // Blad som är i rörelse ligger över alla andra, det senast startade överst, tills de landat.
  const rorlig = new Set(); let senast = 1000;
  const lyft = (b, i) => { rorlig.add(i); b.style.display = ""; b.style.willChange = "transform"; b.style.zIndex = String(++senast); clearTimeout(b.klocka); b.klocka = setTimeout(() => landat(b, i), 1600); };
  function landat(b, i) {
    clearTimeout(b.klocka); rorlig.delete(i); b.style.transitionDuration = b.style.transitionTimingFunction = "";
    b.style.zIndex = lager(i); if (Math.abs(i - vant) > 2) b.style.display = "none"; if (Math.abs(i - vant) > 1) b.style.willChange = "";
  }

  function lagg(fran = vant) {
    if (rulla) {
      if (fran !== vant) { mal = vant; spar.scrollTo({ left: vant * spar.clientWidth, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
      return markera();
    }
    const hopp = Math.abs(vant - fran);
    blad.forEach((b, i) => {
      const flyttas = i >= Math.min(vant, fran) && i < Math.max(vant, fran);
      const tur = vant > fran ? i - fran : fran - 1 - i;
      b.style.transitionDelay = flyttas && hopp > 1 ? `${tur * Math.min(70, 420 / hopp)}ms` : "0ms";
      lutning(b, i, i < vant ? -180 : 0);
      if (latt) {
        // Två blad åt varje håll finns färdigritade, så att nästa sida aldrig behöver ritas just när den ska visas.
        const nara = Math.abs(i - vant);
        if (flyttas) lyft(b, i);
        else if (!rorlig.has(i)) { b.style.display = nara < 3 ? "" : "none"; b.style.zIndex = lager(i); b.style.willChange = nara < 2 ? "transform" : ""; }
        if (nara < 4) $$("img", b).forEach((x) => x.decode?.().catch(() => {}));
        b.ontransitionend = (e) => { if (e.target === b && e.propertyName === "transform") landat(b, i); };
      }
      else b.style.visibility = flyttas || Math.abs(i - vant) < 3 ? "" : "hidden";
    });
    markera();
  }
  function markera() {
    const syns = synliga();
    sidor.forEach((s) => { s.inert = !syns.includes(s); });
    bok.classList.toggle("stangd", vant === 0); bok.classList.toggle("slut", !enkel && vant === blad.length);
    $("[data-bak]").disabled = vant === 0; $("[data-fram]").disabled = vant === sist();
    bok.style.setProperty("--tjock", "6px");
    if (!rulla) $(".kant.v").style.setProperty("--tjock", 2 + Math.round((8 * vant) / blad.length) + "px"); $(".kant.h").style.setProperty("--tjock", 2 + Math.round((8 * (blad.length - vant)) / blad.length) + "px");
    const nr = syns.map((s) => sidor.indexOf(s)).filter((n) => n > 0 && n < sidor.length - 1);
    $(".sidnr").textContent = nr.length ? T[2](nr.join("–"), sidor.length - 2) : namn[kap];
  }
  function ga(till, anvandare) { if (anvandare) rord = true; const n = Math.max(0, Math.min(sist(), till)); if (n === vant) return; const f = vant; vant = n; lagg(f); }

  $("[data-bak]").onclick = () => ga(vant - 1, true);
  $("[data-fram]").onclick = () => ga(vant + 1, true);
  addEventListener("keydown", (e) => { if (!somBok || e.target.closest("input,[role=tab]")) return; if (e.key === "ArrowRight") ga(vant + 1, true); if (e.key === "ArrowLeft") ga(vant - 1, true); });

  // På pekskärm följer bladet fingret. Bladet låses vid första rörelsen, och ett snabbt svep räcker för att vända.
  let drag = null;
  const vinkel = (d, del) => d.fram ? -180 * del : -180 + 180 * del;
  bok.addEventListener("touchstart", (e) => { if (!rulla && e.touches.length === 1) drag = { x: e.touches[0].clientX, dx: 0, t: performance.now(), px: 0, pt: performance.now(), i: null, del: 0 }; }, { passive: true });
  bok.addEventListener("touchmove", (e) => {
    if (!drag) return;
    drag.px = drag.dx; drag.pt = drag.t; drag.dx = e.touches[0].clientX - drag.x; drag.t = performance.now();
    if (drag.i === null) {
      if (Math.abs(drag.dx) < 8) return;
      const fram = drag.dx < 0, i = fram ? vant : vant - 1; if (i < 0 || (fram && vant === sist())) { drag = null; return; }
      rord = true; drag.i = i; drag.fram = fram; const b = blad[i];
      b.style.visibility = ""; b.style.transition = "none"; if (latt) lyft(b, i);
    }
    drag.del = Math.max(0, Math.min(1, (drag.fram ? -drag.dx : drag.dx) / (bok.clientWidth * 0.95)));
    lutning(blad[drag.i], drag.i, vinkel(drag, drag.del));
  }, { passive: true });
  const slapp = () => {
    const d = drag; drag = null; if (!d || d.i === null) return;
    const b = blad[d.i], fart = (d.dx - d.px) / Math.max(8, d.t - d.pt), mot = d.fram ? -fart : fart;
    const vand = d.del > 0.35 || (d.del > 0.04 && mot > 0.3);
    // Bladet fortsätter från där fingret släppte det och bromsar in mjukt. Även ett snabbt svep får minst 0,6 s, så att sidan hinner falla som papper.
    const kvar = vand ? 1 - d.del : d.del;
    b.style.transition = ""; if (latt) { b.style.transitionDuration = (vand ? 0.6 + 0.6 * kvar : Math.max(0.35, 0.7 * kvar)) + "s"; b.style.transitionTimingFunction = "cubic-bezier(.3,.25,.25,1)"; }
    b.offsetWidth;
    if (vand) ga(vant + (d.fram ? 1 : -1), true); else { if (latt) lyft(b, d.i); lagg(); }
  };
  bok.addEventListener("touchend", slapp); bok.addEventListener("touchcancel", slapp);

  /* ---- Hylla, bok eller lista ---- */
  const hylla = $("[data-hylla]"), tillHylla = $("[data-till-hylla]");
  let vy = "hylla";
  const harVegan = () => !!$("[data-vegan]", document.getElementById(kap));
  function veganNu() { return vegan.checked && harVegan(); }

  function visa(nyVy, nyttKap = kap) {
    document.body.classList.toggle("laser", nyVy !== "hylla");
    vy = nyVy; kap = nyttKap; somBok = vy === "bok";
    hylla.hidden = vy !== "hylla"; rum.hidden = !somBok; lista.hidden = vy !== "lista";
    $(".flikar").hidden = vy === "hylla"; tillHylla.hidden = vy === "hylla"; vegan.closest("label").hidden = vy === "hylla" || !harVegan();
    lage.textContent = vy === "lista" ? T[0] : T[1];
    flikar.forEach((f) => { const pa = f.getAttribute("aria-controls") === kap; f.setAttribute("aria-selected", pa); f.tabIndex = pa ? 0 : -1; });
    if (somBok) bygg(false);
    if (vy === "lista") {
      $$(".kort").forEach((k) => { k.hidden = k.id !== kap; });
      $$("li", document.getElementById(kap)).forEach((l) => { l.hidden = veganNu() && !("vegan" in l.dataset); });
      $$(".grupp", document.getElementById(kap)).forEach((g) => { g.hidden = !$$("li", g).some((l) => !l.hidden); });
    }
  }
  let oppnare;
  const slaUpp = (vanta) => { clearTimeout(oppnare); rord = false; oppnare = setTimeout(() => { if (somBok && !rord) ga(1); }, vanta); };
  function oppnaBok(k) {
    const pa = $(`.hylla a[href="#${k}"] .omslag`), mjukt = document.startViewTransition && vy === "hylla" && !matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (!mjukt) { visa("bok", k); return slaUpp(550); }
    // Boken lyfts från hyllan och läggs på bordet.
    pa.style.viewTransitionName = "bok";
    const t = document.startViewTransition(() => { pa.style.viewTransitionName = ""; visa("bok", k); sidor[0].style.viewTransitionName = "bok"; scrollTo(0, 0); });
    t.ready.catch(() => {}); t.finished.finally(() => { sidor[0].style.viewTransitionName = ""; slaUpp(150); });
  }
  const tillAdress = () => { const h = location.hash.slice(1); if (h in namn) { if (vy === "lista") visa("lista", h); else if (vy !== "bok" || h !== kap) oppnaBok(h); } else visa("hylla"); scrollTo(0, 0); };
  addEventListener("hashchange", tillAdress);
  const ateranvand = (url) => { history.pushState(null, "", url); tillAdress(); };
  flikar.forEach((f, i) => {
    f.onclick = () => ateranvand("#" + f.getAttribute("aria-controls"));
    f.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = flikar[(i + d + flikar.length) % flikar.length]; n.click(); n.focus(); } };
  });
  addEventListener("popstate", tillAdress);
  tillHylla.onclick = () => { vy = "hylla"; ateranvand(location.pathname + location.search); };
  vegan.onchange = () => { visa(vy); if (somBok) slaUpp(80); };
  lage.hidden = false; lage.onclick = () => { if (vy === "lista") { visa("bok"); slaUpp(350); } else visa("lista"); };

  let bredd = innerWidth, hojd = innerHeight, vanta;
  addEventListener("resize", () => { clearTimeout(vanta); vanta = setTimeout(() => {
    // Mobilens adressfält ändrar höjden lite när man skrollar; det ska inte bygga om boken.
    if (somBok && (innerWidth !== bredd || Math.abs(innerHeight - hojd) > 130)) { bredd = innerWidth; hojd = innerHeight; bygg(true); }
  }, 180); });

  visa("hylla");
  document.fonts.ready.then(() => { if (location.hash.slice(1) in namn) tillAdress(); });
}
startaMeny();
