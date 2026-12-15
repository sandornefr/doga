/* Vizsgaszabályok adatként + kérdéssor-összeállítás (D12-66, 2026-12-13).
 *
 * Egy kérdésbank, több mód. A mód szabja meg: témakörönként a kérdésszámot és a pontot,
 * a számolós kérdések számát, az időt, a pontozást és az eredményességi küszöböt.
 *
 * Pontozás „c” (C-modell, a KKK 8.3.5 szerint): a kérdés pontja 1–5, a tesztben elfoglalt helye adja.
 * Témakörönként a pontösszeg pontos; a témakör kérdései nehézség szerint sorba állnak, a nehezebb
 * legalább annyit ér, mint a könnyebb (ha a keret engedi, többet). Nehézség: a kérdés `nehezseg` mezője (1 könnyű, 2 közepes, 3 nehéz), ha van; különben
 * a meglévő pontértéke (a szerző az összetettség szerint adta), a számolós kérdés egy fokkal nehezebb.
 * Pontozás „sajat”: a kérdés saját pontja (szabad gyakorlás).
 *
 * Böngészőben: window.Vizsgaszabaly; Node-ban: module.exports (tesztekhez).
 * Másolata: doga tavkozles/vizsgaszabaly.js – a D12-77 (2026-12-15) óta ennek a fájlnak a másolata (a Távközlés-oldal tölti be).
 * Korábban a hálózatépítő előtti változat volt. A bővítések (hálózatépítő
 * szabály, szöveges nehézség, családkizárás, `kizar` párok, „minimum” csoportok, kötetlen számolósarány, pontplafon) csak
 * az ezeket használó adatnál futnak; a Távközlés sorsolása bájtra azonos (gépi próba: azonos véletlenmagokkal).
 */
(function (gyoker) {
  'use strict';

  const TAVKOZLES_TEMAK = ['Elektrotechnika', 'Távközlési elektronika', 'Távközlési ismeretek', 'IP hálózatok',
    'Mobil távközlő rendszerek', 'Műsorszóró rendszerek', 'Vezeték nélküli adatátvitel',
    'Nagytávolságú IP hálózatok', 'Digitális rendszerek üzemeltetése', 'Távközlési architektúrák'];
  // [kérdésszám, pont] témakörönként, a TAVKOZLES_TEMAK sorrendjében
  const tk = sorok => Object.fromEntries(TAVKOZLES_TEMAK.map((t, i) => [t, sorok[i]]));

  const HALOZATEPITO_TEMAK = ['Egyenáramú hálózatok', 'Váltakozóáramú hálózatok', 'Elektronikai alapkapcsolások',
    'Műveleti erősítők', 'Digitális technika alapjai', 'Távközlési alapismeretek', 'Távközlési rendszerek'];
  const hk = sorok => Object.fromEntries(HALOZATEPITO_TEMAK.map((t, i) => [t, sorok[i]]));
  // A hálózatépítő kötött kérdéssora (OSZTV és szakmai vizsga közös formája; csak a küszöb más)
  const HALOZATEPITO_KOTOTT = {
    perc: 60, pontozas: 'c',
    // a számolós kérdések aránya kötetlen; a KKK minimuma: 2 elektrotechnikai + 2 elektronikai egyszerű számítás
    szamolos: null,
    minimumCsoportok: [
      { nev: 'elektrotechnikai', temak: ['Egyenáramú hálózatok', 'Váltakozóáramú hálózatok'], db: 2 },
      { nev: 'elektronikai', temak: ['Elektronikai alapkapcsolások', 'Műveleti erősítők'], db: 2 }
    ],
    temak: hk([[3, 10], [3, 10], [3, 10], [3, 10], [4, 20], [4, 20], [5, 20]])
  };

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
          forras: 'OSZTV 2026/27 területi előválogató (MKIK-versenyszabályzat, 90. o.): interaktív, 60 perc, 100 pont, 60%-tól sikeres. '
            + 'A gyakorló a valódinál nehezebb: 45 kérdés (a szakmai vizsga 30 és a korábbi írásbeli kb. 60 kérdése között); '
            + 'a témakörök kérdésszáma és pontja a KKK arányát követi, ahol nem jön ki egész számra, sorsolás dönt',
          // Réka (D12-69): 100 pont, 60%-tól sikeres, 9 számolós. D12-77 (2026-12-15): a 2026/27-es előválogató interaktív,
          // 60 perces (mint a szakmai vizsga); Réka: „tegyük nehezebbé … igazi felkészülést szeretnénk” → 45 kérdés, 60 perc
          // (a D12-76 69 kérdés / 120 perce helyett). Témakörönként a `db`-ből és a pontarányból (temaDb): 4–5/7/4–5/7/4–5/2/7/
          // 4–5/2/2 – a négy 10 pontos témakör közül kettő kap 5 kérdést, sorsolással. Itt ezért csak a pont számít.
          perc: 60, kuszob: 60, pontozas: 'c', db: 45,
          szamolos: 9, szamolosMaxArany: 0.5,
          temak: tk([[null, 10], [null, 15], [null, 10], [null, 15], [null, 10], [null, 5], [null, 15], [null, 10], [null, 5], [null, 5]])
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
    },
    // Infokommunikációs hálózatépítő és -üzemeltető technikus (Réka, 2026-12-12; D12-66: az OSZTV és a szakmai vizsga
    // formája itt azonos, ezért egy gomb). Terv: AI_KOZOS/HALOZATEPITO_TERV.md, 1. és 6. pont.
    halozatepito: {
      nev: 'Infokommunikációs hálózatépítő és -üzemeltető technikus',
      temak: HALOZATEPITO_TEMAK,
      // Az OSZTV 2026/27 területi előválogató formája a KKK v3 8.3 interaktív vizsgarészéé (D12-66), de az OSZTV minden
      // szakmában 60%-tól sikeres, a szakmai vizsga 40%-tól (Réka, 2026-12-15) – ezért két gomb, azonos kérdéssorral.
      modok: {
        osztv: {
          nev: 'OSZTV',
          leiras: 'A területi előválogató formája',
          forras: 'OSZTV 2026/27 területi előválogató (MKIK-versenyszabályzat, 83. o.): interaktív, 60 perc, 100 pont, 60%-tól sikeres. '
            + 'A gyakorló a valódinál nehezebb: 45 kérdés (a szakmai vizsga 25 és a korábbi írásbeli kb. 60 kérdése között); '
            + 'témakörönként 10/10/10/10/20/20/20 pont, kérdésenként 1–5 pont, legalább 2 elektrotechnikai és 2 elektronikai egyszerű számítás',
          // D12-77 (Réka, 2026-12-15): 45 kérdés, 60 perc – témakörönként a pontarányból (temaDb): 4–5/4–5/4–5/4–5/9/9/9, a négy
          // 10 pontos témakör közül kettő kap 5 kérdést, sorsolással. A szakmai vizsga (25 kérdés, KKK) változatlan.
          ...HALOZATEPITO_KOTOTT, kuszob: 60, db: 45
        },
        vizsga: {
          nev: 'Szakmai vizsga',
          leiras: 'A központi interaktív vizsga formája',
          forras: 'Hálózatépítő KKK v3, 8.3 (interaktív vizsgarész): 25 kérdés, 60 perc, 100 pont, '
            + 'témakörönként 10/10/10/10/20/20/20 pont, kérdésenként 1–5 pont, legalább 2 elektrotechnikai és 2 elektronikai egyszerű számítás; '
            + '40%-tól sikeres',
          ...HALOZATEPITO_KOTOTT, kuszob: 40
        },
        gyakorlas: {
          nev: 'Szabad gyakorlás',
          leiras: 'Te választod a témakört és a kérdések számát',
          forras: 'Hálózatépítő KKK v3 témakörei; a kérdések száma a témakörök vizsgabeli pontarányát követi',
          perc: null, kuszob: 40, pontozas: 'sajat',
          dbValasztek: [10, 20, 30], dbAlap: 20,
          arany: 'vizsga',
          // KKK 8.3.5: egy kérdés 1–5 pontot érhet (néhány OSZTV-2025-tétel eredetileg 6 pontos)
          pontPlafon: 5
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

  // Egy tesztbe a rokon csoportból (azonos vagy nagyon hasonló kérdések) legfeljebb egy kerül.
  // Ha a kérdésnek van `csalad` mezője: egy családból is legfeljebb egy; a `kizar` lista kérdései (mindkét irányban) nem
  // kerülhetnek mellé. Ezek nélküli adatnál (Távközlés) a viselkedés változatlan.
  function rokonFigyelo(csoport) {
    const foglalt = new Set(), csaladok = new Set(), valasztott = new Set(), tiltott = new Set();
    const cs = q => (csoport ? csoport[q.id] : undefined);
    return {
      szabad: q => (cs(q) === undefined || !foglalt.has(cs(q)))
        && (!q.csalad || !csaladok.has(q.csalad))
        && !tiltott.has(q.id) && !(q.kizar || []).some(id => valasztott.has(id)),
      foglal: q => {
        if (cs(q) !== undefined) foglalt.add(cs(q));
        if (q.csalad) csaladok.add(q.csalad);
        valasztott.add(q.id); (q.kizar || []).forEach(id => tiltott.add(id));
      }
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

  const NEHEZSEG = { konnyu: 1, kozepes: 2, nehez: 3 };
  function nehezseg(q) {
    if (typeof q.nehezseg === 'string' && NEHEZSEG[q.nehezseg]) return NEHEZSEG[q.nehezseg];
    if (q.nehezseg >= 1 && q.nehezseg <= 3) return q.nehezseg;
    return (q.points || 1) + (q.calc ? 0.5 : 0);
  }

  // C-modell: P pont n kérdésre (nehézség szerint növekvő sorrendben); 1–5 pont, a nehezebb legalább annyit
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

  // Témakörönkénti kérdésszám egy összeállításhoz. Ha a módnak `db` mezője van (Távközlés OSZTV, D12-76), a témakörök a
  // pontjuk arányában kapnak kérdést (legnagyobb maradék); az egyenlő maradékok közül egyenletes sorsolás választ
  // (előbb véletlen sorrend, aztán stabil rendezés). Különben a `temak` [kérdésszám, pont] párjából, változatlanul.
  function temaDb(m, temak, r) {
    if (!m.db) return Object.fromEntries(temak.map(t => [t, m.temak[t][0]]));
    const ossz = temak.reduce((s, t) => s + m.temak[t][1], 0);
    const nyers = Object.fromEntries(temak.map(t => [t, m.db * m.temak[t][1] / ossz]));
    const ki = Object.fromEntries(temak.map(t => [t, Math.floor(nyers[t])]));
    let maradt = m.db - temak.reduce((s, t) => s + ki[t], 0);
    const sorrend = kever(temak, r).sort((a, b) => (nyers[b] - ki[b]) - (nyers[a] - ki[a]));
    for (const t of sorrend) { if (maradt <= 0) break; ki[t]++; maradt--; }
    return ki;
  }

  /** A kezdőképernyőhöz: témakörönként [legkevesebb, legtöbb] kérdés (kötött számnál a kettő azonos); szabad gyakorlásnál null. */
  function temaDbTartomany(szakma, mod) {
    const sz = SZABALYOK[szakma], m = sz.modok[mod];
    if (m.pontozas === 'sajat') return null;
    if (!m.db) return Object.fromEntries(sz.temak.map(t => [t, [m.temak[t][0], m.temak[t][0]]]));
    const ossz = sz.temak.reduce((s, t) => s + m.temak[t][1], 0);
    const nyers = sz.temak.map(t => m.db * m.temak[t][1] / ossz), also = nyers.map(Math.floor);
    const mar = nyers.map((x, i) => x - also[i]), k = m.db - also.reduce((s, x) => s + x, 0);
    const hatar = k > 0 ? [...mar].sort((a, b) => b - a)[k - 1] : Infinity;
    const felett = mar.filter(x => x > hatar).length, egyenlo = mar.filter(x => x === hatar).length, hely = k - felett;
    return Object.fromEntries(sz.temak.map((t, i) => [t, mar[i] > hatar ? [also[i] + 1, also[i] + 1]
      : mar[i] === hatar ? (hely === egyenlo ? [also[i] + 1, also[i] + 1] : [also[i], also[i] + 1]) : [also[i], also[i]]]));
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
      const kerdesek = kever(ki, r).map(q => (m.pontPlafon && q.points > m.pontPlafon
        ? { ...q, points: m.pontPlafon, eredetiPont: q.points } : { ...q }));
      return { kerdesek, pont: kerdesek.reduce((s, q) => s + q.points, 0), figyelmeztetes: figy };
    }

    // „c” pontozás: témakörönként kötött kérdésszám és pontösszeg
    const temak = sz.temak;
    // a véletlen-sorozat csak `db` mezős módnál (D12-76) fogy itt – a többi mód sorsolása bájtra változatlan
    const dbT = temaDb(m, temak, r);
    const kap = Object.fromEntries(temak.map(t => [t,
      Math.min(Math.ceil(dbT[t] * m.szamolosMaxArany), temaSzerint[t].calc.length)]));
    // A számolós kérdések egyenként: a témakör a még választható számolós kérdései arányában
    // (így minden számolós kérdés sorra kerülhet), és a rokon csoport miatt kiesők nem számítanak
    const szamolos = Object.fromEntries(temak.map(t => [t, []]));
    // „Minimum” csoportok (pl.: a KKK 2 + 2 egyszerű számítása): előbb ezek, a `minimum: true` kérdésekből; a csoport
    // témakörei közül a még választható minimum-kérdések arányában (a témakör kérdésszámán belül)
    (m.minimumCsoportok || []).forEach(cs => {
      const minValaszthato = t => temaSzerint[t].calc.filter(q => q.minimum && !mar.has(q.id) && rf.szabad(q)).length;
      for (let i = 0; i < cs.db; i++) {
        const jelolt = cs.temak.filter(t => temaSzerint[t] && szamolos[t].length < dbT[t] && minValaszthato(t) > 0);
        if (!jelolt.length) { figy.push(`${cs.nev}: csak ${i} „minimum” számolás fért el`); break; }
        const suly = jelolt.map(minValaszthato);
        let x = r() * suly.reduce((s, w) => s + w, 0), k = 0;
        while (k < jelolt.length - 1 && x >= suly[k]) { x -= suly[k]; k++; }
        szamolos[jelolt[k]].push(...valogat(temaSzerint[jelolt[k]].calc.filter(q => q.minimum), 1, rf, mar));
      }
    });
    const valaszthato = t => temaSzerint[t].calc.filter(q => !mar.has(q.id) && rf.szabad(q)).length;
    for (let i = 0; i < (m.szamolos == null ? 0 : m.szamolos); i++) {
      const jelolt = temak.filter(t => szamolos[t].length < kap[t] && valaszthato(t) > 0);
      if (!jelolt.length) { figy.push(`csak ${i} számolós kérdés fért el`); break; }
      const suly = jelolt.map(valaszthato);
      let x = r() * suly.reduce((s, w) => s + w, 0), k = 0;
      while (k < jelolt.length - 1 && x >= suly[k]) { x -= suly[k]; k++; }
      szamolos[jelolt[k]].push(...valogat(temaSzerint[jelolt[k]].calc, 1, rf, mar));
    }
    let ki = [];
    temak.forEach(t => {
      const n = dbT[t], P = m.temak[t][1];
      let valasztott;
      if (m.szamolos == null) {
        // kötetlen számolósarány: a többi kérdés a témakör teljes (számolós és nem számolós) készletéből
        valasztott = szamolos[t].concat(valogat(kever([...temaSzerint[t].calc, ...temaSzerint[t].nem], r), n - szamolos[t].length, rf, mar));
      } else {
        valasztott = szamolos[t].concat(valogat(temaSzerint[t].nem, n - szamolos[t].length, rf, mar));
        if (valasztott.length < n) valasztott = valasztott.concat(valogat(temaSzerint[t].calc, n - valasztott.length, rf, mar));
      }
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
    const o = {
      kerdes: m.db || sorok.reduce((s, x) => s + x[0], 0), perc: m.perc,
      pont: sorok.reduce((s, x) => s + x[1], 0), kuszob: m.kuszob, szamolos: m.szamolos
    };
    if (m.minimumCsoportok) o.minimum = m.minimumCsoportok.map(c => ({ nev: c.nev, db: c.db }));
    return o;
  }

  /** A kiválasztott témakörökből legfeljebb ennyi kérdés sorsolható: a rokon csoport (egymás válaszát elárulók) és a
   *  család (`csalad`) egynek számít (a `kizar` párokat ez a felső becslés nem vonja le). */
  function elerheto(bank, szakma, temak, rokonCsoport) {
    const sz = SZABALYOK[szakma], be = new Set(temak && temak.length ? temak : sz.temak), csop = new Set(), csal = new Set();
    let db = 0;
    bank.forEach(q => {
      if (!be.has(q.topic)) return;
      const c = rokonCsoport && rokonCsoport[q.id];
      if (c === undefined) {
        if (!q.csalad) db++;
        else if (!csal.has(q.csalad)) { csal.add(q.csalad); db++; }
      } else if (!csop.has(c)) { csop.add(c); db++; }
    });
    return db;
  }

  const api = { SZABALYOK, osszeallit, osszegzes, pontKiosztas, nehezseg, aranyosElosztas, elerheto, temaDb, temaDbTartomany };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else gyoker.Vizsgaszabaly = api;
})(typeof window !== 'undefined' ? window : globalThis);
