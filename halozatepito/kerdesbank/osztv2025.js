// OSZTV 2025 területi előválogató – Infokommunikációs hálózatépítő és -üzemeltető technikus.
// GENERÁLT FÁJL – forrás: osztv2025_forras.json (ott javíts, majd: python -I osztv2025_general.py)
window.HalozatepitoBank = (window.HalozatepitoBank || []).concat(
[
 {
  "id": "O25_I1",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 4,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EA04",
  "csalad": "EA04",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/2",
    "6.3/4"
   ],
   "erosseg": "közvetlen szakmai művelet"
  },
  "q": "Egy Deprez műszer segítségével áramot szeretnénk mérni. A műszeren megengedhető maximális áram 100 μA, 100 mV feszültség mellett. Mekkora söntöt kell használnunk, ha legfeljebb 1 A áramot szeretnénk mérni?",
  "opts": [
   "100 mΩ",
   "9999 kΩ",
   "99 mΩ",
   "100 kΩ"
  ],
  "ans": "100 mΩ"
 },
 {
  "id": "O25_I2",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "EA08",
  "csalad": "EA08",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/2",
    "6.3/6"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "380 V feszültségről 8 Ω-os fogyasztót táplálunk. A vezetékpár mindkét vezetékének ellenállása 1 Ω. Mekkora a táplálás hatásfoka?",
  "opts": [
   "80 %",
   "90 %",
   "50 %",
   "20 %"
  ],
  "ans": "80 %"
 },
 {
  "id": "O25_I3",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EA15",
  "csalad": "helyettesito_forras",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/1",
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/I3.png",
  "imgAlt": "Kapcsolási rajz: a felső kapocstól R₁ vezet egy csomópontba; onnan R₂ és R₃ párhuzamosan az alsó, közös pontra fut.",
  "q": "Határozza meg az alábbi kétpólus Norton és Thévenin helyettesítőképének paramétereit! R1 = 2 kΩ, R2 = 9 kΩ, R3 = 1 kΩ",
  "opts": [
   "Uü = 0 V ; Iz = 0 A ; Rb = 2,9 kΩ",
   "Uü = 0 V ; Iz = 0 A ; Rb = 12 kΩ",
   "Uü = 1 V ; Iz = 100 mA ; Rb = 12 kΩ",
   "Uü = 2,9 V ; Iz = 10 mA ; Rb = 2,9 kΩ"
  ],
  "ans": "Uü = 0 V ; Iz = 0 A ; Rb = 2,9 kΩ"
 },
 {
  "id": "O25_I4",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EA11",
  "csalad": "EA11",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/1",
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/I4.png",
  "imgAlt": "Kapcsolási rajz: a felső bemeneti ponttól R, utána a felső ágban 2R; jobb oldalt függőlegesen R/3 a jobb felső és a jobb alsó pont között. Az alsó bemeneti pont folytonos vezetéke a jobb alsó pontig fut. Két átlós vezeték: az R utáni csomópontot a jobb alsó ponttal, az alsó vezeték csomópontját a jobb felső ponttal köti össze; a keresztezésüknél nincs csomópont.",
  "q": "R értékének hányszorosa az alábbi kétpólus helyettesítő ellenállása?",
  "opts": [
   "0,81",
   "1",
   "1,51",
   "0,67"
  ],
  "ans": "1"
 },
 {
  "id": "O25_I5",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 4,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EA14",
  "csalad": "helyettesito_forras",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "közvetlen szakmai művelet"
  },
  "q": "Az alábbi adatok alapján határozza meg a telep üresjárási feszültségét és belső ellenállását! A 20 Ω-os üzemi terhelésre 2 A áramot szolgáltat, rövidzárban az áram 10 A-re növekszik.",
  "opts": [
   "Uü = 50 V, Rb = 5 Ω",
   "Uü = 100 V, Rb = 10 Ω",
   "Uü = 100 mV, Rb = 20 Ω",
   "Uü = 20 mV, Rb = 20 Ω"
  ],
  "ans": "Uü = 50 V, Rb = 5 Ω"
 },
 {
  "id": "O25_I6",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EA09",
  "csalad": "oszto",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/I6.png",
  "imgAlt": "Kapcsolási rajz: U₁ = +12 V pont, R₁ = 10 kΩ, a keresett U pont, R₂ = 5 kΩ, U₂ = −6 V pont, sorban.",
  "q": "Határozza meg az U pont potenciálját!",
  "opts": [
   "4 V",
   "-2 V",
   "0 V",
   "3 V"
  ],
  "ans": "0 V"
 },
 {
  "id": "O25_I7",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 4,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EA10",
  "csalad": "EA10",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy feszültségosztó 2 db 2 W terhelhetőségű ellenállásból áll. Az ellenállásértékek: 800 Ω és 200 Ω. Terheletlen állapotban legfeljebb mekkora feszültségre kapcsolható?",
  "opts": [
   "100 V",
   "50 V",
   "10 V",
   "40 V"
  ],
  "ans": "50 V"
 },
 {
  "id": "O25_I8",
  "type": "single",
  "topic": "Egyenáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EA14",
  "csalad": "helyettesito_forras",
  "kkk": {
   "temakor": "8.3.2 Egyenáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy 150 Ω-os és egy 75 Ω-os ellenállás segítségével feszültségosztót állítunk elő. Mekkora ellenállással kell terhelni a 150 Ω-os ellenállást, hogy a terhelésen maximális teljesítmény jelenjen meg?",
  "opts": [
   "150 Ω",
   "225 Ω",
   "75 Ω",
   "50 Ω"
  ],
  "ans": "50 Ω"
 },
 {
  "id": "O25_II1",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 4,
  "calc": true,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy soros RLC kör ohmos vesztesége 40 Ω, kapacitív reaktanciája -80 Ω, induktív reaktanciája 50 Ω. Számítsa ki a kör impedanciájának nagyságát és adja meg a jellegét.",
  "opts": [
   "50 Ω, kapacitív",
   "100 Ω, kapacitív",
   "100 Ω, induktív",
   "50 Ω, induktív"
  ],
  "ans": "50 Ω, kapacitív"
 },
 {
  "id": "O25_II2",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy valóságos tekercs soros veszteségi ellenállása 5 Ω, induktív reaktanciája 200 Ω. Határozza meg a jósági tényezőt!",
  "opts": [
   "400",
   "1000 Ω2",
   "0,025",
   "40"
  ],
  "ans": "40"
 },
 {
  "id": "O25_II3",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Egy valóságos tekercs jósági tényezője 100, soros veszteségi ellenállása 10 Ω. Határozza meg a párhuzamos veszteségi ellenállást!",
  "opts": [
   "10 mΩ",
   "100 kΩ",
   "1 kΩ",
   "0,1Ω"
  ],
  "ans": "100 kΩ"
 },
 {
  "id": "O25_II4",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy párhuzamos rezgőkör kapacitása 100 pF, rezonancia frekvenciája 4,5 MHz. Határozza meg az induktív reaktanciát rezonancián!",
  "opts": [
   "- 270 Ω",
   "- 354 Ω",
   "354 Ω",
   "270 Ω"
  ],
  "ans": "354 Ω"
 },
 {
  "id": "O25_II5",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 4,
  "calc": true,
  "nehezseg": "nehez",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/2"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Mekkora a feszültség a 15 μF-os kondenzátor és a 3 H induktivitású, 30 Ω veszteségi ellenállású tekercs soros kapcsolásán, ha az áram 0,8 A, a frekvencia pedig 50 Hz?",
  "opts": [
   "585 V",
   "400 V",
   "325 V",
   "230 V"
  ],
  "ans": "585 V"
 },
 {
  "id": "O25_II6",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 4,
  "calc": true,
  "nehezseg": "nehez",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/2",
    "6.3/6"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy 220 V, 50 Hz-ről üzemelő villamos motor felvett hatásos teljesítménye 440 W, teljesítménytényezője 0,8. Milyen értékűre javul a teljesítménytényező, ha a motorral egy 8 μF-os kondenzátort kapcsolunk párhuzamosan?",
  "opts": [
   "0,75",
   "0,85",
   "0,9",
   "1"
  ],
  "ans": "0,9"
 },
 {
  "id": "O25_II7",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy párhuzamos RLC kör rezonancia frekvencián helyettesíthető egy rövidzárral.",
  "opts": [
   "Igaz",
   "Hamis"
  ],
  "ans": "Hamis"
 },
 {
  "id": "O25_II8",
  "type": "single",
  "topic": "Váltakozóáramú hálózatok",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Váltakozóáramú hálózatok",
   "sorok": [
    "6.3/6"
   ],
   "erosseg": "általános előfeltétel"
  },
  "q": "Az előállított váltakozó feszültséget transzformátorok segítségével magas feszültségre transzformálják. Ennek oka, hogy a művelet során az áram lecsökken, így a szállítás során a vezeték vesztesége is csökken.",
  "opts": [
   "Igaz",
   "Hamis"
  ],
  "ans": "Igaz"
 },
 {
  "id": "O25_III1",
  "type": "multiple",
  "topic": "Elektronikai alapkapcsolások",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "EL04",
  "csalad": "alapkapcsolas",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/3",
    "6.3/5"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Jelölje be, hogy mely állítások igazak a közös kollektoros alapkapcsolásra!",
  "opts": [
   "A tranzisztort szaturációs tartományban használja",
   "Szokásos elnevezése az emitterkövető kapcsolás",
   "Nyílt hurkú erősítése ideális esetben végtelen",
   "Erősítése 0 dB alatti"
  ],
  "ans": [
   "Szokásos elnevezése az emitterkövető kapcsolás",
   "Erősítése 0 dB alatti"
  ]
 },
 {
  "id": "O25_III2",
  "type": "single",
  "topic": "Elektronikai alapkapcsolások",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "EL04",
  "csalad": "alapkapcsolas",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "A közös bázisú alapkapcsolás előnye a magas felső határfrekvencia, így nagy sávszélességű erősítő alakítható ki belőle.",
  "opts": [
   "Igaz",
   "Hamis"
  ],
  "ans": "Igaz"
 },
 {
  "id": "O25_III3",
  "type": "single",
  "topic": "Elektronikai alapkapcsolások",
  "points": 2,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EL12",
  "csalad": "oszcillator",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/1",
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/III3.jpg",
  "imgAlt": "Műveleti erősítős kapcsolás: a kimenetről soros C–R ág fut a + bemenetre, onnan párhuzamos R–C ág a földre; a − bemenetet 2R′–R′ osztó köti a kimenethez és a földhöz.",
  "q": "Milyen áramkör látható az alábbi ábrán?",
  "opts": [
   "Wien-hidas oszcillátor",
   "RC tápegység",
   "PLL hurokszűrő",
   "Szélessávú erősítő"
  ],
  "ans": "Wien-hidas oszcillátor"
 },
 {
  "id": "O25_III4",
  "type": "single",
  "topic": "Elektronikai alapkapcsolások",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "EL12",
  "csalad": "EL12",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Negatív visszacsatolás hatására az erősítés drasztikusan megnő, ezért komparátor alapkapcsolás kialakításakor alkalmazzuk.",
  "opts": [
   "Igaz",
   "Hamis"
  ],
  "ans": "Hamis"
 },
 {
  "id": "O25_III5",
  "type": "single",
  "topic": "Elektronikai alapkapcsolások",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (képletátírás a képi forrásból; szövegpontosítás: „felszültség” → „feszültség”, a × (replusz) jel magyarázata a kérdésben)",
  "altema": "EL13",
  "csalad": "alapkapcsolas",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/1",
    "6.3/3"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "img": "img/osztv2025/III5.png",
  "imgAlt": "Tranzisztoros erősítő: R₁–R₂ bázisosztó, Rc kollektorellenállás, Re emitterellenállás Ce kondenzátorral párhuzamosan, C₁ bemeneti és C₂ kimeneti csatolókondenzátor.",
  "q": "Adott az alábbi erősítő alapkapcsolás. Válassza ki az alábbi lehetőségek közül, a terheletlen feszültségerősítést meghatározó formulát! (A × jel a párhuzamos eredő, vagyis a replusz művelete.)",
  "opts": [
   "R₁ × R₂ × h₁₁",
   "−(β / r_be) · (R_C × r_ce × R_t)",
   "R_C × r_ce",
   "−(h₂₁ / h₁₁) · (R_C × (1 / h₂₂))"
  ],
  "ans": "−(h₂₁ / h₁₁) · (R_C × (1 / h₂₂))"
 },
 {
  "id": "O25_III6",
  "type": "single",
  "topic": "Elektronikai alapkapcsolások",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EL05",
  "csalad": "EL05",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/3",
    "6.3/5"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/III6.png",
  "imgAlt": "Térvezérlésű tranzisztoros erősítő: Rg a gate és a föld között, Rd a drain és a tápfeszültség között, Rs a source és a föld között Cs kondenzátorral párhuzamosan, C₁ és C₂ csatolókondenzátor.",
  "q": "Mekkora az alábbi erősítő alapkapcsolásban az RG ellenállás értéke? ID0 = 1mA, UGS0 = -2V, Ut = 20V, UDS0 = 8V",
  "opts": [
   "Nem meghatározható",
   "2 kΩ",
   "100 kΩ",
   "Végtelen nagy"
  ],
  "ans": "Nem meghatározható"
 },
 {
  "id": "O25_III7",
  "type": "multiple",
  "topic": "Elektronikai alapkapcsolások",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "EL09",
  "csalad": "egyeniranyitas",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/1",
    "6.3/3",
    "6.3/5"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/III7.png",
  "imgAlt": "Négy diódás híd (D₁–D₄): U₂ váltakozó feszültség a híd felső és alsó csúcsára kapcsolva; a jobb csúcs a pozitív kimenet, a bal csúcs a föld. A kimeneten Cp kondenzátor és Rt terhelés párhuzamosan, Iki terhelőáram, Uki kimeneti feszültség.",
  "q": "Válassza ki az igaz állításokat!",
  "opts": [
   "Az ábrán egy Graetz híd (is) megtalálható.",
   "Az ábrán egy 1F2U2Ü (egyfázisú, kétutas, kétütemű) egyenirányító látható.",
   "A pufferkondenzátor veszteségei miatt a terhelésen megjelenő jel maximuma kisebb, mint a bemeneti jel csúcsértéke.",
   "Ha U2 tisztán szinuszos nem nulla feszültség, akkor Rt-n nulla középértékű jel jelenik meg."
  ],
  "ans": [
   "Az ábrán egy Graetz híd (is) megtalálható.",
   "Az ábrán egy 1F2U2Ü (egyfázisú, kétutas, kétütemű) egyenirányító látható."
  ]
 },
 {
  "id": "O25_III8",
  "type": "single",
  "topic": "Elektronikai alapkapcsolások",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "EL10",
  "csalad": "kapcsolo_tap",
  "kkk": {
   "temakor": "8.3.2 Elektronikai alapkapcsolások",
   "sorok": [
    "6.3/6"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "A kapcsolóüzemű tápegységek kisebb helyet foglalnak és nagyobb hatásfokkal működnek, mint a lineáris tápegységek.",
  "opts": [
   "Igaz",
   "Hamis"
  ],
  "ans": "Igaz"
 },
 {
  "id": "O25_IV1",
  "type": "multiple",
  "topic": "Műveleti erősítők",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Válassza ki az alábbiak közül az ideális műveleti erősítő tulajdonságait!",
  "opts": [
   "Nyílt hurkú erősítése végtelen",
   "Bemeneti ellenállása zérus",
   "Kimeneti ellenállása zérus",
   "Kimeneti árama megegyezik az invertáló és nem invertáló bemenetek áramainak összegével"
  ],
  "ans": [
   "Nyílt hurkú erősítése végtelen",
   "Kimeneti ellenállása zérus"
  ]
 },
 {
  "id": "O25_IV2",
  "type": "single",
  "topic": "Műveleti erősítők",
  "points": 2,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/4",
    "6.3/5"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/IV2.png",
  "imgAlt": "Időfüggvény: szaggatott vonallal az elvárt, ugrásszerű élű négyszögjel; folytonos vonallal a valóságos kimenet, amelynek fel- és lefutó élei ferdék.",
  "q": "A műveleti erősítő mely paraméterét demonstrálja az alábbi ábra?",
  "opts": [
   "Kimeneti ofszet feszültség",
   "Bias áramok",
   "Slew rate",
   "Alsó határfrekvencia"
  ],
  "ans": "Slew rate"
 },
 {
  "id": "O25_IV3",
  "type": "single",
  "topic": "Műveleti erősítők",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "A negatív visszacsatolás hatására a műveleti erősítő erősítése mindig csökken.",
  "opts": [
   "Igaz",
   "Hamis"
  ],
  "ans": "Igaz"
 },
 {
  "id": "O25_IV4",
  "type": "single",
  "topic": "Műveleti erősítők",
  "points": 4,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/2",
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy műveleti erősítő nyílt hurkú erősítése 100 dB, felső határfrekvenciája 10 Hz. Visszacsatolás segítségével az erősítését 26 dB-re csökkentjük. Mekkora lesz a felső határfrekvenciája a visszacsatolt erősítőnek?",
  "opts": [
   "2,6 Hz",
   "0,002 Hz",
   "50000 Hz",
   "38,46 Hz"
  ],
  "ans": "50000 Hz"
 },
 {
  "id": "O25_IV5",
  "type": "single",
  "topic": "Műveleti erősítők",
  "points": 6,
  "calc": true,
  "nehezseg": "nehez",
  "source": "OSZTV-2025 (adatpótlás: az eredeti feladatlapról hiányzik R3 értéke; a hivatalos megoldásból (b = 5) visszaszámolva R3 = 25 kΩ, mert (1 + R2/R1) · R3/(Rg + R3) = 6 · 25/30 = 5)",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/1",
    "6.3/2",
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/IV5.png",
  "imgAlt": "Kapcsolási rajz: ug generátor Rg belső ellenállással; a ube pontról C₁ csatolókondenzátor a + bemenetre, onnan R₃ a földre; a − bemenet R₁-en át a földre, R₂-n át a kimenetre kapcsolódik; a kimeneten C₂ és Rt terhelés, uki.",
  "q": "Határozza meg az uki/ug hányados értékét sávközépi frekvencián! Adatok: R1=30 kΩ; R2=150 kΩ; R3=25 kΩ; Rg = 5 kΩ",
  "opts": [
   "6",
   "5",
   "- 5",
   "- 6"
  ],
  "ans": "5"
 },
 {
  "id": "O25_IV6",
  "type": "single",
  "topic": "Műveleti erősítők",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/1",
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/IV6.png",
  "imgAlt": "Műveleti erősítős kapcsolás: ube R₁-en át a + bemenetre; R₂ a kimenetről ugyanerre a + bemenetre; a − bemenet a földön; ud a + bemenet és a föld közti feszültség.",
  "q": "Milyen áramkör látható az ábrán?",
  "opts": [
   "Hiszterézises komparátor",
   "Invertáló erősítő",
   "Nem invertáló erősítő",
   "Feszültségkövető erősítő"
  ],
  "ans": "Hiszterézises komparátor"
 },
 {
  "id": "O25_IV7",
  "type": "single",
  "topic": "Műveleti erősítők",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/1",
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/IV7.jpg",
  "imgAlt": "Műveleti erősítős kapcsolás: U₁, U₂, U₃ … bemenetek R₁, R₂, R₃ … ellenálláson át egy közös pontra, a − bemenetre futnak; R a kimenetről a − bemenetre; a + bemenet a földön.",
  "q": "Milyen áramkör látható az ábrán?",
  "opts": [
   "Összegző áramkör",
   "Kivonó áramkör",
   "Analóg/Digitális átalakító",
   "Digitális/Analóg átalakító"
  ],
  "ans": "Összegző áramkör"
 },
 {
  "id": "O25_IV8",
  "type": "multiple",
  "topic": "Műveleti erősítők",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Műveleti erősítők",
   "sorok": [
    "6.3/1",
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/IV8.png",
  "imgAlt": "Műveleti erősítős kapcsolás: ube közvetlenül a + bemenetre; a kimenet közvetlenül a − bemenetre van visszakötve.",
  "q": "Adja meg az alábbi kapcsolás feszültségerősítését (több választ is bejelölhet)!",
  "opts": [
   "1",
   "0 dB",
   "0",
   "Nem meghatározható"
  ],
  "ans": [
   "1",
   "0 dB"
  ]
 },
 {
  "id": "O25_V1",
  "type": "single",
  "topic": "Digitális technika alapjai",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025 (képletátírás a képi forrásból)",
  "altema": "DI08",
  "csalad": "boole",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "általános előfeltétel"
  },
  "q": "Válassza ki a hibás Boole-algebrai azonosságot!",
  "opts": [
   "A · B = B · A",
   "A · (B + C) = A · B + A · C",
   "A · (A + B) = A",
   "A + (B · C) = (B + C) · (A + C)"
  ],
  "ans": "A + (B · C) = (B + C) · (A + C)"
 },
 {
  "id": "O25_V2",
  "type": "multiple",
  "topic": "Digitális technika alapjai",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025 (képletátírás a képi forrásból; negálás felülvonással)",
  "altema": "DI08",
  "csalad": "DI08",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "általános előfeltétel"
  },
  "q": "Válassza ki a helyes De Morgan azonosságokat!",
  "opts": [
   "[[felul:A · B]] = [[felul:A]] + [[felul:B]]",
   "[[felul:A · B]] = [[felul:A]] · [[felul:B]]",
   "[[felul:A + B]] = [[felul:A]] · [[felul:B]]",
   "[[felul:A + B]] = [[felul:A]] + [[felul:B]]"
  ],
  "ans": [
   "[[felul:A · B]] = [[felul:A]] + [[felul:B]]",
   "[[felul:A + B]] = [[felul:A]] · [[felul:B]]"
  ]
 },
 {
  "id": "O25_V3",
  "type": "single",
  "topic": "Digitális technika alapjai",
  "points": 2,
  "calc": true,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025 (képletátírás: a számrendszer alapja alsó indexben (192₁₀))",
  "altema": "DI01",
  "csalad": "DI01",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "általános előfeltétel"
  },
  "q": "Válassza ki a 192₁₀ tízes számrendszerbeli szám bináris (kettes számrendszerbeli) megfelelőjét!",
  "opts": [
   "0011000000",
   "1100000001",
   "0000110000",
   "0001010001"
  ],
  "ans": "0011000000"
 },
 {
  "id": "O25_V4",
  "type": "single",
  "topic": "Digitális technika alapjai",
  "points": 2,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (szövegpontosítás (lektor): az egyes komplemens is alkalmas kivonásra, de körbeforgó (vég)átvitellel – a feltétel kimondva)",
  "altema": "DI04",
  "csalad": "szamabrazolas",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Melyik negatív számábrázolási technika eredményez matematikailag is helyes (például külön végátvitel-kezelés nélkül kivonásra alkalmas) negatív számot?",
  "opts": [
   "Inverziós",
   "Egyes komplemens",
   "Kettes komplemens",
   "Előjelbites"
  ],
  "ans": "Kettes komplemens"
 },
 {
  "id": "O25_V5",
  "type": "single",
  "topic": "Digitális technika alapjai",
  "points": 2,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (szövegpontosítás (lektor): a Johnson-kód szomszédos kódszavai is egységnyi távolságúak, de n biten csak 2n kódszót használ – a feltétel kimondva)",
  "altema": "DI07",
  "csalad": "DI07",
  "kizar": [
   "O26_V8"
  ],
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Az alábbi kódok közül melyikre igaz, hogy a szomszédos kódszavak Hamming-távolsága egységnyi, és n biten mind a 2ⁿ kódszót kihasználja?",
  "opts": [
   "ASCII",
   "Gray",
   "Johnson",
   "Aiken"
  ],
  "ans": "Gray"
 },
 {
  "id": "O25_V6",
  "type": "single",
  "topic": "Digitális technika alapjai",
  "points": 2,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "DI09",
  "csalad": "boole",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "A konjunktív és diszjunktív algebrai alakok egymásba átvihetők és önmagukban teljesen alkalmasak a logikai függvények ábrázolására.",
  "opts": [
   "Igaz",
   "Hamis"
  ],
  "ans": "Igaz"
 },
 {
  "id": "O25_V7",
  "type": "single",
  "topic": "Digitális technika alapjai",
  "points": 6,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (képletátírás a képi forrásból; negálás felülvonással (a c) és d) opcióban egymásba ágyazva))",
  "altema": "DI14",
  "csalad": "DI14",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/1",
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "img": "img/osztv2025/V7.png",
  "imgAlt": "Logikai kapcsolás négy NAND-kapuval: 1. kapu: A és C; 2. kapu: /B és A; a 3. kapu bemenetei az 1. és 2. kapu kimenetei; a 4. kapu bemenetei a 3. kapu kimenete és /C; a 4. kapu kimenete f.",
  "q": "Válassza ki, hogy az alábbi kombinációs hálózatot mely algebrai alakok írják le! (A logikai változó előtti „/” szimbólum a negált változót jelenti.)",
  "opts": [
   "A · C + [[felul:B]] · A + C",
   "A · C + [[felul:B]] · A + [[felul:C]]",
   "[[felul:A · C + [[felul:B]] · A]] + C",
   "[[felul:A · C + [[felul:B]] · A]] + [[felul:C]]"
  ],
  "ans": "[[felul:A · C + [[felul:B]] · A]] + C"
 },
 {
  "id": "O25_V8",
  "type": "single",
  "topic": "Digitális technika alapjai",
  "points": 6,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (képletátírás a képi forrásból; negálás felülvonással; szövegpontosítás (lektor): „helyes” → „minimális” – az eredeti szövegre az a), c) és d) is egyenértékű, helyes alak)",
  "altema": "DI09",
  "csalad": "minimalizalas",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Válassza ki a minimális diszjunktív logikai alakot! f(x, y, z) = [[felul:x]] · [[felul:y]] · [[felul:z]] + [[felul:x]] · y · [[felul:z]] + x · [[felul:y]] · [[felul:z]] + x · y · [[felul:z]] + x · y · z",
  "opts": [
   "f(x, y, z) = x · y + [[felul:z]]",
   "f(x, y, z) = [[felul:y]] · z + x",
   "f(x, y, z) = x · y + [[felul:x]] · [[felul:z]] + x · [[felul:z]]",
   "f(x, y, z) = x · y + [[felul:y]] · [[felul:z]] + y · [[felul:z]]"
  ],
  "ans": "f(x, y, z) = x · y + [[felul:z]]"
 },
 {
  "id": "O25_V9",
  "type": "multiple",
  "topic": "Digitális technika alapjai",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "DI14",
  "csalad": "hazard",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3",
    "6.3/5"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Az alábbiak közül melyik hazárdok nem fordulhatnak elő egy kétszintű hálózatban?",
  "opts": [
   "Funkcionális hazárd",
   "Statikus hazárd",
   "Dinamikus hazárd",
   "Kritikus versenyhelyzet"
  ],
  "ans": [
   "Dinamikus hazárd",
   "Kritikus versenyhelyzet"
  ]
 },
 {
  "id": "O25_V10",
  "type": "multiple",
  "topic": "Digitális technika alapjai",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (szövegpontosítás: névírás (Paull–Unger, Veitch–Karnaugh))",
  "altema": "DI09",
  "csalad": "minimalizalas",
  "kkk": {
   "temakor": "8.3.2 Digitális technika alapjai",
   "sorok": [
    "6.3/3"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Válassza ki az alábbiak közül a kombinációs hálózatok tervezésénél használt minimalizációs eljárásokat!",
  "opts": [
   "Paull–Unger eljárás",
   "Veitch–Karnaugh módszer",
   "Quine–McCluskey algoritmus",
   "Lépcsős tábla módszer"
  ],
  "ans": [
   "Veitch–Karnaugh módszer",
   "Quine–McCluskey algoritmus"
  ]
 },
 {
  "id": "O25_VI1",
  "type": "multiple",
  "topic": "Távközlési alapismeretek",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/17"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Válassza ki a helyes állításokat!",
  "opts": [
   "Periodikus jelek spektruma is periodikus",
   "Periodikus jelek spektruma diszkrét",
   "Aperiodikus jelek spektruma periodikus",
   "Aperiodikus jelek spektruma folytonos"
  ],
  "ans": [
   "Periodikus jelek spektruma diszkrét",
   "Aperiodikus jelek spektruma folytonos"
  ]
 },
 {
  "id": "O25_VI2",
  "type": "single",
  "topic": "Távközlési alapismeretek",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/4",
    "6.3/17"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy négyszögjel maximális értéke 5V, minimális értéke -5V, kitöltési tényezője 75%. Adja meg a jel effektív értékét!",
  "opts": [
   "7,5V",
   "5V",
   "4,33V",
   "-5V"
  ],
  "ans": "5V"
 },
 {
  "id": "O25_VI3",
  "type": "multiple",
  "topic": "Távközlési alapismeretek",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/9",
    "6.3/17"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Jelölje meg a másodlagos vezetékparamétereket!",
  "opts": [
   "Hullámimpedancia",
   "Hurokellenállás",
   "Induktivitás",
   "Terjedési állandó"
  ],
  "ans": [
   "Hullámimpedancia",
   "Terjedési állandó"
  ]
 },
 {
  "id": "O25_VI4",
  "type": "single",
  "topic": "Távközlési alapismeretek",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/9",
    "6.3/17"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Válassza ki, hogy mi a feltétele a reflexiómentes átvitelnek!",
  "opts": [
   "A vezetéket a hullámimpedanciának megfelelő terheléssel kell lezárni",
   "A vezetéket szakadással kell lezárni",
   "A vezetéket rövidzárral kell lezárni",
   "A vezetéket 50Ω-os ellenállással kell lezárni"
  ],
  "ans": "A vezetéket a hullámimpedanciának megfelelő terheléssel kell lezárni"
 },
 {
  "id": "O25_VI5",
  "type": "single",
  "topic": "Távközlési alapismeretek",
  "points": 2,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/17"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Statisztikai elemzések alapján az angol nyelvben az „E” betű fordul elő a leggyakrabban, p=0,1073 valószínűséggel. Hány bit az információtartalma egy „E” betűnek?",
  "opts": [
   "3,22",
   "2",
   "8",
   "1"
  ],
  "ans": "3,22"
 },
 {
  "id": "O25_VI6",
  "type": "single",
  "topic": "Távközlési alapismeretek",
  "points": 4,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/17"
   ],
   "erosseg": "közvetlen szakmai művelet"
  },
  "q": "Egy 10 dBm teljesítményű forrás által előállított jelet egy 40-szeres teljesítményerősítésű erősítővel felerősítünk, majd az átvitel során használt vezeték 6 dB-es csillapítása után mérjük a teljesítményét. Mekkora teljesítményt mérünk dBm-ben kifejezve?",
  "opts": [
   "44 dBm",
   "56 dBm",
   "20 dBm",
   "26 dBm"
  ],
  "ans": "20 dBm"
 },
 {
  "id": "O25_VI7",
  "type": "multiple",
  "topic": "Távközlési alapismeretek",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025 (szövegpontosítás (lektor): a JPEG-nek veszteségmentes változata is van, ezért „JPEG (DCT-alapú)”; többes szám, mert két jó válasz van)",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/28"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Válassza ki az alábbi tömörítő eljárások közül a veszteségmentes tömörítéseket!",
  "opts": [
   "JPEG (DCT-alapú)",
   "RAR",
   "ZIP",
   "MP3"
  ],
  "ans": [
   "RAR",
   "ZIP"
  ]
 },
 {
  "id": "O25_VI8",
  "type": "single",
  "topic": "Távközlési alapismeretek",
  "points": 6,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/9",
    "6.3/17"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Egy ideális távvezeték kilométerenkénti induktivitása 2,2 mH/km, kapacitása 6 nF/km. Mekkora a vezeték hullámimpedanciája?",
  "opts": [
   "50Ω",
   "600Ω",
   "75Ω",
   "100Ω"
  ],
  "ans": "600Ω"
 },
 {
  "id": "O25_VI9",
  "type": "single",
  "topic": "Távközlési alapismeretek",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025 (szövegpontosítás (lektor): a viszonyítási alap a 0 dBu-hoz tartozik, nem az „1 dBu”-hoz)",
  "kkk": {
   "temakor": "8.3.2 Távközlési alapismeretek",
   "sorok": [
    "6.3/17"
   ],
   "erosseg": "közvetlen szakmai művelet"
  },
  "q": "Mekkora a dBu feszültségszint viszonyítási alapja (a 0 dBu-nak megfelelő feszültség)?",
  "opts": [
   "1 mV",
   "1 V",
   "775 mV",
   "50 mV"
  ],
  "ans": "775 mV"
 },
 {
  "id": "O25_VII1",
  "type": "multiple",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025 (szövegpontosítás (lektor): az eredeti „ahol a legkisebb jitter elfogadható” kétértelmű; a) „Videó stream” → „Pufferelt, lekérhető videó”, d) „Online játék” → „Valós idejű, interaktív online játék”, mert az eredeti opció túl tág)",
  "altema": "TR06",
  "csalad": "qos",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/15",
    "6.3/17"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Válassza ki az alábbiak közül azt a két alkalmazást, amely a legkevésbé tűri a jittert!",
  "opts": [
   "Pufferelt, lekérhető videó",
   "VoIP",
   "Böngészés",
   "Valós idejű, interaktív online játék"
  ],
  "ans": [
   "VoIP",
   "Valós idejű, interaktív online játék"
  ]
 },
 {
  "id": "O25_VII2",
  "type": "single",
  "topic": "Távközlési rendszerek",
  "points": 2,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "TR07",
  "csalad": "hibajavitas",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/17"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Válassza ki az alábbiak közül azt az eljárást, ami képes hiba javítására!",
  "opts": [
   "Paritás bit alkalmazása",
   "Gray-kód alkalmazása",
   "Reed-Solomon-kód alkalmazása",
   "Johnson-kód alkalmazása"
  ],
  "ans": "Reed-Solomon-kód alkalmazása"
 },
 {
  "id": "O25_VII3",
  "type": "multiple",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "TR09",
  "csalad": "forgalomiranyitas",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/14"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Válassza ki az alábbi dinamikus forgalomirányító protokollok közül a kapcsolatállapot- alapú (link state) algoritmuson alapuló protokollokat!",
  "opts": [
   "IS-IS",
   "RIP",
   "OSPF",
   "IGRP"
  ],
  "ans": [
   "IS-IS",
   "OSPF"
  ]
 },
 {
  "id": "O25_VII4",
  "type": "multiple",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (szövegpontosítás: c) „fe80:20:2/10” → „fe80::20:2/10” – a forrásban hiányzik egy kettőspont, így nem érvényes IPv6-cím)",
  "altema": "TR04",
  "csalad": "ip_cim",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/14",
    "6.3/15"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Az alábbi IP címek közül melyek használhatók link-local címként?",
  "opts": [
   "10.0.5.10/8",
   "169.254.5.10/16",
   "fe80::20:2/10",
   "::1/128"
  ],
  "ans": [
   "169.254.5.10/16",
   "fe80::20:2/10"
  ]
 },
 {
  "id": "O25_VII5",
  "type": "single",
  "topic": "Távközlési rendszerek",
  "points": 2,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "TR05",
  "csalad": "wdm",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/10",
    "6.3/28"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Minek a rövidítése a CWDM?",
  "opts": [
   "Complex WAN Division Method",
   "Clear Wireless Distance Meter",
   "Coarse Wavelength Division Multiplexing",
   "Casual Wide Distance Measurement"
  ],
  "ans": "Coarse Wavelength Division Multiplexing"
 },
 {
  "id": "O25_VII6",
  "type": "single",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "calc": true,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "TR06",
  "csalad": "csatorna_kapacitas",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/17"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Egy átviteli csatorna sávszélessége 3 kHz. A csatornán a jel-zaj viszony 30 dB. Megközelítőleg mekkora a csatorna kapacitása?",
  "opts": [
   "60 kbit/s",
   "3 Mbit/s",
   "30 kbit/s",
   "60 bit/s"
  ],
  "ans": "30 kbit/s"
 },
 {
  "id": "O25_VII7",
  "type": "multiple",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025 (szövegpontosítás (lektor): az E1 (30 beszédcsatornás) keretben van külön szinkronizációs és jelzési időrés, a T1-ben nincs)",
  "altema": "TR08",
  "csalad": "pcm_keret",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/8"
   ],
   "erosseg": "témakeret; a konkrét részlet kötelezősége gyenge"
  },
  "q": "Válassza ki az alábbiak közül a 30 beszédcsatornás (E1) PCM-keret speciális időréseit!",
  "opts": [
   "Beszédcsatorna időrése",
   "Jelzési időrés",
   "Videó csatorna időrése",
   "Szinkronizációs időrés"
  ],
  "ans": [
   "Jelzési időrés",
   "Szinkronizációs időrés"
  ]
 },
 {
  "id": "O25_VII8",
  "type": "multiple",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "TR04",
  "csalad": "ppp",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/14"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Válassza ki a PPP azonosítási protokolljait!",
  "opts": [
   "PAP",
   "WPA2",
   "AES",
   "CHAP"
  ],
  "ans": [
   "PAP",
   "CHAP"
  ]
 },
 {
  "id": "O25_VII9",
  "type": "multiple",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "nehezseg": "konnyu",
  "source": "OSZTV-2025",
  "altema": "TR09",
  "csalad": "topologia",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/13"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Mi jellemző a szövevényes hálózatra?",
  "opts": [
   "Könnyen vezérelhető",
   "Tartalékolási megoldást kínál",
   "Alacsony a kiépítési költsége",
   "Redundáns"
  ],
  "ans": [
   "Tartalékolási megoldást kínál",
   "Redundáns"
  ]
 },
 {
  "id": "O25_VII10",
  "type": "multiple",
  "topic": "Távközlési rendszerek",
  "points": 4,
  "nehezseg": "kozepes",
  "source": "OSZTV-2025",
  "altema": "TR05",
  "csalad": "optikai_szal",
  "kkk": {
   "temakor": "8.3.2 Távközlési rendszerek",
   "sorok": [
    "6.3/9",
    "6.3/10"
   ],
   "erosseg": "konkrét kimenet alkalmazása"
  },
  "q": "Mitől függ a numerikus apertúra egy optikai szál esetén?",
  "opts": [
   "A köpeny törésmutatójától",
   "A módusok számától",
   "A jel frekvenciájától",
   "A mag törésmutatójától"
  ],
  "ans": [
   "A köpeny törésmutatójától",
   "A mag törésmutatójától"
  ]
 }
]
);
