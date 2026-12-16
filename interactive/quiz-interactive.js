'use strict';

// ════════════════════════════════════════════════════════════════════════════
// KÉRDÉSBANK
// ════════════════════════════════════════════════════════════════════════════

const QB = {};

// ── 1. ELEKTRONIKAI ALAPFOGALMAK ─────────────────────────────────────────────
QB.t1 = [
  { id:'E1', q:'Mi a feszültség mértékegysége?',
    opts:['Amper (A)','Volt (V)','Watt (W)','Ohm (Ω)'], ans:'Volt (V)' },
  { id:'E2', q:'Mi az áramerősség mértékegysége?',
    opts:['Volt (V)','Amper (A)','Watt (W)','Ohm (Ω)'], ans:'Amper (A)' },
  { id:'E3', q:'Mi az ellenállás mértékegysége?',
    opts:['Volt (V)','Amper (A)','Watt (W)','Ohm (Ω)'], ans:'Ohm (Ω)' },
  { id:'E4', q:'Mit fejez ki Ohm törvénye?',
    opts:['A teljesítmény és az idő kapcsolatát (W = P · t)','A feszültség és az áram kapcsolatát (U = R · I)','A kondenzátor töltési időállandóját (τ = R · C)','Az áramerősség és az idő kapcsolatát (Q = I · t)'],
    ans:'A feszültség és az áram kapcsolatát (U = R · I)' },
  { id:'E5', q:'Melyik alkatrész korlátozza az áramerősséget az áramkörben?',
    opts:['Kondenzátor','Dióda','Ellenállás','Tekercs'], ans:'Ellenállás' },
  { id:'E6', q:'Melyik anyag vezeti az elektromos áramot?',
    opts:['Műanyag','Fa','Réz','Üveg'], ans:'Réz' },
  { id:'E7', q:'Mi látható a képen?',
    opts:['Kondenzátor','Tranzisztor','Ellenállás','Tekercs'], ans:'Ellenállás', image:'images/ellenallas.jpg', imgAlt:'Áramköri lapon két kis henger színes gyűrűkkel, mindkettőnek két hajlított kivezetése van' },
  { id:'E8', q:'Mit jelent a LED rövidítés?',
    opts:['Logical Electronic Device (logikai elektronikai eszköz)','Low Energy Display (alacsony fogyasztású kijelző)','Light-Emitting Diode (fénykibocsátó dióda)','Linear Electrical Driver (lineáris meghajtó)'],
    ans:'Light-Emitting Diode (fénykibocsátó dióda)' },
  { id:'E9', q:'Mi látható a képen?',
    opts:['Voltmérő','Amperemérő','Multiméter','Oszcilloszkóp'], ans:'Multiméter', image:'images/multimeter.jpg', imgAlt:'Sárga kézi műszer kijelzővel és forgókapcsolóval; a kapcsoló körül V, mV, Ω, mA, µA és A jelölésű állások, alul A, mA/µA, COM és V/Ω feliratú aljzatok; piros és fekete mérőzsinór' },
  { id:'E10', q:'Mi látható a képen?',
    opts:['Ellenállás','Tranzisztor','LED','Egyenirányító dióda'], ans:'LED', image:'images/led.jpg', imgAlt:'Színes, áttetsző, kerek fejű kis alkatrészek, mindegyiknek két hosszú kivezetése van' },
];

// ── 2a. OPERÁCIÓS RENDSZEREK – TELEPÍTÉS ────────────────────────────────────
QB.os_t = [
  { id:'T-PC1', q:'Melyik fájlrendszert használja alapértelmezetten a Windows?',
    opts:['FAT32','ext4','NTFS','HFS+'], ans:'NTFS' },
  { id:'T-PC2', q:'Mit jelent a „clean install” (tiszta telepítés)?',
    opts:['Az OS frissítése meglévő adatok megtartásával','A víruskereső teljes újratelepítése','Új OS-telepítés a régi rendszer nélkül','A gyári beállítások visszaállítása'],
    ans:'Új OS-telepítés a régi rendszer nélkül' },
  { id:'T-PC3', q:'Mire való a BIOS/UEFI?',
    opts:['A fájlok tárolására és rendszerezésére a merevlemezen','Az internetkapcsolat kezelésére a rendszer indulása után','Indításkor ellenőrzi a hardvert és betölti az OS-t','A vírusok elleni védelemre a böngészőben'],
    ans:'Indításkor ellenőrzi a hardvert és betölti az OS-t' },
  { id:'T-PC4', q:'Mit jelent a „dual boot” beállítás?',
    opts:['Két monitor egyidejű használata egy gépen','Két OS fut egyszerre, párhuzamosan egy ablakban','Két OS van a gépen, indításkor választunk','A számítógép kétszer olyan gyorsan indul el'],
    ans:'Két OS van a gépen, indításkor választunk' },
  { id:'T-PC5', q:'Mire való a bootolható USB meghajtó?',
    opts:['Adatok tárolására és gépek közötti átvitelére','A rajta lévő fájlok titkosítására jelszóval','Operációs rendszer indítására (pl.: telepítő)','Vírusok eltávolítására a futó rendszerből'],
    ans:'Operációs rendszer indítására (pl.: telepítő)' },
  { id:'T-M1', q:'Mi szükséges egy új Android telefon első beállításához?',
    opts:['Apple ID','Microsoft fiók','Google fiók','Rendszergazdai jelszó'], ans:'Google fiók' },
  { id:'T-M2', q:'Hogyan lehet visszaállítani egy Android-telefont, ha elfelejtettük a képernyőzár PIN-kódját?',
    opts:['A PUK-kóddal, amely a SIM-kártya tartóján van','Az akkumulátor kivételével és visszatételével','Gyári visszaállítással, de minden adat törlődik','Az operációs rendszer frissítésével'],
    ans:'Gyári visszaállítással, de minden adat törlődik' },
  { id:'T-M3', q:'Hogyan lehet iOS-t visszaállítani számítógépen keresztül?',
    opts:['Google Play áruházon keresztül','Windows Update-tel, a frissítések között','iTunes vagy Finder segítségével','Android Studio fejlesztőkörnyezettel'],
    ans:'iTunes vagy Finder segítségével' },
  { id:'T-M4', q:'Mit jelent az okostelefon „flash”-elése?',
    opts:['A képernyő fényerejének beállítása','Az OS teljes cseréje vagy újratelepítése','A telefon hátterének megváltoztatása','Az akkumulátor kalibrálása'],
    ans:'Az OS teljes cseréje vagy újratelepítése' },
  { id:'T-M5', q:'Mit jelent a „gyári visszaállítás” (factory reset) mobileszközökön?',
    opts:['A névjegyek és az üzenetek törlése, az alkalmazások maradnak','Az operációs rendszer frissítése a legújabbra','Gyári állapotba áll vissza, az adatok törlődnek','Az akkumulátor újrakalibrálása a pontosabb töltöttségkijelzésért'],
    ans:'Gyári állapotba áll vissza, az adatok törlődnek' },
  { id:'T-Á1', q:'Mit érdemes elvégezni az operációs rendszer újratelepítése előtt?',
    opts:['Töröljük a víruskeresőt, hogy ne zavarja a telepítést','Formázzuk meg az összes meghajtót, a külsőket is','Készítsünk biztonsági mentést az adatokról','Frissítsük az összes telepített alkalmazást'],
    ans:'Készítsünk biztonsági mentést az adatokról' },
  { id:'T-Á2', q:'Mit kell ellenőrizni, mielőtt operációs rendszert telepítünk egy gépre?',
    opts:['A monitor típusát, hogy kezeli-e a telepítő felbontását','A billentyűzet nyelvét és kiosztását','A hardver eléri-e a minimális rendszerkövetelményt','A hálózati kábel hosszát és kategóriáját'],
    ans:'A hardver eléri-e a minimális rendszerkövetelményt' },
  { id:'T-Á3', q:'Mi a különbség az operációs rendszer „upgrade” és „clean install” telepítése között?',
    opts:['A clean install után a régi programok automatikusan visszaállnak','A clean install gyorsabb, mert kevesebb fájlt másol','Az upgrade megtarthatja az adatokat, a clean install nem','Az upgrade ingyenes, a clean install licencet igényel'],
    ans:'Az upgrade megtarthatja az adatokat, a clean install nem' },
  { id:'T-Á4', q:'Mi az illesztőprogram (driver) szerepe telepítéskor?',
    opts:['Az internetkapcsolat beállítása és biztosítása','A merevlemezen tárolt fájlok titkosítása','Kapcsolatot teremt a hardvereszköz és az OS között','A telepített programok automatikus frissítése'],
    ans:'Kapcsolatot teremt a hardvereszköz és az OS között' },
  { id:'T-Á5', q:'Mi a különbség a telepített és a hordozható (portable) program között?',
    opts:['A hordozható program a felhőben fut, nem a gépen','A hordozható program gyorsabb, mert kisebb','A hordozható telepítés nélkül, azonnal futtatható','A telepített programot nem lehet később törölni'],
    ans:'A hordozható telepítés nélkül, azonnal futtatható' },
];

// ── 2b. OPERÁCIÓS RENDSZEREK – FRISSÍTÉS ────────────────────────────────────
QB.os_f = [
  { id:'F-PC1', q:'Hogyan frissíthető a Windows operációs rendszer?',
    opts:['A Feladatkezelő Indítás lapján','A Windows Update funkcióval','A Vezérlőpult Programok és szolgáltatások ablakában','A BIOS/UEFI beállítóprogramjában'],
    ans:'A Windows Update funkcióval' },
  { id:'F-PC2', q:'Hogyan frissíthetők az illesztőprogramok (driverek) Windows-ban?',
    opts:['A Lemezkarbantartó segédprogrammal','A Windows tűzfal beállításaiban','Eszközkezelőn keresztül vagy a gyártó weboldaláról','Automatikusan frissülnek, külön nem kell foglalkozni velük'],
    ans:'Eszközkezelőn keresztül vagy a gyártó weboldaláról' },
  { id:'F-PC3', q:'Mit jelent a „szervizcsomag” (Service Pack) Windows esetén?',
    opts:['Egy új, önálló Windows-verzió, más licenccel','Egy külön megvásárolható biztonsági szoftver','Frissítések és hibajavítások gyűjteménye','Egy telepítő lemez a gyári visszaállításhoz'],
    ans:'Frissítések és hibajavítások gyűjteménye' },
  { id:'F-PC4', q:'Miért nem szabad kikapcsolni a számítógépet operációs rendszer frissítése közben?',
    opts:['Elveszhet a licenckulcs, újra kell vásárolni','A számítógép gyorsabb lesz','A rendszer instabillá válhat','Az összes fájl törlődik'],
    ans:'A rendszer instabillá válhat' },
  { id:'F-PC5', q:'Hogyan frissíthetők egyszerre a telepített programok egy Debian-alapú Linuxon?',
    opts:['Egyenként, minden program saját frissítőjével','A Windows Update-en keresztül','Csomagkezelővel (pl.: apt)','A rendszer teljes újratelepítésével'],
    ans:'Csomagkezelővel (pl.: apt)' },
  { id:'F-M1', q:'Hogyan ellenőrizhető, hogy elérhető-e frissítés iPhone-ra?',
    opts:['A Google Play áruház Frissítések menüjében','A Fájlok alkalmazás Letöltések mappájában','Beállítások → Általános → Szoftverfrissítés','Sehol, a telefon magától jelzi, kézzel nem lehet'],
    ans:'Beállítások → Általános → Szoftverfrissítés' },
  { id:'F-M2', q:'Hol lehet beállítani az Android frissítését?',
    opts:['A Play Áruház Saját alkalmazások menüjében','A böngészőben, a gyártó weboldalán','A Beállítások rendszerfrissítés menüpontjában','A Névjegyek alkalmazás beállításaiban'],
    ans:'A Beállítások rendszerfrissítés menüpontjában' },
  { id:'F-M3', q:'Hogyan frissíthető egy alkalmazás iPhone-on?',
    opts:['A Fotók alkalmazás Albumok lapján','A Beállítások → Akkumulátor menüben','Az App Store-ban, a fiókoldalon','Sehogy, magától frissül, kézzel nem lehet'],
    ans:'Az App Store-ban, a fiókoldalon' },
  { id:'F-M4', q:'Mi az automatikus alkalmazásfrissítés előnye mobilon?',
    opts:['Kevesebb tárhelyet használ, mert törli a régi adatokat','Gyorsabb lesz tőle a telefon processzora','Automatikusan megkapja a biztonsági javításokat is','Kevesebb mobiladatot fogyaszt a telefon'],
    ans:'Automatikusan megkapja a biztonsági javításokat is' },
  { id:'F-M5', q:'Mit jelent, ha egy mobilalkalmazás „frissítést igényel”?',
    opts:['A telefont újra kell indítani a használathoz','Az alkalmazást törölni és újra kell telepíteni','A használatához az új verziót kell telepíteni','A telefon memóriája megtelt, helyet kell csinálni'],
    ans:'A használatához az új verziót kell telepíteni' },
  { id:'F-Á1', q:'Mi az operációs rendszer frissítésének legfontosabb célja?',
    opts:['A régi, nem használt programok eltávolítása','Az összes telepített program automatikus frissítése','A merevlemez töredezettségének megszüntetése','Biztonsági hibák javítása és új funkciók'],
    ans:'Biztonsági hibák javítása és új funkciók' },
  { id:'F-Á2', q:'Mi történik, ha hosszú ideig nem frissítjük az operációs rendszert?',
    opts:['Gyorsabb lesz a gép, mert nem fut a háttérben frissítés','A telepített programok egy idő után törlődnek','Javítatlan biztonsági rések, nő a fertőzés esélye','A fájlrendszer magától régebbire vált vissza'],
    ans:'Javítatlan biztonsági rések, nő a fertőzés esélye' },
  { id:'F-Á3', q:'Mit jelent a Windows automatikus frissítésének bekapcsolt állapota?',
    opts:['A gép bármikor, figyelmeztetés nélkül újraindul','A régi fájlok automatikusan törlődnek a lemezről','A frissítések maguktól települnek','A víruskereső frissül, a rendszer változatlan marad'],
    ans:'A frissítések maguktól települnek' },
  { id:'F-Á4', q:'Miért kér újraindítást a számítógép/telefon frissítés után?',
    opts:['Mert hiba történt a frissítés közben','Mert a frissítés fájlokat törölt a gépről','Mert egyes változások csak újraindítás után élnek','Mert az összes telepített programot frissíteni kell'],
    ans:'Mert egyes változások csak újraindítás után élnek' },
  { id:'F-Á5', q:'Mi a „hibajavító frissítés” (patch) célja?',
    opts:['Új funkciók hozzáadása a programhoz','A felhasználói felület megjelenésének megváltoztatása','Ismert hibák és biztonsági rések javítása','A rendszer teljes újratelepítése'],
    ans:'Ismert hibák és biztonsági rések javítása' },
];

// ── 2c. OPERÁCIÓS RENDSZEREK – BEÁLLÍTÁSOK ──────────────────────────────────
QB.os_b = [
  { id:'B-PC1', q:'Mire való a Feladatkezelő (Task Manager) Windowsban?',
    opts:['Fájlok törlésére és a Lomtár ürítésére','Futó programok és erőforrások figyelésére','Az internetkapcsolat és a WiFi beállítására','Nyomtatók telepítésére és a nyomtatási sor kezelésére'],
    ans:'Futó programok és erőforrások figyelésére' },
  { id:'B-PC2', q:'Melyik beépített Windows program segítségével böngészhetjük a számítógép mappáit és fájljait?',
    opts:['Feladatkezelő','Windows Intéző','Vezérlőpult','Lemezkezelő'], ans:'Windows Intéző' },
  { id:'B-PC3', q:'Mire való az Eszközkezelő (Device Manager) Windowsban?',
    opts:['Fájlok és mappák keresésére a lemezen','Internetes böngészésre a hálózaton','Hardvereszközök és illesztőprogramok kezelésére','A telepített programok eltávolítására és javítására'],
    ans:'Hardvereszközök és illesztőprogramok kezelésére' },
  { id:'B-PC4', q:'Mit jelent a „Futtatás rendszergazdaként” lehetőség Windowsban?',
    opts:['A program gyorsabban fut, több memóriát kap','A program indításkor automatikusan frissül','Emelt jogosultsággal indítja a programot','A programot a többi felhasználó nem látja'],
    ans:'Emelt jogosultsággal indítja a programot' },
  { id:'B-PC5', q:'Mire való a „Rendszer-visszaállítás” (System Restore)?',
    opts:['Az összes személyes fájl törlése a gépről','Az operációs rendszer frissítése a legújabbra','Visszaáll egy korábbi, működő állapotra','A felhasználói jelszó visszaállítása'],
    ans:'Visszaáll egy korábbi, működő állapotra' },
  { id:'B-M1', q:'Hogyan nevezzük a mobiltelefonokra letölthető programokat?',
    opts:['Bővítmények (pluginek)','Meghajtók (driverek)','Dokumentumok (doksik)','Alkalmazások (appok)'], ans:'Alkalmazások (appok)' },
  { id:'B-M2', q:'Melyik alkalmazásáruházból tölthetők le Android-alkalmazások?',
    opts:['App Store (Apple)','Microsoft Store áruház','Google Play Áruház','iTunes Store (Apple)'], ans:'Google Play Áruház' },
  { id:'B-M3', q:'Hol lehet beállítani a mobiltelefon képernyőzárját?',
    opts:['Alkalmazásboltban','Feladatkezelőben','Beállítások → Biztonság','A kamera alkalmazásban'],
    ans:'Beállítások → Biztonság' },
  { id:'B-M4', q:'Mire való a „repülő üzemmód” mobilon?',
    opts:['A GPS bekapcsolására utazás közben','A telefon teljes leállítására','A mobilhálózati adás kikapcsolására','A képernyő fényerejének csökkentésére repülés alatt'],
    ans:'A mobilhálózati adás kikapcsolására' },
  { id:'B-M5', q:'Hogyan vonható vissza mobilon egy telepített alkalmazásnak korábban tartósan megadott kameraengedély az alkalmazás és az adatai törlése nélkül?',
    opts:['A telefon újraindításával','Gyári visszaállítással, az adatok mentése után','Beállítások → Alkalmazások → Engedélyek','Telepítés után már nem vonható vissza'],
    ans:'Beállítások → Alkalmazások → Engedélyek' },
  { id:'B-Á1', q:'Mire való a felhasználói fiókok kezelése az operációs rendszerben?',
    opts:['Az internetsebesség felhasználónkénti növelésére','A számítógép gyorsabb indítására','Mindenki saját jogosultságot és beállítást kap','A fájlok automatikus mentésére a felhőbe'],
    ans:'Mindenki saját jogosultságot és beállítást kap' },
  { id:'B-Á2', q:'Mire való a képernyőfeloldó jelszó/PIN/minta?',
    opts:['A képernyő fényerejének automatikus beállítására','A töltési sebesség növelésére','Az eszköz védelme illetéktelen hozzáféréstől','A mobilinternet-kapcsolat titkosítására'],
    ans:'Az eszköz védelme illetéktelen hozzáféréstől' },
  { id:'B-Á3', q:'Mit jelent a „kisegítő lehetőségek” (Accessibility) beállítás?',
    opts:['Az adatok titkosításának beállításai','Hálózati és megosztási beállítások','Segítő funkciók (pl.: nagyító, képernyőolvasó)','A biztonsági mentés gyakoriságának beállításai'],
    ans:'Segítő funkciók (pl.: nagyító, képernyőolvasó)' },
  { id:'B-Á4', q:'Mire való a „Ne zavarjanak” (Do Not Disturb) mód?',
    opts:['A WiFi és a Bluetooth kikapcsolására','Az akkumulátor kímélésére éjszakára','Értesítések és hívások elnémítására','A képernyő kikapcsolására egy idő után'],
    ans:'Értesítések és hívások elnémítására' },
  { id:'B-Á5', q:'Mit jelent az „energiatakarékos mód” bekapcsolása?',
    opts:['A gép/telefon azonnali kikapcsolását','Az összes futó alkalmazás bezárását','A WiFi és a mobilnet végleges kikapcsolását','Kisebb teljesítmény, kevesebb fogyasztás'],
    ans:'Kisebb teljesítmény, kevesebb fogyasztás' },
];

// ── 3a. PC ÉS MOBIL – KÖRNYEZET ─────────────────────────────────────────────
QB.t3k = [
  { id:'K1', q:'Mire való a router az otthoni hálózatban?',
    opts:['Képek nyomtatására a hálózaton keresztül','Fájlok központi tárolására és mentésére','Az internetkapcsolat megosztására az eszközök között','Okoshangszórók és tévék vezérlésére a lakásban'],
    ans:'Az internetkapcsolat megosztására az eszközök között' },
  { id:'K2', q:'Melyik nyomtatófajtában használunk tonert?',
    opts:['Tintasugaras nyomtató','Mátrixnyomtató','Lézernyomtató','Termális nyomtató'], ans:'Lézernyomtató' },
  { id:'K3', q:'Mire való a szkenner (lapolvasó)?',
    opts:['Képek és dokumentumok nyomtatására papírra, színesben','Hangok rögzítésére és digitalizálására','Papíron lévő anyagot digitális fájllá alakít','Fájlok tárolására és archiválására'],
    ans:'Papíron lévő anyagot digitális fájllá alakít' },
  { id:'K4', q:'Mi a monitor feladata?',
    opts:['Az adatok tartós tárolása a gépen','A hangok lejátszása és erősítése','A gép adatait látható képpé alakítja','Az internetkapcsolat biztosítása a géppel'],
    ans:'A gép adatait látható képpé alakítja' },
  { id:'K5', q:'Mire való a webkamera otthoni/irodai környezetben?',
    opts:['A monitor csatlakoztatására','Videóhívásokhoz és képrögzítéshez','Az internetkapcsolat erősítésére','Fájlok biztonsági mentésére'],
    ans:'Videóhívásokhoz és képrögzítéshez' },
  { id:'K6', q:'Mi a billentyűzet és egér szerepe?',
    opts:['Adatok tárolása és biztonsági mentése','Képek és szövegek megjelenítése','Adatbevitel és a gép vezérlése','Hangok lejátszása és rögzítése'],
    ans:'Adatbevitel és a gép vezérlése' },
  { id:'K7', q:'Mire való a külső merevlemez (HDD/SSD)?',
    opts:['Az internetkapcsolat bővítésére, gyorsítására','Hordozható tárolás és biztonsági mentés','Egy második monitor csatlakoztatására','A nyomtató vezérlésére és a nyomtatási sorra'],
    ans:'Hordozható tárolás és biztonsági mentés' },
  { id:'K8', q:'Mi az UPS (szünetmentes tápegység) feladata?',
    opts:['Az internet sebességének növelése a hálózaton','Áramszünetkor még egy ideig tovább táplálja a gépet','A hűtőventilátorok fordulatszámának szabályozása','A hangszórók erősítése és tápellátása'],
    ans:'Áramszünetkor még egy ideig tovább táplálja a gépet', image:'images/ups.jpg', imgAlt:'Asztali szünetmentes tápegység előlapja jelzőfényekkel és bekapcsológombbal' },
  { id:'K9', q:'Mire való a projektor irodai környezetben?',
    opts:['Fájlok nyomtatására nagy méretben','Képek, prezentációk kivetítésére','Az internetkapcsolat megosztására a teremben','Adatok biztonsági mentésére hálózaton'],
    ans:'Képek, prezentációk kivetítésére' },
  { id:'K10', q:'Mi a pendrive (USB flash meghajtó) fő feladata?',
    opts:['Az internetkapcsolat bővítése a laptopon','A számítógép gyorsítása több memóriával','Adatok hordozható tárolása és átvitele','A nyomtató csatlakoztatása USB-n keresztül'],
    ans:'Adatok hordozható tárolása és átvitele' },
];

// ── 3b. PC ÉS MOBIL – ALKATRÉSZEK ───────────────────────────────────────────
QB.t3a = [
  { id:'A-PC1', q:'Mi a CPU (processzor) feladata a számítógépben?',
    opts:['Adatok hosszú távú tárolása kikapcsolás után is','A képernyő megjelenítésének vezérlése','Az utasítások végrehajtása, a gép „agya”','Az internetkapcsolat és a hálózat kezelése'],
    ans:'Az utasítások végrehajtása, a gép „agya”' },
  { id:'A-PC2', q:'Mit tapasztalunk, ha egy számítógépben kevés a RAM?',
    opts:['Nem tud csatlakozni az internethez','Nem jeleníti meg a képeket és a videókat','Lelassul, ha több program is fut egyszerre','Nem indul el az operációs rendszer'],
    ans:'Lelassul, ha több program is fut egyszerre' },
  { id:'A-PC3', q:'Mire való a merevlemez (HDD/SSD) a számítógépben?',
    opts:['A futó programok ideiglenes tárolására','A képernyő megjelenítésének vezérlésére','A programok és a fájlok tartós tárolására','Az internetkapcsolat kezelésére'],
    ans:'A programok és a fájlok tartós tárolására' },
  { id:'A-PC4', q:'Mire való a GPU (grafikus kártya)?',
    opts:['A hang feldolgozására és a hangszórók meghajtására','Képek, videók és 3D grafika feldolgozására','Az internetkapcsolat gyorsítására','A fájlok tárolására és tömörítésére'],
    ans:'Képek, videók és 3D grafika feldolgozására', image:'images/gpu.jpg', imgAlt:'Grafikus kártya három ventilátorral, mögötte a doboza' },
  { id:'A-PC5', q:'Melyik központi áramköri egység nélkül nem tudnának a számítógép részei (CPU, RAM, merevlemez) egymással működni?',
    opts:['GPU','Tápegység','Monitor','Alaplap'], ans:'Alaplap' },
  { id:'A-M1', q:'Mi a mobiltelefon akkumulátorának feladata?',
    opts:['Az internetkapcsolat biztosítása','Adatok tárolása kikapcsolt állapotban','A készülék tápellátása','A képernyő fényerejének szabályozása'],
    ans:'A készülék tápellátása' },
  { id:'A-M2', q:'Mire való a SIM-kártya a mobiltelefonban?',
    opts:['Képek és videók tárolására bővítő memóriaként','Az előfizető azonosítására a szolgáltató hálózatán','Az akkumulátor védelmére túltöltés ellen','A WiFi-kapcsolat jelszavának tárolására'],
    ans:'Az előfizető azonosítására a szolgáltató hálózatán' },
  { id:'A-M3', q:'Mi a mobiltelefon kijelzőjének kettős szerepe?',
    opts:['Hang lejátszása és vezeték nélküli töltés','Megjelenítés és érintéses adatbevitel','Fényképezés és videózás az előlapon','Helymeghatározás és navigáció'],
    ans:'Megjelenítés és érintéses adatbevitel' },
  { id:'A-M4', q:'Mire való a mobiltelefon hátsó kamerája?',
    opts:['A telefon hőmérsékletének figyelésére','Fényképek és videók rögzítésére','Az ujjlenyomat beolvasására feloldáskor','A hangszóró és a mikrofon vezérlésére'],
    ans:'Fényképek és videók rögzítésére' },
  { id:'A-M5', q:'Mi a különbség a mobiltelefon belső tárhelye és a RAM között?',
    opts:['A RAM ürítésekor a fényképek is törlődnek a telefonról','A RAM nagyobb, mint a belső tárhely, ezért gyorsabb','A tárhely tartósan őriz, a RAM csak futás közben','A belső tárhely a SIM-kártyán található'],
    ans:'A tárhely tartósan őriz, a RAM csak futás közben' },
];

// ── 4. KARBANTARTÁS ──────────────────────────────────────────────────────────
QB.t4 = [
  { id:'KA1', q:'Miért fontos rendszeresen eltávolítani a port a számítógép belsejéből?',
    opts:['Mert a por lassan törli a merevlemez adatait','Mert a por lassítja az internetkapcsolatot','Mert túlmelegedést okoz, ez árt az alkatrészeknek','Mert a por miatt a monitor képe homályos és sárgás lesz'],
    ans:'Mert túlmelegedést okoz, ez árt az alkatrészeknek' },
  { id:'KA2', q:'Mire való a töredezettségmentesítés (defragmentálás) HDD esetén?',
    opts:['A vírusok felkutatására és törlésére a lemezen','A merevlemez formázására és újraparticionálására','Egymás mellé rendezi a lemezen szétszórt fájldarabokat','A RAM megtisztítására a felesleges adatoktól'],
    ans:'Egymás mellé rendezi a lemezen szétszórt fájldarabokat' },
  { id:'KA3', q:'Mire való a „Lemezterület-felszabadítás” funkció Windowsban?',
    opts:['A merevlemez formázására és ellenőrzésére','Ideiglenes és felesleges fájlok törlésére','A vírusok eltávolítására a rendszermappákból','A lapozófájl méretének módosítására'],
    ans:'Ideiglenes és felesleges fájlok törlésére' },
  { id:'KA4', q:'Mi a rendszeres biztonsági mentés (backup) célja?',
    opts:['A számítógép gyorsítása a régi fájlok áthelyezésével','Az adatok megőrzése meghibásodás, vírus vagy törlés esetére','Az operációs rendszer frissítése a legújabbra','A programok automatikus telepítése új gépre'],
    ans:'Az adatok megőrzése meghibásodás, vírus vagy törlés esetére' },
  { id:'KA5', q:'Melyik tevékenység tartozik a számítógép rendszeres szoftveres karbantartásához?',
    opts:['A hűtőventilátor kitisztítása és a porszűrő cseréje','A billentyűzet és az egér cseréje','Vírusellenőrzés és ideiglenes fájlok törlése','A tápkábel és a csatlakozók ellenőrzése'],
    ans:'Vírusellenőrzés és ideiglenes fájlok törlése' },
  { id:'KT1', q:'Mit érdemes először megpróbálni, ha a router nem működik megfelelően?',
    opts:['Azonnal szakembert hívni','Az összes kábelt kicserélni','Újraindítani az eszközt','A SIM-kártyát eltávolítani'],
    ans:'Újraindítani az eszközt' },
  { id:'KT2', q:'Miért fontos a router szoftverének (firmware) rendszeres frissítése?',
    opts:['Hogy gyorsabb és erősebb legyen a WiFi-jel','Hogy több eszközt lehessen egyszerre csatlakoztatni','A biztonsági rések és hibák javítása miatt','Hogy nagyobb legyen a hatótávolság'],
    ans:'A biztonsági rések és hibák javítása miatt' },
  { id:'KT3', q:'Mit kell ellenőrizni, ha az internetkapcsolat megszakad?',
    opts:['A monitor fényerejét és kábelét','A billentyűzet és az egér csatlakozását','A kábeleket és a router működését','A nyomtató állapotát és a festékszintet'],
    ans:'A kábeleket és a router működését' },
  { id:'KT4', q:'Hogyan karbantartható egy mobiltelefon akkumulátora a hosszabb élettartam érdekében?',
    opts:['Minden töltés előtt teljesen lemeríteni','Kerülni a teljes lemerítést és a tartós 100%-ot','Naponta kétszer, lehetőleg egész éjszakán át tölteni','Hűtőszekrényben tárolni, hogy ne melegedjen'],
    ans:'Kerülni a teljes lemerítést és a tartós 100%-ot' },
  { id:'KT5', q:'A router internetjelző fénye eddig zölden világított, most percek óta tartósan piros. Mire utal ez?',
    opts:['Hogy az eszköz teljesen feltöltött, használható','Hogy az eszköz éppen frissítést tölt le','Kapcsolati hibára: a kézikönyv alapján ellenőrizzük','Hogy az eszköz energiatakarékos módba váltott éjszakára'],
    ans:'Kapcsolati hibára: a kézikönyv alapján ellenőrizzük' },
];

// ── 5. INFORMATIKAI HÁLÓZATOK ────────────────────────────────────────────────
QB.t5 = [
  { id:'H1', q:'Mi a LAN rövidítés feloldása?',
    opts:['Local Area Network','Long Area Network','Large Access Node','Linked Area Net'], ans:'Local Area Network' },
  { id:'H2', q:'Mi különbözteti meg a WAN-t a LAN-tól?',
    opts:['A WAN nagyobb területet fed le (pl.: az internet)','A WAN vezeték nélküli, a LAN vezetékes hálózat','A WAN egy épületen belüli hálózat','A WAN a mobiltelefon és a fülhallgató kapcsolata'],
    ans:'A WAN nagyobb területet fed le (pl.: az internet)' },
  { id:'H3', q:'Mi az SSID?',
    opts:['A WiFi hálózat neve','A router IP-címe','A WiFi titkosítási kulcsa','A hálózati kártya azonosítója'],
    ans:'A WiFi hálózat neve' },
  { id:'H4', q:'Melyik eszköz osztja el az internetet otthon több eszköz között?',
    opts:['Router','Switch','Hub','Modem'], ans:'Router' },
  { id:'H5', q:'Mi az IP-cím szerepe a hálózatban?',
    opts:['A hálózati csatolót azonosítja a címzéshez','A WiFi-hálózat titkosítási jelszava','A hálózati kártya gyárilag beégetett azonosítója','A szerver neve a hálózaton'],
    ans:'A hálózati csatolót azonosítja a címzéshez' },
  { id:'H6', q:'Melyik WiFi biztonsági protokoll a legbiztonságosabb?',
    opts:['WPA2','WEP','WPA','Mindegyik egyformán biztonságos'], ans:'WPA2' },
  { id:'H7', q:'Mit jelöl az IEEE 802.11 szabvány?',
    opts:['A vezeték nélküli hálózat (WiFi) szabványa','Az Ethernet-kábeles hálózat szabványa','A Bluetooth rövid hatótávú kommunikáció szabványa','Az USB csatlakozó és kábel szabványa'],
    ans:'A vezeték nélküli hálózat (WiFi) szabványa' },
  { id:'H8', q:'Hány rétegből áll az OSI modell?',
    opts:['7','4','5','8'], ans:'7' },
  { id:'H9', q:'Mi a DNS feladata?',
    opts:['Domainnevet (pl.: google.com) IP-címmé alakít','Tárolja a WiFi-hálózat jelszavát','Méri a hálózat sebességét és késleltetését','Kezeli a router bejelentkezési adatait és jelszavát'],
    ans:'Domainnevet (pl.: google.com) IP-címmé alakít' },
  { id:'H10', q:'Melyik protokoll biztosít titkosított, biztonságos kapcsolatot hálózati eszközökhöz?',
    opts:['SSH','FTP','HTTP','DHCP'], ans:'SSH' },
];

// ── 6. VÁLLALATI HÁLÓZATOK ───────────────────────────────────────────────────
QB.t6 = [
  { id:'V1', q:'Mi az intranet?',
    opts:['A cég belső, csak jogosultaknak elérhető hálózata','Egy biztonságos, titkosított internetes böngésző','A vállalat nyilvános weboldala az interneten','Titkosított internetkapcsolat távoli dolgozóknak'],
    ans:'A cég belső, csak jogosultaknak elérhető hálózata' },
  { id:'V2', q:'Mi a szerver feladata a vállalati hálózatban?',
    opts:['Szolgáltatást és erőforrást nyújt a többi gépnek','A hálózati kábeleket köti össze a gépek között','Elosztja az internetet a dolgozók gépei között','Vírusoktól védi a hálózatot, mint egy tűzfal'],
    ans:'Szolgáltatást és erőforrást nyújt a többi gépnek' },
  { id:'V3', q:'Mi a VPN (virtuális magánhálózat) leggyakoribb felhasználása?',
    opts:['Titkosított kapcsolat nyilvános hálózaton át','A forgalom szűrése a vállalati tűzfalon','Hálózati kábelezés (pl.: Cat6) kiépítése','Operációs rendszer futtatása szervereken'],
    ans:'Titkosított kapcsolat nyilvános hálózaton át' },
  { id:'V4', q:'Mi a tűzfal (firewall) feladata?',
    opts:['Szűri a forgalmat, tiltja a jogosulatlan hozzáférést','Gyorsítja az internetet a forgalom tömörítésével','Biztonsági másolatot készít az adatokról egy külön szerverre','Erősíti a WiFi-jelet a nagyobb lefedettségért'],
    ans:'Szűri a forgalmat, tiltja a jogosulatlan hozzáférést' },
  { id:'V5', q:'Mit nevezünk tartománynak (domain) egy Windows-alapú (Active Directory) vállalati hálózatban?',
    opts:['Közösen kezelt gépek és felhasználók csoportja','A vállalat internetes webcíme (pl.: ceg.hu)','A szerveren futó operációs rendszer neve','A hálózat fizikai kábelezése az épület összes emeletén'],
    ans:'Közösen kezelt gépek és felhasználók csoportja' },
  { id:'V6', q:'Mi a fájlszerver szerepe?',
    opts:['Közös tárhelyet ad a jogosult felhasználóknak','Fogadja és továbbítja a dolgozók e-mailjeit','Irányítja a nyomtatási feladatokat a hálózaton','Tárolja és ellenőrzi a felhasználók jelszavait'],
    ans:'Közös tárhelyet ad a jogosult felhasználóknak' },
  { id:'V7', q:'Melyik eszköz köti össze a különböző hálózatokat, és irányítja az adatforgalmat köztük?',
    opts:['Router','Switch','Hub','Access point'], ans:'Router' },
  { id:'V8', q:'Mi a switch feladata a vállalati hálózatban?',
    opts:['A helyi hálózaton a célgéphez továbbítja a keretet','Az internetkapcsolatot osztja el a dolgozók gépei között','Titkosítja a hálózati forgalmat a gépek között','Sugározza a WiFi-jelet a vállalat irodáiban'],
    ans:'A helyi hálózaton a célgéphez továbbítja a keretet', image:'images/switch.jpg', imgAlt:'Szekrénybe szerelt hálózati eszközök sok csatlakoztatott hálózati kábellel' },
  { id:'V9', q:'Mi a levelezőszerver (e-mail szerver) feladata?',
    opts:['Fogadja, tárolja és továbbítja az e-maileket','A dolgozók fájljait tárolja egy közös mappában','A nyomtatási feladatokat kezeli és ütemezi','Elosztja az internetkapcsolatot a gépek között'],
    ans:'Fogadja, tárolja és továbbítja az e-maileket' },
  { id:'V10', q:'Mit jelent a jogosultságkezelés a vállalati hálózatban?',
    opts:['Meghatározza, ki mihez férhet hozzá','Méri és korlátozza a dolgozók internethasználatát','A hálózati eszközök karbantartási ütemtervét kezeli','Figyeli a szerverek teljesítményét és terhelését'],
    ans:'Meghatározza, ki mihez férhet hozzá' },
];

// ── 7. HÁLÓZATBIZTONSÁG ──────────────────────────────────────────────────────
QB.t7 = [
  { id:'HB1', q:'Mi a számítógépes vírus?',
    opts:['Kártékony program, amely más fájlokba másolja magát','Egy hálózati támadás, amely leterheli a szervert','Egy titkosítási protokoll a biztonságos átvitelhez','Egy hálózati eszköz hardverhibája, amely adatvesztést okoz'],
    ans:'Kártékony program, amely más fájlokba másolja magát' },
  { id:'HB2', q:'Mik az erős jelszó ismérvei?',
    opts:['Hosszú, nehezen kitalálható és más fiókban nem használt','Legalább 4 karakter, ami könnyen megjegyezhető és begépelhető','A felhasználó neve és a születési éve együtt','Egy hosszú szótári szó, hogy ne felejtsük el'],
    ans:'Hosszú, nehezen kitalálható és más fiókban nem használt' },
  { id:'HB3', q:'Mi a számítógépes trójai faló (trojan) lényege?',
    opts:['Hasznos programnak tűnik, de a háttérben kárt okoz','Önállóan terjed a hálózaton, gazdafájl nélkül','Titkosítja a fájlokat, majd váltságdíjat követel','Letiltja a tűzfalat és a víruskeresőt'],
    ans:'Hasznos programnak tűnik, de a háttérben kárt okoz' },
  { id:'HB4', q:'Mi a DDoS támadás célja?',
    opts:['Egy szolgáltatás megbénítása túlterheléssel','Jelszavak ellopása hamis bejelentkezési oldallal','Fájlok titkosítása és váltságdíj követelése','A hálózati forgalom lehallgatása'],
    ans:'Egy szolgáltatás megbénítása túlterheléssel' },
  { id:'HB5', q:'Melyik WiFi titkosítási protokoll a leggyengébb, és már nem biztonságos?',
    opts:['WEP','WPA','WPA2','Mindegyik egyformán gyenge'], ans:'WEP' },
  { id:'HB6', q:'Mi az adathalászat (phishing)?',
    opts:['Hamis üzenetekkel próbálják kicsalni az adatainkat','Egy hálózati eszköz (pl.: router) feltörési módszere','Kártékony program, amely fájlokat töröl a gépen','Túlterheléses támadás egy weboldal ellen'],
    ans:'Hamis üzenetekkel próbálják kicsalni az adatainkat' },
  { id:'HB7', q:'Mi a tűzfal (firewall) feladata a biztonságban?',
    opts:['Szűri a bejövő és kimenő hálózati forgalmat','Titkosítja a WiFi jelszavát','Vírusokat keres és töröl a gépről','Biztonsági másolatot készít az adatokról'],
    ans:'Szűri a bejövő és kimenő hálózati forgalmat' },
  { id:'HB8', q:'Miért veszélyes nyilvános WiFi hálózatot használni?',
    opts:['Mások ellophatják a jelszavainkat, adatainkat','A nyilvános WiFi automatikusan vírusokat tölt le a gépre','A nyilvános WiFi tönkreteszi a telefon akkumulátorát','Nyilvános WiFi-n a vírusirtó automatikusan kikapcsol'],
    ans:'Mások ellophatják a jelszavainkat, adatainkat' },
  { id:'HB9', q:'Mi az antivírus program feladata?',
    opts:['Kártékony szoftvert keres és eltávolít','Titkosítja a hálózati forgalmat a gépek között','Kiszűri a nem kívánt reklám e-maileket','Védi és rendszeresen cseréli a WiFi jelszavát'],
    ans:'Kártékony szoftvert keres és eltávolít' },
  { id:'HB10', q:'Mi a zsarolóvírus (ransomware)?',
    opts:['Titkosítja a fájlokat, és váltságdíjat követel értük','Jelszavakat lop el a böngészőből és elküldi','Túlterheli a hálózatot, amíg az le nem áll','Hamis rendszerüzeneteket jelenít meg reklámokkal'],
    ans:'Titkosítja a fájlokat, és váltságdíjat követel értük' },
  { id:'HB11', q:'Mi a kétlépéses azonosítás (2FA) lényege?',
    opts:['A jelszó mellé második igazolás is kell (pl.: SMS-kód)','Kétféle jelszót kell egymás után megadni','Két különböző eszközön is be kell írni ugyanazt a jelszót','A rendszer kétpercenként új jelszót generál a felhasználónak'],
    ans:'A jelszó mellé második igazolás is kell (pl.: SMS-kód)' },
  { id:'HB12', q:'Mit jelent a lakat ikon és a HTTPS a böngésző címsorában?',
    opts:['A kapcsolat titkosított, az adatok védve utaznak a szerverig','Az oldal vírusmentes, a böngésző átvizsgálta','Az oldal egy megbízható, ellenőrzött cég tulajdona','A jelszavunk biztonságosan mentve van a böngészőben'],
    ans:'A kapcsolat titkosított, az adatok védve utaznak a szerverig' },
  { id:'HB13', q:'Mi a spam?',
    opts:['Kéretlen tömeges üzenet, gyakran reklám vagy átverés','Egy kártékony program, amely fájlokat töröl a gépről','Egy hálózati túlterheléses támadás a levelezőszerver ellen','Egy titkosított e-mail, amelyet a címzett olvashat el'],
    ans:'Kéretlen tömeges üzenet, gyakran reklám vagy átverés' },
  { id:'HB14', q:'Mi a számítógépes kémprogram (spyware)?',
    opts:['Rejtve települ, és titokban figyeli, ellopja az adatainkat','Egy program, amely reklámokat jelenít meg a képernyőn','Egy hálózati támadás, amely leterheli a szervert','Olyan program, amely titkosítja a fájlokat és váltságdíjat követel'],
    ans:'Rejtve települ, és titokban figyeli, ellopja az adatainkat' },
];

// ── 8a. MODERN TECHNOLÓGIÁK – AI ÉS ADATOK ──────────────────────────────────
QB.t8ai = [
  { id:'AI1', q:'Mi a mesterséges intelligencia (AI) lényege?',
    opts:['Egy különleges, nagy teljesítményű szuperszámítógép-típus','Emberi gondolkodást utánzó feladatokra képes rendszer','Egy vírusvédelmi szoftver, amely magától tanul','Egy internetes böngésző beépített keresője'],
    ans:'Emberi gondolkodást utánzó feladatokra képes rendszer' },
  { id:'AI2', q:'Mi a chatbot?',
    opts:['Egy vírusprogram, amely tömegesen küld üzeneteket','Beszélgetésre készült, automatikusan válaszoló program','Egy felhőszolgáltatás csoportos csevegéshez és fájlküldéshez','Egy VR-szemüveghez készült kezelőeszköz'],
    ans:'Beszélgetésre készült, automatikusan válaszoló program' },
  { id:'AI3', q:'Mi a szerepe az algoritmusoknak a közösségi médiában?',
    opts:['Kiszűrik a vírusokat a feltöltött képekből','A szokásaink alapján személyre szabják a tartalmat','Titkosítják a felhasználók privát üzeneteit','Gyorsítják az internetkapcsolatot a videók lejátszásakor'],
    ans:'A szokásaink alapján személyre szabják a tartalmat' },
  { id:'AI4', q:'Mi a Big Data?',
    opts:['Egy nagyvállalati vírusvédelmi program','Hagyományosan nehezen kezelhető, óriási adathalmaz','Egy felhőszolgáltatás típusa nagy tárhellyel','Nagy felbontású videófájlok gyűjteménye egy szerveren'],
    ans:'Hagyományosan nehezen kezelhető, óriási adathalmaz' },
  { id:'AI5', q:'Mire használják a Big Data elemzést a vállalatok?',
    opts:['Vírusok felderítésére és eltávolítására a céges hálózatban','Vásárlói szokások elemzésére, döntéstámogatásra','Az ügyfelek fájljainak titkosítására','A vállalati hálózat sebességének növelésére'],
    ans:'Vásárlói szokások elemzésére, döntéstámogatásra' },
  { id:'AI6', q:'Mi a gépi tanulás (machine learning)?',
    opts:['A gép adatokból, példákból tanul','Emberek által előre megírt, rögzített szabályrendszer','Egy hálózati protokoll a gépek közötti tanuláshoz','Adatok titkosítási módszere tanuló kulccsal'],
    ans:'A gép adatokból, példákból tanul' },
  { id:'AI7', q:'Mire képes ma már a mesterséges intelligencia a képfeldolgozás területén?',
    opts:['Egy átlátszatlan, zárt doboz belsejének felismerésére egy kívülről készült fotóból','Arcok, tárgyak és szövegek felismerésére képeken','Csak vonalkódok olvasására a pénztárban','Két képpontra egyforma, időadat nélküli fotóról annak eldöntésére, melyik készült előbb'],
    ans:'Arcok, tárgyak és szövegek felismerésére képeken' },
  { id:'AI8', q:'Mi az automatizáció az iparban?',
    opts:['A gyári gépek internetre csatlakoztatása','Emberi munkát gépekkel, szoftverrel váltanak ki','A gyártási adatok felhőbe mentése és archiválása évekig','A gyári hálózatok védelme a támadások ellen'],
    ans:'Emberi munkát gépekkel, szoftverrel váltanak ki' },
  { id:'AI9', q:'Melyik a mesterséges intelligencia ma bevett alkalmazása az egészségügyben?',
    opts:['Teljes emberi műtétek elvégzésére, orvosi felügyelet nélkül','Diagnózis segítésére, orvosi képek elemzésére','Új gyógyszer első felírására, orvosi döntés nélkül','A teljes betegvizsgálat kiváltására egyetlen kép elemzésével'],
    ans:'Diagnózis segítésére, orvosi képek elemzésére' },
  { id:'AI10', q:'Milyen veszélyeket hordoz a mesterséges intelligencia terjedése?',
    opts:['Lassítja az internetkapcsolatot mindenki számára, világszerte','Deepfake és álhírek, munkahelyek megszűnése, adatvédelem','Rádiósugárzása károsítja az egészséget','A fiókban elrejtett beszélgetés adatai a szolgáltatónál is törlődnek'],
    ans:'Deepfake és álhírek, munkahelyek megszűnése, adatvédelem' },
];

// ── 8b. MODERN TECHNOLÓGIÁK – FELHŐ ÉS TÁRHELY ──────────────────────────────
QB.t8fh = [
  { id:'FH1', q:'Mi a felhőszolgáltatás (cloud computing)?',
    opts:['Tárhely, programok és számítási kapacitás interneten át','Egy speciális WiFi-erősítő a jobb lefedettségért','Titkosított e-mail-rendszer nagyvállalatok belső levelezéséhez','Egy vírusvédelmi megoldás, amely a háttérben fut'],
    ans:'Tárhely, programok és számítási kapacitás interneten át' },
  { id:'FH2', q:'Mire való a Google Drive, iCloud, OneDrive?',
    opts:['Vírusvédelemre és kártevők eltávolítására','Felhőalapú fájltárolásra és fájlmegosztásra','Videokonferenciára és csoportos hívásokra','Programok telepítésére és frissítésére'],
    ans:'Felhőalapú fájltárolásra és fájlmegosztásra' },
  { id:'FH3', q:'Mi a streaming lényege?',
    opts:['Fájlok letöltése tárolásra, későbbi nézéshez','Lejátszás a teljes fájl előzetes letöltése nélkül','Adatok titkosítása az átvitel idejére','Fájlok tömörítése a gyorsabb küldés és a kisebb tárhely érdekében'],
    ans:'Lejátszás a teljes fájl előzetes letöltése nélkül' },
  { id:'FH4', q:'Mi a felhőalapú tárolás legnagyobb előnye?',
    opts:['Gyorsabb lesz tőle a számítógép','Internetkapcsolattal több eszközről is elérhető','Nem kell hozzá internetkapcsolat','Vírusmentes lesz a gép, mert a fájlok kint vannak'],
    ans:'Internetkapcsolattal több eszközről is elérhető' },
  { id:'FH5', q:'Mi az egyik előnye a felhőalapú dokumentumszerkesztésnek (pl.: Google Docs)?',
    opts:['Megosztás nélkül is bárki szerkesztheti a dokumentumot','Többen egyszerre, valós időben szerkeszthetik','Gyorsabb, mint bármelyik telepített program','Automatikusan vírusmentesíti a feltöltött fájlokat'],
    ans:'Többen egyszerre, valós időben szerkeszthetik' },
  { id:'FH6', q:'Melyik ismert streaming videószolgáltatás?',
    opts:['Google Drive','Netflix','OneDrive','Dropbox'], ans:'Netflix' },
  { id:'FH7', q:'Mi a podcast?',
    opts:['Egy online, többjátékos videójáték-típus','Interneten hallgatható hangfelvétel-sorozat','Egy felhőszolgáltatás zenék tárolására','Egy közösségi platform rövid videókhoz'],
    ans:'Interneten hallgatható hangfelvétel-sorozat' },
  { id:'FH8', q:'Mi a videokonferencia?',
    opts:['Előre felvett videó megtekintése a csoportnak','Élő, videós csoportos beszélgetés az interneten','Felhőalapú fájlmegosztás a résztvevők között','Streaming tartalom közös nézése'],
    ans:'Élő, videós csoportos beszélgetés az interneten' },
  { id:'FH9', q:'Mi az e-learning?',
    opts:['Elektronikus levelezés a tanárokkal és az iskolával','Online tanulás az interneten keresztül','Felhőalapú adattárolás diákoknak','Oktatóvideók letöltése tévére'],
    ans:'Online tanulás az interneten keresztül' },
  { id:'FH10', q:'Melyik felhőszolgáltatás tartozik a Microsoft-hoz?',
    opts:['iCloud','Google Drive','OneDrive','Dropbox'], ans:'OneDrive' },
];

// ── 8c. MODERN TECHNOLÓGIÁK – ESZKÖZÖK ÉS TRENDEK ──────────────────────────
QB.t8et = [
  { id:'ET1', q:'Mire utal az IoT (Dolgok internete) fogalom?',
    opts:['Egy titkosítási és biztonsági protokoll','Hétköznapi tárgyak internetre kötése','Egy közösségi platform eszközök cseréjéhez','Egy fájlformátum okoseszközök adataihoz'],
    ans:'Hétköznapi tárgyak internetre kötése' },
  { id:'ET2', q:'Mi a VR (virtuális valóság)?',
    opts:['Egy vírusvédelmi program 3D-s felülettel','Gép által létrehozott környezet, amelybe „belépünk”','Egy felhőszolgáltatás videók tárolásához','A valódi világ képére vetített digitális tárgyak'],
    ans:'Gép által létrehozott környezet, amelybe „belépünk”' },
  { id:'ET3', q:'Mi a kiterjesztett valóság (AR)?',
    opts:['Teljesen mesterséges környezetet hoz létre','Digitális elemeket vetít a valódi világ képére','Egy online tárhely 3D-s modellekhez','Egy kamerás biztonsági rendszer arcfelismeréssel'],
    ans:'Digitális elemeket vetít a valódi világ képére' },
  { id:'ET4', q:'Mi az 5G?',
    opts:['Egy új WiFi-szabvány otthoni routerekhez','Az ötödik generációs mobilhálózat','Egy streaming szolgáltatás 5 GB-os csomaggal','Egy mobil operációs rendszer újabb változata'],
    ans:'Az ötödik generációs mobilhálózat' },
  { id:'ET5', q:'Mi az okosotthon (smart home)?',
    opts:['Egy internet-biztonsági rendszer a lakáshoz','Netről vezérelhető, automatizált otthoni eszközök','Egy felhőszolgáltatás a családi fotók és videók tárolására','Egy VR-alkalmazás a lakás berendezéséhez'],
    ans:'Netről vezérelhető, automatizált otthoni eszközök' },
  { id:'ET6', q:'Melyik az IoT eszköz példája?',
    opts:['Pendrive titkosított tárhellyel','Telefonról vezérelhető okos termosztát','Külső merevlemez USB-csatlakozással, nagy tárhellyel','Hagyományos, USB-kábeles nyomtató'],
    ans:'Telefonról vezérelhető okos termosztát' },
  { id:'ET7', q:'Mi az okosóra (smartwatch) egyik fő funkciója?',
    opts:['Csak az időt mutatja, de nagyon pontosan','Méri a pulzust, a lépéseket, és értesít','Feltölti a telefont vezeték nélkül, ha összepárosítjuk','Kiváltja a laptopot: dokumentumok szerkesztésére való'],
    ans:'Méri a pulzust, a lépéseket, és értesít' },
  { id:'ET8', q:'Mi az 5G fő tervezési célja a 4G-hez képest?',
    opts:['A WiFi kiváltása a lakásokban, SIM-kártya nélkül','Nagyobb sebesség és kisebb késleltetés','Kevesebb egyidejű eszköz kiszolgálása nagyobb cellákkal','Nagyobb hatótávolság, cserébe nagyobb késleltetés'],
    ans:'Nagyobb sebesség és kisebb késleltetés' },
  { id:'ET9', q:'Mire használják a kriptovalutákat (pl.: Bitcoin)?',
    opts:['Videók streamelésére fizetős platformokon','Digitális fizetőeszköz, banki közvetítő nélkül','Felhőalapú tárolásra titkosított formában','Az okosotthon eszközeinek vezérlésére'],
    ans:'Digitális fizetőeszköz, banki közvetítő nélkül' },
  { id:'ET10', q:'Mi a blokklánc (blockchain) lényege a digitális biztonságban?',
    opts:['Egyetlen központi szerveren tárolja titkosítva az adatokat','Sok gépen tárolt lánc, utólag nehezen módosítható','Egy program, amely jelszavakat tárol biztonságosan','Vírusok és támadások ellen védi a hálózatot'],
    ans:'Sok gépen tárolt lánc, utólag nehezen módosítható' },
  { id:'ET11', q:'Mi a 3D nyomtatás (additív gyártás)?',
    opts:['Fényképek és plakátok nagy felbontású nyomtatása','Tárgyak építése rétegről rétegre, digitális tervből','Egy felhőalapú 3D-s tervezőprogram','Egy virtuálisvalóság-eszköz térhatású képhez'],
    ans:'Tárgyak építése rétegről rétegre, digitális tervből' },
  { id:'ET12', q:'Mit jelent a biometrikus azonosítás?',
    opts:['Jelszó és PIN-kód együttes használata belépéskor','Azonosítás egyedi testi jellemzőkkel (pl.: ujjlenyomat)','Kétlépéses azonosítás SMS-ben kapott kóddal','Titkosított jelszókezelő program használata'],
    ans:'Azonosítás egyedi testi jellemzőkkel (pl.: ujjlenyomat)' },
  { id:'ET13', q:'Mit tud egy okosotthon-központ (pl.: Amazon Alexa, Google Home, Apple Siri)?',
    opts:['Tévéantennán át, internet nélkül vezérli a lakást','Hanggal irányítja a lakás világítását, fűtését','Csak internetkapcsolatot biztosít a lakásban','Saját akkumulátoráról látja el árammal a lakás eszközeit'],
    ans:'Hanggal irányítja a lakás világítását, fűtését' },
];

// ── 9. GIT ÉS CSOPORTMUNKA ───────────────────────────────────────────────────
QB.t9 = [
  { id:'G1', q:'Mi a Git fő célja?',
    opts:['Fájlok automatikus felhőbe mentése','Kódverziók követése, csapatmunka segítése','Vírusvédelem programozók gépeihez','Weboldalak üzemeltetése és tárhely biztosítása'],
    ans:'Kódverziók követése, csapatmunka segítése' },
  { id:'G2', q:'Mit jelent a „commit” a Gitben?',
    opts:['Egy fájl végleges törlése a tárolóból','A változtatások rögzítése a verzióelőzményben','A kód feltöltése egy nyilvános weboldalra','Új fejlesztői fiók létrehozása a szerveren'],
    ans:'A változtatások rögzítése a verzióelőzményben' },
  { id:'G3', q:'Mi a repository (repo)?',
    opts:['Egy Git-felhasználói fiók a szerveren','A projekt fájljai a teljes verzióelőzménnyel','Egy online fejlesztői fórum kérdésekkel és válaszokkal','Egy programozási nyelv a verziókezeléshez'],
    ans:'A projekt fájljai a teljes verzióelőzménnyel' },
  { id:'G4', q:'Mi a GitHub?',
    opts:['Egy vírusvédelmi platform fejlesztőknek és cégeknek','Online felület a kód tárolására és közös fejlesztésére','Egy programozási nyelv webes alkalmazásokhoz','Egy helyi verziókezelő program, internet nélkül'],
    ans:'Online felület a kód tárolására és közös fejlesztésére' },
  { id:'G5', q:'Mit jelent az „Open Source” (nyílt forráskód) kifejezés?',
    opts:['A forráskód megtekinthető, de módosítani és továbbadni tilos','A kódját bárki megnézheti, másolhatja, javíthatja','Titkosított programkód, amelyet a gyártó őriz','Fiókkal a futtatható program tölthető le, a forráskód nem'],
    ans:'A kódját bárki megnézheti, másolhatja, javíthatja' },
  { id:'G6', q:'Melyik alkalmazásokat használják leggyakrabban a fejlesztőcsapatok az online kommunikációra (csevegés, hangos és videós megbeszélések)?',
    opts:['Trello és Jira','Discord és Slack','GitHub és Git','Google Drive és OneDrive'],
    ans:'Discord és Slack' },
  { id:'G7', q:'Miért nem szerencsés, ha egy csapatban mindenki ugyanazt a fájlt szerkeszti egyszerre verziókezelő nélkül?',
    opts:['Mert lassabb lesz tőle az internetkapcsolat','Mert felülírhatják egymás munkáját','Mert a fájl mentéskor automatikusan törlődik','Mert a szerkesztőprogram azonnal leáll'],
    ans:'Mert felülírhatják egymás munkáját' },
  { id:'G8', q:'Hogy hívjuk azt, amikor több programozó egyszerre, egy közös cél érdekében, rövid idő alatt (pl.: egy hétvége alatt) fejleszt valamit?',
    opts:['Webinárium','Hackathon','Kódolás','Commit'],
    ans:'Hackathon' },
  { id:'G9', q:'Mi a verziókezelés legfontosabb előnye csapatmunkában?',
    opts:['Gyorsabbá teszi az internetkapcsolatot','Többen dolgozhatnak egyszerre, felülírás nélkül','Automatikusan megtalálja és javítja a hibákat a kódban','Vírusvédelmet biztosít a feltöltött kód számára'],
    ans:'Többen dolgozhatnak egyszerre, felülírás nélkül' },
  { id:'G10', q:'Mi a verziókezelés lényege?',
    opts:['A forráskód fájljainak titkosítása illetéktelenek elől','Vírusvédelem a projekt mappái számára','Változások követése, visszalépés korábbi verzióra','A kód hibáinak automatikus javítása mentéskor'],
    ans:'Változások követése, visszalépés korábbi verzióra' },
];

// ── 10. PROJEKTMENEDZSMENT ───────────────────────────────────────────────────
QB.t10 = [
  { id:'P1', q:'Mi a projektmenedzsment célja?',
    opts:['A programkód verzióinak követése és visszaállítása','A projekt tervezése, szervezése, irányítása','A projektfájlok felhőbe mentése','Egy csapaton belüli csevegőalkalmazás'],
    ans:'A projekt tervezése, szervezése, irányítása' },
  { id:'P2', q:'Mi a projektmenedzser (project manager) feladata?',
    opts:['Kódot ír a csapat helyett, ha csúszik a munka','Koordinálja a feladatokat, a határidőket és az erőforrást','A projekt pénzügyi könyvelését vezeti','A cég szervereinek és hálózatának napi karbantartása'],
    ans:'Koordinálja a feladatokat, a határidőket és az erőforrást' },
  { id:'P3', q:'Miért érdemes egy nagy projektet kis részfeladatokra bontani?',
    opts:['Mert így gyorsabban fut a számítógép','Kicsiben könnyebb kezelni és követni a munkát','Mert a megrendelő így nem látja az egész projektet','Mert a projektkezelő programok nagy feladatot nem tudnak tárolni'],
    ans:'Kicsiben könnyebb kezelni és követni a munkát' },
  { id:'P4', q:'Mit nevezünk mérföldkőnek egy projektben?',
    opts:['Egy nehéz, kiemelt programozási feladat','Egy fontos, mérhető eredménnyel záruló pont','A projekt teljes befejezése és átadása','Egy csapattag távozása a projektből a határidő előtt'],
    ans:'Egy fontos, mérhető eredménnyel záruló pont' },
  { id:'P5', q:'Mi az agilis (Agile) módszertan lényege?',
    opts:['Az elején mindent megterveznek, és szigorúan követik','Szakaszos fejlesztés, menet közben változtatható','A megrendelő a projekt végén látja először a terméket','Dokumentáció és terv nélkül dolgoznak'],
    ans:'Szakaszos fejlesztés, menet közben változtatható' },
  { id:'P6', q:'Mi a Scrum?',
    opts:['Egy programozási nyelv webes projektekhez','Agilis keretrendszer rövid ciklusokkal (sprintek)','Egy fizetős projektmenedzsment-szoftver','Egy verziókezelő rendszer, mint a Git'],
    ans:'Agilis keretrendszer rövid ciklusokkal (sprintek)' },
  { id:'P7', q:'Mit jelent a „sprint” a Scrum módszertanban?',
    opts:['A projekt teljes időtartama az elejétől a végéig','Rögzített, legfeljebb egyhónapos fejlesztési ciklus','A csapattagok napi, rövid megbeszélése','A projekt végső bemutatója a megrendelőnek'],
    ans:'Rögzített, legfeljebb egyhónapos fejlesztési ciklus' },
  { id:'P8', q:'Mire való a Trello?',
    opts:['Programkód verzióinak követésére és összefésülésére','Feladatok kártyás kezelésére, csapatmunkára','Videokonferenciára és képernyőmegosztásra','Fájlok felhőbe mentésére és megosztására'],
    ans:'Feladatok kártyás kezelésére, csapatmunkára' },
  { id:'P9', q:'Miért fontos a rendszeres visszajelzés és kapcsolattartás egy projekt során?',
    opts:['Mert a megrendelő így többet fizet a végén','Hogy időben kiderüljenek a hibák és az új igények','Mert a törvény minden projektnél kötelezően előírja','Mert a csapat így gyorsabban programoz'],
    ans:'Hogy időben kiderüljenek a hibák és az új igények' },
  { id:'P10', q:'Mi a különbség a hagyományos (vízesés) és az agilis projektmenedzsment között?',
    opts:['Az agilis módszernél a sprint időtartama két hétben rögzített','Vízesés: egymást követő fázisok; agilis: rugalmas','Az agilis módszer lassabb, mert többször kezd újra','A vízesés modell az építőiparé, az agilis a gyáriparé'],
    ans:'Vízesés: egymást követő fázisok; agilis: rugalmas' },
];

// ════════════════════════════════════════════════════════════════════════════
// HÚZÁSI KONFIGURÁCIÓ
// ════════════════════════════════════════════════════════════════════════════

const DRAW_CONFIG = [
  { key:'t1',    label:'1. Elektronika',                    qs: QB.t1 },
  { key:'os_t',  label:'2. Operációs rendszerek – Telepítés', qs: QB.os_t },
  { key:'os_f',  label:'2. Operációs rendszerek – Frissítés', qs: QB.os_f },
  { key:'os_b',  label:'2. Operációs rendszerek – Beállítások', qs: QB.os_b },
  { key:'t3k',   label:'3. Eszközök – Környezet',           qs: QB.t3k },
  { key:'t3a',   label:'3. Eszközök – Alkatrészek',         qs: QB.t3a },
  { key:'t4',    label:'4. Karbantartás',                   qs: QB.t4 },
  { key:'t5',    label:'5. Hálózatok',                      qs: QB.t5 },
  { key:'t6',    label:'6. Vállalati hálózatok',            qs: QB.t6 },
  { key:'t7',    label:'7. Hálózatbiztonság',               qs: QB.t7 },
  { key:'t8ai',  label:'8. Modern tech – AI',               qs: QB.t8ai },
  { key:'t8fh',  label:'8. Modern tech – Felhő',            qs: QB.t8fh },
  { key:'t8et',  label:'8. Modern tech – Trendek',          qs: QB.t8et },
  { key:'t9',    label:'9. Git és csoportmunka',            qs: QB.t9 },
  { key:'t10',   label:'10. Projektmenedzsment',            qs: QB.t10 },
];

const TOTAL_Q = 15;
const POINTS_PER_Q = 2;
const MAX_POINTS = TOTAL_Q * POINTS_PER_Q; // 30
const RECENT_KEY = 'interaktivQuizRecent';
const RESULTS_KEY = 'interaktivResults';

function calcGrade(pct) {
  if (pct >= 85) return { jegy: 5, szoveg: 'Jeles' };
  if (pct >= 70) return { jegy: 4, szoveg: 'Jó' };
  if (pct >= 55) return { jegy: 3, szoveg: 'Közepes' };
  if (pct >= 40) return { jegy: 2, szoveg: 'Elégséges' };
  return { jegy: 1, szoveg: 'Elégtelen' };
}

// ════════════════════════════════════════════════════════════════════════════
// SEGÉDFÜGGVÉNYEK
// ════════════════════════════════════════════════════════════════════════════

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickOne(pool, recentIds) {
  const preferred = pool.filter(q => !recentIds.includes(q.id));
  const src = preferred.length > 0 ? preferred : pool;
  return src[Math.floor(Math.random() * src.length)];
}

function drawQuestions() {
  const recentIds = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  const drawn = [];
  for (const cfg of DRAW_CONFIG) {
    const q = pickOne(cfg.qs, recentIds);
    drawn.push({ ...q, topicLabel: cfg.label });
  }
  // Keverés hogy ne legyen mindig ugyanolyan sorrend
  return shuffle(drawn);
}

// ════════════════════════════════════════════════════════════════════════════
// KVÍZ ÁLLAPOT
// ════════════════════════════════════════════════════════════════════════════

const TIMER_SECONDS = 30 * 60; // 30 perc

let questions    = [];
let shuffledOpts = [];   // shuffled options per question index
let remaining    = [];   // question indices yet to be answered (front = current)
let skippedOnce  = new Set(); // indices already skipped once
let answers      = {};   // questionIdx → selectedOptIdx
let selectedOpt  = null; // currently selected option in UI
let startTime    = null; // Date.now() at quiz start
let timerSecondsLeft = TIMER_SECONDS;
let timerInterval    = null;

function initQuiz() {
  questions    = drawQuestions();
  shuffledOpts = questions.map(q => shuffle(q.opts));
  remaining    = questions.map((_, i) => i); // [0,1,...,14]
  skippedOnce  = new Set();
  answers      = {};
  selectedOpt  = null;
  startTime    = Date.now();
  startTimer();
  showCurrentQuestion();
}

// ════════════════════════════════════════════════════════════════════════════
// TIMER
// ════════════════════════════════════════════════════════════════════════════

function startTimer() {
  timerSecondsLeft = TIMER_SECONDS;
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timerSecondsLeft--;
    updateTimerDisplay();
    if (timerSecondsLeft <= 0) {
      clearInterval(timerInterval);
      // Kihagyott kérdésekre üres választ rögzítünk
      remaining.forEach(idx => { if (!(idx in answers)) answers[idx] = null; });
      showResults();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
}

function updateTimerDisplay() {
  const el = document.getElementById('timer-display');
  if (!el) return;
  const m = Math.floor(timerSecondsLeft / 60);
  const s = timerSecondsLeft % 60;
  el.textContent = String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
  el.classList.remove('warning','danger');
  if (timerSecondsLeft <= 60)       el.classList.add('danger');
  else if (timerSecondsLeft <= 300) el.classList.add('warning');
}

function elapsedSeconds() {
  return Math.round((Date.now() - startTime) / 1000);
}

// ════════════════════════════════════════════════════════════════════════════
// MEGJELENÍTÉS
// ════════════════════════════════════════════════════════════════════════════

function showCurrentQuestion() {
  const idx  = remaining[0];
  const q    = questions[idx];
  const opts = shuffledOpts[idx];
  selectedOpt = null;

  // Progress: hány kérdést válaszoltunk meg eddig
  const answeredCount = Object.keys(answers).length;
  const pct = Math.round((answeredCount / TOTAL_Q) * 100);
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-label').textContent = answeredCount + ' / ' + TOTAL_Q;
  document.getElementById('q-num').textContent = (answeredCount + 1) + ' / ' + TOTAL_Q;
  document.getElementById('q-topic').textContent = q.topicLabel;
  document.getElementById('q-text').textContent = q.q;

  // Visszatérő kérdés badge
  const badge = document.getElementById('q-skipped-badge');
  badge.classList.toggle('hidden', !skippedOnce.has(idx));

  // Kép
  const imgWrap = document.getElementById('q-image');
  const imgEl   = document.getElementById('q-img-el');
  if (q.image) { imgEl.src = q.image; imgEl.alt = q.imgAlt || 'kérdéshez tartozó kép'; imgWrap.classList.remove('hidden'); }
  else          { imgWrap.classList.add('hidden'); }

  // Opciók
  const container = document.getElementById('mc-options');
  container.innerHTML = '';
  opts.forEach((opt, i) => {
    const div = document.createElement('div');
    div.className = 'mc-option';
    div.innerHTML = `
      <input type="radio" name="mc" id="opt${i}">
      <label class="mc-option-text" for="opt${i}">${opt}</label>
    `;
    div.addEventListener('click', () => selectOption(i));
    container.appendChild(div);
  });

  updateButtons();
}

function selectOption(optIdx) {
  selectedOpt = optIdx;
  document.querySelectorAll('.mc-option').forEach((el, i) => {
    el.classList.toggle('selected', i === optIdx);
    el.querySelector('input').checked = i === optIdx;
  });
  updateButtons();
}

function updateButtons() {
  const idx     = remaining[0];
  const isLast  = remaining.length === 1;
  const alreadySkipped = skippedOnce.has(idx);
  const canSkip = !alreadySkipped && remaining.length > 1;

  const btnNext  = document.getElementById('btn-next');
  const btnSkip  = document.getElementById('btn-skip');
  const skipInfo = document.getElementById('skip-info');

  btnNext.disabled = selectedOpt === null;
  btnNext.innerHTML = isLast
    ? '<i class="fas fa-flag-checkered"></i> Befejezés'
    : 'Következő <i class="fas fa-arrow-right"></i>';

  btnSkip.disabled = !canSkip;
  btnSkip.style.opacity = canSkip ? '1' : '0.4';

  // Kihagyott kérdések számlálója
  const skippedLeft = remaining.slice(1).filter(i => skippedOnce.has(i)).length;
  skipInfo.textContent = skippedLeft > 0 ? skippedLeft + ' kihagyott kérdés vár' : '';
}

function skipQuestion() {
  const idx = remaining[0];
  skippedOnce.add(idx);
  remaining.shift();   // levesszük az elejéről
  remaining.push(idx); // a végére rakjuk
  showCurrentQuestion();
}

let feedbackPending = false;

function nextQuestion() {
  if (selectedOpt === null || feedbackPending) return;
  const idx = remaining.shift(); // megválaszolt kérdés
  answers[idx] = selectedOpt;

  // Rövid visszajelzés: a kiválasztott válasz zöld (jó) vagy piros (rossz), rossznál a helyes is zöld
  const opts = shuffledOpts[idx];
  document.querySelectorAll('.mc-option').forEach((el, i) => {
    el.classList.remove('selected');
    if (opts[i] === questions[idx].ans) el.classList.add('correct');
    else if (i === selectedOpt) el.classList.add('wrong');
    el.style.pointerEvents = 'none';
  });
  feedbackPending = true;
  document.getElementById('btn-next').disabled = true;
  document.getElementById('btn-skip').disabled = true;

  setTimeout(() => {
    feedbackPending = false;
    // Közben lejárhatott az idő – akkor már az eredmény látszik
    if (document.getElementById('result-screen').style.display === 'block') return;
    if (remaining.length === 0) {
      stopTimer();
      showResults();
    } else {
      showCurrentQuestion();
    }
  }, 1000);
}

// ════════════════════════════════════════════════════════════════════════════
// EREDMÉNYEK
// ════════════════════════════════════════════════════════════════════════════

function showResults() {
  document.getElementById('quiz-screen').style.display = 'none';
  document.getElementById('result-screen').style.display = 'block';
  document.getElementById('progress-fill').style.width = '100%';
  document.getElementById('progress-label').textContent = TOTAL_Q + ' / ' + TOTAL_Q;

  let correct = 0;
  const usedIds = [];

  questions.forEach((q, i) => {
    usedIds.push(q.id);
    const selectedIdx = answers[i]; // null = nem válaszolt (lejárt az idő)
    if (selectedIdx === null || selectedIdx === undefined) return;
    const selectedText = shuffledOpts[i][selectedIdx];
    if (selectedText === q.ans) correct++;
  });

  // Legutóbbi kérdések mentése
  localStorage.setItem(RECENT_KEY, JSON.stringify(usedIds));

  // Eltelt idő
  const elapsedSec = elapsedSeconds();
  const elapsedMin = Math.floor(elapsedSec / 60);
  const elapsedSecRem = elapsedSec % 60;
  const elapsedStr = elapsedMin + ' perc ' + elapsedSecRem + ' mp';

  const points = correct * POINTS_PER_Q;
  const pct = Math.round((points / MAX_POINTS) * 100);
  const grade = calcGrade(pct);
  const megfelelt = pct >= 40;

  document.getElementById('result-score').textContent = points + ' / ' + MAX_POINTS + ' pont';
  document.getElementById('stat-correct').textContent = correct;
  document.getElementById('stat-wrong').textContent = TOTAL_Q - correct;

  const gradeColors = { 5:'#22c55e', 4:'#84cc16', 3:'#fbbf24', 2:'#f97316', 1:'#ef4444' };
  document.getElementById('result-grade').textContent = grade.jegy + ' – ' + grade.szoveg;
  document.getElementById('result-grade').style.color = gradeColors[grade.jegy];
  document.getElementById('result-pass').textContent = megfelelt ? 'Megfelelt' : 'Nem felelt meg';
  document.getElementById('result-pass').style.color = megfelelt ? '#22c55e' : '#ef4444';
  document.getElementById('result-sub').textContent = pct + '% – ' + correct + ' helyes válasz ' + TOTAL_Q + '-ből';
  document.getElementById('result-time').textContent = 'Megoldási idő: ' + elapsedStr;

  setTimeout(() => {
    document.getElementById('result-bar').style.width = pct + '%';
  }, 100);

  // Eredmény mentése localStorage-ba (admin felület)
  const userRaw = sessionStorage.getItem('kandoUser');
  const user = userRaw ? JSON.parse(userRaw) : {};
  const entry = {
    nev: user.nev || 'Ismeretlen',
    email: user.email || '',
    datum: new Date().toISOString(),
    helyes: correct,
    osszes: TOTAL_Q,
    pont: points,
    maxPont: MAX_POINTS,
    szazalek: pct,
    jegy: grade.jegy,
    jegySzoveg: grade.szoveg,
    megfelelt: megfelelt,
    idoMp: elapsedSec
  };
  const prev = JSON.parse(localStorage.getItem(RESULTS_KEY) || '[]');
  prev.unshift(entry);
  if (prev.length > 200) prev.length = 200;
  localStorage.setItem(RESULTS_KEY, JSON.stringify(prev));

  // Backend mentés
  try {
    fetch('https://agazati.up.railway.app/api/quiz-result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nev: entry.nev, email: entry.email,
        osztaly: user.osztaly || '', csoport: user.csoport || '',
        tipus: 'interaktiv',
        pont: points, maxPont: MAX_POINTS, szazalek: pct,
        jegy: grade.jegy, idoMp: elapsedSec
      })
    });
  } catch(e) { /* silent fail */ }

  // Kérdések listája
  const list = document.getElementById('result-list');
  list.innerHTML = '';
  questions.forEach((q, i) => {
    const selectedIdx = answers[i];
    const notAnswered  = selectedIdx === null || selectedIdx === undefined;
    const selectedText = notAnswered ? null : shuffledOpts[i][selectedIdx];
    const isCorrect    = !notAnswered && selectedText === q.ans;

    const div = document.createElement('div');
    div.className = 'result-item ' + (isCorrect ? 'ok' : 'fail');
    div.innerHTML = `
      <div class="result-item-top">
        <span class="result-item-icon">${isCorrect
          ? '<i class="fas fa-check" style="color:var(--green)"></i>'
          : '<i class="fas fa-times" style="color:var(--red)"></i>'}</span>
        <span class="result-item-q">${q.q}</span>
        <span class="result-item-topic">${q.topicLabel}</span>
      </div>
      <div class="result-item-ans">
        ${notAnswered
          ? `<span style="color:var(--muted)">Nem válaszolt (lejárt az idő)</span> &nbsp;|&nbsp; Helyes: <span class="correct-ans">${q.ans}</span>`
          : isCorrect
            ? `Helyes válasz: <span class="correct-ans">${q.ans}</span>`
            : `Te: <span class="wrong-ans">${selectedText}</span> &nbsp;|&nbsp; Helyes: <span class="correct-ans">${q.ans}</span>`
        }
      </div>
    `;
    list.appendChild(div);
  });
}

// ════════════════════════════════════════════════════════════════════════════
// INDÍTÁS
// ════════════════════════════════════════════════════════════════════════════

initQuiz();
