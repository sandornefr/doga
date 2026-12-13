/* Vizsgaszabályok adatként + kérdéssor-összeállítás (D12-66, 2026-12-13).
 *
 * Egy kérdésbank, több mód. A mód szabja meg: témakörönként a kérdésszámot és a pontot,
 * a számolós kérdések számát, az időt, a pontozást és az eredményességi küszöböt.
 *
 * Pontozás „c” (C-modell, a KKK 8.3.5 szerint): a kérdés pontja 1–5, a tesztben elfoglalt helye adja.
 * Témakörönként a pontösszeg pontos; a témakör kérdései nehézség szerint sorba állnak, a nehezebb
 * kap többet. Nehézség: a kérdés `nehezseg` mezője (1 könnyű, 2 közepes, 3 nehéz), ha van; különben
 * a meglévő pontértéke (a szerző az összetettség szerint adta), a számolós kérdés egy fokkal nehezebb.
 * Pontozás „sajat”: a kérdés saját pontja (szabad gyakorlás).
 *
 * Böngészőben: window.Vizsgaszabaly; Node-ban: module.exports (tesztekhez).
 * Itt két helyen van, bájtra azonosan: DTSZR kozos/js/vizsgaszabaly.js és doga tavkozles/vizsgaszabaly.js.
 */
(function (gyoker) {
  'use strict';

  const TAVKOZLES_TEMAK = ['Elektrotechnika', 'Távközlési elektronika', 'Távközlési ismeretek', 'IP hálózatok',
    'Mobil távközlő rendszerek', 'Műsorszóró rendszerek', 'Vezeték nélküli adatátvitel',
    'Nagytávolságú IP hálózatok', 'Digitális rendszerek üzemeltetése', 'Távközlési architektúrák'];
  // [kérdésszám, pont] témakörönként, a TAVKOZLES_TEMAK sorrendjében
  const tk = sorok => Object.fromEntries(TAVKOZLES_TEMAK.map((t, i) => [t, sorok[i]]));

  const SZABALYOK = {
    tavkozles: {
      nev: 'Távközlési technikus',
      temak: TAVKOZLES_TEMAK,
      modok: {
        vizsga: {
          nev: 'Szakmai vizsga',
          leiras: 'A központi interaktív vizsga formája',
          forras: 'Távközlési technikus KKK v3, 8.3: 30 kérdés, 60 perc, a pont témakörönkénti aránya, kérdésenként 1–5 pont, 40%-tól sikeres',
          perc: 60, kuszob: 40, pontozas: 'c',
          // Réka (D12-66): a 2025-ös szakmai vizsgán 10 számolós kérdés volt – ennyi marad
          szamolos: 10, szamolosMaxArany: 0.5,
          temak: tk([[3, 10], [4, 15], [3, 10], [4, 15], [3, 10], [2, 5], [4, 15], [3, 10], [2, 5], [2, 5]])
        },
        osztv: {
          nev: 'OSZTV',
          leiras: 'A területi előválogató formája',
          forras: 'OSZTV területi előválogató: 60 kérdés, 120 perc, 100 pont, 60%-tól sikeres; a témakörök kérdésszáma és pontja a KKK arányát követi',
          // Réka (D12-69): mindig 60 kérdés, 120 perc, 100 pont, 60%-tól sikeres
          perc: 120, kuszob: 60, pontozas: 'c',
          szamolos: 9, szamolosMaxArany: 0.5,
          temak: tk([[6, 10], [9, 15], [6, 10], [9, 15], [6, 10], [3, 5], [9, 15], [6, 10], [3, 5], [3, 5]])
        },
        gyakorlas: {
          nev: 'Szabad gyakorlás',
          leiras: 'Te választod a témakört és a kérdések számát',
          forras: 'Távközlési technikus KKK v3 témakörei; a kérdések száma a témakörök vizsgabeli pontarányát követi',
          perc: null, kuszob: 40, pontozas: 'sajat',
          dbValasztek: [10, 20, 30], dbAlap: 20,
          // a kérdések témakörök közti elosztása a szakmai vizsga pontarányát követi
          arany: 'vizsga'
        }
      }
    }
  };

  function kever(t, r) {
    const a = [...t];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Egy tesztbe a rokon csoportból (azonos vagy nagyon hasonló kérdések) legfeljebb egy kerül
  function rokonFigyelo(csoport) {
    const foglalt = new Set();
    const cs = q => (csoport ? csoport[q.id] : undefined);
    return {
      szabad: q => cs(q) === undefined || !foglalt.has(cs(q)),
      foglal: q => { if (cs(q) !== undefined) foglalt.add(cs(q)); }
    };
  }

  // Sorban halad; csak a még nem választott és a rokon csoportja szerint szabad kérdést veszi fel
  function valogat(lista, db, rf, mar) {
    const ki = [];
    for (const q of lista) {
      if (ki.length >= db) break;
      if (mar.has(q.id) || !rf.szabad(q)) continue;
      ki.push(q); mar.add(q.id); rf.foglal(q);
    }
    return ki;
  }

  function nehezseg(q) {
    if (q.nehezseg >= 1 && q.nehezseg <= 3) return q.nehezseg;
    return (q.points || 1) + (q.calc ? 0.5 : 0);
  }

  // C-modell: P pont n kérdésre (nehézség szerint növekvő sorrendben); 1–5 pont, a nehezebb kap többet
  function pontKiosztas(nehezsegek, P) {
    const n = nehezsegek.length;
    if (!n) return [];
    const alap = Math.floor(P / n), mar = P - alap * n;
    const pt = nehezsegek.map((_, i) => alap + (i >= n - mar ? 1 : 0));
    // egyforma pontoknál, ha a nehézség eltér: a legkönnyebbtől egy pont a legnehezebbhez
    if (mar === 0 && n >= 2 && nehezsegek[0] < nehezsegek[n - 1] && alap > 1 && alap < 5) {
      pt[0]--; pt[n - 1]++;
    }
    return pt;
  }

  // Témakörönkénti kérdésszám arányosan (legnagyobb maradék), összesen db
  function aranyosElosztas(temak, sulyok, db, r) {
    const ossz = temak.reduce((s, t) => s + sulyok[t], 0);
    const nyers = temak.map(t => db * sulyok[t] / ossz);
    const ki = nyers.map(Math.floor);
    let maradt = db - ki.reduce((s, x) => s + x, 0);
    const sorrend = temak.map((_, i) => i).sort((a, b) => (nyers[b] - ki[b]) - (nyers[a] - ki[a]) || r() - 0.5);
    for (const i of sorrend) { if (maradt <= 0) break; ki[i]++; maradt--; }
    return Object.fromEntries(temak.map((t, i) => [t, ki[i]]));
  }

  /**
   * Kérdéssor összeállítása.
   * @param bank   a kérdésbank (nem módosul)
   * @param szakma pl.: 'tavkozles'
   * @param mod    'vizsga' | 'osztv' | 'gyakorlas'
   * @param o      { rokonCsoport: {id: csoportszám}, temak: [...] (gyakorlás), db: szám (gyakorlás), random: () => [0,1) }
   * @returns { kerdesek: [...], pont, figyelmeztetes: [...] } – a kérdések másolatok, a `points` a tesztbeli pont
   */
  function osszeallit(bank, szakma, mod, o) {
    o = o || {};
    const r = o.random || Math.random;
    const sz = SZABALYOK[szakma], m = sz && sz.modok[mod];
    if (!m) throw new Error('Ismeretlen szakma vagy mód: ' + szakma + '/' + mod);
    const rf = rokonFigyelo(o.rokonCsoport), mar = new Set(), figy = [];
    const temaSzerint = {};
    sz.temak.forEach(t => { temaSzerint[t] = { calc: [], nem: [] }; });
    kever(bank, r).forEach(q => { if (temaSzerint[q.topic]) temaSzerint[q.topic][q.calc ? 'calc' : 'nem'].push(q); });

    if (m.pontozas === 'sajat') {
      const temak = (o.temak && o.temak.length ? o.temak : sz.temak).filter(t => temaSzerint[t]);
      const db = o.db || m.dbAlap;
      const suly = Object.fromEntries(temak.map(t => [t, sz.modok[m.arany].temak[t][1]]));
      const kell = aranyosElosztas(temak, suly, db, r);
      let ki = [];
      temak.forEach(t => {
        const k = valogat(kever([...temaSzerint[t].calc, ...temaSzerint[t].nem], r), kell[t], rf, mar);
        if (k.length < kell[t]) figy.push(`${t}: ${kell[t]} helyett ${k.length} kérdés`);
        ki = ki.concat(k);
      });
      // ha egy témakörből kevés volt, a többi kiválasztott témakörből pótol
      if (ki.length < db) {
        const tobbi = kever(temak.flatMap(t => [...temaSzerint[t].calc, ...temaSzerint[t].nem]), r);
        ki = ki.concat(valogat(tobbi, db - ki.length, rf, mar));
      }
      const kerdesek = kever(ki, r).map(q => ({ ...q }));
      return { kerdesek, pont: kerdesek.reduce((s, q) => s + q.points, 0), figyelmeztetes: figy };
    }

    // „c” pontozás: témakörönként kötött kérdésszám és pontösszeg
    const temak = sz.temak;
    const kap = Object.fromEntries(temak.map(t => [t,
      Math.min(Math.ceil(m.temak[t][0] * m.szamolosMaxArany), temaSzerint[t].calc.length)]));
    // A számolós kérdések egyenként: a témakör a még választható számolós kérdései arányában
    // (így minden számolós kérdés sorra kerülhet), és a rokon csoport miatt kiesők nem számítanak
    const szamolos = Object.fromEntries(temak.map(t => [t, []]));
    const valaszthato = t => temaSzerint[t].calc.filter(q => !mar.has(q.id) && rf.szabad(q)).length;
    for (let i = 0; i < m.szamolos; i++) {
      const jelolt = temak.filter(t => szamolos[t].length < kap[t] && valaszthato(t) > 0);
      if (!jelolt.length) { figy.push(`csak ${i} számolós kérdés fért el`); break; }
      const suly = jelolt.map(valaszthato);
      let x = r() * suly.reduce((s, w) => s + w, 0), k = 0;
      while (k < jelolt.length - 1 && x >= suly[k]) { x -= suly[k]; k++; }
      szamolos[jelolt[k]].push(...valogat(temaSzerint[jelolt[k]].calc, 1, rf, mar));
    }
    let ki = [];
    temak.forEach(t => {
      const [n, P] = m.temak[t];
      let valasztott = szamolos[t].concat(valogat(temaSzerint[t].nem, n - szamolos[t].length, rf, mar));
      if (valasztott.length < n) valasztott = valasztott.concat(valogat(temaSzerint[t].calc, n - valasztott.length, rf, mar));
      if (valasztott.length < n) figy.push(`${t}: ${n} helyett ${valasztott.length} kérdés`);
      // nehézség szerint növekvő sorrend (egyenlőnél a véletlen sorrend marad), majd a pontok kiosztása
      const rendezett = valasztott.map(q => ({ q, h: nehezseg(q) })).sort((a, b) => a.h - b.h);
      const pt = pontKiosztas(rendezett.map(x => x.h), P);
      rendezett.forEach((x, i) => ki.push({ ...x.q, points: pt[i], eredetiPont: x.q.points }));
    });
    ki = kever(ki, r);
    return { kerdesek: ki, pont: ki.reduce((s, q) => s + q.points, 0), figyelmeztetes: figy };
  }

  // A mód rövid összefoglalója a kezdőképernyőhöz
  function osszegzes(szakma, mod) {
    const m = SZABALYOK[szakma].modok[mod];
    if (m.pontozas === 'sajat') return { kerdes: null, perc: m.perc, pont: null, kuszob: m.kuszob, szamolos: null };
    const sorok = Object.values(m.temak);
    return {
      kerdes: sorok.reduce((s, x) => s + x[0], 0), perc: m.perc,
      pont: sorok.reduce((s, x) => s + x[1], 0), kuszob: m.kuszob, szamolos: m.szamolos
    };
  }

  /** A kiválasztott témakörökből legfeljebb ennyi kérdés sorsolható: a rokon csoport (egymás válaszát elárulók) egynek számít. */
  function elerheto(bank, szakma, temak, rokonCsoport) {
    const sz = SZABALYOK[szakma], be = new Set(temak && temak.length ? temak : sz.temak), csop = new Set();
    let db = 0;
    bank.forEach(q => {
      if (!be.has(q.topic)) return;
      const c = rokonCsoport && rokonCsoport[q.id];
      if (c === undefined) db++;
      else if (!csop.has(c)) { csop.add(c); db++; }
    });
    return db;
  }

  const api = { SZABALYOK, osszeallit, osszegzes, pontKiosztas, nehezseg, aranyosElosztas, elerheto };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else gyoker.Vizsgaszabaly = api;
})(typeof window !== 'undefined' ? window : globalThis);
