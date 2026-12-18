const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

// Texter som skrivs av skriptet, på sidans språk.
const SPR = document.documentElement.lang.slice(0, 2);
const T = {
  sv: { stang: "Stäng", meny: "Meny", dagar: ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"], stangt: "Stängt", jul: "Jul och nyår", stangtForIdag: "Stängt för idag", stangtIdag: "Stängt idag", lunch: "Lunch idag", middag: "Middag ikväll", oppet: "Öppet idag" },
  en: { stang: "Close", meny: "Menu", dagar: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], stangt: "Closed", jul: "Christmas and New Year", stangtForIdag: "Closed for today", stangtIdag: "Closed today", lunch: "Lunch today", middag: "Dinner tonight", oppet: "Open today",
    helg: { "Julafton": "Christmas Eve", "Juldagen": "Christmas Day", "Annandag jul": "Boxing Day", "Söndag 27 december": "Sunday 27 December", "Nyårsafton": "New Year's Eve", "Nyårsdagen": "New Year's Day", "Söndag 3 januari": "Sunday 3 January", "Trettondedag jul": "Epiphany, 6 January" } },
  zh: { stang: "关闭", meny: "菜单", dagar: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"], stangt: "休息", jul: "圣诞和新年", stangtForIdag: "今日已打烊", stangtIdag: "今日休息", lunch: "今日午餐", middag: "今晚晚餐", oppet: "今日营业",
    helg: { "Julafton": "12月24日 平安夜", "Juldagen": "12月25日 圣诞节", "Annandag jul": "12月26日", "Söndag 27 december": "12月27日 周日", "Nyårsafton": "12月31日 跨年夜", "Nyårsdagen": "1月1日 元旦", "Söndag 3 januari": "1月3日 周日", "Trettondedag jul": "1月6日 主显节" } },
}[SPR];
// Byter man språk stannar man i samma bok eller på samma ställe.
$$("[data-sprak]").forEach((a) => a.addEventListener("click", () => { a.hash = location.hash; }));

const topp = $(".topp"), knapp = $(".menyknapp");
const skroll = () => topp.classList.toggle("ner", scrollY > 60);
addEventListener("scroll", skroll, { passive: true }); skroll();

// Startsidan: menyraden glider undan på väg ner och kommer tillbaka på väg upp.
let forra = scrollY;
addEventListener("scroll", () => {
  if (Math.abs(scrollY - forra) < 6) return;
  topp.classList.toggle("gomd", scrollY > forra && scrollY > 120 && !document.documentElement.classList.contains("oppen"));
  forra = scrollY;
}, { passive: true });
const oppna = (ja) => { document.documentElement.classList.toggle("oppen", ja); knapp.setAttribute("aria-expanded", ja); knapp.textContent = ja ? T.stang : T.meny; };
knapp.onclick = () => oppna(knapp.getAttribute("aria-expanded") !== "true");
$("#lankar").onclick = (e) => e.target.closest("a") && oppna(false);
addEventListener("keydown", (e) => e.key === "Escape" && oppna(false));

$$("[data-val]").forEach((b) => b.onclick = () => {
  $$("[data-val]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  $$("[data-lista]").forEach((l) => l.hidden = l.dataset.lista !== b.dataset.val);
});


/* Öppettider från Loco (backoffice). Det som står i HTML:en visas tills svaret kommer.
   Helgdagarna är inte inlagda i Loco än, så de ligger här tills de är det. */
const HELG = { "2026-12-24": ["Julafton"], "2026-12-25": ["Juldagen", "17:00", "23:00"], "2026-12-26": ["Annandag jul", "17:00", "23:00"], "2026-12-27": ["Söndag 27 december"], "2026-12-31": ["Nyårsafton", "17:00", "24:00"], "2027-01-01": ["Nyårsdagen", "17:00", "22:00"], "2027-01-03": ["Söndag 3 januari"], "2027-01-06": ["Trettondedag jul", "12:00", "21:00"] };
const DAG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const kl = (t) => SPR === "sv" ? t.slice(0, 5).replace(":", ".") : t.slice(0, 5), span = ([a, b]) => `${kl(a)}–${kl(b)}`;
const el = (t, x = "", ...b) => { const e = document.createElement(t); e.append(x, ...b); return e; };
const stockholm = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "long" }).formatToParts(new Date()).map((x) => [x.type, x.value])); return { datum: `${p.year}-${p.month}-${p.day}`, dag: DAG.indexOf(p.weekday), tid: `${p.hour.replace("24", "00")}:${p.minute}` }; };

function rita(vecka, special) {
  const nu = stockholm(), helg = { ...HELG, ...special };
  const rader = [];
  vecka.forEach((t, d) => { const s = t.map(span).join("|"), f = rader.at(-1); f && f.s === s ? f.till = d : rader.push({ fran: d, till: d, s }); });
  const dl = (par) => { const l = el("dl"); par.forEach(([a, b]) => { const dd = el("dd"); b.split("|").forEach((x) => dd.append(el("span", x || T.stangt), " ")); l.append(el("div", el("dt", a), dd)); }); return l; };
  const kommande = Object.entries(helg).filter(([d]) => d >= nu.datum && new Date(d) - new Date(nu.datum) < 30 * 864e5).sort().map(([, [n, a, b]]) => [T.helg?.[n] ?? n, a ? span([a, b]) : ""]);
  $$("[data-tider]").forEach((e) => e.replaceChildren(dl(rader.map((r) => [r.fran === r.till ? T.dagar[r.fran] : `${T.dagar[r.fran]}–${SPR === "sv" ? T.dagar[r.till].toLowerCase() : T.dagar[r.till]}`.replace(/(\w{3})\w+day\b|(\w{3})day\b/g, (x, a, c) => SPR === "en" ? a ?? c : x), r.s])), ...(kommande.length ? [el("div", el("h3", T.jul), dl(kommande))] : [])));
  const i = $("[data-idag]"); if (!i) return;
  const h = helg[nu.datum], idag = h ? (h[1] ? [[h[1], h[2]]] : []) : vecka[nu.dag];
  const kvar = idag.filter(([, b]) => b.slice(0, 5) > nu.tid), delar = [];
  if (!kvar.length) delar.push(el("span", el("b", idag.length ? T.stangtForIdag : T.stangtIdag)));
  kvar.forEach((t) => delar.push(el("span", el("b", t[1] <= "15:30" ? T.lunch : t[0] >= "15" ? T.middag : T.oppet), " " + span(t))));
  i.replaceChildren(...delar, el("span", "Jakobsbergsgatan 15, Stockholm"));
}
if ($("[data-tider],[data-idag]")) fetch("https://api.thelocoapp.com/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: '{restaurant(id:"34lTfdVyoK"){openingHours{periods{open{day time} close{day time}}} specialOpeningHours{name dateRange{start end} periods{open{day time} close{day time}}}}}' }) })
  .then((r) => r.json()).then(({ data: { restaurant: r } }) => {
    const p = r.openingHours?.periods ?? []; if (!p.length) return;
    const vecka = DAG.map((d) => p.filter((x) => x.open.day === d && x.close).map((x) => [x.open.time, x.close.time]).sort());
    const special = {};
    for (const s of r.specialOpeningHours ?? []) { if (!s.dateRange) continue; const x = s.periods?.[0]; for (let d = new Date(s.dateRange.start.slice(0, 10) + "T12:00Z"), n = 0; d.toISOString().slice(0, 10) <= s.dateRange.end.slice(0, 10) && n < 60; d.setUTCDate(d.getUTCDate() + 1), n++) special[d.toISOString().slice(0, 10)] = x?.close ? [s.name, x.open.time, x.close.time] : [s.name]; }
    rita(vecka, special);
  }).catch(() => {});

/* ---- Besöksstatistik och annonsmätning ----
   Samma koder som gamla waipo.se: Google Tag Manager GTM-T63QZT och Facebook-pixeln 177061552841595.
   De laddas bara om besökaren har sagt ja (GDPR). Svaret sparas i webbläsaren; "Cookies" i sidfoten frågar igen. */
const MATNING = { gtm: "GTM-T63QZT", pixel: "177061552841595" }, KAKNYCKEL = "waipo-samtycke";
const KT = {
  sv: ["Cookies", "Vi vill se hur sajten används och mäta våra annonser på Google och Facebook. Du väljer, och kan ändra dig under Cookies längst ner.", "Tillåt", "Avböj"],
  en: ["Cookies", "We'd like to see how the site is used and measure our ads on Google and Facebook. Your choice, and you can change it under Cookies at the bottom.", "Allow", "Decline"],
  zh: ["Cookie", "我们希望了解网站的使用情况，并衡量我们在 Google 和 Facebook 上的广告效果。由您决定，之后可在页面底部的 Cookie 设置中更改。", "允许", "拒绝"],
}[SPR];
let matningLaddad = false, kaksvar = null;
try { kaksvar = localStorage.getItem(KAKNYCKEL); } catch {}
function laddaMatning() {
  if (matningLaddad) return; matningLaddad = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const g = document.createElement("script"); g.async = true; g.src = "https://www.googletagmanager.com/gtm.js?id=" + MATNING.gtm; document.head.append(g);
  const f = (window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); });
  if (!window._fbq) window._fbq = f; f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
  const p = document.createElement("script"); p.async = true; p.src = "https://connect.facebook.net/en_US/fbevents.js"; document.head.append(p);
  f("init", MATNING.pixel); f("track", "PageView");
}
function fragaOmKakor() {
  if ($(".kakor")) return;
  const ruta = document.createElement("div"); ruta.className = "kakor"; ruta.setAttribute("role", "dialog"); ruta.setAttribute("aria-labelledby", "kak-rubrik");
  ruta.innerHTML = `<div class="kak-topp"><span class="kak-sigill" lang="zh" aria-hidden="true">外婆</span><p class="kak-rubrik" id="kak-rubrik"></p></div><p class="kak-text"></p><div class="kak-val"><button type="button" class="kak-nej"></button><button type="button" class="kak-ja"></button></div>`;
  $(".kak-rubrik", ruta).textContent = KT[0]; $(".kak-text", ruta).textContent = KT[1]; $(".kak-ja", ruta).textContent = KT[2]; $(".kak-nej", ruta).textContent = KT[3];
  const svara = (ja) => {
    try { localStorage.setItem(KAKNYCKEL, ja ? "ja" : "nej"); } catch {}
    ruta.classList.remove("syns"); setTimeout(() => ruta.remove(), 400);
    if (ja) laddaMatning(); else if (matningLaddad) location.reload();
  };
  $(".kak-ja", ruta).onclick = () => svara(true); $(".kak-nej", ruta).onclick = () => svara(false);
  document.body.append(ruta);
  // Rutan glider upp en stund efter att sidan visats, så att den inte är det första man ser.
  setTimeout(() => ruta.classList.add("syns"), kaksvar === null ? 900 : 30);
}
if (kaksvar === "ja") laddaMatning(); else if (kaksvar !== "nej") fragaOmKakor();
$$("[data-kakor]").forEach((b) => (b.onclick = () => { kaksvar = "visad"; fragaOmKakor(); }));
