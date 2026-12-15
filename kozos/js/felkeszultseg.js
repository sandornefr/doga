/* Felkészültség-térkép (Réka, 2026-12-15, D12-75) – a szakmai gyakorló tesztek kezdőképernyőjéhez.
   A tanuló saját korábbi kitöltéseiből (a /sajat lista, legújabb elöl; benne valaszokJson:
   [{ tema, pontszam, max_pont }]) témakörönként kiszámolja, mennyire megy.
   - Témakörönként a legfrissebb kitöltésekből legfeljebb UTOLSO kérdés pontjait nézi (minden módból: OSZTV, vizsga,
     gyakorlás; egy kitöltésen belül a mentett sorrendben). A megválaszolatlan kérdés 0 ponttal számít (a beküldés
     így menti); a pont vagy maximum nélküli, nem szám, illetve végtelen értékű (hiányos, sérült) sor kimarad.
   - MIN kérdés alatt még „kevés adat” – ennyiből nem mondunk ítéletet. MIN = 2 (Réka, D12-76): így egy szakmai vizsga
     vagy OSZTV után minden témakör színes (a legkisebb témakörökből is 2–3 kérdés jön); kevés adat csak gyakorlás után.
   - Sávok a pontok aránya szerint: ZOLD%-tól „megy”, SARGA%-tól „ingadozik”, alatta „gyakorold”.
   Csak számol, nem rajzol és nem kér le semmit: KandoFelkeszultseg.szamol(lista, temak)
   → { [téma]: { db, pct (egész, lefelé kerekítve; null, ha nincs adat), allapot } },
   allapot: 'nincs' | 'keves' | 'megy' | 'ingadozik' | 'gyakorold'. */
(function () {
    const UTOLSO = 15, MIN = 2, ZOLD = 75, SARGA = 50;

    // csak valódi szám vagy számot tartalmazó, nem üres szöveg; minden más (null, '', ' ', true, [], Infinity) érvénytelen
    const szam = v => typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;

    function szamol(lista, temak) {
        const gyujt = new Map(temak.map(t => [t, []]));
        for (const r of Array.isArray(lista) ? lista : []) {
            let v = [];
            try { v = JSON.parse((r && r.valaszokJson) || '[]'); } catch { v = []; }
            if (!Array.isArray(v)) continue;
            for (const x of v) {
                if (!x || !gyujt.has(x.tema)) continue;
                const s = gyujt.get(x.tema), max = szam(x.max_pont ?? x.maxPont), pont = szam(x.pontszam);
                if (!(Number.isFinite(max) && max > 0) || !Number.isFinite(pont) || s.length >= UTOLSO) continue;
                s.push([Math.min(max, Math.max(0, pont)), max]);
            }
        }
        const ki = {};
        for (const t of temak) {
            const s = gyujt.get(t), db = s.length;
            const p = s.reduce((a, x) => a + x[0], 0), m = s.reduce((a, x) => a + x[1], 0);
            const pct = m ? Math.floor(p / m * 100 + 1e-9) : null;
            const allapot = db === 0 ? 'nincs' : db < MIN ? 'keves' : pct >= ZOLD ? 'megy' : pct >= SARGA ? 'ingadozik' : 'gyakorold';
            ki[t] = { db, pct, allapot };
        }
        return ki;
    }

    window.KandoFelkeszultseg = { szamol, UTOLSO, MIN, ZOLD, SARGA };
})();
