/* Szakmai teszt – tanári eredménynézet, közös (2026-12-15).
 *
 * A Távközlés tanári oldala (tavkozles/review.html) logikája szakmafüggetlenül: jogellenőrzés (a szakma oktatói joga
 * vagy admin), tanévszűrés + Archívum, névkereső és módszűrő, összesítő, rendezhető táblázat, részletek (témakörönkénti
 * teljesítmény, kérdésenkénti válaszok), a tanuló letöltött JSON-jának betöltése. Réka (2026-12-15): szakmánként külön
 * oldal, mindegyik csak a saját jogával nyílik (aki mindkettőt tanítja, mindkét jogot megkapja).
 * A módok és küszöbök a kozos/js/vizsgaszabaly.js-ből jönnek: a küszöbös mód sikeres / nem sikeres, a „vizsga” mód és a
 * mód nélküli régi sor a jegyskálát kapja (40%-tól 2-es), a gyakorlásnál nincs minősítés.
 * A Távközlés oldala egyelőre a saját (azonos) kódját használja; az átállítás külön lépés.
 *
 * Használat (a kozos/css/szakmai-eredmenyek.css, html-szoveg.js, api-cim.js, navigacio.js, vizsgaszabaly.js és a
 * szakmai-teszt.js – a [[felul:…]] jelöléshez – után):
 *   SzakmaiEredmenyek.indit({ szakma, jog, jogNev, api, cim, ikon, ikonSzin, oldal });
 */
(function () {
  'use strict';

  const esc = s => KandoHtml.teljes(String(s ?? ''));
  const jel = s => (window.SzakmaiTeszt ? SzakmaiTeszt.jelol(s) : esc(s));

  function vaz(c, modok) {
    const modOpciok = Object.entries(modok).map(([k, m]) => `<option value="${esc(k)}">${esc(m.nev)}</option>`).join('');
    return `
<div class="topbar">
  <a class="topbar-logo" href="../portal.html" title="Főmenü"><img src="../kozos/img/kandologo2.png" alt="Kandó"></a>
  <div class="topbar-info">
    <div class="topbar-title"><i class="fas ${esc(c.ikon)}" style="color:${esc(c.ikonSzin || '#58a6ff')};margin-right:7px"></i>${esc(c.cim)}</div>
    <div class="topbar-sub" id="topbar-sub">Betöltés…</div>
  </div>
  <a class="btn-back" href="../portal.html#oktato" hidden style="display:none" data-nav-vissza data-nav-cel="oktato"><i class="fas fa-arrow-left" aria-hidden="true"></i> Vissza az Oktató menübe</a>
  <a class="btn-back" href="../portal.html" data-nav-fomenu><i class="fas fa-home" aria-hidden="true"></i> Főmenü</a>
</div>
<div class="content">
  <div class="loading" id="loading"><i class="fas fa-spinner"></i><div>Eredmények betöltése…</div></div>
  <div id="error-section"></div>
  <div id="main-section" style="display:none">
    <div class="summary-card" id="summary-card"></div>
    <div class="actions">
      <button type="button" class="btn-import" id="btn-json"><i class="fas fa-file-import"></i> JSON betöltése</button>
      <input type="file" id="json-file-input" accept=".json" style="display:none">
      <input type="search" class="szuro-nev" id="szuro-nev" placeholder="Tanuló keresése…" aria-label="Tanuló keresése">
      <select class="szuro-mod" id="szuro-mod" aria-label="Mód">
        <option value="">Minden mód</option>${modOpciok}<option value="-">Korábbi (mód nélkül)</option>
      </select>
      <button type="button" class="btn-import" id="btn-archiv" title="A korábbi tanévek eredményei (nem törlődnek, csak alapból nem látszanak)"><i class="fas fa-box-archive"></i> Archívum</button>
    </div>
    <div class="import-toast" id="import-toast"></div>
    <div id="detail-panel" class="detail-panel"></div>
    <div style="overflow-x:auto"><table id="results-table">
      <thead><tr>
        <th data-rendez="nev"># &nbsp;Név <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="submittedAt">Dátum <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="felhasznaltIdo">Idő <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="helyes">Helyes <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="reszleges">Részleges <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="helytelen">Helytelen <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="ures">Üres <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="pont">Pont <i class="fas fa-sort sort-icon"></i></th>
        <th data-rendez="szazalek" class="sorted">Eredmény <i class="fas fa-sort-down sort-icon"></i></th>
        <th></th>
      </tr></thead>
      <tbody id="results-body"></tbody>
    </table></div>
  </div>
</div>`;
  }

  function indit(cfg) {
    const SZABALY = Vizsgaszabaly.SZABALYOK[cfg.szakma];
    // A mentett módok és küszöbük; a gyakorlásnál nincs minősítés
    const MODOK = Object.fromEntries(Object.entries(SZABALY.modok).map(([k, m]) =>
      [k, { nev: m.nev, kuszob: k === 'gyakorlas' ? null : m.kuszob }]));
    document.body.insertAdjacentHTML('afterbegin', vaz(cfg, MODOK));
    const $ = id => document.getElementById(id);

    let osszesEredmeny = [], allResults = [], archivNezet = false;
    let sortKey = 'szazalek', sortAsc = false, openDetailId = null, currentToken = '';

    function showError(msg) {
      $('loading').style.display = 'none';
      $('error-section').innerHTML = `<div class="error-box"><i class="fas fa-lock"></i>${esc(msg)}</div>`;
    }

    // ── Tanévenként tiszta lap: alapból csak az aktuális tanév (szept. 1-jétől) eredményei ──
    function tanevKezdet() {
      const most = new Date();
      const ev = most.getMonth() >= 8 ? most.getFullYear() : most.getFullYear() - 1;
      return `${ev}-09-01`;
    }
    function eredmenyNap(r) {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(r.submittedAt || ''));
      return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
    }
    function alkalmazTanevSzuro() {
      const kezdet = tanevKezdet();
      const aktualis = osszesEredmeny.filter(r => { const n = eredmenyNap(r); return !n || n >= kezdet; });
      const korabbi = osszesEredmeny.length - aktualis.length;
      allResults = archivNezet ? osszesEredmeny.filter(r => { const n = eredmenyNap(r); return n && n < kezdet; }) : aktualis;
      const kereso = ($('szuro-nev').value || '').trim().toLocaleLowerCase('hu');
      const modSz = $('szuro-mod').value || '';
      if (kereso) allResults = allResults.filter(r => `${r.nev} ${r.email || ''}`.toLocaleLowerCase('hu').includes(kereso));
      if (modSz) allResults = allResults.filter(r => modSz === '-' ? !MODOK[r.mod] : r.mod === modSz);
      const tv = kezdet.slice(0, 4);
      const btn = $('btn-archiv');
      btn.innerHTML = archivNezet
        ? `<i class="fas fa-rotate-left"></i> Vissza a ${tv}/${Number(tv) + 1}. tanévhez`
        : `<i class="fas fa-box-archive"></i> Archívum (${korabbi} korábbi)`;
      btn.disabled = !archivNezet && korabbi === 0;
      $('topbar-sub').textContent = (archivNezet
        ? `Archívum: ${allResults.length} beküldés a korábbi tanévekből`
        : `${tv}/${Number(tv) + 1}. tanév: ${allResults.length} beküldés`) + (kereso || modSz ? ' (szűrve)' : '');
      $('detail-panel').classList.remove('open');
      openDetailId = null;
      $('summary-card').innerHTML = allResults.length ? '' : '<div style="color:#8b949e">Ebben a nézetben még nincs beküldés.</div>';
      renderSummary();
      renderTable();
    }

    async function loadResults() {
      try {
        const res = await fetch(`${cfg.api}/results`, { headers: currentToken ? { Authorization: `Bearer ${currentToken}` } : {} });
        if (res.status === 401) { showError('Hitelesítési hiba – próbálj újra bejelentkezni.'); return; }
        if (res.status === 403) { showError(`Ehhez az oldalhoz nincs jogosultságod (${cfg.jogNev}).`); return; }
        if (!res.ok) { showError(`Szerver hiba: ${res.status}`); return; }
        const adat = await res.json();
        osszesEredmeny = Array.isArray(adat) ? adat : [];
        $('loading').style.display = 'none';
        $('main-section').style.display = 'block';
        alkalmazTanevSzuro();
      } catch {
        showError('Nem sikerült kapcsolódni a szerverhez. Ellenőrizd az internet-kapcsolatot.');
      }
    }

    // ── Minősítés ──────────────────────────────────────────────────────────
    const modBadge = r => MODOK[r.mod] ? `<span class="mod-badge ${esc(r.mod)}">${esc(MODOK[r.mod].nev)}</span>` : '';
    function sikeres(r) {
      const m = MODOK[r.mod];
      if (!m) return r.szazalek >= 40;
      return m.kuszob === null ? null : r.szazalek >= m.kuszob;
    }
    // a jegyskálát a szakmai vizsga és a mód nélküli régi sor kapja; a többi küszöbös mód sikeres / nem sikeres
    const jegyes = r => !MODOK[r.mod] || r.mod === 'vizsga';
    function pctOsztaly(r) {
      if (!jegyes(r) && sikeres(r) !== null) return sikeres(r) ? 'pct-pass' : 'pct-fail';
      const p = r.szazalek;
      return p >= 60 ? 'pct-pass' : p >= 40 ? 'pct-mid' : 'pct-fail';
    }
    const calcGrade = pct => pct >= 85 ? 5 : pct >= 70 ? 4 : pct >= 55 ? 3 : pct >= 40 ? 2 : 1;
    const gradeColor = g => g >= 4 ? '#22c55e' : g === 3 ? '#f59e0b' : g === 2 ? '#fb923c' : '#ef4444';
    const kuszobSzoveg = () => Object.values(MODOK).filter(m => m.kuszob !== null).map(m => `${m.nev} ≥${m.kuszob}%`).join(', ');

    function renderSummary() {
      if (!allResults.length) return;
      const avg = Math.round(allResults.reduce((s, r) => s + r.szazalek, 0) / allResults.length);
      const ertekelt = allResults.filter(r => sikeres(r) !== null);
      const pass = ertekelt.filter(r => sikeres(r)).length;
      const best = Math.max(...allResults.map(r => r.szazalek));
      $('summary-card').innerHTML = `
        <div class="summary-stat blue"><strong>${allResults.length}</strong><span>beküldés</span></div>
        <div style="width:1px;height:40px;background:#21262d;flex-shrink:0"></div>
        <div class="summary-stat green"><strong>${avg}%</strong><span>átlag</span></div>
        <div class="summary-stat amber"><strong>${best}%</strong><span>legjobb</span></div>
        <div class="summary-stat ${pass === ertekelt.length ? 'green' : 'red'}"><strong>${pass}/${ertekelt.length}</strong><span title="A gyakorlás nem számít bele">sikeres (${esc(kuszobSzoveg())})</span></div>`;
    }

    // ── Pontok és válaszok ─────────────────────────────────────────────────
    function taroltValaszok(r) {
      try {
        const v = JSON.parse(r.valaszokJson || '[]');
        return Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
      } catch { return []; }
    }
    const reszlegesDarab = (r, valaszok) => r.reszleges ?? (valaszok ?? taroltValaszok(r)).filter(v => (v.eredmeny ?? v.Eredmeny) === 'részleges').length;
    const szamVagyNull = x => typeof x === 'number' && isFinite(x) ? x : null;
    const maxPontVagyNull = x => Number.isInteger(x) && x >= 1 && x <= 100 ? x : null;
    const pontSzoveg = x => x.toLocaleString('hu-HU', { maximumFractionDigits: 1 });
    function pontok(r, valaszok) {
      if (szamVagyNull(r.szerzettPont) !== null && szamVagyNull(r.maxPont) > 0) return { sz: r.szerzettPont, max: r.maxPont };
      const lista = (valaszok ?? taroltValaszok(r)).map(v => ({ p: szamVagyNull(v.pontszam ?? v.Pontszam), m: maxPontVagyNull(v.max_pont ?? v.Max_pont) }));
      if (!lista.length || lista.some(x => x.p === null || !x.m)) return null;
      const sz = lista.reduce((s, x) => s + Math.min(Math.max(x.p, 0), x.m), 0);
      return { sz: Math.round(sz * 10) / 10, max: lista.reduce((s, x) => s + x.m, 0) };
    }
    const pontCella = r => { const p = pontok(r); return p ? `${pontSzoveg(p.sz)} / ${p.max}` : '—'; };
    // a válasz tömbként (több helyes, sorrend) JSON-szövegként érkezik: olvasható listává alakítjuk, mint a tesztben
    // (pontosvessző, mert a válaszlehetőségben is lehet vessző)
    function valaszSzoveg(v, tipus) {
      if (v == null || v === '') return '(nem válaszolt)';
      let x = v;
      if (typeof v === 'string' && v.startsWith('[')) { try { x = JSON.parse(v); } catch { /* marad szöveg */ } }
      if (Array.isArray(x)) return x.length ? x.join(tipus === 'ranking' ? ' → ' : '; ') : '(nem válaszolt)';
      return String(x);
    }

    function verdiktHtml(r) {
      const siker = sikeres(r);
      if (r.mod === 'gyakorlas') return '<span class="verdikt" style="color:#8b949e">gyakorlás</span>';
      if (!jegyes(r)) return `<span class="verdikt" style="color:${siker ? '#22c55e' : '#ef4444'}">${siker ? 'sikeres' : 'nem sikeres'}</span>`;
      const g = calcGrade(r.szazalek);
      return `<span style="font-weight:800;font-size:1rem;color:${gradeColor(g)};margin-left:4px">${g}</span>`;
    }

    function renderTable() {
      const sorted = [...allResults].sort((a, b) => {
        const ertek = r => sortKey === 'reszleges' ? reszlegesDarab(r) : sortKey === 'pont' ? (pontok(r)?.sz ?? -1) : (r[sortKey] ?? '');
        const av = ertek(a), bv = ertek(b);
        if (typeof av === 'number') return sortAsc ? av - bv : bv - av;
        return sortAsc ? String(av).localeCompare(String(bv), 'hu') : String(bv).localeCompare(String(av), 'hu');
      });
      const tbody = $('results-body');
      tbody.innerHTML = '';
      sorted.forEach((r, i) => {
        const fiokJel = r.email ? '<i class="fas fa-user-check fiok-jel" title="Belépve töltötte ki (iskolai fiók)"></i>' : '';
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><span style="color:#6b7280;margin-right:6px">${i + 1}</span><strong style="overflow-wrap:anywhere">${esc(r.nev)}</strong>${fiokJel}${modBadge(r)}</td>
          <td style="color:#8b949e;font-size:0.8rem">${esc(r.submittedAt)}</td>
          <td style="color:#8b949e">${esc(r.felhasznaltIdo ?? '—')}</td>
          <td style="color:#22c55e;font-weight:700">${Number(r.helyes) || 0}</td>
          <td style="color:#fbbf24;font-weight:700">${reszlegesDarab(r)}</td>
          <td style="color:#ef4444;font-weight:700">${Number(r.helytelen) || 0}</td>
          <td style="color:#8b949e;font-weight:700">${Number(r.ures) || 0}</td>
          <td style="color:#c9d1d9;font-weight:700;white-space:nowrap">${pontCella(r)}</td>
          <td><span class="pct-badge ${pctOsztaly(r)}">${Number(r.szazalek) || 0}%</span> ${verdiktHtml(r)}</td>
          <td><button type="button" class="btn-detail"><i class="fas fa-eye"></i> Részletek</button></td>`;
        tr.querySelector('.btn-detail').addEventListener('click', () => toggleDetail(r.id));
        tbody.appendChild(tr);
      });
      document.querySelectorAll('#results-table th[data-rendez]').forEach(th => {
        const be = th.dataset.rendez === sortKey;
        th.classList.toggle('sorted', be);
        th.querySelector('.sort-icon').className = `fas ${be ? (sortAsc ? 'fa-sort-up' : 'fa-sort-down') : 'fa-sort'} sort-icon`;
      });
    }

    function sortBy(key) {
      if (sortKey === key) sortAsc = !sortAsc; else { sortKey = key; sortAsc = false; }
      renderTable();
    }

    function toggleDetail(id) {
      const panel = $('detail-panel');
      if (openDetailId === id) { panel.classList.remove('open'); openDetailId = null; return; }
      const r = allResults.find(x => x.id === id);
      if (!r) return;
      openDetailId = id;
      const valaszok = taroltValaszok(r).map(v => ({
        tema: v.tema ?? v.Tema, kerdes: v.kerdes ?? v.Kerdes, tipus: v.tipus ?? v.Tipus,
        valasz: v.valasz ?? v.Valasz, helyes_valasz: v.helyes_valasz ?? v.Helyes_valasz, eredmeny: v.eredmeny ?? v.Eredmeny,
        pontszam: szamVagyNull(v.pontszam ?? v.Pontszam), max_pont: maxPontVagyNull(v.max_pont ?? v.Max_pont)
      }));
      // Témakörönként: ha minden válasznak van pontja, a súlyozott tört pont számít, különben a helyes darab
      const vanPont = valaszok.length > 0 && valaszok.every(v => v.pontszam !== null && v.max_pont);
      const topicMap = new Map();
      valaszok.forEach(v => {
        const t = topicMap.get(v.tema) || { ok: 0, total: 0 };
        if (vanPont) { t.total += v.max_pont; t.ok += Math.min(Math.max(v.pontszam, 0), v.max_pont); }
        else { t.total++; if (v.eredmeny === 'helyes') t.ok++; }
        topicMap.set(v.tema, t);
      });
      const topicHtml = '<div class="topic-bars"><h4>Teljesítmény témakörönként</h4>' + [...topicMap].map(([t, s]) => {
        const p = s.total ? Math.round(s.ok / s.total * 100) : 0;
        return `<div class="topic-line"><div class="topic-name" title="${esc(t)}">${esc(t)}</div>
          <div class="topic-track"><div class="topic-fill" style="width:${p}%"></div></div>
          <div class="topic-score">${vanPont ? pontSzoveg(Math.round(s.ok * 10) / 10) + ' / ' + s.total + ' p' : s.ok + '/' + s.total}</div></div>`;
      }).join('') + '</div>';

      const answersHtml = valaszok.map((v, i) => {
        const ok = v.eredmeny === 'helyes', partial = v.eredmeny === 'részleges', empty = v.eredmeny === 'üres';
        const rowCls = ok ? 'ok' : partial ? 'partial' : empty ? 'empty' : 'bad';
        const icon = ok ? 'fa-check' : partial || empty ? 'fa-minus' : 'fa-times';
        const sajat = jel(valaszSzoveg(v.valasz, v.tipus)), helyes = jel(valaszSzoveg(v.helyes_valasz, v.tipus));
        const valaszHtml = empty ? `Nem válaszolt &nbsp;·&nbsp; Helyes: <span class="ok">${helyes}</span>`
          : ok ? `<span class="ok"><i class="fas fa-check"></i> ${sajat}</span>`
          : `${partial ? 'Részleges válasz' : 'Válasza'}: <span class="${rowCls}">${sajat}</span> &nbsp;·&nbsp; Helyes: <span class="ok">${helyes}</span>`;
        return `<div class="answer-row">
          <div class="ans-num ${rowCls}"><i class="fas ${icon}"></i></div>
          <div style="flex:1;min-width:0">
            <div class="ans-q">${i + 1}. ${jel(v.kerdes)}${v.pontszam !== null && v.max_pont
              ? ` <span class="ans-pont ${rowCls}">${pontSzoveg(Math.min(Math.max(v.pontszam, 0), v.max_pont))} / ${v.max_pont} p</span>` : ''}</div>
            <div class="ans-a" style="margin-top:6px">${valaszHtml}</div>
          </div></div>`;
      }).join('');

      const pct = Number(r.szazalek) || 0, grade = calcGrade(pct), siker = sikeres(r), j = jegyes(r);
      const gColor = j ? gradeColor(grade) : siker === null ? '#8b949e' : siker ? '#22c55e' : '#ef4444';
      const minosites = j ? grade : siker === null ? 'gyakorlás' : siker ? 'sikeres' : 'nem sikeres';
      const m = MODOK[r.mod];
      const hatarSor = r.mod === 'gyakorlas' ? 'Szabad gyakorlás: nincs minősítés'
        : !j ? `${esc(m.nev)}: ${m.kuszob}%-tól sikeres (egész százalék, lefelé kerekítve)`
        : 'Ponthatárok: &nbsp; <span style="color:#ef4444">1 &lt;40%</span> &nbsp;·&nbsp; <span style="color:#fb923c">2 ≥40%</span> &nbsp;·&nbsp; <span style="color:#f59e0b">3 ≥55%</span> &nbsp;·&nbsp; <span style="color:#86efac">4 ≥70%</span> &nbsp;·&nbsp; <span style="color:#22c55e">5 ≥85%</span>';
      const p = pontok(r, valaszok);
      panel.innerHTML = `
        <div class="detail-header">
          <div>
            <div class="detail-name"><i class="fas fa-user" style="color:#58a6ff;margin-right:6px"></i>${esc(r.nev)}</div>
            <div class="detail-meta">${esc(r.submittedAt)} &nbsp;·&nbsp; ${esc(r.felhasznaltIdo ?? '—')}${m ? ` &nbsp;·&nbsp; ${esc(m.nev)}` : ''}${r.email ? ' &nbsp;·&nbsp; belépve' : ''}</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pct-badge ${pctOsztaly(r)}" style="font-size:0.95rem;padding:5px 14px">${pct}%</span>
            ${j ? `<div style="width:40px;height:40px;border-radius:50%;border:3px solid ${gColor};display:flex;align-items:center;justify-content:center;font-size:1.3rem;font-weight:900;color:${gColor};">${grade}</div>`
              : `<span class="verdikt" style="color:${gColor};font-size:0.95rem">${minosites}</span>`}
            <button type="button" class="btn-close-detail"><i class="fas fa-times"></i> Bezárás</button>
          </div>
        </div>
        <div class="stats-row">
          <div class="stat-chip ok"><strong>${Number(r.helyes) || 0}</strong>Helyes</div>
          <div class="stat-chip partial"><strong>${reszlegesDarab(r, valaszok)}</strong>Részleges</div>
          <div class="stat-chip bad"><strong>${Number(r.helytelen) || 0}</strong>Helytelen</div>
          <div class="stat-chip empty"><strong>${Number(r.ures) || 0}</strong>Üres</div>
          ${p ? `<div class="stat-chip"><strong>${pontSzoveg(p.sz)} / ${p.max}</strong>Pont</div>` : ''}
          <div class="stat-chip" style="border-color:${gColor}33;"><strong style="color:${gColor}">${minosites}</strong>${j ? 'Érdemjegy' : 'Minősítés'}</div>
        </div>
        <div class="hatar-sor">${hatarSor}</div>
        ${topicHtml}
        <div class="valasz-cim">Kérdésenkénti válaszok &nbsp;<span style="color:#22c55e">zöld = helyes válasz</span> &nbsp;·&nbsp; <span style="color:#fbbf24">sárga = részleges válasz</span> &nbsp;·&nbsp; <span style="color:#ef4444">piros = tanuló téves választása</span></div>
        <div class="answer-list">${answersHtml}</div>`;
      panel.querySelector('.btn-close-detail').addEventListener('click', () => toggleDetail(r.id));
      panel.classList.add('open');
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ── A tanuló letöltött eredményének (JSON) betöltése ───────────────────
    function showImportToast(msg, type) {
      const t = $('import-toast');
      t.className = 'import-toast ' + type;
      t.innerHTML = `<i class="fas ${type === 'ok' ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i> ${esc(msg)}`;
      clearTimeout(t._timer);
      t._timer = setTimeout(() => { t.className = 'import-toast'; }, 6000);
    }
    // Csak ennek a szakmának az eredménye tölthető be (ChatGPT 633-kontroll, HALOZATEPITO-P2-IMPORT-SZAKMA). Az új letöltésben
    // „szakma” mező van; a régi, jelöletlen fájlnál a kérdések témakörei döntenek – a szakmák témakörei nem fedik egymást,
    // a kérdésazonosítók igen (pl.: O25_I1 a Távközlésben és a hálózatépítőnél is van).
    function idegenFajl(data, valaszok) {
      if (data.szakma != null && data.szakma !== cfg.szakma)
        return `Ez nem ${cfg.jogNev}-eredmény (a fájlban: „${String(data.szakma).slice(0, 40)}”), nem töltöttem be. A másik szakma eredményét a saját oldalán lehet betölteni.`;
      const sajat = new Set(SZABALY.temak);
      const kulso = valaszok.find(v => v.tema && !sajat.has(v.tema));
      if (kulso)
        return `A fájl kérdései nem a(z) ${cfg.jogNev} témaköreiből valók (pl.: „${String(kulso.tema).slice(0, 60)}”), valószínűleg másik szakma eredménye – nem töltöttem be.`;
      if (!valaszok.some(v => sajat.has(v.tema)))
        return `A fájlban nincs ${cfg.jogNev}-témakörű kérdés, így nem ellenőrizhető, melyik szakmáé – nem töltöttem be.`;
      return '';
    }
    function handleJSONFile(e) {
      const file = e.target.files[0];
      if (!file) return;
      e.target.value = '';
      const reader = new FileReader();
      reader.onload = async ev => {
        try {
          const data = JSON.parse(ev.target.result);
          if (!data.nev || !data.eredmeny || !Array.isArray(data.valaszok)) { showImportToast('Érvénytelen JSON fájl – nem megfelelő formátum.', 'err'); return; }
          const valaszok = data.valaszok.map(v => ({
            id: v.id ?? v.Id ?? '', tema: v.tema ?? v.Tema ?? '', kerdes: v.kerdes ?? v.Kerdes ?? '',
            valasz: Array.isArray(v.valasz) ? JSON.stringify(v.valasz) : (v.valasz ?? v.Valasz ?? null),
            helyes_valasz: Array.isArray(v.helyes_valasz) ? JSON.stringify(v.helyes_valasz) : (v.helyes_valasz ?? v.Helyes_valasz ?? ''),
            eredmeny: v.eredmeny ?? v.Eredmeny ?? '', tipus: v.tipus ?? v.Tipus ?? null,
            pontszam: szamVagyNull(v.pontszam ?? v.Pontszam), max_pont: maxPontVagyNull(v.max_pont ?? v.Max_pont)
          }));
          const idegen = idegenFajl(data, valaszok);
          if (idegen) { showImportToast(idegen, 'err'); return; }
          const osszesen = data.eredmeny.osszesen ?? valaszok.length;
          const kat = { helyes: 0, 'részleges': 0, helytelen: 0, 'üres': 0 };
          valaszok.forEach(v => { if (Object.hasOwn(kat, v.eredmeny)) kat[v.eredmeny]++; });
          // teljes válaszlistánál a megadott kategóriák az irányadók
          const teljes = Object.values(kat).reduce((s, db) => s + db, 0) === osszesen && valaszok.length === osszesen;
          const res = await fetch(`${cfg.api}/submit`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nev: data.nev, mod: MODOK[data.mod] ? data.mod : null,
              datum: data.datum || new Date().toLocaleString('hu-HU'),
              felhasznaltIdo: data.felhasznalt_ido || data.felhasznaltIdo || null,
              eredmeny: {
                helyes: teljes ? kat.helyes : (data.eredmeny.helyes ?? 0),
                helytelen: teljes ? kat.helytelen : (data.eredmeny.helytelen ?? 0),
                ures: teljes ? kat['üres'] : (data.eredmeny.ures ?? 0),
                osszesen,
                szazalek: Math.max(0, Math.floor(Number(data.eredmeny.szazalek) || 0)),
                szerzettPont: szamVagyNull(data.eredmeny.szerzett_pont ?? data.eredmeny.szerzettPont),
                maxPont: szamVagyNull(data.eredmeny.max_pont ?? data.eredmeny.maxPont),
                reszleges: teljes ? kat['részleges'] : (Number.isInteger(data.eredmeny.reszleges) ? data.eredmeny.reszleges : null)
              },
              valaszok
            })
          });
          if (!res.ok) throw new Error('server');
          await loadResults();
          showImportToast(`„${data.nev}” eredménye sikeresen mentve az adatbázisba.`, 'ok');
        } catch {
          showImportToast('Nem sikerült menteni a szerverre. Ellenőrizd az internetkapcsolatot.', 'err');
        }
      };
      reader.readAsText(file);
    }

    // ── Események és indulás ───────────────────────────────────────────────
    $('btn-json').addEventListener('click', () => $('json-file-input').click());
    $('json-file-input').addEventListener('change', handleJSONFile);
    $('szuro-nev').addEventListener('input', alkalmazTanevSzuro);
    $('szuro-mod').addEventListener('change', alkalmazTanevSzuro);
    $('btn-archiv').addEventListener('click', () => { archivNezet = !archivNezet; alkalmazTanevSzuro(); });
    document.querySelectorAll('#results-table th[data-rendez]').forEach(th => th.addEventListener('click', () => sortBy(th.dataset.rendez)));

    (async () => {
      let user = null;
      try { user = JSON.parse(sessionStorage.getItem('kandoUser') || 'null'); } catch { /* üres */ }
      if (!user) { location.href = '../login.html'; return; }
      // a szakma jogával rendelkező oktató vagy az admin (a szerver is ellenőrzi)
      let jogos = false;
      if (user.szerep === 'oktato') {
        try {
          const r = await fetch(`${window.KandoApiOrigin}/api/oktato/jogaim`, { headers: { Authorization: `Bearer ${user.token || ''}` } });
          if (r.ok) { const j = await r.json(); jogos = !!j.admin || (j.jogok || []).includes(cfg.jog); }
        } catch { /* nincs jog */ }
      }
      if (!jogos) { showError(`Ehhez az oldalhoz nincs jogosultságod (${cfg.jogNev}).`); return; }
      currentToken = user.token || '';
      if (window.Navigacio) Navigacio.indit({ oldal: cfg.oldal, fejlec: document.querySelector('.topbar') });
      else {
        // közös navigáció nélkül (pl.: a régi doga oldalon): a „Vissza az Oktató menübe” gomb a portál Oktató menüjére visz
        const vissza = document.querySelector('[data-nav-vissza]');
        if (vissza) { vissza.hidden = false; vissza.style.removeProperty('display'); }
      }
      await loadResults();
    })();

    return { allapot: () => ({ osszes: osszesEredmeny.length, lathato: allResults.length, sortKey, sortAsc, openDetailId }) };
  }

  window.SzakmaiEredmenyek = { indit };
})();
