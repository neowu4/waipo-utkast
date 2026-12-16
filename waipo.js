const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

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
const oppna = (ja) => { document.documentElement.classList.toggle("oppen", ja); knapp.setAttribute("aria-expanded", ja); knapp.textContent = ja ? "Stäng" : "Meny"; };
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
const DAG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], SV = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"];
const kl = (t) => t.slice(0, 5).replace(":", "."), span = ([a, b]) => `${kl(a)}–${kl(b)}`;
const el = (t, x = "", ...b) => { const e = document.createElement(t); e.append(x, ...b); return e; };
const stockholm = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "long" }).formatToParts(new Date()).map((x) => [x.type, x.value])); return { datum: `${p.year}-${p.month}-${p.day}`, dag: DAG.indexOf(p.weekday), tid: `${p.hour.replace("24", "00")}:${p.minute}` }; };

function rita(vecka, special) {
  const nu = stockholm(), helg = { ...HELG, ...special };
  const rader = [];
  vecka.forEach((t, d) => { const s = t.map(span).join("|"), f = rader.at(-1); f && f.s === s ? f.till = d : rader.push({ fran: d, till: d, s }); });
  const dl = (par) => { const l = el("dl"); par.forEach(([a, b]) => { const dd = el("dd"); b.split("|").forEach((x, i) => dd.append(...(i ? [el("br")] : []), x || "Stängt")); l.append(el("div", el("dt", a), dd)); }); return l; };
  const kommande = Object.entries(helg).filter(([d]) => d >= nu.datum && new Date(d) - new Date(nu.datum) < 30 * 864e5).sort().map(([, [n, a, b]]) => [n, a ? span([a, b]) : ""]);
  $$("[data-tider]").forEach((e) => e.replaceChildren(dl(rader.map((r) => [r.fran === r.till ? SV[r.fran] : `${SV[r.fran]}–${SV[r.till].toLowerCase()}`, r.s])), ...(kommande.length ? [el("h3", "Jul och nyår"), dl(kommande)] : [])));
  const i = $("[data-idag]"); if (!i) return;
  const h = helg[nu.datum], idag = h ? (h[1] ? [[h[1], h[2]]] : []) : vecka[nu.dag];
  const kvar = idag.filter(([, b]) => b.slice(0, 5) > nu.tid), delar = [];
  if (!kvar.length) delar.push(el("span", el("b", idag.length ? "Stängt för idag" : "Stängt idag")));
  kvar.forEach((t) => delar.push(el("span", el("b", t[1] <= "15:30" ? "Lunch idag" : t[0] >= "15" ? "Middag ikväll" : "Öppet idag"), " " + span(t))));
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
