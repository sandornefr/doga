// IKT Témaoldal – közös kód a tanári (beadasok.html) és a tanulói (temaoldal.html) oldalnak:
// az előellenőrzés a pontozó szerint (feltöltött fájlokra és github.io oldalra), a pontozó-táblázat
// és a „Megnézem” nézegető. Az oldal adja: API, AUTH, OLDALAK, H2_SORREND, esc, TEMAK, temak,
// beadasok, ellenorzes, sorFrissit, listaRajz, csoportNev, temaNev. A tanulói oldalon IKT_TANULO = true:
// ott a nézegető csak olvasható, a visszajelzést megjeleníti (nem szerkeszti).
(function () {
  if (document.getElementById('nz')) return;
  const d = document.createElement('div');
  d.innerHTML = `<div id="nz" class="nz" hidden>
  <div class="nz-fej">
    <span id="nz-nev" class="nz-cim"></span>
    <span id="nz-forras" class="nz-forras-valto"></span>
    <a id="nz-uj" href="#" target="_blank" rel="noopener" class="nz-uj"><i class="fas fa-up-right-from-square"></i> Megnyitás új lapon</a>
    <button class="nz-x" onclick="nzBezar()" title="Bezárás (Esc)"><i class="fas fa-xmark"></i></button>
  </div>
  <div class="nz-test">
    <nav id="nz-fajlok" class="nz-fajlok"></nav>
    <section class="nz-kozep">
      <div id="nz-fulek" class="nz-fulek">
        <button data-f="kod" class="aktiv" onclick="nzFul('kod')"><i class="fas fa-code"></i> Kód</button>
        <button data-f="kinezet" onclick="nzFul('kinezet')"><i class="fas fa-desktop"></i> Kinézet</button>
      </div>
      <div id="nz-kod" class="nz-kod"></div>
      <div id="nz-kinezet" class="nz-kinezet" hidden>
        <iframe id="nz-iframe" sandbox="allow-same-origin allow-popups" referrerpolicy="no-referrer" scrolling="no" title="A tanuló oldala"></iframe>
        <div id="nz-kep" class="nz-kep" hidden></div>
      </div>
    </section>
    <aside id="nz-pont" class="nz-pont"></aside>
  </div>
</div>`;
  document.body.appendChild(d.firstElementChild);
})();

const ghEll = {};   // beadás id → a GitHubos ellenőrzés eredménye
async function futtat(b, mod) {
  if (mod === 'github') {
    const alap = githubAlap(b.githubUrl);
    ghEll[b.id] = alap ? { fut: true } : { hiba: 'A cím nem https://….github.io/… alakú: ' + b.githubUrl };
    sorFrissit(b);
    if (!alap) return;
    try {
      const forras = forrasGithub(alap);
      ghEll[b.id] = await ellenoriz(b, forras);
      // Átmeneti hiba (pl.: 503, hálózat): nem hiányzó fájl – nincs belőle pont, újra kell próbálni.
      if (forras.atmeneti()) ghEll[b.id] = { hiba: 'A GitHub most nem válaszolt rendesen (átmeneti hiba) – próbáld újra kicsit később.', atmeneti: true };
      else if (!(await forras.letezik('index.html')))
        ghEll[b.id].figyel = 'Ezen a címen nem található az index.html sem – lehet, hogy rossz a cím, vagy a GitHub Pages nincs bekapcsolva.';
    }
    catch (e) { ghEll[b.id] = { hiba: 'Nem sikerült letölteni a GitHubról: ' + e.message }; }
  } else {
    const forras = forrasFajlok(b);
    ellenorzes[b.id] = await ellenoriz(b, forras);
    if (forras.atmeneti()) ellenorzes[b.id].atmeneti = 'Néhány fájlt most nem sikerült letölteni a szerverről (átmeneti hiba) – az eredmény hiányos, próbáld újra.';
  }
  sorFrissit(b);
}

function tablaRajz(e) {
  return `<table class="ell"><thead><tr><th>#</th><th>Szempont</th><th>Eredmény</th><th>Pont</th></tr></thead><tbody>
    ${e.sorok.map((s, i) => `<tr><td class="p">${i + 1}</td><td>${esc(s.cim)}</td>
      <td>${s.allapot === 'ok' ? '<span class="ok"><i class="fas fa-check"></i></span> ' : s.allapot === 'nem' ? '<span class="nem"><i class="fas fa-xmark"></i></span> ' : '<span class="kezi"><i class="fas fa-user-pen"></i> kézi</span> '}${esc(s.megj || '')}</td>
      <td class="p">${s.allapot === 'kezi' ? '? / ' + s.max : (s.allapot === 'ok' ? s.max : 0) + ' / ' + s.max}</td></tr>`).join('')}
    </tbody></table>`;
}
// A listákban: „gépi X / Y” és ha a tanár már pontozott, „végleges Z / 20 (jegy)”.
const pontSzoveg = (e, b) => {
  const v = b && b.ertekeles;
  return `${e.auto} <small>/ ${e.autoMax} gépi · ${e.keziMax} pont kézi</small>` +
    (v ? ` <span class="vegleges-cimke" title="A tanár végleges pontszáma">végleges ${v.osszes} / ${pontozoMax(e)}${v.jegy ? ' · ' + v.jegy + ' (' + JEGY_NEV[v.jegy] + ')' : ''}</span>` : '');
};

// ── Végleges pontozás (a gépi előellenőrzés csak tájékoztató; a végső pontot a tanár adja) ──
const JEGY_NEV = { 5: 'jeles', 4: 'jó', 3: 'közepes', 2: 'elégséges', 1: 'elégtelen' };
const jegyPontbol = o => o >= 18 ? 5 : o >= 15 ? 4 : o >= 12 ? 3 : o >= 10 ? 2 : 1;   // ponthatárok (20 pont)
const pontozoMax = e => e.sorok.reduce((a, s) => a + s.max, 0);
function vegsoPontok(b) {
  try { const p = b && b.ertekeles && JSON.parse(b.ertekeles.pontok); return Array.isArray(p) ? p : null; } catch (x) { return null; }
}
// A pontozó táblázat. mod: 'tanulo' (csak olvasható: tájékoztató + végleges), 'tanar' (szerkeszthető végleges pontok).
function pontozoRajz(e, b, mod) {
  const v = vegsoPontok(b), szorg = szorgalmiE(b), max = pontozoMax(e);
  const gepi = s => s.allapot === 'ok' ? s.max : s.allapot === 'nem' ? 0 : null;
  const sorok = e.sorok.map((s, i) => {
    const eredm = s.allapot === 'ok' ? '<span class="ok"><i class="fas fa-check"></i></span> ' : s.allapot === 'nem' ? '<span class="nem"><i class="fas fa-xmark"></i></span> '
      : `<span class="kezi"><i class="fas fa-user-pen"></i> ${mod === 'tanulo' ? 'a tanár pontozza' : 'kézi'}</span> `;
    let pont;
    if (mod === 'tanar') {
      const ertek = v ? v[i] : gepi(s);
      pont = `<input class="vp" type="number" min="0" max="${s.max}" step="1" data-i="${i}" value="${ertek == null ? '' : ertek}"> / ${s.max}`;
    } else if (v) pont = `<b>${v[i]}</b> / ${s.max}`;
    else pont = `<span class="tajek">${gepi(s) == null ? '–' : gepi(s)} / ${s.max}</span>`;
    return `<tr><td class="p">${i + 1}</td><td>${esc(s.cim)}</td><td>${eredm}${esc(s.megj || '')}</td><td class="p${mod === 'tanar' ? ' vpt' : ''}">${pont}</td></tr>`;
  }).join('');
  const tabla = `<table class="ell"><thead><tr><th>#</th><th>Szempont</th><th>Gépi előellenőrzés</th><th>${mod === 'tanar' ? 'Végleges' : v ? 'Végleges' : 'Pont'}</th></tr></thead><tbody>${sorok}</tbody></table>`;
  if (mod === 'tanar') {
    return `<div class="ert-fej"><div>Gépi (tájékoztató): <b>${e.auto}</b> / ${e.autoMax} · kézi: ${e.keziMax} pont</div>
      <div class="ert-ossz" id="ert-ossz"></div></div>` + tabla +
      `<div class="ert-sor"><button id="ert-ment" class="vj-gomb"><i class="fas fa-floppy-disk"></i> Végleges pontszám mentése</button>
        <span id="ert-allapot" class="megj">${v ? 'Mentve: ' + esc(b.ertekeles.updatedAt) : 'Még nincs végleges pontszám.'}</span></div>`;
  }
  const fej = v
    ? `<div class="ert-vegleges"><i class="fas fa-award"></i> Végleges: <b>${b.ertekeles.osszes} / ${max}</b>${!szorg && b.ertekeles.jegy ? ` · <b>${b.ertekeles.jegy} (${JEGY_NEV[b.ertekeles.jegy]})</b>` : ''}</div>
       <div class="ert-tajek">Gépi előellenőrzés (tájékoztató): ${e.auto} / ${e.autoMax}</div>`
    : `<div class="ert-tajek-fo"><i class="fas fa-circle-info"></i> Tájékoztató pontok (gépi előellenőrzés): <b>${e.auto} / ${e.autoMax}</b> – a végső pontszámot a tanárod adja.</div>`;
  return fej + tabla;
}
// Tanári pontozó: összeg és jegy élőben, mentés a szerverre.
function pontozoEsemenyek(e, b) {
  const szorg = szorgalmiE(b), max = pontozoMax(e);
  const inputok = [...document.querySelectorAll('#nz-pont input.vp')];
  const osszeg = () => {
    const ert = inputok.map(x => x.value === '' ? null : Math.round(+x.value));
    const kesz = ert.every((x, i) => x != null && x >= 0 && x <= e.sorok[i].max);
    const o = ert.reduce((a, x) => a + (x || 0), 0);
    document.getElementById('ert-ossz').innerHTML = `Végleges: <b>${o} / ${max}</b>` + (!szorg ? ` · jegy: <b>${jegyPontbol(o)} (${JEGY_NEV[jegyPontbol(o)]})</b>` : '') +
      (kesz ? '' : ' <span class="kezi">– még van kitöltetlen szempont</span>');
    return { ert, kesz };
  };
  inputok.forEach(x => x.addEventListener('input', osszeg));
  osszeg();
  document.getElementById('ert-ment').onclick = async () => {
    const { ert, kesz } = osszeg(), all = document.getElementById('ert-allapot');
    if (!kesz) { all.textContent = 'Minden szemponthoz írj pontot (0 és a szempont pontja között)!'; return; }
    all.textContent = 'Mentés…';
    try {
      const r = await fetch(API + '/api/ikt/beadas/' + (b.vjId || b.id) + '/ertekeles', { method: 'PUT', headers: { ...AUTH, 'Content-Type': 'application/json' }, body: JSON.stringify({ pontok: ert }) });
      let d = null; try { d = await r.json(); } catch (x) {}
      if (!r.ok) throw new Error((d && d.error) || ('Hiba ' + r.status));
      b.ertekeles = d.ertekeles;
      all.textContent = 'Mentve: ' + d.ertekeles.updatedAt;
      sorFrissit(b); listaRajz();
    } catch (x) { all.textContent = 'Nem sikerült: ' + x.message; }
  };
}

// ── Előellenőrzés a pontozó szerint ──
// A beadás témájának sorszáma: szorgalminál a feladat nevéből („szorgalmi-12”), különben a kapott téma.
function beadasTemaSorszam(b) {
  const m = /^szorgalmi-(\d+)$/.exec(b.feladat || '');
  if (m) return +m[1];
  const t = temak[b.email];
  return t ? t.temaSorszam : null;
}
const szorgalmiE = b => /^szorgalmi-/.test(b.feladat || '');
function kapottTema(b) {
  const n = beadasTemaSorszam(b);
  return n && TEMAK[n - 1] ? TEMAK[n - 1][0] : null;
}
// Kis-nagybetű és szóközök nélkül; a zárójeles kiegészítés elhagyható (pl.: „Macskafélék (vadon élő)” = „Macskafélék”).
function temaEgyezik(h1, tema) {
  const n = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').replace(/[.!]+$/, '').trim();
  return n(h1) === n(tema) || n(h1) === n(tema.replace(/\s*\(.*?\)\s*/g, ' '));
}
const fajlnev = href => decodeURIComponent(String(href || '').split(/[?#]/)[0]).split('/').pop().toLowerCase();
// A href ugyanarra a gyökérbeli fájlra mutat-e, mint a cel (pl.: index.html). Az alap a GitHub-cím, fájlforrásnál egy
// helyettesítő gyökér; query és # nem számít, a kis-nagybetű sem (mint a fajlnev-nél).
function egyezoCel(href, cel, alap) {
  const gyoker = alap || 'https://beadas.invalid/oldal/';
  try {
    const u = new URL(String(href || '').trim(), gyoker), c = new URL(cel, gyoker);
    u.search = ''; u.hash = '';
    return decodeURIComponent(u.href).toLowerCase() === decodeURIComponent(c.href).toLowerCase();
  } catch (e) { return false; }
}

// ── Források: ugyanazt az ellenőrzést kapja a feltöltött fájl és a github.io oldal ──
// szoveg(út): a fájl szövege vagy null · letezik(út): van-e ilyen fájl · meret(út): bájt vagy null
// Az út a weboldal gyökeréhez képest értendő (pl.: tema.html, css/style.css, img/kep.jpg).
function forrasFajlok(b) {
  const keres = ut => b.fajlok.find(x => x.fajlnev.toLowerCase() === fajlnev(ut));
  const cache = {};
  let atmeneti = false;   // a letöltés nem „nincs ilyen fájl” miatt hiúsult meg
  return {
    tipus: 'fajl',
    // A beadás eredeti GitHub-alapja (ha linkkel is beadta): a pillanatkép saját teljes linkjei így ugyanúgy
    // egyeznek, mint közvetlenül a GitHubról (ChatGPT kontroll, 2026-12-09); nélküle helyettesítő gyökér.
    alap: b.githubUrl ? githubAlap(b.githubUrl) : null,
    atmeneti: () => atmeneti,
    hianyUzenet: ut => 'nincs beadva: ' + fajlnev(ut),
    szoveg(ut) {
      const f = keres(ut);
      if (!f) return Promise.resolve(null);
      return cache[f.fajlnev] ||= fetch(API + '/api/ikt/beadas/' + b.id + '/fajl/' + encodeURIComponent(f.fajlnev), { headers: AUTH })
        .then(r => { if (r.ok) return r.text(); if (r.status !== 404) atmeneti = true; return null; })
        .catch(() => { atmeneti = true; return null; });
    },
    letezik: ut => Promise.resolve(!!keres(ut)),
    meret: ut => Promise.resolve(keres(ut) ? keres(ut).meret : null),
    vanKep: () => b.fajlok.some(f => /\.(jpe?g|png|gif|webp)$/i.test(f.fajlnev)),
  };
}

// A github.io cím alapja: https://<név>.github.io/<mappa>/ – ha fájlra mutat, annak a mappája.
function githubAlap(url) {
  try {
    const u = new URL(String(url || '').trim());
    if (u.protocol !== 'https:' || !/^[a-z0-9-]+\.github\.io$/i.test(u.hostname)) return null;
    let p = u.pathname;
    // Csak a .html/.htm végű utolsó tag fájl; a pontot tartalmazó mappanév (pl.: IKT_9.A-1.cs) mappa marad.
    if (/\/[^/]+\.html?$/i.test(p)) p = p.replace(/[^/]+$/, '');
    if (!p.endsWith('/')) p += '/';
    return u.origin + p;
  } catch (e) { return null; }
}

function forrasGithub(alap) {
  const cache = {};
  let atmeneti = false;   // csak a 404 jelent hiányzó fájlt; más hiba (pl.: 503, hálózat) átmeneti
  const letolt = ut => {
    const cel = new URL(String(ut).replace(/^\.\//, ''), alap).href;
    return cache[cel] ||= fetch(cel, { cache: 'no-store' })
      .then(async r => { if (r.ok) return { ok: true, blob: await r.blob() }; if (r.status !== 404) atmeneti = true; return { ok: false }; })
      .catch(() => { atmeneti = true; return { ok: false, hiba: true }; });
  };
  return {
    tipus: 'github',
    alap,
    atmeneti: () => atmeneti,
    hianyUzenet: ut => ut + ' nem található a GitHubon – lehet, hogy nem töltötte fel',
    szoveg: async ut => { const r = await letolt(ut); return r.ok ? await r.blob.text() : null; },
    letezik: async ut => (await letolt(ut)).ok,
    meret: async ut => { const r = await letolt(ut); return r.ok ? r.blob.size : null; },
    vanKep: null,   // a GitHubon a tema.html képének megléte számít (lent)
  };
}
const szoveg = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const mondatok = t => (t.match(/[^.!?]+[.!?]+/g) || []).length;

// A h2-k közötti elemek (dokumentum-sorrendben), a megadott alcím után a következő h2-ig.
function szakasz(doc, cim) {
  const minden = [...doc.body.querySelectorAll('*')];
  const kezd = minden.findIndex(el => el.tagName === 'H2' && szoveg(el).toLowerCase() === cim.toLowerCase());
  if (kezd < 0) return [];
  const ki = [];
  for (let i = kezd + 1; i < minden.length && minden[i].tagName !== 'H2'; i++) ki.push(minden[i]);
  return ki;
}

// A beadás szerkezete (Réka, 2026-12-09): az új szorgalmi külön „szorgalmi” repóban készül, a téma saját fájlnevével
// (pl.: pingvinek.html) és egy navigációs index.html-lel. A régi szerkezetű (tema.html-es) szorgalmi beadás a régi
// szempontokkal marad. A szempontok száma, sorrendje és pontja mindkettőben ugyanaz (a végleges pontok sorrend szerint tárolódnak).
// Elsőbbség (ChatGPT kontroll, 2026-12-09): ha a témaneves fájl megvan, az új szerkezet nyer, akkor is, ha mellette
// tema.html is van. Pl.: a régi linkes szorgalmi (tema.html) repójába később pingvinek.html is kerül → új szempontok.
// Ha csak tema.html van → régi; ha egyik sincs → új (a hiányt a „témaoldal beadva” sor jelzi).
const SZ_TITLE = 'Szorgalmi feladataim';
async function szerkezet(b, f) {
  const regi = { uj: false, tema: 'tema.html', oldalak: OLDALAK, title: 'Weboldalam' };
  if (!szorgalmiE(b) || !window.iktTemaFajl) return regi;
  const temaF = window.iktTemaFajl(beadasTemaSorszam(b));
  if (!temaF) return regi;
  const uj = (await f.letezik(temaF)) || !(await f.letezik('tema.html'));
  return uj ? { uj: true, tema: temaF, oldalak: ['index.html', temaF], title: SZ_TITLE } : regi;
}

async function ellenoriz(b, f) {
  const sz = await szerkezet(b, f);
  const sorok = [];
  const add = (cim, max, allapot, megj) => sorok.push({ cim, max, allapot, megj });
  const [temaSzoveg, cssNyers] = await Promise.all([f.szoveg(sz.tema), f.szoveg('css/style.css')]);
  const cssSzoveg = cssNyers || '';
  const doc = temaSzoveg ? new DOMParser().parseFromString(temaSzoveg, 'text/html') : null;
  const head = doc ? doc.head : null;
  let kepMegvan = false;

  add(sz.uj ? 'A témaoldal (' + sz.tema + ') beadva' : 'A tema.html beadva', 1, temaSzoveg ? 'ok' : 'nem', temaSzoveg ? '' : f.hianyUzenet(sz.tema));
  if (!doc) {
    ['Alap szerkezet és lang="hu"', 'title: ' + sz.title, 'A css/style.css csatolva'].forEach(c => add(c, 1, 'nem', ''));
  } else {
    const szerk = /<!doctype html>/i.test(temaSzoveg) && /<head[\s>]/i.test(temaSzoveg) && /<body[\s>]/i.test(temaSzoveg);
    const lang = (doc.documentElement.getAttribute('lang') || '').toLowerCase() === 'hu';
    add('Alap szerkezet és lang="hu"', 1, szerk && lang ? 'ok' : 'nem', [!szerk && 'hiányos váz (doctype/head/body)', !lang && 'nincs lang="hu"'].filter(Boolean).join(', '));
    const title = szoveg(head.querySelector('title'));
    add('title: ' + sz.title, 1, title === sz.title ? 'ok' : 'nem', title ? '„' + title + '”' : 'nincs title');
    const link = [...head.querySelectorAll('link[rel~="stylesheet"]')].some(l => (l.getAttribute('href') || '').replace(/^\.\//, '') === 'css/style.css');
    add('A css/style.css csatolva', 1, link ? 'ok' : 'nem', link ? '' : 'nincs <link href="css/style.css"> a head-ben');
  }

  // Menü: minden beadott oldalon legyen link a témaoldalra, és a menü minden linkje létező fájlra mutasson.
  // Új szorgalmi: az index.html-ben a témaoldal linkje, a témaoldalon vissza az index.html.
  const hianyzik = [], nincsMeg = [], rosszLink = [];
  const oldalSzoveg = await Promise.all(sz.oldalak.map(o => o === sz.tema ? temaSzoveg : f.szoveg(o)));
  for (let i = 0; i < sz.oldalak.length; i++) {
    const o = sz.oldalak[i], t = oldalSzoveg[i];
    if (t == null) { nincsMeg.push(o); continue; }
    const d = new DOMParser().parseFromString(t, 'text/html');
    const linkek = [...d.querySelectorAll('nav a, a')].map(a => a.getAttribute('href') || '');
    const kell = sz.uj && o === sz.tema ? 'index.html' : sz.tema;
    // Új szorgalmi: a link a gyökérben lévő fájlra mutasson (a „nincs/pingvinek.html” nem jó, ChatGPT kontroll,
    // 2026-12-09). A feloldás a weboldal gyökeréhez képest; GitHubról a valódi cím is elfogadott.
    // Régi szerkezet: változatlanul a fájlnév számít.
    const jo = sz.uj ? h => egyezoCel(h, kell, f.alap) : h => fajlnev(h) === kell;
    if (!linkek.some(jo)) hianyzik.push(o);
    // Új szorgalmi: csak az index ↔ témaoldal út számít. A közös index a korábbi szorgalmikra is linkel, ezek nincsenek
    // a beadásban (pillanatkép, kézi feltöltés) – nem hibák (ChatGPT kontroll, 2026-12-09, P2).
    if (sz.uj) continue;
    for (const h of linkek.filter(h => /\.html?$/i.test(h.split(/[?#]/)[0]) && !/^https?:/i.test(h)))
      if (!(await f.letezik(h.split(/[?#]/)[0]))) rosszLink.push(o + ' → ' + h);
  }
  add(sz.uj ? 'Navigáció: az index.html-ről a témaoldalra és vissza, működik' : 'A menüben ott a Témám, minden oldalon, és működik', 2,
    hianyzik.length || nincsMeg.length || rosszLink.length ? 'nem' : 'ok',
    [nincsMeg.length && (f.tipus === 'github' ? 'nem található a GitHubon: ' : 'nincs beadva: ') + nincsMeg.join(', '),
     hianyzik.length && (sz.uj ? hianyzik.map(o => o === sz.tema ? 'nincs index.html link: ' + o : 'nincs ' + sz.tema + ' link: ' + o).join(', ') : 'nincs tema.html link: ' + hianyzik.join(', ')),
     rosszLink.length && 'nem létező oldal: ' + rosszLink.slice(0, 3).join(', ')].filter(Boolean).join(' · '));

  if (!doc) {
    ['h1: a téma neve', 'Öt alcím (h2) jó sorrendben'].forEach(c => add(c, 1, 'nem', ''));
    add('Bemutatás 2 mondat · Érdekességek 2 érdekesség', 2, 'nem', '');
    add('Kép: img mappából, alt és title', 2, 'nem', '');
    add('„Tudj meg többet!” hivatkozás, új lapon', 2, 'nem', '');
    add('Rendezetlen lista 3 jellemzővel', 1, 'nem', '');
    add('Rendezett lista 3 „leg”-gel', 1, 'nem', '');
    add('Táblázat: fejléc + 3 sor, szegély a style.css-ből', 3, 'nem', '');
  } else {
    const h1 = szoveg(doc.querySelector('h1'));
    const kapott = b.weboldalbol ? null : kapottTema(b);
    if (!h1) add('h1: a téma neve', 1, 'nem', 'nincs h1');
    else if (!kapott) add('h1: a téma neve', 1, 'kezi', '„' + h1 + '” – ' + (b.weboldalbol ? 'a témát órán kapta, nézd meg kézzel' : 'a tanulónak nincs kiosztott témája'));
    else add('h1: a téma neve', 1, temaEgyezik(h1, kapott) ? 'ok' : 'nem', '„' + h1 + '” · kapott téma: „' + kapott + '”');
    const h2k = [...doc.querySelectorAll('h2')].map(szoveg);
    const jo = h2k.length >= 5 && H2_SORREND.every((c, i) => (h2k[i] || '').toLowerCase() === c.toLowerCase());
    add('Öt alcím (h2) jó sorrendben', 1, jo ? 'ok' : 'nem', jo ? '' : 'van: ' + (h2k.join(', ') || 'nincs h2'));

    const bemP = szakasz(doc, 'Bemutatás').filter(e => e.tagName === 'P').map(szoveg).join(' ');
    const erdP = szakasz(doc, 'Érdekességek').filter(e => e.tagName === 'P').map(szoveg).join(' ');
    const bemOk = mondatok(bemP) >= 2, erdOk = erdP.length > 0;
    add('Bemutatás 2 mondat · Érdekességek 2 érdekesség', 2, bemOk && erdOk ? 'kezi' : 'nem',
      [`Bemutatás: ${mondatok(bemP)} mondat`, erdOk ? 'Érdekességek: van bekezdés (saját szavak? 2 érdekesség?)' : 'nincs bekezdés az Érdekességek alatt'].join(' · '));

    const img = szakasz(doc, 'Bemutatás').find(e => e.tagName === 'IMG') || doc.querySelector('img');
    if (!img) add('Kép: img mappából, alt és title', 2, 'nem', 'nincs kép');
    else {
      const src = img.getAttribute('src') || '';
      const hibak = [];
      if (!/^(\.\/)?img\//i.test(src)) hibak.push('nem az img mappából: ' + src);
      else if (!(await f.letezik(src))) { hibak.push(f.tipus === 'github' ? f.hianyUzenet(src.replace(/^\.\//, '')) : 'a képfájl nincs beadva: ' + fajlnev(src)); }
      else kepMegvan = true;
      if (!(img.getAttribute('alt') || '').trim()) hibak.push('nincs alt');
      if (!(img.getAttribute('title') || '').trim()) hibak.push('nincs title');
      const meret = kepMegvan ? await f.meret(src) : null;
      add('Kép: img mappából, alt és title', 2, hibak.length ? 'nem' : 'kezi',
        hibak.length ? hibak.join(', ') : `${fajlnev(src)}${meret ? ' (' + Math.max(1, Math.round(meret / 1024)) + ' KB)' : ''} – témához illő? nem a legnagyobb felbontás?`);
    }

    const a = [...doc.querySelectorAll('a')].find(x => szoveg(x).replace(/[!.]+$/, '').toLowerCase() === 'tudj meg többet');
    if (!a) add('„Tudj meg többet!” hivatkozás, új lapon', 2, 'nem', 'nincs ilyen szövegű link');
    else {
      const href = a.getAttribute('href') || '';
      const ujlap = (a.getAttribute('target') || '').toLowerCase() === '_blank';
      const kulso = /^https?:\/\//i.test(href);
      add('„Tudj meg többet!” hivatkozás, új lapon', 2, ujlap && kulso ? 'kezi' : 'nem',
        [kulso ? href : 'nem weboldal: ' + (href || 'üres'), !ujlap && 'nincs target="_blank"'].filter(Boolean).join(' · ') + (ujlap && kulso ? ' – témához illő?' : ''));
    }

    const ul = szakasz(doc, 'Jellemzők').find(e => e.tagName === 'UL');
    const ulDb = ul ? ul.querySelectorAll(':scope > li').length : 0;
    add('Rendezetlen lista 3 jellemzővel', 1, ulDb >= 3 ? 'ok' : 'nem', ul ? ulDb + ' elem' : 'nincs ul a Jellemzők alatt');

    const ol = szakasz(doc, 'Rangsor').find(e => e.tagName === 'OL');
    const olDb = ol ? ol.querySelectorAll(':scope > li').length : 0;
    add('Rendezett lista 3 „leg”-gel', 1, olDb >= 3 ? 'kezi' : 'nem',
      ol ? olDb + ' elem: ' + [...ol.querySelectorAll(':scope > li')].map(szoveg).join(', ') + ' – helyes sorrend?' : 'nincs ol a Rangsor alatt');

    const tbl = szakasz(doc, 'Adatok').find(e => e.tagName === 'TABLE') || doc.querySelector('table');
    const thDb = tbl ? tbl.querySelectorAll('th').length : 0;
    const adatSor = tbl ? [...tbl.querySelectorAll('tr')].filter(tr => tr.querySelector('td')).length : 0;
    const css = cssSzoveg.replace(/\/\*[\s\S]*?\*\//g, '');
    // Szegély a style.css-ből (így ellenőrizhető, hogy a CSS-csatolás működik); a cellákba írt stílus nem elég.
    const cssSzegely = /(^|[},\s])(th\s*,\s*td|td\s*,\s*th)\s*\{[^}]*border\s*:/i.test(css)
      || (/(^|[},\s])td\s*\{[^}]*border\s*:/i.test(css) && /(^|[},\s])th\s*\{[^}]*border\s*:/i.test(css));
    const cellak = tbl ? [...tbl.querySelectorAll('th, td')] : [];
    const inlineSzegely = cellak.length > 0 && cellak.every(c => /border\s*:/i.test(c.getAttribute('style') || ''));
    const cellaSzegely = cssSzegely;
    const hibak = [];
    if (!tbl) hibak.push('nincs táblázat');
    else {
      if (thDb < 3) hibak.push('fejléc: ' + thDb + ' th');
      if (adatSor < 3) hibak.push('adatsor: ' + adatSor);
    }
    if (!cellaSzegely) hibak.push(inlineSzegely ? 'a szegély a cellákban van, nem a style.css-ben' : 'a style.css-ben nincs th, td szegély');
    add('Táblázat: fejléc + 3 sor, szegély a style.css-ből', 3, hibak.length ? 'nem' : 'kezi',
      hibak.length ? hibak.join(', ') : `${thDb} oszlop, ${adatSor} adatsor – a megadott oszlopok?`);
  }

  const hianyFajl = [];
  for (const n of [...sz.oldalak, 'css/style.css']) if (!(await f.letezik(n))) hianyFajl.push(n);
  const kep = f.vanKep ? f.vanKep() : kepMegvan;
  const kapott = kapottTema(b);
  const h1Jo = b.weboldalbol || !!(doc && kapott && temaEgyezik(szoveg(doc.querySelector('h1')), kapott));
  add('Minden fájl beadva (HTML-ek, style.css, képek), a témája egyezik a kapott témával', 1,
    hianyFajl.length || !kep || !h1Jo ? 'nem' : 'ok',
    [hianyFajl.length || !kep ? (f.tipus === 'github' ? 'nem található a GitHubon: ' : 'hiányzik: ') + [...hianyFajl, !kep && 'kép'].filter(Boolean).join(', ') : '',
     b.weboldalbol ? '' : !kapott ? 'nincs kiosztott téma' : !h1Jo ? 'a h1 nem a kapott téma' : ''].filter(Boolean).join(' · '));

  const auto = sorok.filter(s => s.allapot === 'ok').reduce((a, s) => a + s.max, 0);
  const autoMax = sorok.filter(s => s.allapot !== 'kezi').reduce((a, s) => a + s.max, 0);
  const keziMax = sorok.filter(s => s.allapot === 'kezi').reduce((a, s) => a + s.max, 0);
  return { sorok, auto, autoMax, keziMax };
}


// ══════════════════════════════════════════════════════════════════════════
//  Nézegető: a tanuló fájljai kóddal és kinézettel, mellette az előellenőrzés
//  (ugyanazon a lapon, ablakban). A tanulói kód csak szövegként jelenik meg
//  (minden darab esc()-pel), a kinézet sandboxolt iframe-ben – szkript nem fut.
// ══════════════════════════════════════════════════════════════════════════
const KEP_RE = /\.(jpe?g|png|gif|webp)$/i;
let nz = null;   // { b, mod: 'fajl'|'github', forras, fajlok: [{ut, nev}], aktiv, ful: 'kod'|'kinezet' }

function nzMegnyit(id) {
  const b = [...beadasok, ...(typeof szorgalmiLista !== 'undefined' ? szorgalmiLista : [])].find(x => String(x.id) === String(id));
  if (!b) return;
  nz = { b, ful: 'kod' };
  document.getElementById('nz').hidden = false;
  document.body.style.overflow = 'hidden';
  const tn = beadasTemaSorszam(b);
  document.getElementById('nz-nev').textContent = (b.nev || b.email) + ' · ' + csoportNev(b) + ' · ' +
    (szorgalmiE(b) ? 'Szorgalmi: ' : '') + (tn && TEMAK[tn - 1] ? tn + '. ' + TEMAK[tn - 1][0] : 'nincs téma');
  const valto = document.getElementById('nz-forras');
  valto.innerHTML = (b.fajlok.length ? '<button data-m="fajl">Feltöltött fájlok</button>' : '') +
                    (b.githubUrl ? '<button data-m="github"><i class="fab fa-github"></i> GitHub</button>' : '');
  valto.querySelectorAll('button').forEach(g => g.onclick = () => nzForras(g.dataset.m));
  nzForras(b.fajlok.length ? 'fajl' : 'github');
}

function nzBezar() {
  document.getElementById('nz').hidden = true;
  const ifr = document.getElementById('nz-iframe');
  ifr.removeAttribute('srcdoc'); ifr.dataset.cel = ''; ifr.src = 'about:blank';
  document.body.style.overflow = '';
  nz = null;
}

async function nzForras(mod) {
  const b = nz.b;
  nz.mod = mod;
  document.querySelectorAll('#nz-forras button').forEach(g => g.classList.toggle('aktiv', g.dataset.m === mod));
  const lista = document.getElementById('nz-fajlok');
  let sz;
  if (mod === 'fajl') {
    nz.forras = forrasFajlok(b);
    nz.alap = API + b.elonezet;
    sz = await szerkezet(b, nz.forras);
    const sorrend = n => { const i = [...sz.oldalak, 'style.css'].indexOf(n.toLowerCase()); return i < 0 ? 99 : i; };
    nz.fajlok = b.fajlok.map(f => ({ ut: /\.css$/i.test(f.fajlnev) ? 'css/' + f.fajlnev : KEP_RE.test(f.fajlnev) ? 'img/' + f.fajlnev : f.fajlnev, nev: f.fajlnev }))
      .sort((x, y) => sorrend(x.nev) - sorrend(y.nev) || x.nev.localeCompare(y.nev));
  } else {
    const alap = githubAlap(b.githubUrl);
    if (!alap) { lista.innerHTML = '<p class="hiba">Hibás github.io cím.</p>'; return; }
    nz.forras = forrasGithub(alap);
    nz.alap = alap;
    lista.innerHTML = '<p class="megj">Letöltés a GitHubról…</p>';
    sz = await szerkezet(b, nz.forras);
    nz.fajlok = [...sz.oldalak, 'css/style.css'].map(ut => ({ ut, nev: ut.split('/').pop() }));
    // A képek a letöltött oldalakból (img src), relatív útvonallal.
    const kepek = new Set();
    for (const o of sz.oldalak) {
      const t = await nz.forras.szoveg(o);
      if (!t) continue;
      new DOMParser().parseFromString(t, 'text/html').querySelectorAll('img[src]').forEach(i => {
        const s = (i.getAttribute('src') || '').replace(/^\.\//, '');
        if (s && !/^(https?:|data:|\/\/)/i.test(s)) kepek.add(s.split(/[?#]/)[0]);
      });
    }
    kepek.forEach(ut => nz.fajlok.push({ ut, nev: ut.split('/').pop() }));
    if (nz.mod !== 'github') return;   // közben átváltott
  }
  lista.innerHTML = nz.fajlok.map((f, i) => `<button data-i="${i}"><i class="far ${KEP_RE.test(f.nev) ? 'fa-image' : /\.css$/i.test(f.nev) ? 'fa-file-lines' : 'fa-file-code'}"></i> ${esc(f.nev)}</button>`).join('');
  lista.querySelectorAll('button').forEach(g => g.onclick = () => nzFajl(+g.dataset.i));
  nzPontozas();
  nz.tema = sz.tema;   // a Kinézet a CSS-hez ezt mutatja (új szorgalmi: a témaneves fájl)
  const tema = nz.fajlok.findIndex(f => f.nev.toLowerCase() === sz.tema);
  nzFajl(tema >= 0 ? tema : 0);
}

// A jobb sáv két füle: Pontozás és Visszajelzés (semmi nem görget: a tartalom kisebb betűvel fér be).
function nzJobbFul(ful) {
  if (nz) nz.jobbFul = ful;
  document.querySelectorAll('#nz-pont .nzj-fulek button').forEach(g => g.classList.toggle('aktiv', g.dataset.j === ful));
  document.querySelectorAll('#nz-pont .nzj-panel').forEach(p => p.hidden = p.dataset.j !== ful);
  nzIllesztes();
}
const nzJobbKeret = (pont, vj, vjCim) => `<div class="nzj-fulek"><button data-j="pont" onclick="nzJobbFul('pont')"><i class="fas fa-list-check"></i> Pontozás</button>` +
  `<button data-j="vj" onclick="nzJobbFul('vj')"><i class="fas fa-comment-dots"></i> ${vjCim}</button></div>` +
  `<div class="nzj-panel" data-j="pont">${pont}</div><div class="nzj-panel" data-j="vj" hidden>${vj}</div>`;

// Betűméret-illesztés: az elem tartalma férjen ki (nincs görgetés). oszlop > 1: a kód több oszlopba is tördelődhet.
function nzIllesztElem(el, { max = 1, min = 0.55, oszlop = 1 } = {}) {
  if (!el || !el.offsetParent || !el.clientHeight) return;
  for (let fs = max; fs >= min - 0.001; fs -= 0.025) {
    el.style.fontSize = fs.toFixed(3) + 'em';
    for (let c = 1; c <= oszlop; c++) {
      if (oszlop > 1) el.style.columnCount = c;
      if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) return;
    }
  }
}
// A kód illesztése (Réka, 2026-12-02: „a kód megjelenítés annyira nem átlátható”): a sorok NEM törnek (mint a VS Code-ban),
// a betűméret és az oszlopszám a leghosszabb sorhoz és a sorok számához igazodik. Több oszlop csak akkor, ha így
// érezhetően (legalább 15%-kal) nagyobb a betű. Ha így sem fér ki olvasható méretben, a régi, tördelt elrendezés jön.
function nzIllesztKod(el) {
  if (!el || !el.offsetParent || !el.clientHeight) return;
  const sorok = el.querySelectorAll('.ks');
  if (!sorok.length) return;
  // mérés oszlopok nélkül: a rögzített oszlopszámú doboz a kilógó részt új oszlopba tenné, és a magasság túl kicsinek látszana
  el.classList.add('nowrap'); el.style.columnCount = 'auto'; el.style.fontSize = '1em';
  // mérés 1em-nél: egy sor magassága és a leghosszabb sor szélessége (sorszámmal együtt)
  const sorMag = el.scrollHeight / sorok.length;
  el.classList.add('meres');   // a sorok saját (tartalom szerinti) szélessége, nem a dobozé
  let szel = 0; sorok.forEach(s => { szel = Math.max(szel, s.getBoundingClientRect().width); });
  el.classList.remove('meres');
  const W = el.clientWidth, H = el.clientHeight, res = 24;   // res: oszlopköz és tartalék (px)
  let legjobb = null;
  for (let c = 1; c <= 3; c++) {
    const fs = Math.min(1, ((W - res * (c - 1)) / c - 8) / szel, (H - 4) / (Math.ceil(sorok.length / c) * sorMag));
    if (!legjobb || fs > legjobb.fs * 1.15) legjobb = { c, fs };
  }
  if (legjobb.fs >= 0.6) {
    el.style.columnCount = legjobb.c;
    el.style.fontSize = (Math.floor(legjobb.fs * 40) / 40).toFixed(3) + 'em';
    return;
  }
  el.classList.remove('nowrap');   // túl hosszú/sok kód: tördelve, több oszlopban (a régi mód)
  nzIllesztElem(el, { min: 0.5, oszlop: 3 });
}
function nzIllesztes() {
  if (!nz || innerWidth < 760) return;
  nzIllesztElem(document.getElementById('nz-fajlok'), { min: 0.6 });
  nzIllesztKod(document.querySelector('#nz-kod .nz-forras'));
  nzIllesztElem(document.querySelector('#nz-pont .nzj-panel:not([hidden])'), { min: 0.55 });
  nzKinezetMeretez();
}
window.addEventListener('resize', () => { clearTimeout(window._nzIll); window._nzIll = setTimeout(nzIllesztes, 150); });

function nzPontozas() {
  const el = document.getElementById('nz-pont');
  const e = nz.mod === 'github' ? ghEll[nz.b.id] : ellenorzes[nz.b.id];
  if (!e) {
    el.innerHTML = '<p class="megj">Ellenőrzés…</p>';
    futtat(nz.b, nz.mod).then(() => { if (nz) nzPontozas(); });
    return;
  }
  if (e.fut) { el.innerHTML = '<p class="megj">Ellenőrzés…</p>'; setTimeout(() => nz && nzPontozas(), 800); return; }
  if (e.hiba) { el.innerHTML = `<p class="hiba">${esc(e.hiba)}</p>`; return; }
  const figyel = e.figyel ? `<p class="hiba">${esc(e.figyel)}</p>` : '';
  if (typeof IKT_TANULO !== 'undefined' && IKT_TANULO) {
    // Tanulói nézet: csak olvasható; tájékoztató gépi pontok, a tanár végleges pontjai; alatta a tanár visszajelzése.
    const v = nz.b.visszajelzes;
    el.innerHTML = nzJobbKeret(figyel + pontozoRajz(e, nz.b, 'tanulo'),
      v ? `<div class="vj-szerk"><b><i class="fas fa-comment-dots"></i> Visszajelzés a tanárodtól</b> <span class="megj">(${esc(v.updatedAt)})</span>` +
          `<div style="margin-top:6px">${esc(v.szoveg).replace(/\n/g, '<br>')}</div></div>` : '<p class="megj">A tanárod még nem küldött visszajelzést.</p>',
      'Visszajelzés' + (v ? ' <span class="nzj-pottyl"></span>' : ''));
    nzJobbFul(nz.jobbFul || 'pont');
    return;
  }
  el.innerHTML = nzJobbKeret(figyel + pontozoRajz(e, nz.b, 'tanar'),
    `<div class="vj-szerk"><label for="vj-szoveg"><b>Visszajelzés a tanulónak</b></label>
      <textarea id="vj-szoveg" maxlength="4000"></textarea>
      <div class="vj-sor"><button id="vj-kuld" class="vj-gomb"><i class="fas fa-paper-plane"></i> Elküldöm</button><span id="vj-allapot" class="megj"></span></div></div>`,
    'Visszajelzés');
  const v = nz.b.visszajelzes;
  document.getElementById('vj-szoveg').value = v ? v.szoveg : vjJavaslat(e);
  document.getElementById('vj-allapot').textContent = v ? 'Elküldve: ' + v.updatedAt + (v.elolvasvaAt ? ' · elolvasta: ' + v.elolvasvaAt : '') : '';
  document.getElementById('vj-kuld').onclick = vjKuld;
  pontozoEsemenyek(e, nz.b);
  nzJobbFul(nz.jobbFul || 'pont');
}

// A hiányzó (piros) pontokból számozott, felszólító hibalista – a „kézi” pontok kimaradnak.
const VJ_MONDAT = {
  'A tema.html beadva': 'Hozd létre a tema.html fájlt a weboldal mappádban, és add be!',
  'Alap szerkezet és lang="hu"': 'Hozd létre az alap HTML szerkezetet, és állítsd a nyelvet magyarra!',
  'title: Weboldalam': 'A weboldal lapfülön megjelenő címe legyen: Weboldalam!',
  'title: Szorgalmi feladataim': 'Az oldal lapfülön megjelenő címe legyen: Szorgalmi feladataim!',
  'Navigáció: az index.html-ről a témaoldalra és vissza, működik': 'Az index.html-ben legyen link a témaoldaladra, a témaoldaladon pedig link vissza az index.html-re!',
  'A css/style.css csatolva': 'Csatold a css mappában lévő style.css-t!',
  'A menüben ott a Témám, minden oldalon, és működik': 'Készítsd el a navigációt! Ügyelj arra, hogy a többi oldaladról is elérhető legyen az új témaoldalad!',
  'h1: a téma neve': 'Főcímként írd ki a kapott témád nevét!',
  'Öt alcím (h2) jó sorrendben': 'Készíts öt alcímet ebben a sorrendben: Bemutatás, Érdekességek, Jellemzők, Adatok, Rangsor!',
  'Bemutatás 2 mondat · Érdekességek 2 érdekesség': 'A Bemutatás alá írj egy legalább 2 mondatos bekezdést, az Érdekességek alá egy bekezdést legalább 2 érdekességgel!',
  'Kép: img mappából, alt és title': 'Tedd be a képet az img mappából a Bemutatás bekezdése alá! Ha a kép nem jeleníthető meg, vagy ha fölé viszed az egeret, jelenjen meg a képre utaló szöveg!',
  '„Tudj meg többet!” hivatkozás, új lapon': 'Az Érdekességek bekezdése alá készíts egy hivatkozást „Tudj meg többet!” szöveggel! A hivatkozás új lapon nyíljon meg!',
  'Rendezetlen lista 3 jellemzővel': 'A Jellemzők alá készíts rendezetlen listát 3 jellemzővel!',
  'Rendezett lista 3 „leg”-gel': 'A Rangsor alá írd a 3 „leg”-et rendezett listába, az elsővel kezdve!',
  'Táblázat: fejléc + 3 sor, szegély a style.css-ből': 'Az Adatok alá készíts táblázatot egy fejléc sorral és 3 sor adattal, és másold be a szegély beállítását a css/style.css fájlba!',
  'Minden fájl beadva (HTML-ek, style.css, képek), a témája egyezik a kapott témával': 'Add be az összes fájlodat (HTML-ek, style.css, képek), és figyelj, hogy a kapott témádról szóljon az oldal!',
};
function vjJavaslat(e) {
  const hibak = e.sorok.filter(s => s.allapot === 'nem');
  if (!hibak.length) return 'Szép munka, a kódod minden ellenőrzött pontja rendben van!';
  const mondat = s => VJ_MONDAT[s.cim] || (/^A témaoldal \((.+)\) beadva$/.test(s.cim) ? 'Hozd létre a ' + RegExp.$1 + ' fájlt a szorgalmi mappádban, és add be!' : s.cim);
  return hibak.map((s, i) => `${i + 1}. ${mondat(s)}` + (s.megj ? ` (${s.megj})` : '')).join('\n');
}

async function vjKuld() {
  const b = nz.b, gomb = document.getElementById('vj-kuld'), all = document.getElementById('vj-allapot');
  const szoveg = document.getElementById('vj-szoveg').value.trim();
  if (!szoveg) { all.textContent = 'Írj be valamit.'; return; }
  gomb.disabled = true; all.textContent = 'Küldés…';
  try {
    const r = await fetch(API + '/api/ikt/beadas/' + (b.vjId || b.id) + '/visszajelzes', { method: 'PUT', headers: { ...AUTH, 'Content-Type': 'application/json' }, body: JSON.stringify({ szoveg }) });
    let d = null; try { d = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error((d && d.error) || ('Hiba ' + r.status));
    b.visszajelzes = d.visszajelzes;
    all.textContent = 'Elküldve: ' + d.visszajelzes.updatedAt;
    listaRajz();
  } catch (e) { all.textContent = 'Nem sikerült: ' + e.message; }
  finally { gomb.disabled = false; }
}

function nzFul(ful) {
  nz.ful = ful;
  document.querySelectorAll('#nz-fulek button').forEach(g => g.classList.toggle('aktiv', g.dataset.f === ful));
  document.getElementById('nz-kod').hidden = ful !== 'kod';
  document.getElementById('nz-kinezet').hidden = ful !== 'kinezet';
  nzIllesztes();
}

// A Kinézet: a tanuló oldala 1100 px szélesen, a teljes magasságában, a dobozba kicsinyítve (nincs görgetés).
const NZ_KIN_SZ = 1100;
function nzKinezetMeretez() {
  const ifr = document.getElementById('nz-iframe'), doboz = document.getElementById('nz-kinezet');
  if (!ifr || ifr.hidden || doboz.hidden || !doboz.clientWidth) return;
  try {
    const d = ifr.contentDocument;
    if (!d || !d.body) return;
    const h = Math.max(300, d.documentElement.scrollHeight, d.body.scrollHeight);
    const s = Math.min(1, doboz.clientWidth / NZ_KIN_SZ, doboz.clientHeight / h);
    ifr.style.width = NZ_KIN_SZ + 'px'; ifr.style.height = h + 'px';
    ifr.style.transform = `scale(${s})`;
    ifr.style.left = Math.max(0, (doboz.clientWidth - NZ_KIN_SZ * s) / 2) + 'px';
  } catch (x) {}
}
// A tanuló HTML-je szövegként, <base>-zel (a képek, a CSS a beadásból / a GitHubról töltődnek); szkript nem fut (sandbox).
async function nzKinezetBetolt(ut, cel) {
  const ifr = document.getElementById('nz-iframe');
  if (ifr.dataset.cel === cel) { nzKinezetMeretez(); return; }
  ifr.dataset.cel = cel;
  const html = await nz.forras.szoveg(ut);
  if (ifr.dataset.cel !== cel) return;
  const base = `<base href="${esc(cel)}" target="_blank">`;
  const t = html == null ? '<p style="font-family:sans-serif">Nem található.</p>' : (/<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + base) : base + html);
  ifr.onload = () => {
    nzKinezetMeretez();
    try { [...ifr.contentDocument.images].forEach(k => k.complete || k.addEventListener('load', nzKinezetMeretez)); } catch (x) {}
  };
  ifr.srcdoc = t;
}

async function nzFajl(i) {
  const f = nz.fajlok[i];
  if (!f) return;
  nz.aktiv = i;
  document.querySelectorAll('#nz-fajlok button').forEach(g => g.classList.toggle('aktiv', +g.dataset.i === i));
  const cel = new URL(nz.mod === 'fajl' ? f.nev : f.ut, nz.alap).href;
  document.getElementById('nz-uj').href = nz.mod === 'github' ? cel : cel;
  const kod = document.getElementById('nz-kod');
  const ifr = document.getElementById('nz-iframe');
  const kepDoboz = document.getElementById('nz-kep');

  if (KEP_RE.test(f.nev)) {
    // Kép: maga a kép, a valódi mérete pixelben és KB-ban
    nzFul('kinezet');
    document.getElementById('nz-fulek').hidden = true;
    ifr.hidden = true; kepDoboz.hidden = false;
    kepDoboz.innerHTML = '<p class="megj">Betöltés…</p>';
    const meret = await nz.forras.meret(nz.mod === 'fajl' ? f.nev : f.ut);
    if (!meret) { kepDoboz.innerHTML = `<p class="hiba">${esc(nz.forras.hianyUzenet(f.ut))}</p>`; return; }
    const img = new Image();
    img.onload = () => {
      kepDoboz.innerHTML = `<div class="nz-kepadat"><b>${esc(f.nev)}</b> · ${img.naturalWidth} × ${img.naturalHeight} pixel · ${Math.max(1, Math.round(meret / 1024))} KB` +
        (img.naturalWidth > 1920 ? ' · <span class="nem">nagy felbontás</span>' : '') + '</div>';
      kepDoboz.appendChild(img);
    };
    img.onerror = () => { kepDoboz.innerHTML = '<p class="hiba">A kép nem tölthető be.</p>'; };
    img.alt = f.nev;
    img.src = cel;
    return;
  }

  document.getElementById('nz-fulek').hidden = false;
  kepDoboz.hidden = true; ifr.hidden = false;
  // Kód: a forrás szövegként, sorszámozva, színezve
  kod.innerHTML = '<p class="megj">Betöltés…</p>';
  const szoveg = await nz.forras.szoveg(nz.mod === 'fajl' ? f.nev : f.ut);
  if (nz.aktiv !== i) return;
  if (szoveg == null) {
    kod.innerHTML = `<p class="hiba">${esc(nz.forras.hianyUzenet(f.ut))}</p>`;
    ifr.removeAttribute('srcdoc'); ifr.dataset.cel = ''; ifr.src = 'about:blank';
  } else {
    // Soronként: sorszám + a sor, tördelve (a folytatás a sor behúzása alatt), színezve; szükség esetén több oszlopban.
    const css = /\.css$/i.test(f.nev);
    kod.innerHTML = `<pre class="nz-forras">` + szoveg.replace(/\r\n?/g, '\n').replace(/\s+$/, '').split('\n').map((sor, k) => {
      const beh = sor.match(/^\s*/)[0].replace(/\t/g, '    ').length;
      const t = sor.trim();
      return `<span class="ks"><span class="ln">${k + 1}</span><span class="kt" style="padding-left:${beh + 2}ch;text-indent:-2ch">${t ? (css ? szinezCss(t) : szinezHtml(t)) : ' '}</span></span>`;
    }).join('') + `</pre>`;
    // Kinézet: CSS-nél nincs önálló kinézet – a témaoldalt mutatja (régi: tema.html, új szorgalmi: a témaneves fájl)
    const temaOldal = nz.tema || 'tema.html';
    const latvany = css ? new URL(temaOldal, nz.alap).href : cel;
    nzKinezetBetolt(css ? temaOldal : (nz.mod === 'fajl' ? f.nev : f.ut), latvany);
  }
  nzFul(nz.ful);
}

// ── Egyszerű színezés: minden kiírt darab esc()-en megy át ──
function szinezHtml(t) {
  return t.split(/(<!--[\s\S]*?-->|<[^>]*>)/).map(d => {
    if (!d) return '';
    if (d.startsWith('<!--')) return `<span class="sz-komment">${esc(d)}</span>`;
    if (!d.startsWith('<')) return esc(d);
    const m = d.match(/^<(\/?[!\w-]*)([\s\S]*?)(\/?)>$/);
    if (!m) return esc(d);
    const attr = m[2].replace(/([^\s=]+)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"']+)?|([^\s]+)/g, (x, nev, eq, ert, magany) =>
      magany ? esc(magany) : `<span class="sz-attr">${esc(nev)}</span>${eq ? esc(eq) : ''}${ert ? `<span class="sz-ertek">${esc(ert)}</span>` : ''}`);
    // a szóközöket az attribútumok között meg kell őrizni: a csere csak a szavakat érinti
    return `<span class="sz-tag">&lt;${esc(m[1])}</span>${attr}<span class="sz-tag">${esc(m[3])}&gt;</span>`;
  }).join('');
}
function szinezCss(t) {
  return t.split(/(\/\*[\s\S]*?\*\/|\{[^}]*\})/).map(d => {
    if (!d) return '';
    if (d.startsWith('/*')) return `<span class="sz-komment">${esc(d)}</span>`;
    if (!d.startsWith('{')) return `<span class="sz-tag">${esc(d)}</span>`;
    return esc('{') + d.slice(1, -1).split(/(\/\*[\s\S]*?\*\/)/).map(r => r.startsWith('/*')
      ? `<span class="sz-komment">${esc(r)}</span>`
      : r.replace(/([^:;{}\n]+)(:)([^;{}]*)/g, '\u0000$1\u0001$2\u0002$3\u0003')
          .split(/(\u0000[^\u0001]*\u0001:\u0002[^\u0003]*\u0003)/).map(x => {
            const k = x.match(/^\u0000([^\u0001]*)\u0001:\u0002([^\u0003]*)\u0003$/);
            return k ? `<span class="sz-attr">${esc(k[1])}</span>:<span class="sz-ertek">${esc(k[2])}</span>` : esc(x);
          }).join('')).join('') + esc('}');
  }).join('');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nz) nzBezar(); });

