// Közös Wrap with Abbreviation (VS Code Emmet-szerű) – a WEB dolgozat (app.js), a WEB gyakorló (practice.html),
// a tananyag (learn-*.html) és a kvíz (quiz-*.html) szerkesztője ezt használja. Javítani csak itt kell.
// Használat: WrapEmmet.wrap(editor, monaco, rövidítés?) – rövidítés nélkül a beviteli ablakot nyitja.
(function () {
// Wrap beviteli widget (VS Code stílusú, editor tetején)
// Az Enter/Escape preventDefault-ja kell: különben a bezáráskor fókuszt kapó szerkesztőbe is új sor kerülne.
function showWrapWidget(editor, onConfirm) {
  const WIDGET_ID = 'wrap-abbr-input-widget';

  // Ha már van, eltávolítjuk
  try { editor.removeOverlayWidget({ getId: () => WIDGET_ID }); } catch(e) {}

  const dom = document.createElement('div');
  dom.style.cssText = [
    'position:absolute;top:0;left:50%;transform:translateX(-50%)',
    'display:flex;align-items:center;gap:10px',
    'background:#2d2d2d;border:1px solid #007acc',
    'border-top:none;padding:8px 16px',
    'font-family:Consolas,monospace;font-size:14px',
    'box-shadow:0 4px 12px rgba(0,0,0,0.6)',
    'z-index:100',
  ].join(';');

  const label = document.createElement('span');
  label.textContent = 'Wrap with Abbreviation:';
  label.style.cssText = 'color:#cccccc;white-space:nowrap;font-size:14px;';

  const input = document.createElement('input');
  input.type = 'text';
  input.value = 'div';
  input.style.cssText = [
    'background:#3c3c3c;border:1px solid #555',
    'color:#d4d4d4;padding:5px 10px;font-size:14px',
    'font-family:Consolas,monospace;outline:none',
    'width:220px',
  ].join(';');

  dom.appendChild(label);
  dom.appendChild(input);

  const widget = {
    getId: () => WIDGET_ID,
    getDomNode: () => dom,
    getPosition: () => null,
  };

  editor.addOverlayWidget(widget);

  setTimeout(() => { input.focus(); input.select(); }, 50);

  function close() {
    try { editor.removeOverlayWidget(widget); } catch(e) {}
    editor.focus();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault();
      const abbr = input.value.trim();
      close();
      if (abbr) onConfirm(abbr);
    } else if (e.key === 'Escape') {
      close();
    }
    e.stopPropagation();
  });

  // Kattintás az editorra bezárja
  const disposable = editor.onDidChangeCursorPosition(() => {
    // csak ha elveszíti a fókuszt az input
  });
  input.addEventListener('blur', () => {
    setTimeout(() => {
      try { editor.removeOverlayWidget(widget); } catch(e) {}
    }, 150);
    disposable.dispose();
  });
}

// ── Wrap with Abbreviation: Emmet-lánc értelmezése (Réka, 2026-12-02: „a wrap még mindig nem jó az ágazati feladatoknál”) ──
// Elemlánc „>”-vel; elemenként: tag, #id, .osztály (több is), [attr="érték" attr2=x attr3], és „*”.
// A szám nélküli „*” a Wrap-ben azt jelenti: a kijelölt sorok MINDEGYIKE külön elembe kerül (pl.: ul>li*, nav>ul>li*, ul>li*>a).
// A „+” (testvér) és a zárójelezés a Wrap-ben nem értelmezhető – erre üzenet jön, a kód nem változik.
function wrapElemOlvas(resz) {
  const m = resz.match(/^[a-zA-Z][\w:-]*/);
  const el = { tag: m ? m[0] : 'div', id: '', osztalyok: [], attrok: [], soronkent: false };
  let i = m ? m[0].length : 0;
  while (i < resz.length) {
    const c = resz[i];
    if (c === '#' || c === '.') {
      const n = resz.slice(i + 1).match(/^[\w-]+/);
      if (!n) return null;
      if (c === '#') el.id = n[0]; else el.osztalyok.push(n[0]);
      i += 1 + n[0].length;
    } else if (c === '[') {
      const zar = resz.indexOf(']', i);
      if (zar < 0) return null;
      const belso = resz.slice(i + 1, zar);
      const re = /([^\s=]+)(?:=(?:"([^"]*)"|'([^']*)'|(\S*)))?/g;
      let a; while ((a = re.exec(belso))) el.attrok.push([a[1], a[2] ?? a[3] ?? a[4] ?? '']);
      i = zar + 1;
    } else if (c === '*') {
      const n = resz.slice(i + 1).match(/^\d*/)[0];
      el.soronkent = true;   // a Wrap-ben a „*N” is soronként (a sorok száma dönt)
      i += 1 + n.length;
    } else return null;
  }
  return el;
}
// a teljes lánc; null, ha a Wrap nem tudja értelmezni (pl.: „+”, zárójel)
function wrapLanc(abbr) {
  const reszek = []; let akt = '', zarojel = false;
  for (const c of String(abbr).trim()) {
    if (c === '[') zarojel = true; else if (c === ']') zarojel = false;
    if (c === '>' && !zarojel) { reszek.push(akt); akt = ''; } else akt += c;
  }
  reszek.push(akt);
  if (reszek.some(r => !r.trim() || (!/\[/.test(r) && /[+()^{}]/.test(r)))) return null;
  const lanc = reszek.map(r => wrapElemOlvas(r.trim()));
  return lanc.every(Boolean) ? lanc : null;
}
const wrapAttrEsc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
function wrapNyito(el) {
  let s = '<' + el.tag;
  if (el.id) s += ` id="${wrapAttrEsc(el.id)}"`;
  if (el.osztalyok.length) s += ` class="${wrapAttrEsc(el.osztalyok.join(' '))}"`;
  for (const [n, v] of el.attrok) s += ` ${n}="${wrapAttrEsc(v)}"`;
  if (el.tag.toLowerCase() === 'a' && !el.attrok.some(([n]) => n.toLowerCase() === 'href')) s += ' href=""';   // mint a VS Code Emmet-je
  return s + '>';
}
const wrapZaro = el => `</${el.tag}>`;
// egy sorba: <a><b>szöveg</b></a>
const wrapEgysor = (elemek, szoveg) => elemek.map(wrapNyito).join('') + szoveg + elemek.slice().reverse().map(wrapZaro).join('');
// blokkban: minden elem külön sorban, a belső tartalom eggyel beljebb
function wrapBlokk(elemek, belso, egyseg) {
  let ki = belso;
  for (let i = elemek.length - 1; i >= 0; i--) ki = [wrapNyito(elemek[i]), ...ki.map(l => (l === '' ? '' : egyseg + l)), wrapZaro(elemek[i])];
  return ki;
}

// Soron belüli HTML-elemek: ezeket a Wrap mindig helyben (a sorban) csomagolja
const INLINE_TAGS = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'i',
  'ins', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var']);

// Wrap with Abbreviation funkció (a VS Code Emmet-jéhez igazodva):
// – egy sor (vagy egy sor része): egy sorba csomagol, pl.: <h1>A nagyi receptjei</h1>;
// – több sor: blokkba, az eredeti behúzással, a tartalom eggyel beljebb;
// – „*”: a kijelölt sorok mindegyike külön elembe (ul>li*, nav>ul>li*, ul>li*>a, table>tr>td*);
// – soron belüli címkék (b, strong, span, a …) több soron is helyben csomagolnak.
function wrapWithAbbreviation(editor, monaco, abbreviation) {
  const selection = editor.getSelection();
  const model = editor.getModel();
  const selectedText = (selection && !selection.isEmpty() ? model.getValueInRange(selection) : '').trim();

  if (!selectedText) {
    alert('Jelölj ki szöveget a becsomagoláshoz!');
    return;
  }

  // Ha nincs abbreviation megadva, megjelenítjük a widget-et
  if (!abbreviation) {
    showWrapWidget(editor, (abbr) => wrapWithAbbreviation(editor, monaco || window.monaco, abbr));
    return;
  }

  const lanc = wrapLanc(abbreviation);
  if (!lanc) {
    alert('Ezt a rövidítést a Wrap nem tudja használni: ' + abbreviation + '\nPl.: div, p, h1, ul>li*, nav>ul>li*, a[href="index.html"], div.container');
    return;
  }
  const ism = lanc.findIndex(el => el.soronkent);   // innentől soronként ismétlődik

  // Érintett sorok: ha a kijelölés a következő sor elején ér véget, az a sor már nem tartozik bele
  const startLine = selection.startLineNumber;
  let endLine = selection.endLineNumber;
  if (endLine > startLine && selection.endColumn === 1) endLine--;

  // Soron belüli címkék (és nincs „*”): mindig helyben, a kijelölés helyén
  const inline = ism < 0 && lanc.every(el => INLINE_TAGS.has(el.tag.toLowerCase()));
  // Egy sor (vagy annak része), nincs „*”: egy sorba csomagolás a kijelölés helyén
  if (inline || (ism < 0 && endLine === startLine)) {
    const range = endLine < selection.endLineNumber ? new monaco.Range(startLine, selection.startColumn, endLine, model.getLineMaxColumn(endLine)) : selection;
    const raw = model.getValueInRange(range);
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.slice(lead.length).match(/\s*$/)[0];
    const core = raw.slice(lead.length, raw.length - trail.length);
    editor.executeEdits('wrap-with-abbreviation', [{ range, text: lead + wrapEgysor(lanc, core) + trail, forceMoveMarkers: true }]);
    return;
  }

  // Teljes sorok, a sor eredeti behúzásával
  const rawLines = [];
  for (let n = startLine; n <= endLine; n++) rawLines.push(model.getLineContent(n));
  const nonEmpty = rawLines.filter(l => l.trim() !== '');
  if (!nonEmpty.length) return;
  const base = nonEmpty[0].match(/^[ \t]*/)[0];
  // a közös (első sor szerinti) behúzás levétele; a belső, relatív behúzás megmarad
  const rel = rawLines.map(l => (l.trim() === '' ? '' : (l.startsWith(base) ? l.slice(base.length) : l.replace(/^[ \t]+/, ''))));
  const egyseg = '  ';
  let out;
  if (ism >= 0) {
    // „*”: a kijelölt sorok mindegyike külön elembe; a „*” előtti elemek egyszer, kívül
    const elemek = rel.filter(l => l.trim() !== '').map(l => wrapEgysor(lanc.slice(ism), l.trim()));
    out = ism > 0 ? wrapBlokk(lanc.slice(0, ism), elemek, egyseg) : elemek;
  } else {
    out = wrapBlokk(lanc, rel, egyseg);
  }
  const text = out.map(l => (l === '' ? '' : base + l)).join('\n');
  editor.executeEdits('wrap-with-abbreviation', [{
    range: new monaco.Range(startLine, 1, endLine, model.getLineMaxColumn(endLine)),
    text,
    forceMoveMarkers: true
  }]);
}

  /* Tab = Emmet-kibontás, mint a VS Code-ban (Réka, 2026-12-03: az „a” + Tab nem adott hivatkozást, mert a
     javaslatlista nem jelent meg, a Tab pedig csak a listából tudott kibontani). Csak sor elején (behúzás után)
     vagy közvetlenül egy „>” után, hogy a szövegbeli „a” névelőből ne legyen hivatkozás. Ha nincs mit kibontani,
     a Tab a szokásos behúzás marad.
     A Monaco addCommand-ja az oldal MINDEN szerkesztőjére érvényes: a CSS-szerkesztőben nyomott Tab a HTML-szerkesztőbe
     szúrt be (2026-12-14, böngészőben igazolva). Ezért egyszer regisztráljuk, a „kandoTabEmmet” kontextuskulcs csak a
     bekapcsolt szerkesztőben engedi, és mindig a fókuszban lévő szerkesztőn dolgozunk. */
  // a HTML elemek neve: a tartalék kibontás csak ezekből készít taget
  const HTML_ELEMEK = new Set(('a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hr html i iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript object ol optgroup option output p picture pre progress q rp rt ruby s samp script section select small source span strong style sub summary sup table tbody td template textarea tfoot th thead time title tr track u ul var video wbr').split(' '));
  const tabSzerkesztok = new WeakMap();   // szerkesztő → { keres }: szerkesztőnként egy érvényes Tab-kérés
  let tabParancs = false;
  function tabKibontas(editor, monaco) {
    monaco = monaco || window.monaco;
    tabSzerkesztok.set(editor, { keres: 0 });
    editor.createContextKey('kandoTabEmmet', true);
    if (tabParancs) return;
    tabParancs = true;
    editor.addCommand(monaco.KeyCode.Tab, () => {
      const ed = monaco.editor.getEditors().find(e => tabSzerkesztok.has(e) && e.hasTextFocus());
      if (ed) tabKibont(ed, monaco);
    }, 'kandoTabEmmet && editorTextFocus && !editorTabMovesFocus && !suggestWidgetVisible && !inSnippetMode && !editorHasSelection');
  }
  function tabKibont(editor, monaco) {
      const allapot = tabSzerkesztok.get(editor);
      const id = ++allapot.keres;   // az újabb kérés érvényteleníti a régit
      const m = editor.getModel(), p = editor.getPosition(), sel = editor.getSelection();
      const elotte = m.getLineContent(p.lineNumber).slice(0, p.column - 1);
      const talalat = sel && sel.isEmpty() && elotte.match(/(?:^\s*|>)([a-zA-Z!][\w.#:\-]*(?:[>+*^][\w.#:\-]*)*)$/);
      if (!talalat) { editor.trigger('keyboard', 'tab', null); return; }
      const rovid = talalat[1], sor = p.lineNumber, verzio = m.getVersionId();
      // minden késleltetett lépés előtt: ugyanaz a kérés, a szerkesztő még fókuszban, modell, változat, kurzor, és nincs kijelölés – különben mellékhatás nélkül kilép
      const ervenyes = () => { const k = editor.getSelection(), most = editor.getPosition();
        return id === allapot.keres && editor.hasTextFocus() && editor.getModel() === m && m.getVersionId() === verzio && k && k.isEmpty() && most && most.lineNumber === sor && most.column === p.column; };
      editor.trigger('emmet-tab', 'editor.action.triggerSuggest', {});
      setTimeout(() => {
        if (!ervenyes()) return;
        const lista = editor.getDomNode() && editor.getDomNode().querySelector('.suggest-widget.visible .monaco-list-row');   // „Nincs javaslat” üzenetnél nincs sor
        if (lista) { editor.trigger('emmet-tab', 'acceptSelectedSuggestion', {}); return; }
        editor.trigger('emmet-tab', 'hideSuggestWidget', {});
        // Tartalék: ha az Emmet-bővítmény nem ad javaslatot (pl.: az Európa szigetei lábléc-span-jében hibát dob),
        // a saját láncértelmezőnk bontja ki egy sorba (a, p.kiemelt, nav>ul>li) – Réka, 2026-12-03
        // ul>li*3: az utolsó elem ismétlése külön sorokba (ChatGPT Kódellenőr P3)
        const ism = rovid.match(/^(.*?)\*(\d{1,2})$/), alap = ism ? ism[1] : rovid, db = ism ? Math.min(20, +ism[2]) : 1;
        const lanc = rovid !== '!' ? wrapLanc(alap) : null;
        if (!ervenyes()) return;
        // csak valódi HTML-elemből lesz tag: a közönséges szóból (Ibiza, Szofi) nem – ilyenkor sima behúzás
        if (!lanc || !lanc.every(el => HTML_ELEMEK.has(el.tag.toLowerCase()))) { editor.trigger('keyboard', 'tab', null); return; }
        const ures = new Set(['img', 'br', 'hr', 'input', 'meta', 'link', 'source', 'wbr', 'area', 'base', 'col', 'embed', 'track']);
        if (db > 1) {
          const behuz = (m.getLineContent(sor).match(/^\s*/) || [''])[0], egyseg = '  ';
          const ut = lanc[lanc.length - 1], utNev = ut.tag.toLowerCase();
          const egyElem = ures.has(utNev) ? wrapNyito(ut).replace(/>$/, utNev === 'img' ? ' src="" alt="">' : '>') : wrapEgysor([ut], '');   // üres elemnek nincs zárótagja
          const sorok = wrapBlokk(lanc.slice(0, -1), Array.from({ length: db }, () => egyElem), egyseg);
          const szov = sorok.map((l, i) => (i ? behuz : '') + l).join(String.fromCharCode(10));
          const kezd0 = p.column - rovid.length;
          editor.executeEdits('emmet-tab', [{ range: new monaco.Range(sor, kezd0, sor, p.column), text: szov }]);
          // a kurzor az első ismételt elembe: sora a szerkezetből, oszlopa a beszúrt sor saját tartalmából (nem a sor régi részéből)
          const ls = sor + (lanc.length - 1), kezdoOszlop = lanc.length > 1 ? behuz.length + egyseg.length * (lanc.length - 1) : kezd0 - 1;
          const zaro = egyElem.indexOf('></');
          editor.setPosition({ lineNumber: ls, column: kezdoOszlop + (zaro >= 0 ? zaro + 1 : egyElem.length) + 1 });
          return;
        }
        const utolso = lanc[lanc.length - 1].tag.toLowerCase();
        let szoveg = wrapEgysor(lanc, ''), kurzor;
        if (ures.has(utolso)) {
          const nyito = lanc.slice(0, -1).map(wrapNyito).join(''), elem = wrapNyito(lanc[lanc.length - 1]).replace(/>$/, utolso === 'img' ? ' src="" alt="">' : '>');
          szoveg = nyito + elem + lanc.slice(0, -1).reverse().map(wrapZaro).join('');
          kurzor = nyito.length + elem.length;
        } else {
          kurzor = lanc.map(wrapNyito).join('').length;
          if (lanc.length === 1 && utolso === 'a') kurzor = szoveg.indexOf('href="') + 6;   // mint a VS Code: a href idézőjelei közé
        }
        const kezd = p.column - rovid.length;
        editor.executeEdits('emmet-tab', [{ range: new monaco.Range(sor, kezd, sor, p.column), text: szoveg }]);
        editor.setPosition({ lineNumber: sor, column: kezd + kurzor });
      }, 250);
  }

  window.WrapEmmet = { wrap: (editor, monaco, abbr) => wrapWithAbbreviation(editor, monaco || window.monaco, abbr), lanc: wrapLanc, tabKibontas };
})();
