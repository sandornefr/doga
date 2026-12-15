/* Szakmai tesztek kezdőkártyája: állandó magasság módváltáskor (D12-78 P3, 2026-12-16).
   A kártya a képernyő közepén áll. Ha módváltáskor (pl.: OSZTV → Szabad gyakorlás) magasabb vagy alacsonyabb lenne,
   vele együtt a módgombok is fel-le mozdulnának. Ezért induláskor, új tartalomnál (pl.: betöltött saját eredmények)
   és átméretezéskor minden módot kirajzolunk és megmérünk – egy feladaton belül, így a böngésző közben nem fest –,
   és a kártya legkisebb magassága a legmagasabb módé lesz. A többletet a kártya alja kapja (szakmai-terkep.css:
   .terkep-also margin-top:auto), így az indítógomb sem mozdul.
   A magasság csak átméretezéskor csökkenhet; különben csak nő (pl.: figyelmeztetés jelenik meg).
   Használat (a motorban és a Távközlés saját kódjában ugyanígy):
     const kartya = KandoKezdokartya.rogzito({ kartya: elem, modok: ['osztv', 'vizsga', 'gyakorlas'],
       rajzol: mod => { MOD = mod; renderIntro(); }, aktualis: () => MOD });
     renderIntro() végén: kartya.utana();  induláskor / új tartalom után: kartya.mer(); */
(function () {
  'use strict';
  function rogzito({ kartya, modok, rajzol, aktualis }) {
    let min = 0, meres = false, idozito = 0;
    const lathato = () => !!kartya && kartya.getClientRects().length > 0;
    const magassag = () => Math.ceil(kartya.getBoundingClientRect().height);
    // a mérés újrarajzol: a kártyán belüli fókusz (témakapcsoló, kérdésszám, módgomb) a helyén marad
    function fokuszHelye() {
      const a = document.activeElement;
      if (!a || !kartya.contains(a) || !a.dataset) return null;
      for (const k of ['tema', 'db', 'mod']) if (a.dataset[k] != null) return `[data-${k}="${CSS.escape(a.dataset[k])}"]`;
      return null;
    }
    function mer(ujra = false) {
      if (meres || !lathato()) return;
      meres = true;
      const eredeti = aktualis(), fk = fokuszHelye();
      try {
        kartya.style.minHeight = '';
        let max = 0;
        for (const m of modok) { rajzol(m); max = Math.max(max, magassag()); }
        rajzol(eredeti);
        min = ujra ? max : Math.max(min, max);
        kartya.style.minHeight = min + 'px';
      } finally { meres = false; }
      if (fk) { const el = kartya.querySelector(fk); if (el && el !== document.activeElement) el.focus({ preventScroll: true }); }
    }
    function utana() {
      if (meres || !min || !lathato()) return;
      const h = magassag();
      if (h > min) { min = h; kartya.style.minHeight = min + 'px'; }
    }
    window.addEventListener('resize', () => { clearTimeout(idozito); idozito = setTimeout(() => mer(true), 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => mer());
    return { mer, utana };
  }
  window.KandoKezdokartya = { rogzito };
})();
