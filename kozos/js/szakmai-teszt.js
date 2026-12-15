/* Szakmai tesztmotor – közös (terv: AI_KOZOS/HALOZATEPITO_TERV.md, 4. pont; 2026-12-15).
 *
 * A Távközlés gyakorló (tavkozles/index.html) motorja szakmafüggetlenül: kezdőképernyő módválasztóval, név vagy
 * belépett fiók, óra, kérdések, kérdéstérkép, szabad gyakorlásnál kérdésenkénti ellenőrzés, eredmény, nyugtázott
 * beküldés (kozos/js/eredmeny-kuldes.js), saját korábbi eredmények, letöltés. A kérdéssort a kozos/js/vizsgaszabaly.js
 * állítja össze. A Távközlés oldala egyelőre a saját (azonos) motorját használja; az átállítás külön lépés.
 *
 * Kiegészítések a Távközléshez képest:
 *  - `img` / `imgAlt` bármely kérdéstípusnál, `optImg` / `optAlt` képes válaszlehetőség (a kép a szövegével és a
 *    helyességével együtt keveredik; a sorszámot – pl.: „2. rajz” – a megjelenítés adja);
 *  - oldalon belüli képnagyítás (a válasz nem változik tőle);
 *  - `[[felul:…]]` felülvonás, egymásba ágyazva is;
 *  - a sorba rendezés sosem a helyes sorrendből indul;
 *  - futó teszt közben a lap bezárása/frissítése előtt a böngésző rákérdez.
 *
 * Kezdőképernyő: felkészültség-térkép (Réka, 2026-12-15, D12-75; ugyanaz az elrendezés, mint a Távközlésé) – felül a mód
 * és mellette kiemelve, mindig láthatóan a szabályok („Mielőtt elkezded”), középen a témakörök a saját korábbi válaszok
 * szerint színezve (kozos/js/felkeszultseg.js), alul a „Korábbi eredményeim” lap, a „gyengébb témák” gyakorlása és az indítás.
 *
 * Használat (a kozos/css/szakmai-teszt.css + szakmai-terkep.css, html-szoveg.js, api-cim.js, eredmeny-kuldes.js,
 * vizsgaszabaly.js, felkeszultseg.js után):
 *   SzakmaiTeszt.indit({ szakma, bank, cim, alcim, ikon, api, modok: [{ mod, ikon, cim, alcim }], alapMod,
 *                        rokonCsoport, letoltesElotag, forrasCimke(q), gyoker: '../' });
 */
(function () {
  'use strict';

  const BETUK = ['A', 'B', 'C', 'D', 'E', 'F'];
  const escH = s => KandoHtml.teljes(String(s ?? ''));
  // Felülvonás: [[felul:x]] → <span class="felul">x</span>; előbb mindent kódolunk, a jelölő csak utána lesz HTML
  function jelol(s) {
    let h = escH(s), elozo;
    do { elozo = h; h = h.replace(/\[\[felul:([^\[\]]*)\]\]/g, '<span class="felul">$1</span>'); } while (h !== elozo);
    return h;
  }
  const huSzam = x => x.toLocaleString('hu-HU', { maximumFractionDigits: 1 });
  function kever(t) {
    const a = [...t];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function vaz(c) {
    const modGombok = c.modok.map(m => `<button type="button" class="mod-gomb" data-mod="${escH(m.mod)}" role="radio">`
      + `<strong><i class="fas ${escH(m.ikon)}"></i> ${escH(m.cim)}</strong><span>${escH(m.alcim || '')}</span></button>`).join('');
    return `
<div id="screen-intro">
  <div class="intro-card">
    <div class="intro-fej">
      <div class="intro-title"><i class="fas ${escH(c.ikon)}" style="color:#58a6ff"></i> ${escH(c.cim)}</div>
      <div class="intro-subtitle">${escH(c.alcim)}</div>
    </div>
    <!-- Felkészültség-térkép, görgetés nélkül: a közös kozos/css/szakmai-terkep.css rendezi (Réka, 2026-12-15, D12-75) -->
    <div class="terkep-felso">
      <div class="felso-bal">
        <div class="mod-label">Mire készülsz?</div>
        <div class="mod-valaszto" role="radiogroup" aria-label="Mire készülsz?" style="--modok:${c.modok.length}">${modGombok}</div>
        <div id="gyak-beallitas" hidden>
          <div class="mod-label">Kérdések száma</div>
          <div class="db-valaszto" id="db-valaszto"></div>
          <div class="db-figy" id="db-figy" hidden></div>
        </div>
        <div class="name-wrap">
          <div class="name-wrap-heading"><i class="fas fa-circle-exclamation"></i> A teszt kezdéséhez add meg a nevedet!</div>
          <label for="student-name"><i class="fas fa-user" style="margin-right:5px"></i>Teljes neved</label>
          <input type="text" id="student-name" class="name-input" placeholder="pl.: Kovács János" autocomplete="name" maxlength="80">
          <div class="name-error" id="name-error">Kérjük, add meg a nevedet a teszt indítása előtt.</div>
        </div>
      </div>
      <!-- A szabályok mindig látszanak, kiemelve (Réka: „senki sem fog rákattintani a szabályokra ha azok nincsenek kiemelve a szemük elé”) -->
      <div class="szabaly-doboz">
        <div class="szabaly-fej">
          <div class="mod-label"><i class="fas fa-circle-exclamation"></i> Mielőtt elkezded</div>
          <details class="intro-forras-doboz"><summary><i class="fas fa-circle-info"></i> Forrás</summary>
            <div class="intro-forras-buborek"><div class="intro-forras" id="intro-forras"></div></div>
          </details>
        </div>
        <ul class="intro-rules" id="intro-rules"></ul>
      </div>
    </div>

    <div class="terkep">
      <div class="terkep-fej">
        <div class="mod-label" id="terkep-cim">A témaköreid</div>
        <div class="terkep-jel" id="terkep-jel"></div>
        <button type="button" class="link-gomb" id="tema-mind" hidden>mind</button>
      </div>
      <div id="tema-pontok-wrap"><div class="topic-grid terkep-racs" id="tema-pontok"></div></div>
      <div id="tema-valaszto-wrap" hidden>
        <div class="topic-grid terkep-racs tema-valaszto" id="tema-valaszto"></div>
        <div class="name-error" id="tema-error">Válassz legalább egy témakört.</div>
      </div>
    </div>

    <div class="terkep-also">
      <button type="button" class="sajat-gomb" id="sajat-nyit" hidden><i class="fas fa-clock-rotate-left"></i><span>Korábbi eredményeim (<span id="sajat-db">0</span>)</span></button>
      <button type="button" class="btn-gyenge" id="btn-gyenge" hidden><i class="fas fa-bullseye"></i><span id="btn-gyenge-szoveg"></span></button>
      <button type="button" class="btn-start" id="btn-start"><i class="fas fa-play"></i><span id="btn-start-szoveg">Teszt indítása</span></button>
    </div>

    <div class="sajat-panel" id="sajat-panel" hidden role="dialog" aria-label="Korábbi eredményeim">
      <button type="button" class="sajat-zar" id="sajat-zar"><i class="fas fa-xmark"></i> Bezárás</button>
      <div class="sajat-wrap" id="sajat-wrap" hidden></div>
    </div>
  </div>
</div>

<div id="screen-quiz">
  <div class="quiz-header">
    <div class="quiz-header-title"><strong id="quiz-title"></strong><span id="header-topic"></span></div>
    <div class="timer" id="timer"><i class="fas fa-clock" style="font-size:.85rem"></i> <span id="timer-text">60:00</span></div>
  </div>
  <div class="progress-bar-wrap"><div class="progress-bar-fill" id="progress-fill" style="width:0%"></div></div>
  <div class="quiz-body">
    <div class="question-counter"><span id="q-num">1</span>/<span id="q-total">25</span>. kérdés &nbsp;·&nbsp; <span id="q-answered-count">0</span> megválaszolva</div>
    <div class="question-card" id="question-card">
      <div id="q-badge" class="question-badge"></div>
      <div id="q-formula" class="formula-hint" style="display:none"></div>
      <div id="q-figure-hely"></div>
      <div class="question-text" id="q-text"></div>
      <div class="options" id="q-options"></div>
    </div>
    <div class="nav-row">
      <button type="button" class="btn-nav" id="btn-prev" disabled><i class="fas fa-chevron-left"></i> Előző</button>
      <button type="button" class="btn-nav" id="btn-next">Következő <i class="fas fa-chevron-right"></i></button>
    </div>
    <div class="qmap-wrap">
      <div class="qmap-title"><span>Kérdéstérkép &nbsp;<span style="color:#58a6ff;font-weight:400">– kattints egy számra az ugráshoz</span></span><span id="qmap-stats"></span></div>
      <div class="qmap-grid" id="qmap-grid"></div>
      <div class="qmap-legend">
        <span><span class="dot" style="background:#1f6feb;border:1px solid #58a6ff"></span> Jelenlegi</span>
        <span><span class="dot" style="background:#1c2c4a;border:1px solid #1f6feb44"></span> Megválaszolt</span>
        <span><span class="dot" style="background:#0d1117;border:1px solid #30363d"></span> Üres</span>
        <span><span class="dot" style="background:#0d1117;border:1px solid #f59e0b44"></span> Számolás</span>
      </div>
    </div>
  </div>
</div>

<div id="screen-result">
  <div style="max-width:700px;width:100%;margin-top:32px;margin-bottom:8px;">
    <div style="font-size:1.2rem;font-weight:800;color:#e0e0e0;display:flex;align-items:center;gap:8px;"><i class="fas fa-poll" style="color:#58a6ff"></i> Eredmény</div>
  </div>
  <div class="result-card">
    <div class="result-score">
      <div style="font-size:0.85rem;color:#8b949e;margin-bottom:4px" id="result-name"></div>
      <div class="result-pct" id="result-pct">—</div>
      <div class="result-label" id="result-label"></div>
      <div class="result-hatar" id="result-hatar"></div>
      <div class="kuldes-allapot" id="szt-send-status"></div>
    </div>
    <div class="result-stats ot">
      <div class="stat-box"><div class="stat-val" id="stat-correct" style="color:#22c55e">—</div><div class="stat-lbl">Teljes</div></div>
      <div class="stat-box"><div class="stat-val" id="stat-partial" style="color:#f59e0b">—</div><div class="stat-lbl">Részleges</div></div>
      <div class="stat-box"><div class="stat-val" id="stat-wrong" style="color:#ef4444">—</div><div class="stat-lbl">Helytelen</div></div>
      <div class="stat-box"><div class="stat-val" id="stat-empty" style="color:#8b949e">—</div><div class="stat-lbl">Üres</div></div>
      <div class="stat-box"><div class="stat-val" id="stat-points" style="color:#fbbf24">—</div><div class="stat-lbl">Szerzett pont</div></div>
    </div>
    <div style="font-size:0.8rem;color:#8b949e;margin-bottom:14px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Részletes kiértékelés</div>
    <div class="review-list" id="review-list"></div>
    <div style="text-align:center;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">
      <button type="button" class="btn-restart" id="btn-restart"><i class="fas fa-redo" style="margin-right:6px"></i>Újrakezdés</button>
      <button type="button" class="btn-download" id="btn-download"><i class="fas fa-download" style="margin-right:6px"></i>Eredmény letöltése (JSON)</button>
    </div>
  </div>
</div>

<div class="overlay" id="overlay-confirm">
  <div class="overlay-box" role="dialog" aria-modal="true" aria-labelledby="overlay-cim">
    <h3 id="overlay-cim">Befejezed a tesztet?</h3>
    <p id="overlay-msg"></p>
    <div class="overlay-btns">
      <button type="button" class="btn-cancel" id="btn-megse">Mégsem</button>
      <button type="button" class="btn-confirm" id="btn-befejez">Befejezés</button>
    </div>
  </div>
</div>

<div class="kep-ablak" id="kep-ablak" role="dialog" aria-modal="true" aria-labelledby="kep-ablak-cim">
  <div class="kep-ablak-fej">
    <div class="kep-ablak-cim" id="kep-ablak-cim">Ábra</div>
    <button type="button" class="zoom-gomb" id="kep-meret"><i class="fas fa-magnifying-glass-plus"></i> <span>Nagyobb</span></button>
    <button type="button" class="zoom-gomb" id="kep-bezar"><i class="fas fa-xmark"></i> Bezárás</button>
  </div>
  <div class="kep-ablak-test" id="kep-ablak-test"><img id="kep-ablak-img" alt=""></div>
  <div class="kep-ablak-leiras" id="kep-ablak-leiras"></div>
</div>`;
  }

  function indit(cfg) {
    const SZAKMA = cfg.szakma;
    const SZABALY = Vizsgaszabaly.SZABALYOK[SZAKMA];
    const BANK = cfg.bank;
    const API = cfg.api;
    const GYOKER = cfg.gyoker || '../';
    const ROKON = cfg.rokonCsoport || {};
    let MOD = cfg.alapMod || cfg.modok[0].mod;
    let gyakDb = SZABALY.modok.gyakorlas ? SZABALY.modok.gyakorlas.dbAlap : 20;
    let gyakTemak = [...SZABALY.temak];

    document.body.insertAdjacentHTML('afterbegin', vaz(cfg));
    const $ = id => document.getElementById(id);
    document.querySelectorAll('.terkep-racs').forEach(el => el.style.setProperty('--oszlop', Math.ceil(SZABALY.temak.length / 2)));

    let current = 0, kerdesek = [], answers = [], ellenorizve = [];
    let timerInterval = null, secondsLeft = 0, secondsUsed = 0, studentName = '', fut = false;
    // Belépett tanuló (a portálról jön): a név a fiókból, az eredmény a fiókjához is mentődik, és látja a korábbiakat.
    const BELEPETT = (() => {
      try {
        const u = JSON.parse(sessionStorage.getItem('kandoUser') || 'null');
        return u && u.szerep === 'tanulo' && u.token && u.nev ? u : null;
      } catch { return null; }
    })();
    let SAJAT = [], sajatFriss = false, sajatGen = 0, fuggoKuldes = 0;
    // Felkészültség-térkép: FELK = KandoFelkeszultseg.szamol() eredménye; null = vendég, vagy még nem töltött be / nem
    // sikerült (akkor TERKEP_UZENET mondja meg, miért). A kiírt feliratok (Réka: „Tudod / Ismételd / Gyakorold”);
    // a belső állapotnevek a felkeszultseg.js-é.
    let FELK = null, TERKEP_UZENET = '';
    let kartya = null;   // a kezdőkártya magasság-rögzítője (kozos/js/kezdokartya.js), az indításnál jön létre
    const TERKEP_SZOVEG = { megy: 'tudod', ingadozik: 'ismételd', gyakorold: 'gyakorold' };
    const VAN_KEP = BANK.some(q => q.img || q.optImg);

    // ── Kezdőképernyő ──────────────────────────────────────────────────────
    // A „Mielőtt elkezded” szabálylista egy módhoz (renderIntro rajzolja)
    function szabalyLista(mod) {
      const m = SZABALY.modok[mod], o = Vizsgaszabaly.osszegzes(SZAKMA, mod), gy = mod === 'gyakorlas';
      const sor = (ikon, szin, html) => `<li><i class="fas ${ikon}"${szin ? ` style="color:${szin}"` : ''}></i> <span>${html}</span></li>`;
      const r = [];
      if (o.perc) r.push(sor('fa-clock', '', `<strong>${o.perc} perc</strong> – lejártakor a teszt magától befejeződik`));
      else r.push(sor('fa-clock', '', '<strong>Nincs időkorlát</strong> – minden kérdés után megnézheted a helyes választ'));
      if (o.kerdes) {
        const szam = o.szamolos != null ? `, köztük ${o.szamolos} számolós`
          : o.minimum ? `, köztük legalább ${o.minimum.map(c => `${c.db} ${escH(c.nev)}`).join(' és ')} egyszerű számítás` : '';
        r.push(sor('fa-list-ol', '#a78bfa', `<strong>${o.kerdes} kérdés, ${o.pont} pont</strong>${szam}`));
      }
      r.push(m.pontozas === 'c'
        ? sor('fa-star', '#fbbf24', 'A kérdés <strong>1–5 pontot</strong> ér: a témakörön belül a nehezebb kérdés legalább annyit ér, mint a könnyebb')
        : sor('fa-star', '#fbbf24', 'A kérdés a saját pontját éri (1–5), az összetettsége szerint'));
      r.push(sor('fa-check-double', '#f59e0b', 'Több helyes válasznál a rossz jelölés pontot von le, de egy kérdés pontja nem lesz negatív'));
      if (!gy) r.push(sor('fa-flag-checkered', '#22c55e',
        `<strong>${o.kuszob}%-tól sikeres</strong> – a százalékot lefelé kerekítjük egészre, így pl.: ${o.kuszob - 1},9% még nem elég`));
      if (VAN_KEP) r.push(sor('fa-magnifying-glass-plus', '#58a6ff', 'Az ábrára kattintva <strong>nagyíthatsz</strong> – a válaszod ettől nem változik'));
      r.push(sor('fa-calculator', '#f59e0b', 'Számolásnál érdemes ceruzát, papírt és számológépet előkészíteni'));
      return r;
    }

    function renderIntro() {
      const m = SZABALY.modok[MOD], gy = MOD === 'gyakorlas';
      document.querySelectorAll('.mod-gomb').forEach(b => {
        b.classList.toggle('aktiv', b.dataset.mod === MOD);
        b.setAttribute('aria-checked', String(b.dataset.mod === MOD));
      });
      const r = szabalyLista(MOD);
      $('intro-rules').innerHTML = r.join('');
      // 6-nál több szabálynál (pl.: ábranagyítás is) két független hasáb – a doboz így nem lesz magasabb (szakmai-terkep.css)
      $('intro-rules').classList.toggle('hasabos', r.length > 6);
      $('intro-forras').textContent = 'Forrás: ' + m.forras + '.';
      $('gyak-beallitas').hidden = !gy;
      $('tema-pontok-wrap').hidden = gy;
      $('tema-valaszto-wrap').hidden = !gy;
      $('tema-mind').hidden = !gy;
      $('btn-start-szoveg').textContent = gy ? 'Gyakorlás indítása' : 'Teszt indítása';
      terkepFej();
      if (gy) {
        $('db-valaszto').innerHTML = m.dbValasztek.map(n =>
          `<button type="button" class="db-gomb${n === gyakDb ? ' aktiv' : ''}" data-db="${n}" aria-pressed="${n === gyakDb}">${n} kérdés</button>`).join('');
        const max = Vizsgaszabaly.elerheto(BANK, SZAKMA, gyakTemak, ROKON);
        const figy = $('db-figy');
        figy.hidden = !gyakTemak.length || max >= gyakDb;
        figy.textContent = `A kiválasztott témakörökben ${max} különböző kérdés van, ezért a gyakorlás ${max} kérdéssel indul.`;
        $('tema-valaszto').innerHTML = SZABALY.temak.map((tm, i) => {
          const be = gyakTemak.includes(tm);
          return `<button type="button" class="topic-tag tema-gomb terkep-csempe all-${csempeAllapot(tm)}${be ? ' aktiv' : ''}" data-tema="${i}" aria-pressed="${be}">`
            + `<i class="fas ${be ? 'fa-square-check' : 'fa-square'} cs-pipa"></i><strong>${escH(tm)}</strong>${csempeTest(tm)}</button>`;
        }).join('');
      } else {
        // a kérdésszám az OSZTV-nél témakörönként sorsolt is lehet (pl.: „4–5 kérdés”, D12-77)
        const dbT = Vizsgaszabaly.temaDbTartomany(SZAKMA, MOD), dbSzoveg = ([a, b]) => (a === b ? a : `${a}–${b}`);
        $('tema-pontok').innerHTML = SZABALY.temak.map(tm =>
          `<div class="topic-tag terkep-csempe all-${csempeAllapot(tm)}"><strong>${escH(tm)}</strong>`
          + `${csempeTest(tm, `${dbSzoveg(dbT[tm])} kérdés · ${m.temak[tm][1]} pont`)}</div>`).join('');
      }
      if (kartya) kartya.utana();   // ha a tartalom magasabb lett (pl.: figyelmeztetés), onnantól ez a kártya magassága
    }

    // ── Felkészültség-térkép (Réka, 2026-12-15, D12-75): a témakörök a saját korábbi válaszok szerint színezve ──
    function csempeAllapot(tm) { return FELK ? FELK[tm].allapot : 'vendeg'; }
    // A csempe alja (kompakt): sáv + százalék, alatta egy sor – vizsga/OSZTV módban „4 kérdés · 10 pont · tudod”,
    // gyakorlásban „tudod · 15 kérdésből”.
    function csempeTest(tm, suly = '') {
      const f = FELK && FELK[tm], resz = suly ? [suly] : [];
      let sav = '';
      if (f && f.allapot === 'nincs') resz.push('még nem volt kérdés belőle');
      else if (f && f.allapot === 'keves') resz.push(`kevés adat (${f.db} kérdés)`);
      else if (f) {
        sav = `<span class="cs-sor"><span class="cs-sav"><span style="width:${f.pct}%"></span></span><span class="cs-pct">${f.pct}%</span></span>`;
        resz.push(`<b>${TERKEP_SZOVEG[f.allapot]}</b>` + (suly ? '' : ` · ${f.db} kérdésből`));
      }
      return resz.length || sav ? `<span class="cs-also">${sav}${resz.length ? `<span class="cs-allapot">${resz.join(' · ')}</span>` : ''}</span>` : '';
    }
    function gyengeTemak() {
      return FELK ? SZABALY.temak.filter(tm => ['gyakorold', 'ingadozik'].includes(FELK[tm].allapot)) : [];
    }
    function terkepFej() {
      const F = KandoFelkeszultseg, jel = $('terkep-jel');
      if (!BELEPETT) {
        // tanuló csak regisztráció után léphet be – iskolai fiókos belépés nincs (Réka, 2026-12-16)
        jel.innerHTML = `<span><a href="${GYOKER}login.html">Regisztrálj és lépj be</a> az iskolai e-mail-címeddel, és itt megmutatjuk, melyik témakört tudod jól, és melyiket érdemes gyakorolni.</span>`;
      } else if (TERKEP_UZENET) {
        jel.innerHTML = `<span>${TERKEP_UZENET}</span>`;
      } else if (!FELK) {
        jel.innerHTML = '<span>Betöltöm a korábbi válaszaidat…</span>';
      } else if (!SAJAT.length || !SZABALY.temak.some(tm => FELK[tm].db >= F.MIN)) {
        jel.innerHTML = SAJAT.length
          ? `<span>Témakörönként még kevés a válaszod: ha egy témakörből legalább ${F.MIN} kérdésre válaszoltál, itt látod, jól tudod-e, vagy érdemes gyakorolni.</span>`
          : '<span>Az első kitöltés után itt látod, melyik témakört tudod jól, és melyiket érdemes gyakorolni.</span>';
      } else {
        jel.innerHTML = `<span class="jel all-megy">${TERKEP_SZOVEG.megy} (${F.ZOLD}%-tól)</span><span class="jel all-ingadozik">${TERKEP_SZOVEG.ingadozik} (${F.SARGA}–${F.ZOLD - 1}%)</span>`
          + `<span class="jel all-gyakorold">${TERKEP_SZOVEG.gyakorold} (${F.SARGA}% alatt)</span><span>– témakörönként a legutóbbi legfeljebb ${F.UTOLSO} kérdésed, minden módból</span>`;
      }
      const gyenge = gyengeTemak();
      $('btn-gyenge').hidden = !gyenge.length;
      $('btn-gyenge-szoveg').textContent = `Gyakorold a gyengébb témáidat (${gyenge.length})`;
      $('sajat-nyit').hidden = !SAJAT.length;
      $('sajat-db').textContent = SAJAT.length;
    }
    // A „Korábbi eredményeim” lap a kártyán belül nyílik: amíg nyitva van, a mögötte lévő rész nem kattintható és
    // billentyűvel sem érhető el (inert), a Forrás-buborék bezárul; zárás után a fókusz a nyitó gombra (ha az már nem
    // látszik, az indításra) kerül vissza.
    function sajatLap(nyit) {
      const lap = $('sajat-panel');
      if (nyit) { const sz = document.querySelector('.intro-forras-doboz[open]'); if (sz) sz.open = false; }
      lap.hidden = !nyit;
      [...lap.parentElement.children].forEach(el => { if (el !== lap) el.inert = nyit; });
      const nyito = $('sajat-nyit');
      (nyit ? $('sajat-zar') : nyito.hidden ? $('btn-start') : nyito).focus();
    }

    // ── Belépés és saját eredmények ────────────────────────────────────────
    function belepesBeallit() {
      const wrap = document.querySelector('.name-wrap');
      if (BELEPETT) {
        // a név egy sorban marad, a túl hosszút „…” zárja, a teljes név rámutatáskor látszik (D12-78 P3)
        wrap.innerHTML = `<div class="belepve"><i class="fas fa-circle-check"></i><div class="belepve-szoveg">`
          + `<div class="belepve-nev" title="${escH(BELEPETT.nev)}">Belépve: <strong>${escH(BELEPETT.nev)}</strong></div>`
          + `<div class="name-megj" style="margin-top:2px">Az eredményed a fiókodhoz mentődik, és a tanárod is látja. <a href="${GYOKER}portal.html">Vissza a portálra</a></div></div></div>`
          + '<div class="name-error" id="name-error"></div>';
        sajatBetolt();
      } else {
        wrap.insertAdjacentHTML('beforeend', '<div class="name-megj"><i class="fas fa-paper-plane"></i> Az eredményed belépés nélkül is eljut a tanárodhoz. '
          + `Ha az iskolai e-mail-címeddel <a href="${GYOKER}login.html">regisztrálsz és belépsz</a>, a korábbi eredményeidet és a fejlődésedet is látod.</div>`);
      }
    }

    async function sajatBetolt() {
      const gen = ++sajatGen;
      try {
        const r = await fetch(`${API}/sajat`, { headers: { Authorization: `Bearer ${BELEPETT.token}` } });
        if (gen !== sajatGen) return;
        if (r.status === 401) {
          sajatHiba('A belépésed lejárt, ezért most nem látod a korábbi eredményeidet. '
            + `<a href="${GYOKER}login.html">Lépj be újra</a>. Ha most kitöltöd a tesztet, az eredményed így is eljut a tanárodhoz.`,
            `A belépésed lejárt, ezért most nem látod a térképedet. <a href="${GYOKER}login.html">Lépj be újra</a>. Ha most kitöltöd a tesztet, az eredményed így is eljut a tanárodhoz.`);
          return;
        }
        if (!r.ok) throw new Error(r.status);
        const lista = await r.json();
        if (gen !== sajatGen) return;
        SAJAT = Array.isArray(lista) ? lista : [];
      } catch {
        if (gen !== sajatGen) return;
        sajatHiba('Most nem sikerült betölteni a korábbi eredményeidet.', 'Most nem sikerült betölteni a korábbi válaszaidat, ezért a térkép nem színezett.');
        return;
      }
      TERKEP_UZENET = '';
      sajatRajzol();
    }

    // Sikertelen (újra)betöltés: a korábbi, már nem igazolt lista és térkép nem marad aktív – semleges csempék,
    // nincs „gyengébb témák” gomb, a lista helyén és a térkép fejében a hibaüzenet.
    function sajatHiba(listaSzoveg, terkepSzoveg) {
      const doboz = $('sajat-wrap');
      SAJAT = []; FELK = null; TERKEP_UZENET = terkepSzoveg;
      doboz.hidden = false;
      doboz.innerHTML = `<div class="mod-label">Korábbi eredményeim</div><div class="name-megj">${listaSzoveg}</div>`;
      renderIntro();
      kartya.mer();
    }

    function sajatErtekeles(r) {
      const m = SZABALY.modok[r.mod];
      if (!m || r.mod === 'gyakorlas') return '<span class="sajat-gy">gyakorlás</span>';
      if (r.szazalek >= m.kuszob) return '<span class="sajat-ok">sikeres</span>';
      const ha = r.szerzettPont != null && r.maxPont ? hatarAllapot(r.szerzettPont, r.maxPont, m.kuszob, true) : null;
      return '<span class="sajat-nem">nem sikeres</span>' + (ha && ha.hiany ? `<span class="sajat-hiany"> · ${huSzam(ha.hiany)} pont hiányzott</span>` : '');
    }

    function sajatRajzol() {
      const doboz = $('sajat-wrap');
      const nyitott = new Set([...doboz.querySelectorAll('.sajat-reszlet:not([hidden])')].map(el => el.dataset.id));
      doboz.hidden = false;
      FELK = KandoFelkeszultseg.szamol(SAJAT, SZABALY.temak);
      renderIntro();
      kartya.mer();   // a színezett csempék magasabbak lehetnek: minden módot újramérünk
      if (!SAJAT.length) {
        doboz.innerHTML = '<div class="mod-label">Korábbi eredményeim</div><div class="name-megj">Még nincs mentett kitöltésed. Az első után itt látod a fejlődésedet.</div>';
        return;
      }
      const osszeg = cfg.modok.map(x => x.mod).filter(m => SZABALY.modok[m]).map(m => {
        const s = SAJAT.filter(r => r.mod === m);           // a legújabb elöl
        if (!s.length) return `<span data-mod="${m}"><strong>${escH(SZABALY.modok[m].nev)}</strong>: még nincs kitöltésed</span>`;
        const legjobb = Math.max(...s.map(r => r.szazalek));
        const irany = s.length < 2 ? '' : s[0].szazalek > s[1].szazalek ? ' <i class="fas fa-arrow-trend-up fel" title="javult"></i>'
          : s[0].szazalek < s[1].szazalek ? ' <i class="fas fa-arrow-trend-down le" title="romlott"></i>' : '';
        return `<span data-mod="${m}"><strong>${escH(SZABALY.modok[m].nev)}</strong>: ${s.length} kitöltés · utolsó ${s[0].szazalek}%${irany} · legjobb ${legjobb}%</span>`;
      }).join('');
      const sorok = SAJAT.map((r, i) => {
        const pont = r.szerzettPont != null && r.maxPont ? `${huSzam(r.szerzettPont)} / ${huSzam(r.maxPont)} p · ` : '';
        const mod = SZABALY.modok[r.mod] ? SZABALY.modok[r.mod].nev : 'korábbi teszt';
        return `<button type="button" class="sajat-sor" data-i="${i}"><span>${escH(r.datum)} · ${escH(mod)}</span>`
          + `<span>${pont}<strong>${r.szazalek}%</strong></span><span class="sajat-min">${sajatErtekeles(r)}</span></button>`
          + `<div class="sajat-reszlet" id="sajat-r-${i}" data-id="${escH(r.id)}" hidden></div>`;
      }).join('');
      doboz.innerHTML = '<div class="mod-label">Korábbi eredményeim <span style="text-transform:none;letter-spacing:0;font-weight:400">– kattints egy sorra: mit rontottál el?</span></div>'
        + (osszeg ? `<div class="sajat-osszeg">${osszeg}</div>` : '') + `<div class="sajat-alcim">Minden kitöltésed – a legújabb felül</div><div class="sajat-lista">${sorok}</div>`;
      doboz.querySelectorAll('.sajat-sor').forEach(b => b.addEventListener('click', () => sajatReszlet(+b.dataset.i)));
      SAJAT.forEach((r, k) => { if (nyitott.has(String(r.id))) sajatReszlet(k); });
    }

    function valaszSzoveg(v, tipus) {
      if (v == null || v === '') return '(nem válaszolt)';
      let x = v;
      if (typeof v === 'string' && v.startsWith('[')) { try { x = JSON.parse(v); } catch { /* marad szöveg */ } }
      if (Array.isArray(x)) return x.length ? x.join(tipus === 'ranking' ? ' → ' : '; ') : '(nem válaszolt)';
      return String(x);
    }

    function sajatReszlet(i) {
      const el = $(`sajat-r-${i}`);
      if (!el.hidden) { el.hidden = true; return; }
      let v = [];
      try { v = JSON.parse(SAJAT[i].valaszokJson || '[]'); } catch { /* üres */ }
      const rossz = v.map((x, k) => ({ ...x, k })).filter(x => x.eredmeny !== 'helyes');
      el.innerHTML = !v.length ? 'Ehhez a kitöltéshez nincs mentett válasz.'
        : !rossz.length ? '<span class="sajat-ok">Minden kérdésre teljes pontot kaptál.</span>'
        : rossz.map(x => `<div class="hiba"><strong>${x.k + 1}. ${jelol(x.kerdes)}</strong>`
            + (x.pontszam != null && (x.max_pont ?? x.maxPont) ? ` <span class="hiba-v">(${huSzam(x.pontszam)} / ${huSzam(x.max_pont ?? x.maxPont)} pont)</span>` : '')
            + `<div class="hiba-v">Te: ${jelol(valaszSzoveg(x.valasz, x.tipus))}</div>`
            + `<div>Helyes: ${jelol(valaszSzoveg(x.helyesValasz ?? x.helyes_valasz, x.tipus))}</div></div>`).join('');
      el.hidden = false;
    }

    // ── Indítás ────────────────────────────────────────────────────────────
    // A sorba rendezés induló sorrendje sosem a helyes (különben érintetlenül is „jó” lenne)
    function rangsorKever(helyes) {
      if (helyes.length < 2) return [...helyes];
      let a;
      do { a = kever(helyes); } while (a.every((x, i) => x === helyes[i]));
      return a;
    }

    // Egy kérdés megjelenítési nézete: a válaszlehetőség szövege, képe, alt-szövege és értéke együtt keveredik;
    // képes válasznál a sorszám („2. rajz”) a megjelenítési helyből jön. A pontozás az eredeti szöveggel (érték) dolgozik.
    function nezet(q) {
      const qq = { ...q };
      const opts = q.type === 'truefalse' ? ['Igaz', 'Hamis'] : q.opts;
      if (opts) {
        const sorrend = q.type === 'truefalse' ? opts.map((_, i) => i) : kever(opts.map((_, i) => i));
        qq._opts = sorrend.map((i, hely) => ({
          ertek: opts[i],
          felirat: q.optImg ? opts[i].replace(/^\d+\./, `${hely + 1}.`) : opts[i],
          img: q.optImg ? q.optImg[i] : null,
          alt: q.optAlt ? q.optAlt[i] : ''
        }));
      }
      if (q.type === 'ranking') qq._display = rangsorKever(q.ans);
      return qq;
    }
    const felirat = (q, ertek) => (q._opts && q._opts.find(o => o.ertek === ertek) || { felirat: ertek }).felirat;
    const helyesSzoveg = q => q.type === 'multiple' ? q.ans.map(a => felirat(q, a)).join(', ')
      : q.type === 'ranking' ? q.ans.join(' → ') : felirat(q, q.ans);
    const valaszFelirat = (q, a) => q.type === 'multiple' ? (a && a.length ? a.map(x => felirat(q, x)).join(', ') : '(nem válaszolt)')
      : q.type === 'ranking' ? (a || []).join(' → ') : (a == null ? '(nem válaszolt)' : felirat(q, a));

    function startQuiz() {
      const inp = $('student-name');
      const err = $('name-error');
      studentName = BELEPETT ? BELEPETT.nev : inp.value.trim();
      if (!studentName) { inp.classList.add('error'); err.classList.add('show'); inp.focus(); return; }
      if (inp) inp.classList.remove('error');
      err.classList.remove('show');
      if (MOD === 'gyakorlas' && !gyakTemak.length) { $('tema-error').classList.add('show'); return; }
      const e = Vizsgaszabaly.osszeallit(BANK, SZAKMA, MOD, { rokonCsoport: ROKON, temak: gyakTemak, db: gyakDb });
      if (e.figyelmeztetes.length) console.warn('Kérdéssor:', e.figyelmeztetes.join('; '));
      inditKerdesekkel(e.kerdesek);
    }

    function inditKerdesekkel(lista) {
      kerdesek = lista.map(nezet);
      answers = kerdesek.map(q => (q.type === 'multiple' ? [] : null));
      ellenorizve = kerdesek.map(() => false);
      $('screen-intro').style.display = 'none';
      $('screen-quiz').style.display = 'flex';
      current = 0;
      const perc = SZABALY.modok[MOD].perc;
      secondsLeft = perc ? perc * 60 : 0;
      secondsUsed = 0;
      $('timer-text').textContent = perc ? `${String(perc).padStart(2, '0')}:00` : '00:00';
      $('timer').className = 'timer';
      $('quiz-title').textContent = `${SZABALY.nev} – ${SZABALY.modok[MOD].nev}`;
      $('q-total').textContent = kerdesek.length;
      fut = true;
      buildQmap();
      renderQuestion();
      startTimer();
      window.scrollTo(0, 0);
    }

    function restartQuiz() {
      $('screen-result').style.display = 'none';
      $('screen-intro').style.display = 'flex';
      kartya.mer(true);   // a teszt alatt rejtve volt: újramérés (közben átméretezhették az ablakot)
      if (BELEPETT && !sajatFriss && fuggoKuldes === 0) sajatBetolt();
      sajatFriss = false;
      window.scrollTo(0, 0);
    }

    // ── Óra ────────────────────────────────────────────────────────────────
    function startTimer() {
      clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        const korlat = !!SZABALY.modok[MOD].perc;
        if (korlat) secondsLeft--;
        secondsUsed++;
        const kijelzo = korlat ? secondsLeft : secondsUsed;
        $('timer-text').textContent = `${String(Math.floor(kijelzo / 60)).padStart(2, '0')}:${String(kijelzo % 60).padStart(2, '0')}`;
        const el = $('timer');
        el.className = 'timer';
        if (!korlat) return;
        if (secondsLeft <= 300) el.classList.add('warning');
        if (secondsLeft <= 60) { el.classList.remove('warning'); el.classList.add('danger'); }
        if (secondsLeft <= 0) { clearInterval(timerInterval); finishQuiz(); }
      }, 1000);
    }

    // ── Képnagyítás (oldalon belül) ────────────────────────────────────────
    let kepVissza = null, kepNagy = false;
    function kepNagyit(src, alt, cim) {
      kepVissza = document.activeElement;
      kepNagy = false;
      const ablak = $('kep-ablak'), img = $('kep-ablak-img');
      ablak.classList.remove('nagy');
      img.style.width = ''; img.style.height = '';
      img.src = src; img.alt = alt || 'Ábra';
      $('kep-ablak-cim').textContent = cim || 'Ábra';
      $('kep-ablak-leiras').textContent = alt || '';
      $('kep-ablak-leiras').hidden = !alt;
      $('kep-meret').querySelector('span').textContent = 'Nagyobb';
      ablak.classList.add('active');
      $('kep-bezar').focus();
    }
    function kepBezar() {
      $('kep-ablak').classList.remove('active');
      if (kepVissza && kepVissza.focus) kepVissza.focus();
    }
    $('kep-bezar').addEventListener('click', kepBezar);
    $('kep-meret').addEventListener('click', () => {
      kepNagy = !kepNagy;
      const img = $('kep-ablak-img'), test = $('kep-ablak-test');
      $('kep-ablak').classList.toggle('nagy', kepNagy);
      img.style.width = kepNagy ? `${Math.round(test.clientWidth * 2)}px` : '';
      img.style.height = kepNagy ? 'auto' : '';
      $('kep-meret').querySelector('span').textContent = kepNagy ? 'Képernyőhöz igazítás' : 'Nagyobb';
    });
    $('kep-ablak-test').addEventListener('click', e => { if (e.target === e.currentTarget) kepBezar(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('kep-ablak').classList.contains('active')) kepBezar(); });

    // Nagyítható kép gomb: a kattintás nem jut el a válaszlehetőségig (a válasz nem változik)
    function nagyithatoKep(src, alt, cim, osztaly) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'kep-nagyit';
      b.setAttribute('aria-label', `Nagyítás: ${cim}`);
      b.innerHTML = `<img src="${escH(src)}" alt="${escH(alt || cim)}"${osztaly ? ` class="${osztaly}"` : ''}><span class="nagyit-jel"><i class="fas fa-magnifying-glass-plus"></i> Nagyítás</span>`;
      b.addEventListener('click', e => { e.stopPropagation(); kepNagyit(src, alt, cim); });
      b.addEventListener('keydown', e => e.stopPropagation());
      return b;
    }

    // ── Kérdés megjelenítése ───────────────────────────────────────────────
    function renderQuestion() {
      const q = kerdesek[current];
      const badge = $('q-badge');
      badge.className = 'question-badge' + (q.calc ? ' calc' : '');
      const typeLabel = q.type === 'truefalse' ? ' · Igaz/Hamis' : q.type === 'multiple' ? ' · Több helyes' : q.type === 'ranking' ? ' · Rangsorolás' : '';
      const forras = cfg.forrasCimke ? cfg.forrasCimke(q) : '';
      badge.innerHTML = (q.calc ? `<i class="fas fa-calculator"></i> SZÁMOLÁS – ${escH(q.topic)}` : `<i class="fas fa-book-open"></i> ${escH(q.topic)}`)
        + typeLabel + (forras ? ` · <span class="forras-jel">${escH(forras)}</span>` : '')
        + ` <span class="pts-badge"><i class="fas fa-star"></i>${q.points} pont</span>`;

      const fhint = $('q-formula');
      if (q.formula) {
        fhint.style.display = 'flex';
        fhint.innerHTML = `<i class="fas fa-lightbulb" style="margin-top:2px;flex-shrink:0"></i><span><strong>Képlet:</strong> ${jelol(q.formula)}</span>`;
      } else fhint.style.display = 'none';

      const hely = $('q-figure-hely');
      hely.innerHTML = '';
      if (q.img) {
        const fig = document.createElement('div');
        fig.className = 'q-figure';
        fig.appendChild(nagyithatoKep(q.img, q.imgAlt || 'Ábra a kérdéshez', `${current + 1}. kérdés ábrája`));
        if (q.kepMegjegyzes) {
          const megj = document.createElement('div');
          megj.className = 'q-image-note';
          megj.textContent = q.kepMegjegyzes;
          fig.appendChild(megj);
        }
        hely.appendChild(fig);
      }

      $('q-text').innerHTML = jelol(q.q);
      $('q-num').textContent = current + 1;
      $('header-topic').textContent = q.topic;

      const container = $('q-options');
      container.innerHTML = '';
      container.className = 'options' + (q.optImg ? ' kepes' : '');
      const tipp = (osztaly, html) => { const d = document.createElement('div'); d.className = osztaly; d.innerHTML = html; container.appendChild(d); };
      if (q.type === 'truefalse') {
        tipp('tf-hint', '<i class="fas fa-balance-scale" style="margin-right:5px"></i>Igaz/Hamis kérdés – válassz egyet');
        valaszGombok(q, container, false);
      } else if (q.type === 'multiple') {
        tipp('type-hint', '<i class="fas fa-check-double"></i> Több helyes válasz – jelöld be az összeset!');
        valaszGombok(q, container, true);
      } else if (q.type === 'ranking') {
        tipp('type-hint', '<i class="fas fa-sort"></i> Rangsorolás – rendezd a helyes sorrendbe a nyilakkal!');
        renderRankingOpts(container);
      } else valaszGombok(q, container, false);
      if (MOD === 'gyakorlas') gyakVisszajelzes(q, container);

      $('btn-prev').disabled = current === 0;
      const btnNext = $('btn-next');
      if (current === kerdesek.length - 1) {
        btnNext.className = 'btn-submit';
        btnNext.innerHTML = '<i class="fas fa-flag-checkered"></i> Befejezés';
        btnNext.onclick = confirmSubmit;
      } else {
        btnNext.className = 'btn-nav';
        btnNext.innerHTML = 'Következő <i class="fas fa-chevron-right"></i>';
        btnNext.onclick = () => navigate(1);
      }
      btnNext.disabled = false;
      updateProgress();
      updateQmap();
    }

    // Egy és több helyes válasz (szöveges vagy képes). A válaszlehetőség gombként viselkedik (egér, Enter, szóköz);
    // a benne lévő kép külön nagyító gomb, ami nem jelöl be.
    function valaszGombok(q, container, tobb) {
      const zar = ellenorizve[current];
      const sel = tobb ? (answers[current] || []) : answers[current];
      q._opts.forEach((o, i) => {
        const jelolve = tobb ? sel.includes(o.ertek) : sel === o.ertek;
        const helyes = tobb ? q.ans.includes(o.ertek) : o.ertek === q.ans;
        const div = document.createElement('div');
        div.className = zar ? 'option zarva' + (helyes ? ' correct' : jelolve ? ' wrong' : '')
          : 'option' + (jelolve ? (tobb ? ' multi-sel' : ' selected') : '');
        div.setAttribute('role', tobb ? 'checkbox' : 'radio');
        div.setAttribute('aria-checked', String(!!jelolve));
        if (zar) div.setAttribute('aria-disabled', 'true'); else div.tabIndex = 0;
        div.innerHTML = `<div class="opt-letter">${BETUK[i]}</div><div class="opt-test"><div class="opt-text${o.img ? ' opt-felirat' : ''}">${jelol(o.felirat)}</div></div>`;
        if (o.img) div.querySelector('.opt-test').appendChild(nagyithatoKep(o.img, o.alt, `${BETUK[i]}) ${o.felirat}`));
        if (!zar) {
          const valaszt = () => {
            if (tobb) {
              const arr = [...(answers[current] || [])];
              const k = arr.indexOf(o.ertek);
              if (k === -1) arr.push(o.ertek); else arr.splice(k, 1);
              answers[current] = arr;
            } else answers[current] = o.ertek;
            renderQuestion();
            const uj = $('q-options').querySelectorAll('.option')[i];
            if (uj && document.activeElement === document.body) uj.focus();
          };
          div.addEventListener('click', valaszt);
          div.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); valaszt(); } });
        }
        container.appendChild(div);
      });
    }

    function renderRankingOpts(container) {
      const order = answers[current] || kerdesek[current]._display || [];
      order.forEach((item, i) => {
        const row = document.createElement('div');
        row.className = 'ranking-item';
        row.innerHTML = `<div class="rank-num">${i + 1}</div><div class="rank-text">${jelol(item)}</div>`
          + '<div class="rank-btns">'
          + `<button type="button" class="rank-btn" data-dir="-1" aria-label="Feljebb"${i === 0 || ellenorizve[current] ? ' disabled' : ''}><i class="fas fa-chevron-up"></i></button>`
          + `<button type="button" class="rank-btn" data-dir="1" aria-label="Lejjebb"${i === order.length - 1 || ellenorizve[current] ? ' disabled' : ''}><i class="fas fa-chevron-down"></i></button></div>`;
        row.querySelectorAll('.rank-btn').forEach(b => b.addEventListener('click', () => moveRank(i, Number(b.dataset.dir))));
        container.appendChild(row);
      });
    }

    function moveRank(idx, dir) {
      if (ellenorizve[current]) return;
      const arr = [...(answers[current] || kerdesek[current]._display || [])];
      const ni = idx + dir;
      if (ni < 0 || ni >= arr.length) return;
      [arr[idx], arr[ni]] = [arr[ni], arr[idx]];
      answers[current] = arr;
      renderQuestion();
      // a fókusz a mozgatott elem gombján marad (billentyűzettel is végig lehet rendezni)
      const gomb = $('q-options').querySelectorAll('.ranking-item')[ni]?.querySelector(`.rank-btn[data-dir="${dir}"]`);
      if (gomb && !gomb.disabled) gomb.focus();
    }

    // Szabad gyakorlás: „Ellenőrzés” gomb, utána a kérdés zárolva, látszik a helyes válasz
    function gyakVisszajelzes(q, container) {
      const doboz = document.createElement('div');
      doboz.className = 'gyak-visszajelzes';
      if (!ellenorizve[current]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-ellenoriz';
        b.innerHTML = '<i class="fas fa-circle-check"></i> Ellenőrzés';
        b.disabled = q.type !== 'ranking' && !isAnswered(current);
        b.addEventListener('click', () => {
          if (q.type === 'ranking' && !answers[current]) answers[current] = [...q._display];
          ellenorizve[current] = true;
          renderQuestion();
        });
        doboz.appendChild(b);
      } else {
        const pts = calcPoints(q, answers[current]);
        const teljes = pts === q.points;
        doboz.classList.add(teljes ? 'jo' : pts > 0 ? 'resz' : 'rossz');
        doboz.innerHTML = teljes
          ? `<i class="fas fa-check"></i> Helyes! +${huSzam(pts)} pont`
          : `<i class="fas ${pts > 0 ? 'fa-circle-half-stroke' : 'fa-xmark'}"></i> ${pts > 0 ? `Részben jó: +${huSzam(pts)} pont.` : 'Nem jó.'} A helyes válasz: <strong>${jelol(helyesSzoveg(q))}</strong>`;
        const pm = document.createElement('span');
        pm.className = 'gyak-pont';
        pm.textContent = pontMagyarazat(q, answers[current], pts);
        doboz.appendChild(pm);
      }
      container.appendChild(doboz);
    }

    function pontMagyarazat(q, ans, pts) {
      const ossz = `${huSzam(pts)} / ${q.points} pont`;
      const pontos = n => Math.abs(q.points * 10 / n - Math.round(q.points * 10 / n)) < 1e-9;
      const kerekit = ' A kérdés pontját a végén egy tizedesre kerekítjük.';
      if (q.type === 'multiple') {
        const n = q.ans.length, tort = !pontos(n);
        const resz = tort ? `${q.points}/${n}` : huSzam(q.points / n);
        const jo = (ans || []).filter(a => q.ans.includes(a)).length, rossz = (ans || []).length - jo;
        return `A kérdés ${q.points} pontos, ${n} helyes válasszal: jó jelölésenként +${resz}, rossz jelölésenként −${resz} pont `
          + `(a kérdés pontja nem lehet negatív).${tort ? kerekit : ''} Most ${jo} jó és ${rossz} rossz jelölés: ${ossz}.`;
      }
      if (q.type === 'ranking') {
        const jo = (ans || []).filter((x, i) => x === q.ans[i]).length;
        return `A kérdés ${q.points} pontos, a pont a jó helyre tett elemek arányában jár.${pontos(q.ans.length) ? '' : kerekit} `
          + `Most ${jo} / ${q.ans.length} jó helyen: ${ossz}.`;
      }
      return `A kérdés ${q.points} pontos (az összetettsége szerint); csak a helyes válasz ér pontot: ${ossz}.`;
    }

    function navigate(dir) {
      const next = current + dir;
      if (next >= 0 && next < kerdesek.length) { current = next; renderQuestion(); }
    }
    function goToQuestion(idx) { current = idx; renderQuestion(); }

    // ── Pontszámítás ───────────────────────────────────────────────────────
    function isAnswered(i) {
      const a = answers[i], q = kerdesek[i];
      if (q.type === 'multiple') return !!(a && a.length > 0);
      return a !== null;
    }
    function hatarPont(kuszob, total) { return Math.ceil(kuszob * total / 10 - 1e-9) / 10; }
    function hatarAllapot(earned, total, kuszob, vizsga) {
      const kell = hatarPont(kuszob, total);
      const kul = Math.round((earned - kell) * 10) / 10;
      const hatar = `${kuszob}% = ${huSzam(kell)} pont`;
      if (kul === 0) return { cls: 'fent', txt: vizsga ? `Pont elérted a határt (${hatar}).` : `Ez a szakmai vizsgán éppen elég lenne (${hatar}).` };
      if (kul > 0) return { cls: 'fent', txt: vizsga ? `${huSzam(kul)} ponttal a határ fölött (${hatar}).` : `Ez a szakmai vizsgán már sikeres lenne (${hatar}).` };
      const hiany = -kul, kozel = hiany <= total * 0.1;
      const txt = vizsga
        ? (kozel ? `Már csak ${huSzam(hiany)} pont hiányzott a sikereshez` : `A sikereshez ${huSzam(hiany)} pont hiányzott`)
        : (kozel ? `A szakmai vizsgán már csak ${huSzam(hiany)} pont hiányozna a sikereshez` : `A szakmai vizsgán ${huSzam(hiany)} pont hiányozna a sikereshez`);
      return { cls: kozel ? 'kozel' : '', txt: `${txt} (${hatar}).`, hiany };
    }
    function pontOsszeg(pontok) { return pontok.reduce((s, p) => s + Math.round(p * 10), 0) / 10; }
    function szazalekLe(earned, total) { return Math.floor(Math.round(earned * 10) * 10 / total); }

    function calcPoints(q, ans) {
      if (q.type === 'single' || q.type === 'truefalse' || q.type === 'image-q') return ans === q.ans ? q.points : 0;
      if (q.type === 'multiple') {
        if (!ans || ans.length === 0) return 0;
        const jo = ans.filter(a => q.ans.includes(a)).length, rossz = ans.filter(a => !q.ans.includes(a)).length;
        // minden helyes jelölés 1 részt ér, minden hibás 1 részt levon; a kérdés pontja nem negatív
        return Math.max(0, Math.round(Math.max(0, jo - rossz) / q.ans.length * q.points * 10) / 10);
      }
      if (q.type === 'ranking') {
        if (!ans) return 0;
        return Math.round(ans.filter((x, i) => x === q.ans[i]).length / q.ans.length * q.points * 10) / 10;
      }
      return 0;
    }

    function updateProgress() {
      const db = answers.filter((_, i) => isAnswered(i)).length;
      $('progress-fill').style.width = `${db / kerdesek.length * 100}%`;
      $('q-answered-count').textContent = db;
    }

    // ── Kérdéstérkép ───────────────────────────────────────────────────────
    function buildQmap() {
      const grid = $('qmap-grid');
      grid.innerHTML = '';
      kerdesek.forEach((q, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'qmap-btn' + (q.calc ? ' calc-q' : '');
        btn.id = `qmap-${i}`;
        btn.textContent = i + 1;
        btn.title = q.topic;
        btn.addEventListener('click', () => goToQuestion(i));
        grid.appendChild(btn);
      });
    }
    function updateQmap() {
      const db = answers.filter((_, i) => isAnswered(i)).length;
      $('qmap-stats').textContent = `${db}/${kerdesek.length} megválaszolva`;
      kerdesek.forEach((q, i) => {
        const btn = $(`qmap-${i}`);
        if (!btn) return;
        btn.className = 'qmap-btn' + (q.calc ? ' calc-q' : '');
        if (i === current) btn.classList.add('current');
        else if (isAnswered(i)) btn.classList.add('answered');
      });
    }

    // ── Befejezés ──────────────────────────────────────────────────────────
    function confirmSubmit() {
      const empty = answers.filter((_, i) => !isAnswered(i)).length;
      $('overlay-msg').innerHTML = empty > 0
        ? `Még <strong>${empty} kérdés</strong> megválaszolatlan. Ha most befejezed, ezek nem kapnak pontot.`
        : 'Minden kérdésre válaszoltál. Biztosan befejezed?';
      $('overlay-confirm').classList.add('active');
      $('btn-befejez').focus();
    }
    function closeOverlay() { $('overlay-confirm').classList.remove('active'); }
    function finishQuiz() {
      if ($('screen-result').style.display === 'flex') return;
      clearInterval(timerInterval);
      fut = false;
      closeOverlay();
      if ($('kep-ablak').classList.contains('active')) kepBezar();
      $('screen-quiz').style.display = 'none';
      showResult();
      submitToBackend();
    }

    // Kitöltésenként egy nyugtázott küldés (kozos/js/eredmeny-kuldes.js); belépett tanulónál a token is megy.
    function valaszLista() {
      const fmtVal = v => Array.isArray(v) ? JSON.stringify(v) : (v ?? null);
      return kerdesek.map((q, i) => {
        const answered = isAnswered(i);
        const pts = answered ? calcPoints(q, answers[i]) : 0;
        // képes válasznál a sorszám („2. kapu”) csak ebben a keverésben érvényes: a mentett eredménybe az ábra leírása is
        // bekerül, így később is látszik, melyik rajzot jelölte (ChatGPT-kontroll, HALOZATEPITO-P3-KEPES-ELOZMENY)
        const rekord = x => { const o = q.optImg && q._opts && q._opts.find(e => e.ertek === x); return o && o.alt ? `${o.felirat} [${o.alt}]` : felirat(q, x); };
        const mutat = a => q.type === 'multiple' ? (a || []).map(rekord) : q.type === 'ranking' ? a : (a == null ? null : rekord(a));
        return {
          id: q.id, tema: q.topic, kerdes: q.q, tipus: q.type,
          valasz: fmtVal(mutat(answers[i])), helyes_valasz: fmtVal(mutat(q.ans)),
          pontszam: pts, max_pont: q.points,
          eredmeny: !answered ? 'üres' : pts === q.points ? 'helyes' : pts > 0 ? 'részleges' : 'helytelen'
        };
      });
    }
    function osszesito(valaszok) {
      const totalPts = kerdesek.reduce((s, q) => s + q.points, 0);
      const earned = pontOsszeg(valaszok.map(v => v.pontszam));
      return {
        szerzettPont: earned, maxPont: totalPts, szazalek: szazalekLe(earned, totalPts),
        helyes: valaszok.filter(v => v.eredmeny === 'helyes').length,
        reszleges: valaszok.filter(v => v.eredmeny === 'részleges').length,
        helytelen: valaszok.filter(v => v.eredmeny === 'helytelen').length,
        ures: valaszok.filter(v => v.eredmeny === 'üres').length,
        osszesen: kerdesek.length
      };
    }

    function submitToBackend() {
      const valaszok = valaszLista();
      return window.KandoEredmeny.kuld(
        $('szt-send-status'),
        `${API}/submit`,
        {
          nev: studentName, mod: MOD,
          datum: new Date().toLocaleString('hu-HU'),
          felhasznaltIdo: `${Math.round(secondsUsed / 60)} perc`,
          eredmeny: osszesito(valaszok),
          valaszok
        },
        BELEPETT ? BELEPETT.token : null,
        receipt => Number.isInteger(receipt?.id) && receipt.id > 0,
        {
          fut: igen => { fuggoKuldes += igen ? 1 : -1; },
          hiba: 'Ha az újrapróbálás sem megy, töltsd le az eredményt (lent), és add oda a tanárodnak.',
          siker: nyugta => {
            if (nyugta.fiokhoz === true) { sajatFriss = true; sajatBetolt(); return 'A fiókodba is mentettük.'; }
            if (!BELEPETT) return '';
            const lejart = document.createElement('span');
            lejart.innerHTML = 'A belépésed lejárt, ezért a korábbi eredményeid közé nem került be. '
              + `<a href="${GYOKER}login.html">Lépj be újra</a>, ha a következőt már a fiókodba mentenéd.`;
            return lejart;
          }
        }
      );
    }

    // ── Eredmény ───────────────────────────────────────────────────────────
    function showResult() {
      const sr = $('screen-result');
      sr.style.display = 'flex';
      sr.style.flexDirection = 'column';
      sr.style.alignItems = 'center';
      const o = osszesito(valaszLista());
      const kuszob = SZABALY.modok[MOD].kuszob, ertekel = MOD !== 'gyakorlas';
      const pass = !ertekel || o.szazalek >= kuszob;
      $('result-name').textContent = studentName;
      const pctEl = $('result-pct');
      pctEl.textContent = `${o.szazalek}%`;
      pctEl.className = 'result-pct ' + (pass ? 'pass' : 'fail');
      $('result-label').textContent = `${huSzam(o.szerzettPont)} / ${o.maxPont} pont · ` + (ertekel
        ? (pass ? '✓ Sikeres' : `✗ Nem sikeres (min. ${kuszob}%)`)
        : `Szabad gyakorlás · a szakmai vizsgán ${kuszob}%-tól sikeres`);
      const ha = hatarAllapot(o.szerzettPont, o.maxPont, kuszob, ertekel);
      $('result-hatar').className = 'result-hatar ' + ha.cls;
      $('result-hatar').textContent = ha.txt;
      $('stat-correct').textContent = o.helyes;
      $('stat-partial').textContent = o.reszleges;
      $('stat-wrong').textContent = o.helytelen;
      $('stat-empty').textContent = o.ures;
      $('stat-points').textContent = `${huSzam(o.szerzettPont)}/${o.maxPont}`;

      const list = $('review-list');
      list.innerHTML = '';
      kerdesek.forEach((q, i) => {
        const answered = isAnswered(i);
        const pts = answered ? calcPoints(q, answers[i]) : 0;
        const full = pts === q.points, part = pts > 0 && !full;
        const div = document.createElement('div');
        div.className = 'review-item ' + (!answered ? '' : full ? 'ok' : part ? 'partial' : 'bad');
        const sajat = jelol(valaszFelirat(q, answers[i])), helyes = jelol(helyesSzoveg(q));
        const answerLine = !answered ? `<div class="review-a">Nem válaszolt · Helyes: <span class="ok">${helyes}</span></div>`
          : full ? `<div class="review-a"><span class="ok"><i class="fas fa-check"></i> ${sajat}</span> <span style="color:#fbbf24">+${huSzam(pts)} pont</span></div>`
          : part ? `<div class="review-a"><span class="partial"><i class="fas fa-check-circle"></i> Részleges: ${sajat}</span> · Helyes: <span class="ok">${helyes}</span> <span style="color:#fbbf24">+${huSzam(pts)} pont</span></div>`
          : `<div class="review-a">Válaszod: <span class="bad">${sajat}</span> · Helyes: <span class="ok">${helyes}</span></div>`;
        div.innerHTML = `<div class="question-badge ${q.calc ? 'calc' : ''}" style="margin-bottom:6px;font-size:0.7rem">`
          + `${q.calc ? '<i class="fas fa-calculator"></i> SZÁMOLÁS' : '<i class="fas fa-book-open"></i>'} ${escH(q.topic)}`
          + `<span class="pts-badge"><i class="fas fa-star"></i>${q.points} pont</span></div>`
          + `<div class="review-q">${i + 1}. ${jelol(q.q)}</div>${answerLine}`;
        list.appendChild(div);
      });
      window.scrollTo(0, 0);
    }

    function downloadResult() {
      const valaszok = valaszLista(), o = osszesito(valaszok);
      // „szakma”: a tanári import ez alapján utasítja el a másik szakma fájlját (ChatGPT 633-kontroll, HALOZATEPITO-P2-IMPORT-SZAKMA)
      const data = {
        szakma: SZAKMA, nev: studentName, mod: MOD, datum: new Date().toLocaleString('hu-HU'),
        felhasznalt_ido: `${Math.round(secondsUsed / 60)} perc`,
        eredmeny: { szerzett_pont: o.szerzettPont, max_pont: o.maxPont, szazalek: o.szazalek, helyes: o.helyes,
          reszleges: o.reszleges, helytelen: o.helytelen, ures: o.ures, osszesen: o.osszesen },
        valaszok
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${cfg.letoltesElotag || SZAKMA}_${studentName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    // ── Események ──────────────────────────────────────────────────────────
    document.querySelectorAll('.mod-gomb').forEach(b => b.addEventListener('click', () => { MOD = b.dataset.mod; renderIntro(); }));
    $('db-valaszto').addEventListener('click', e => {
      const b = e.target.closest('.db-gomb'); if (!b) return;
      gyakDb = Number(b.dataset.db); renderIntro();
      document.querySelector(`.db-gomb[data-db="${b.dataset.db}"]`)?.focus({ preventScroll: true });   // az újrarajzolás után is itt marad a fókusz
    });
    $('tema-valaszto').addEventListener('click', e => {
      const b = e.target.closest('.tema-gomb'); if (!b) return;
      const tm = SZABALY.temak[Number(b.dataset.tema)];
      gyakTemak = gyakTemak.includes(tm) ? gyakTemak.filter(x => x !== tm) : [...gyakTemak, tm];
      $('tema-error').classList.remove('show');
      renderIntro();
      document.querySelector(`.tema-gomb[data-tema="${b.dataset.tema}"]`)?.focus({ preventScroll: true });
    });
    $('tema-mind').addEventListener('click', () => {
      gyakTemak = gyakTemak.length === SZABALY.temak.length ? [] : [...SZABALY.temak];
      renderIntro();
    });
    $('btn-gyenge').addEventListener('click', () => {
      MOD = 'gyakorlas'; gyakTemak = gyengeTemak();
      $('tema-error').classList.remove('show');
      renderIntro();
      $('btn-start').focus();
    });
    $('sajat-nyit').addEventListener('click', () => sajatLap(true));
    $('sajat-zar').addEventListener('click', () => sajatLap(false));
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || $('screen-intro').style.display === 'none') return;
      const sz = document.querySelector('.intro-forras-doboz[open]');
      if (!$('sajat-panel').hidden) sajatLap(false);   // a lap a legfelső réteg
      else if (sz) { sz.open = false; sz.querySelector('summary').focus(); }
    });
    $('btn-start').addEventListener('click', startQuiz);
    $('btn-prev').addEventListener('click', () => navigate(-1));
    $('btn-restart').addEventListener('click', restartQuiz);
    $('btn-download').addEventListener('click', downloadResult);
    $('btn-megse').addEventListener('click', closeOverlay);
    $('btn-befejez').addEventListener('click', finishQuiz);
    // futó teszt közben a lap bezárása / frissítése előtt a böngésző rákérdez (a válaszok elveszhetnek)
    window.addEventListener('beforeunload', e => { if (fut) { e.preventDefault(); e.returnValue = ''; } });

    // a kezdőkártya magassága módváltáskor állandó: a középre rendezett kártya és a módgombok nem mozdulnak (D12-78 P3)
    kartya = KandoKezdokartya.rogzito({ kartya: document.querySelector('#screen-intro .intro-card'),
      modok: cfg.modok.map(x => x.mod).filter(m => SZABALY.modok[m]), rajzol: m => { MOD = m; renderIntro(); }, aktualis: () => MOD });
    belepesBeallit();
    renderIntro();
    kartya.mer();

    // Tesztekhez: az aktuális állapot (olvasásra), és a megjelenítési próba – adott kérdéslistával indít szabad gyakorlást
    // (pl.: a teljes bank minden kérdésének kirajzolása); a tanulói folyamat ezt nem használja.
    return {
      allapot: () => ({ mod: MOD, current, kerdesek, answers, ellenorizve, fut }),
      calcPoints,
      megjelenitesiProba: (lista, nev) => {
        MOD = 'gyakorlas'; studentName = nev || 'Megjelenítési próba';
        $('screen-intro').style.display = 'none';
        $('screen-result').style.display = 'none';
        inditKerdesekkel(lista);
      },
      ugras: i => goToQuestion(i),
      // a térkép újratöltése (a kezdőképernyő-mérő a sikertelen/sikeres újratöltést próbálja vele)
      sajatBetolt: () => (BELEPETT ? sajatBetolt() : Promise.resolve())
    };
  }

  window.SzakmaiTeszt = { indit, jelol };
})();
