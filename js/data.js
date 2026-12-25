/* KalandSziget – tananyag (tiszta adat, DOM nélkül; a böngésző és a Node is ezt használja). */
(function (root) {
'use strict';
const lines = s => s.trim().split('\n').map(x => x.trim()).filter(Boolean);
const rows = s => lines(s).map(l => l.split('|').map(x => x.trim()));

/* ---------- Képes szavak. Minden csoport első 12 szava egyben matrica is. ---------- */
const GROUPS = [
 {id:'farm',  name:'Tanya',        icon:'🐮', bg:'#fff0c9', cat:'állat', w:'kutya 🐶,macska 🐱,ló 🐴,tehén 🐮,malac 🐷,tyúk 🐔,kakas 🐓,csibe 🐤,kacsa 🦆,bárány 🐑,kecske 🐐,nyúl 🐰,egér 🐭,pulyka 🦃'},
 {id:'forest',name:'Erdő',         icon:'🦊', bg:'#dff5d5', cat:'állat', w:'róka 🦊,medve 🐻,farkas 🐺,őz 🦌,mókus 🐿️,sün 🦔,bagoly 🦉,borz 🦡,béka 🐸,denevér 🦇,kígyó 🐍,mosómedve 🦝'},
 {id:'wild',  name:'Dzsungel',     icon:'🦁', bg:'#ffe5c4', cat:'állat', w:'oroszlán 🦁,tigris 🐯,elefánt 🐘,zsiráf 🦒,zebra 🦓,majom 🐵,panda 🐼,víziló 🦛,teve 🐪,kenguru 🦘,krokodil 🐊,papagáj 🦜,gorilla 🦍,koala 🐨,orrszarvú 🦏,lajhár 🦥'},
 {id:'sea',   name:'Tenger',       icon:'🐬', bg:'#d3efff', cat:'állat', w:'hal 🐟,delfin 🐬,bálna 🐳,cápa 🦈,polip 🐙,rák 🦀,teknős 🐢,pingvin 🐧,kagyló 🐚,tintahal 🦑,homár 🦞,vidra 🦦'},
 {id:'meadow',name:'Virágos rét',  icon:'🦋', bg:'#e6f8c9', cat:'állat', w:'méh 🐝,lepke 🦋,katica 🐞,hangya 🐜,csiga 🐌,hernyó 🐛,pók 🕷️,tücsök 🦗,madár 🐦,sas 🦅,hattyú 🦢,páva 🦚,flamingó 🦩,szúnyog 🦟'},
 {id:'fruit', name:'Gyümölcsöskert',icon:'🍓', bg:'#ffe0e4', cat:'gyümölcs', w:'alma 🍎,körte 🍐,narancs 🍊,citrom 🍋,banán 🍌,dinnye 🍉,szőlő 🍇,eper 🍓,cseresznye 🍒,barack 🍑,ananász 🍍,kivi 🥝,mangó 🥭,kókusz 🥥'},
 {id:'veg',   name:'Konyhakert',   icon:'🥕', bg:'#ddf3cf', cat:'zöldség', w:'paradicsom 🍅,uborka 🥒,kukorica 🌽,répa 🥕,hagyma 🧅,krumpli 🥔,brokkoli 🥦,paprika 🌶️,saláta 🥬,padlizsán 🍆,fokhagyma 🧄,avokádó 🥑'},
 {id:'sweet', name:'Cukrászda',    icon:'🍩', bg:'#ffe3f1', cat:'étel', w:'torta 🎂,fagyi 🍦,fánk 🍩,süti 🍪,csoki 🍫,cukorka 🍬,nyalóka 🍭,méz 🍯,palacsinta 🥞,muffin 🧁,kifli 🥐,perec 🥨'},
 {id:'food',  name:'Konyha',       icon:'🍕', bg:'#fff3cf', cat:'étel', w:'kenyér 🍞,sajt 🧀,tojás 🥚,tej 🥛,hamburger 🍔,pizza 🍕,szendvics 🥪,tészta 🍝,rizs 🍚,leves 🍲,vaj 🧈,tea 🍵,hús 🍖,só 🧂'},
 {id:'cars',  name:'Járművek',     icon:'🚗', bg:'#dde9ff', cat:'jármű', w:'autó 🚗,busz 🚌,vonat 🚂,hajó 🚢,repülő ✈️,helikopter 🚁,bicikli 🚲,motor 🏍️,traktor 🚜,taxi 🚕,mentő 🚑,roller 🛴,villamos 🚊,kamion 🚚,űrhajó 🚀,csónak 🛶,vitorlás ⛵,dzsip 🚙'},
 {id:'toys',  name:'Játékbolt',    icon:'🧸', bg:'#ffe9d2', cat:'', w:'maci 🧸,labda ⚽,lufi 🎈,robot 🤖,kocka 🎲,ajándék 🎁,jojó 🪀,kirakó 🧩,szánkó 🛷,cirkusz 🎪,körhinta 🎠,korcsolya ⛸️,kupa 🏆,érem 🏅,íj 🏹'},
 {id:'wear',  name:'Ruhatár',      icon:'👗', bg:'#eee2ff', cat:'ruha', w:'sapka 🧢,póló 👕,nadrág 👖,ruha 👗,cipő 👟,csizma 👢,zokni 🧦,kesztyű 🧤,sál 🧣,kabát 🧥,kalap 👒,szandál 👡,ing 👔'},
 {id:'home',  name:'Otthon',       icon:'🏠', bg:'#fde8d8', cat:'', w:'ház 🏠,ágy 🛏️,ajtó 🚪,kulcs 🔑,lámpa 💡,óra ⏰,telefon 📱,tévé 📺,kád 🛁,szappan 🧼,kosár 🧺,gyertya 🕯️,szék 🪑,seprű 🧹,kanál 🥄,kés 🔪,szivacs 🧽,doboz 📦,lakat 🔒,rádió 📻'},
 {id:'school',name:'Iskola',       icon:'📕', bg:'#dcf0ff', cat:'', w:'iskola 🏫,könyv 📕,ceruza ✏️,olló ✂️,toll 🖊️,ecset 🖌️,füzet 📓,hátizsák 🎒,földgömb 🌍,nagyító 🔍,vonalzó 📏,naptár 📅,térkép 🗺️,mikroszkóp 🔬,távcső 🔭,mágnes 🧲'},
 {id:'art',   name:'Művészet',     icon:'🎸', bg:'#f5e2ff', cat:'hangszer', w:'dob 🥁,gitár 🎸,hegedű 🎻,trombita 🎺,zongora 🎹,szaxofon 🎷,csengő 🔔,mikrofon 🎤,fülhallgató 🎧,festék 🎨,film 🎬,színház 🎭'},
 {id:'sky',   name:'Égbolt',       icon:'🌈', bg:'#d9e6ff', cat:'', w:'nap ☀️,hold 🌙,csillag ⭐,felhő ☁️,eső 🌧️,hó ❄️,villám ⚡,szivárvány 🌈,tűz 🔥,víz 💧,jég 🧊,hóember ⛄,szél 💨'},
 {id:'nature',name:'Természet',    icon:'🌳', bg:'#d6f3dc', cat:'', w:'fa 🌳,fenyő 🌲,pálma 🌴,virág 🌼,rózsa 🌹,tulipán 🌷,napraforgó 🌻,kaktusz 🌵,gomba 🍄,levél 🍁,hegy ⛰️,sziget 🏝️,tenger 🌊,vulkán 🌋,tó 🏞️,gesztenye 🌰,lóhere 🍀'},
 {id:'city',  name:'Város',        icon:'🏰', bg:'#e6e9f7', cat:'épület', w:'vár 🏰,kórház 🏥,bolt 🏪,templom ⛪,gyár 🏭,stadion 🏟️,posta 🏤,sátor ⛺,híd 🌉,torony 🗼,út 🛣️,szökőkút ⛲'},
 {id:'jobs',  name:'Foglalkozások',icon:'👩‍🚒', bg:'#ffeadb', cat:'foglalkozás', w:'orvos 👩‍⚕️,tanár 👩‍🏫,tűzoltó 👩‍🚒,rendőr 👮,szakács 👩‍🍳,űrhajós 👩‍🚀,pilóta 👩‍✈️,szerelő 👩‍🔧,festő 👩‍🎨,énekes 👩‍🎤,gazda 👩‍🌾,tudós 👩‍🔬'},
 {id:'tale',  name:'Mesevilág',    icon:'🦄', bg:'#f1e0ff', cat:'', w:'herceg 🤴,hercegnő 👸,varázsló 🧙,tündér 🧚,sellő 🧜‍♀️,sárkány 🐉,egyszarvú 🦄,dinoszaurusz 🦕,szellem 👻,űrlény 👽,korona 👑,gyémánt 💎,bohóc 🤡,mikulás 🎅'},
 {id:'body',  name:'Testünk',      icon:'✋', bg:'#ffe6d6', cat:'testrész', extra:true, w:'kéz ✋,láb 🦶,fül 👂,orr 👃,száj 👄,fog 🦷,szív ❤️,szem 👁️'},
 {id:'misc',  name:'Egyéb',        icon:'🎉', bg:'#eeeeee', cat:'', extra:true, w:'gyűrű 💍,ünnep 🎉,esernyő ☂️,zászló 🚩,lyuk 🕳️,ujj ☝️,táska 👜,pénz 💰,kép 🖼️,horgony ⚓,csont 🦴,baba 👶,edzés 🏋️,szemüveg 👓'}
];
/* Szavak, amelyek a „Melyik hangszer / épület?” kérdésben félrevezetők lennének. */
const NOT_TYPICAL = new Set(['csengő','mikrofon','fülhallgató','festék','film','színház','sátor','híd','torony','út','szökőkút','avokádó','paprika','kagyló','hattyú']);
const WORDS = [];
GROUPS.forEach(g => { g.words = g.w.split(',').map((x, i) => { const [w, e] = x.split(' '); const o = {w, e, g: g.id, cat: NOT_TYPICAL.has(w) ? '' : g.cat, rawCat: g.cat, sticker: !g.extra && i < 12}; WORDS.push(o); return o; }); delete g.w; });
const BY = Object.fromEntries(WORDS.map(o => [o.w, o]));
/* Összetétel vagy kettőshangzó miatt az egyszerű szabály rosszul választaná el őket. */
const NO_SYLLABLE = new Set(['autó','dinoszaurusz','tűzoltó','rendőr','szemüveg','edzés','hattyú','hóember','koala']);

/* ---------- Betűk tanítási sorrendben: [betű, neve kimondva, példaszó] ---------- */
const LETTERS = rows(`
a|a|alma
i|i|iskola
m|em|maci
ó|ó|óra
l|el|labda
t|té|torta
e|e|eper
s|es|sapka
p|pé|panda
á|á|ágy
k|ká|kutya
n|en|nap
é|é|érem
r|er|róka
v|vé|vonat
o|o|olló
h|há|hal
d|dé|dob
ö|ö|ököl
b|bé|banán
f|ef|fa
u|u|uborka
g|gé|gomba
z|zé|zebra
ő|ő|őz
sz|esz|szív
j|jé|jég
ú|ú|út
cs|csé|csiga
c|cé|cipő
ü|ü|ünnep
gy|gyé|gyertya
ny|eny|nyúl
í|í|íj
zs|zsé|zsiráf
ű|ű|űrhajó
ty|tyé|tyúk
ly|elipszilon|lyuk
dz|dzé|edzés
dzs|dzsé|dzsip`);
const LETTER_EMOJI = {ököl: '✊'};

/* ---------- Ellentétek, rokon értelmű szavak, rímek ---------- */
const OPPOSITES = rows(`
nagy|kicsi
hosszú|rövid
magas|alacsony
gyors|lassú
hideg|meleg
sötét|világos
nappal|éjszaka
jó|rossz
szép|csúnya
vidám|szomorú
kövér|sovány
vastag|vékony
erős|gyenge
nehéz|könnyű
kemény|puha
száraz|nedves
tiszta|piszkos
új|régi
fiatal|öreg
tele|üres
nyitva|zárva
fent|lent
kint|bent
elöl|hátul
közel|távol
jobb|bal
korán|későn
első|utolsó
több|kevesebb
hangos|halk
éhes|jóllakott
bátor|gyáva
okos|buta
szorgalmas|lusta
gazdag|szegény
édes|keserű
barát|ellenség
kérdez|válaszol
ad|kap
nevet|sír
elalszik|felébred
felmegy|lemegy
bemegy|kimegy
kinyit|becsuk
felvesz|levesz
elveszít|megtalál
emlékszik|elfelejt
épít|rombol
vesz|elad
igaz|hamis
egyenes|görbe
széles|keskeny
mély|sekély
sima|érdes
éles|tompa
ritka|gyakori
mindig|soha
előtt|után
alatt|felett
szeret|utál`);
const SYNONYMS = rows(`
kutya|eb
okos|értelmes
boldog|vidám
szép|gyönyörű
gyors|sebes
beszél|társalog
fut|szalad
fél|retteg
nagy|hatalmas
kicsi|apró
eszik|falatozik
autó|kocsi
bicikli|kerékpár
krumpli|burgonya
mérges|dühös
szomorú|bánatos
bátor|merész
fáradt|kimerült
siet|rohan
kiabál|ordít
lepke|pillangó
nyúl|nyuszi
medve|maci
orvos|doktor
segít|támogat
ijesztő|félelmetes
furcsa|különös
buta|ostoba
híres|neves
vihar|zivatar
bolt|üzlet
lány|leány
repül|száll
ugrik|szökell
dob|hajít
sír|zokog`);
const RHYMES = rows(`
hal|dal
alma|halma
ló|jó
hó|tó
ház|váz
virág|világ
róka|móka
méz|kéz
nap|kap
csiga|biga
szék|kék
szív|ív
sár|vár
kör|sör
pók|csók
mák|rák
kabát|barát
tűz|fűz
kert|nyert
kenyér|tenyér
bab|hab
láb|báb
kép|szép
cső|eső
kerek|gyerek
sapka|lapka
görög|dörög
pattog|kattog
szalad|marad
hinta|minta
gomba|bomba
gomb|lomb
mackó|zacskó
bokor|csokor
lánc|tánc
narancs|parancs
holló|olló
csont|pont
ágy|lágy`);

/* ---------- Beszélő állatok, találós kérdések ---------- */
const SOUNDS = rows(`
ugat|kutya
nyávog|macska
nyerít|ló
bőg|tehén
röfög|malac
kukorékol|kakas
kotkodácsol|tyúk
hápog|kacsa
béget|bárány
mekeg|kecske
brekeg|béka
csipog|csibe
huhog|bagoly
cincog|egér
zümmög|méh
sziszeg|kígyó
brummog|medve
trombitál|elefánt
makog|majom
ciripel|tücsök`);
const RIDDLES = rows(`
Savanyú, sárga gyümölcs.|citrom
Hosszú, sárga gyümölcs. A majom is szereti.|banán
Piros, édes, és apró magok vannak rajta.|eper
Kívül zöld, belül piros, nyáron hűsítő.|dinnye
Narancssárga zöldség. A nyuszi kedvence.|répa
Ha felvágod, könnyezik a szemed.|hagyma
A méhek készítik, és nagyon édes.|méz
Fehér ital. A tehén adja.|tej
Tölcsérben kapod, és nyáron gyorsan elolvad.|fagyi
Születésnapon gyertya ég rajta.|torta
Sajt és paradicsom van rajta, és kerek.|pizza
A tyúk tojja.|tojás
Lyukas, sárga, és az egér imádja.|sajt
A pék süti, és szeletelve esszük.|kenyér
Hosszú a nyaka, és a fák leveleit eszi.|zsiráf
Ormánya van, és nagyon nagy.|elefánt
Csíkos, és úgy néz ki, mint egy ló.|zebra
Az állatok királya, nagy sörénye van.|oroszlán
Banánt eszik, és ágról ágra ugrál.|majom
Vörös a bundája, és nagyon ravasz.|róka
Télen alszik, és szereti a mézet.|medve
Tüskés a háta, és összegömbölyödik.|sün
Mogyorót gyűjt, és bolyhos a farka.|mókus
Éjjel huhog, nappal alszik.|bagoly
Zöld, ugrál, és azt mondja: brekeke.|béka
A hátán hordja a házát, és nagyon lassan mászik.|csiga
Piros, és fekete pöttyök vannak rajta.|katica
Hálót sző, és nyolc lába van.|pók
Virágról virágra száll, és színes a szárnya.|lepke
Nyolc karja van, és a tengerben él.|polip
Páncélja van, és nagyon lassan jár.|teknős
A jégen él, fekete és fehér.|pingvin
Hasán zsebe van, abban hordja a kicsinyét.|kenguru
Púpja van, és a sivatagban él.|teve
Fekete-fehér, és bambuszt eszik.|panda
Színes madár, és meg tud tanulni beszélni.|papagáj
A tenger legnagyobb állata.|bálna
Okos tengeri állat, ugrál a hullámok között.|delfin
Nagyon szorgalmas, apró rovar. Bolyban lakik.|hangya
Hajnalban felébreszti a tanyát.|kakas
Gyapjút ad nekünk.|bárány
Lovagolni lehet rajta.|ló
Ha esik az eső, ez alatt nem ázol meg.|esernyő
Nappal ragyog az égen, és melegít.|nap
Éjszaka világít az égen, néha csak egy sarló.|hold
Hét színe van, és eső után látod.|szivárvány
Hóból készül, és répa az orra.|hóember
Fehér, hideg, és télen hullik.|hó
Szúrós növény, a sivatagban él.|kaktusz
Kalapja van, de nincs feje. Az erdőben nő.|gomba
Síneken jár, és sok kocsija van.|vonat
Két kereke van, és pedállal hajtod.|bicikli
Szárnya van, de nem madár. Utasokat visz.|repülő
A gazda ezzel dolgozik a földön.|traktor
Szirénázik, és kórházba viszi a beteget.|mentő
A világűrbe repül.|űrhajó
A vízen úszik, és utasokat visz.|hajó
Ezzel nyitod ki az ajtót.|kulcs
Megmutatja, mennyi az idő.|óra
Ebben alszol éjszaka.|ágy
Ezzel vágod el a papírt.|olló
Lapjai vannak, és meséket olvasol belőle.|könyv
Ezzel rajzolsz és írsz, és hegyezni kell.|ceruza
Hátadon viszed az iskolába.|hátizsák
Ezzel látod nagyobbnak az apró dolgokat.|nagyító
Habzik, és ezzel mosol kezet.|szappan
Ezzel söprik fel a padlót.|seprű
A fejedre veszed, hogy ne fázz.|sapka
A nyakadra tekered télen.|sál
A kezedre húzod télen.|kesztyű
A lábadra húzod a cipő alá.|zokni
Hat húrja van, és pengetni kell.|gitár
Két pálcával ütöd, és hangosan szól.|dob
Fekete és fehér billentyűi vannak.|zongora
Kerek, gurul, és rúgni lehet.|labda
Levegővel fújod fel, és könnyen kipukkad.|lufi
Ezen csúszol le a havas dombról.|szánkó
Meggyógyítja a betegeket.|orvos
Eloltja a tüzet.|tűzoltó
Finom ételeket főz az étteremben.|szakács
Repülőgépet vezet.|pilóta
A világűrben dolgozik.|űrhajós
Az iskolában tanítja a gyerekeket.|tanár
Tüzet fúj, és a mesékben él.|sárkány
Szarv van a homlokán, és olyan, mint egy ló.|egyszarvú
Karácsony előtt ajándékot hoz a csizmádba.|mikulás
Félig lány, félig hal.|sellő
A király a fején hordja.|korona
Nagyon régen élt, óriási állat.|dinoszaurusz
Itt laknak a hercegek és a hercegnők.|vár
A beteg emberek itt gyógyulnak meg.|kórház
Ezen kelsz át a folyó felett.|híd
Ezzel szagolsz.|orr
Ezzel hallasz.|fül
Ezzel látsz.|szem
Ezt mosod meg reggel és este a szádban.|fog`);

/* ---------- Mondatkiegészítés: eleje | helyes vége | rossz végek ---------- */
const FILL = rows(`
A madár az égen|repül|olvas|főz
A hal a vízben|úszik|biciklizik|énekel
A kutya hangosan|ugat|nyávog|röfög
A baba az ágyban|alszik|vezet|főz
Anya finom ebédet|főz|olvas|énekel
A gyerekek a játszótéren|játszanak|alszanak|főznek
Télen az égből hull a|hó|homok|virág
Reggel megmosom a|fogam|könyvem|lámpám
A nap nappal|süt|alszik|esik
Éjszaka ragyognak a|csillagok|virágok|autók
A tűz nagyon|forró|hideg|nedves
A jég nagyon|hideg|forró|puha
A cukor|édes|savanyú|csípős
A citrom|savanyú|csípős|kék
Az elefánt nagyon|nagy|kicsi|könnyű
A csiga nagyon|lassú|gyors|magas
A könyvet|olvassuk|megesszük|megisszuk
A tejet|megisszuk|olvassuk|felvesszük
A kabátot|felvesszük|megesszük|megisszuk
Az ollóval papírt|vágunk|iszunk|eszünk
Ősszel lehullanak a|levelek|csillagok|házak
Tavasszal kinyílnak a|virágok|könyvek|cipők
Az autó az úton|megy|úszik|repül
A hajó a tengeren|úszik|repül|fut
A fán piros|almák vannak|autók vannak|halak vannak
Ha beteg vagyok, elmegyek az|orvoshoz|állatkertbe|uszodába
Ha szomjas vagyok,|iszom|alszom|olvasok
Ha éhes vagyok,|eszem|futok|rajzolok
Ha fáradt vagyok,|lefekszem|ugrálok|kiabálok
Ha fázom,|kabátot veszek fel|fagyit eszem|kinyitom az ablakot
Ha esik az eső, kinyitom az|esernyőt|ajándékot|ablakot
Az iskolában írni és olvasni|tanulunk|alszunk|úszunk
A boltban kenyeret|veszünk|ültetünk|olvasunk
A kertész megöntözi a|virágokat|könyveket|cipőket
A tűzoltó eloltja a|tüzet|vizet|napot
A tehén füvet|eszik|olvas|rajzol
A nyúl nagyokat|ugrik|repül|úszik
A pók hálót|sző|eszik|épít
A madár fészket|rak|főz|olvas
A méh mézet|gyűjt|rajzol|rúg
Az ajtót kulccsal|nyitjuk|esszük|mossuk
Este megnézem a|csillagokat|ebédet|fülemet
A focista belerúg a|labdába|felhőbe|levesbe
A zenész gitáron|játszik|alszik|főz
A postás levelet|hoz|eszik|ültet
A pék kenyeret|süt|varr|olvas
A szabó ruhát|varr|süt|iszik
A hernyóból lepke|lesz|eszik|fut
A tojásból csibe|kel ki|megy el|esik le
A magból növény|nő|fut|beszél
Télen szánkózunk a|dombon|tengeren|felhőn
Nyáron fürdünk a|tóban|hóban|könyvben
Mielőtt átmegyek az úton,|körülnézek|becsukom a szemem|leülök
Ha elestem, és fáj a térdem,|segítséget kérek|elbújok|tovább futok
Ha valaki segít nekem, azt mondom:|köszönöm|bocsánat|jó éjszakát
Ha véletlenül meglököm a barátomat, azt mondom:|bocsánat|köszönöm|jó étvágyat
Evés előtt azt mondjuk:|jó étvágyat|jó éjszakát|jó reggelt
Lefekvés előtt azt mondjuk:|jó éjszakát|jó étvágyat|jó napot
A könyvtárban|halkan beszélünk|hangosan éneklünk|focizunk
A buszon megvesszük a|jegyet|kormányt|kereket`);

/* ---------- Toldalékok: eleje_ vége | jó | rossz ---------- */
const SUFFIX = rows(`
Az alma az asztal_ van.|on|en|ön
A maci a doboz_ van.|ban|ben
A hal a víz_ úszik.|ben|ban
A madár a fá_ ül.|n|on|en
A könyv a polc_ áll.|on|en|ön
A kép a fal_ lóg.|on|en|ön
A gyerek a szék_ ül.|en|on|ön
A tej a hűtő_ van.|ben|ban
A csillag az ég_ ragyog.|en|on|ön
A kutya a kert_ játszik.|ben|ban
Az autó a garázs_ áll.|ban|ben
A ceruza a füzet_ fekszik.|en|on|ön
A sün az erdő_ él.|ben|ban
Anna a bolt_ megy.|ba|be
Bence a kert_ szalad.|be|ba
A nyúl az erdő_ fut.|be|ba
A gyerek az iskolá_ megy.|ba|be
Kinézek az ablak_.|on|en|ön
A cipő a föld_ van.|ön|on|en
A süti a tányér_ van.|on|en|ön
Rajzolok a ceruzá_.|val|vel
Írok a toll_.|al|el
Vágok az olló_.|val|vel
Eszem a kanál_.|lal|lel
Játszom a barátom_.|mal|mel
Anyá_ megyek a boltba.|val|vel
Utazom a vonat_.|tal|tel
A labda a pad alá gurult a kert_.|ben|ban
Levelet írok a nagymamá_.|nak|nek
Ajándékot adok Zsófi_.|nak|nek
Vizet adok a virág_.|nak|nek
Csontot adok a kutyá_.|nak|nek
Tejet adok a gyerek_.|nek|nak
A könyv_ mesét olvasok.|ből|ból
A kosár_ kiveszem az almát.|ból|ből
Kijövök a ház_.|ból|ből
Kijövök a kert_.|ből|ból
A levél leesik a fá_.|ról|ről
A maci leesik a szék_.|ről|ról
A macska leugrik az asztal_.|ról|ről
A busz_ sokan utaznak.|on|en|ön
Az iskolá_ sok gyerek tanul.|ban|ben
A tenger_ hajók úsznak.|en|on|ön
A felhő_ esik az eső.|ből|ból
Elmegyek a doktor_.|hoz|hez|höz
Odamegyek az ajtó_.|hoz|hez|höz
Odamegyek a szék_.|hez|hoz|höz
Odamegyek a tükör_.|höz|hoz|hez
Virágot viszek a tanár_.|nak|nek`);

/* ---------- Többes szám ---------- */
const PLURALS = rows(`
alma|almák
kutya|kutyák
macska|macskák
ház|házak
fa|fák
virág|virágok
könyv|könyvek
autó|autók
ló|lovak
madár|madarak
szék|székek
asztal|asztalok
gyerek|gyerekek
labda|labdák
kéz|kezek
láb|lábak
szem|szemek
fog|fogak
hal|halak
béka|békák
csillag|csillagok
felhő|felhők
hegy|hegyek
tojás|tojások
kenyér|kenyerek
egér|egerek
tehén|tehenek
levél|levelek
kanál|kanalak
pohár|poharak
út|utak
híd|hidak
tó|tavak
kő|kövek
nyúl|nyulak
körte|körték
eper|eprek
torta|torták
cipő|cipők
kabát|kabátok
sapka|sapkák
ajtó|ajtók
ablak|ablakok
kulcs|kulcsok
toll|tollak
füzet|füzetek
ceruza|ceruzák
hajó|hajók
vonat|vonatok
busz|buszok
tükör|tükrök
bokor|bokrok
majom|majmok
sátor|sátrak
barát|barátok
lány|lányok
fiú|fiúk
testvér|testvérek
tigris|tigrisek
róka|rókák`);

/* ---------- Összetett szavak, közmondások ---------- */
const COMPOUNDS = rows(`
hó|ember
víz|esés
jég|krém
cipő|fűző
kő|fal
fog|kefe
nap|szemüveg
kosár|labda
kézi|labda
könyv|tár
autó|busz
jég|csap
virág|cserép
hó|golyó
levél|szekrény
kert|kapu
madár|fészek
ajtó|kilincs
játszó|tér
szőlő|fürt
tojás|héj
tej|csoki
föld|gömb`);
const PROVERBS = rows(`
Aki mer,|az nyer.
Ki korán kel,|aranyat lel.
Lassan járj,|tovább érsz.
Sok kicsi|sokra megy.
Jó pap is|holtig tanul.
Aki másnak vermet ás,|maga esik bele.
Minden kezdet|nehéz.
Nem mind arany,|ami fénylik.
A hazug embert hamarabb utolérik,|mint a sánta kutyát.
Addig jár a korsó a kútra,|míg el nem törik.
Ajándék lónak|ne nézd a fogát.
Madarat tolláról,|embert barátjáról.
Amelyik kutya ugat,|az nem harap.
Nyugtával dicsérd|a napot.
Ép testben|ép lélek.
Sok beszédnek|sok az alja.
Nem esik messze az alma|a fájától.
Jobb ma egy veréb,|mint holnap egy túzok.
Éhes disznó|makkal álmodik.
Több szem|többet lát.`);

/* ---------- Színek, idő, szófajok ---------- */
const COLORS = {piros:'#ec4a4f', sárga:'#ffd43b', zöld:'#46b65a', kék:'#3f8fe8', fehér:'#ffffff', fekete:'#2b2b33', barna:'#8a5a35', lila:'#9458c9', rózsaszín:'#ff9cc2', szürke:'#9aa1ab', narancssárga:'#ff9330'};
const COLOR_OF = rows(`
banán|sárga
fű|zöld
hó|fehér
tűzoltóautó|piros
narancs|narancssárga
szén|fekete
csoki|barna
citrom|sárga
béka|zöld
eper|piros
malac|rózsaszín
elefánt|szürke
padlizsán|lila
tenger|kék
répa|narancssárga
tej|fehér
paradicsom|piros
uborka|zöld
medve|barna
egér|szürke`);
const DAYS = ['hétfő','kedd','szerda','csütörtök','péntek','szombat','vasárnap'];
const MONTHS = ['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
const SEASONS = ['tavasz','nyár','ősz','tél'];
const VERBS = 'fut,ugrik,eszik,iszik,alszik,olvas,ír,rajzol,énekel,táncol,úszik,repül,nevet,sír,főz,süt,mos,épít,játszik,tanul,beszél,néz,hallgat,siet,mászik'.split(',');
const ADJECTIVES = 'nagy,kicsi,piros,kék,szép,gyors,lassú,okos,vidám,szomorú,magas,alacsony,hideg,meleg,puha,kemény,új,régi,finom,édes,erős,tiszta,hosszú,rövid,kerek,bátor'.split(',');

/* ---------- Mondatok képpel, a legrövidebbtől a leghosszabbig ---------- */
const SENTENCES = rows(`
Ez egy alma.|alma
Ez egy ló.|ló
Ez egy maci.|maci
Itt egy hal.|hal
Süt a nap.|nap
Esik az eső.|eső
Esik a hó.|hó
A kutya ugat.|kutya
A cica dorombol.|macska
A béka ugrik.|béka
A madár repül.|madár
A hal úszik.|hal
A baba alszik.|baba
Megy a vonat.|vonat
Itt a labda.|labda
Finom a torta.|torta
Szól a dob.|dob
Ég a tűz.|tűz
Csörög az óra.|óra
Nyílik a virág.|virág
Lassú a csiga.|csiga
Száll a lepke.|lepke
Zümmög a méh.|méh
Huhog a bagoly.|bagoly
Piros az eper.|eper
Sárga a banán.|banán
Ragyog a csillag.|csillag
Világít a lámpa.|lámpa
Magas a hegy.|hegy
Meleg a kabát.|kabát
A róka az erdőben él.|róka
A tehén tejet ad.|tehén
A tyúk tojást tojik.|tyúk
A majom banánt eszik.|majom
A medve szereti a mézet.|medve
A pók hálót sző.|pók
A hajó a tengeren úszik.|hajó
A busz megáll a megállóban.|busz
A traktor a földön dolgozik.|traktor
Anna olvas egy könyvet.|könyv
Bence kinyitja az ajtót.|ajtó
Zsófi rúgja a labdát.|labda
Máté felveszi a sapkáját.|sapka
Anya finom levest főz.|leves
Apa autóval megy dolgozni.|autó
A nyuszi répát rágcsál.|nyúl
A gyertya fénye pislákol.|gyertya
A lufi elszállt az égbe.|lufi
Az ágyban puha a párna.|ágy
Télen hóembert építünk.|hóember
Eső után szivárvány látszik.|szivárvány
A kakas korán reggel kukorékol.|kakas
A zsiráf leveleket eszik a fáról.|zsiráf
A pingvin jól úszik a hideg vízben.|pingvin
A teknős lassan mászik a parton.|teknős
A sün tüskéi nagyon hegyesek.|sün
A mókus mogyorót gyűjt télre.|mókus
A tűzoltó gyorsan eloltja a tüzet.|tűzoltó
Az orvos megvizsgálja a beteget.|orvos
A szakács új levest kóstol a konyhában.|szakács
Az űrhajó a Hold felé repül.|űrhajó
A sárkány egy magas toronyban lakik.|sárkány
A hercegnő vidáman táncol a bálban.|hercegnő
Nagymama palacsintát süt nekünk vasárnap.|palacsinta
A piros esernyő megvéd az esőtől.|esernyő
Nyáron a tengerparton kagylót gyűjtünk.|kagyló
A gitár húrjait finoman kell pengetni.|gitár
Az elefánt az ormányával vizet spriccel.|elefánt
Este fogmosás után az ágyba bújok.|ágy
A hátizsákomban füzet és ceruza van.|hátizsák
A mentő gyorsan viszi a beteget a kórházba.|mentő
A papagáj hangosan ismételgeti a szavakat.|papagáj
A katica hátán hét fekete pötty van.|katica
A delfin nagyot ugrik a hullámok felett.|delfin
A biciklim kereke kilyukadt az úton.|bicikli
A nagyítóval megnézem az apró hangyát.|nagyító
Az oroszlán a fa árnyékában pihen délben.|oroszlán
A bagoly éjszaka vadászik, nappal pedig alszik.|bagoly
A gazda kora reggel megeteti az állatokat.|gazda
A kenguru a zsebében hordja a kicsinyét.|kenguru`);

/* ---------- Mini mesék: szöveg // kérdés | jó | rossz | rossz // ... ---------- */
const STORIES = lines(`
Anna a kertben van. Szed egy piros almát. Az alma nagyon finom.//Hol van Anna?|a kertben|az iskolában|a boltban//Mit szed Anna?|almát|virágot|körtét//Milyen színű az alma?|piros|zöld|sárga
Bence kutyája Bodri. Bodri szeret labdázni. Este a kosarában alszik.//Hogy hívják a kutyát?|Bodri|Bence|Buksi//Mit szeret Bodri?|labdázni|úszni|énekelni//Hol alszik Bodri?|a kosarában|az ágyban|a kertben
Ma esik az eső. Zsófi gumicsizmát húz. Vidáman ugrál a pocsolyában.//Milyen az idő?|esik az eső|süt a nap|esik a hó//Mit húz fel Zsófi?|gumicsizmát|szandált|papucsot//Hol ugrál Zsófi?|a pocsolyában|az ágyon|a homokban
A cica felmászott a fára. Nem tud lejönni. Apa létrát hoz, és segít neki.//Hová mászott a cica?|a fára|a tetőre|a székre//Ki segít a cicának?|apa|anya|a tűzoltó//Mit hoz apa?|létrát|kosarat|kötelet
Máté ma hétéves. Kap egy új biciklit. A tortán hét gyertya ég.//Hány éves Máté?|hét|öt|kilenc//Mit kap Máté?|biciklit|labdát|könyvet//Mi ég a tortán?|gyertya|csillag|lámpa
A nyuszi éhes volt. A kertben talált egy répát. Megosztotta a sünnel.//Milyen volt a nyuszi?|éhes|álmos|mérges//Mit talált a nyuszi?|répát|almát|gombát//Kivel osztotta meg?|a sünnel|a rókával|a medvével
Reggel hét óra van. Csörög az óra. Lili felkel, és megmossa a fogát.//Hány óra van?|hét óra|öt óra|kilenc óra//Mi csörög?|az óra|a telefon|a kulcs//Mit csinál Lili, miután felkel?|fogat mos|lefekszik|elbújik
A kis hajó a tavon úszik. A kapitány egy kacsa. A matróz egy béka.//Hol úszik a hajó?|a tavon|a tengeren|a kádban//Ki a kapitány?|egy kacsa|egy béka|egy hal//Ki a matróz?|egy béka|egy kacsa|egy egér
Nagymama palacsintát süt. Peti lekvárt ken rá. Együtt eszik meg az asztalnál.//Mit süt nagymama?|palacsintát|tortát|kenyeret//Mit ken rá Peti?|lekvárt|mézet|vajat//Hol esznek?|az asztalnál|a kertben|az ágyban
Tél van. A gyerekek hóembert építenek. Az orra répa, a kalapja egy vödör.//Milyen évszak van?|tél|nyár|ősz//Mit építenek a gyerekek?|hóembert|homokvárat|tornyot//Mi a hóember orra?|répa|gomb|alma
Dóri a könyvtárba megy. Kiválaszt egy mesekönyvet a sárkányokról. Otthon elolvassa a húgának.//Hová megy Dóri?|a könyvtárba|a moziba|a boltba//Miről szól a könyv?|a sárkányokról|az autókról|a virágokról//Kinek olvassa el?|a húgának|a kutyájának|a tanárnak
Marci elvesztette a kulcsát. Kereste a zsebében és a táskájában. Végül a cipőjében találta meg.//Mit vesztett el Marci?|a kulcsát|a sapkáját|a füzetét//Hol kereste először?|a zsebében|a cipőjében|az ágyban//Hol találta meg?|a cipőjében|a táskájában|a kertben
A kis csiga versenyezni akart a nyúllal. A nyúl elaludt a fa alatt. A csiga ért előbb a célba.//Kivel versenyzett a csiga?|a nyúllal|a sünnel|a kutyával//Mit csinált a nyúl?|elaludt|evett|úszott//Ki nyerte a versenyt?|a csiga|a nyúl|senki
Szombaton állatkertbe mentünk. Láttunk oroszlánt, zsiráfot és majmokat. Nekem a majmok tetszettek a legjobban.//Mikor mentek az állatkertbe?|szombaton|hétfőn|szerdán//Melyik állatot látták?|a zsiráfot|a delfint|a medvét//Mi tetszett a legjobban?|a majmok|az oroszlán|a zsiráf
Luca magot ültetett egy cserépbe. Minden nap megöntözte. Egy hét múlva kibújt egy zöld levélke.//Mit ültetett Luca?|magot|fát|virágot//Mit csinált minden nap?|megöntözte|megette|lerajzolta//Mi bújt ki a földből?|egy zöld levélke|egy piros alma|egy giliszta
A pék hajnalban kel. Friss kenyeret és kiflit süt. Reggelre finom illat van az utcában.//Mikor kel a pék?|hajnalban|délben|este//Mit süt a pék?|kenyeret és kiflit|pizzát és tortát|halat//Mi van reggel az utcában?|finom illat|nagy zaj|sok hó
Vili fél a sötétben. Apa egy kis csillag alakú lámpát ad neki. Azóta Vili nyugodtan alszik.//Mitől fél Vili?|a sötéttől|a kutyától|a vihartól//Mit kap Vili?|egy lámpát|egy macit|egy könyvet//Milyen alakú a lámpa?|csillag alakú|szív alakú|hold alakú
A két testvér várat épített homokból. Jött egy nagy hullám, és elmosta. Nevettek, és építettek egy újat.//Miből épült a vár?|homokból|hóból|kockából//Mi mosta el a várat?|egy hullám|az eső|egy kutya//Mit csináltak utána?|építettek egy újat|hazamentek|sírtak
Az erdőben eltévedt egy kis őz. A bagoly megmutatta neki az utat. Az őz hazatalált az anyukájához.//Ki tévedt el?|egy kis őz|egy bagoly|egy róka//Ki segített neki?|a bagoly|a medve|a nyúl//Kihez talált haza?|az anyukájához|a barátjához|a vadászhoz
Hanna zongorázni tanul. Eleinte nehéz volt neki. Sokat gyakorolt, és most már szépen játszik.//Mit tanul Hanna?|zongorázni|táncolni|úszni//Milyen volt eleinte?|nehéz|könnyű|unalmas//Miért játszik most szépen?|mert sokat gyakorolt|mert új a zongora|mert vasárnap van
Kati pénzt gyűjtött egy perselybe. Venni akart egy könyvet. Karácsonyra elég pénze lett, és megvette.//Mibe gyűjtött Kati?|egy perselybe|egy cipőbe|egy pohárba//Mit akart venni?|egy könyvet|egy labdát|egy ruhát//Mikorra lett elég pénze?|karácsonyra|húsvétra|nyárra
Viharos este volt. Elment az áram, és sötét lett. Anya gyertyát gyújtott, és mesét mondott.//Milyen este volt?|viharos|csendes|meleg//Miért lett sötét?|mert elment az áram|mert behunyta a szemét|mert reggel lett//Mit csinált anya?|mesét mondott|elaludt|főzött
A hangya egész nyáron dolgozott. A tücsök csak hegedült. Télen a hangyának volt mit ennie.//Mit csinált a hangya nyáron?|dolgozott|aludt|hegedült//Mit csinált a tücsök?|hegedült|dolgozott|főzött//Kinek volt télen mit ennie?|a hangyának|a tücsöknek|a póknak
Gergő talált egy pénztárcát a járdán. Bevitte a rendőrségre. A gazdája nagyon hálás volt.//Mit talált Gergő?|egy pénztárcát|egy kulcsot|egy telefont//Hová vitte?|a rendőrségre|az iskolába|haza//Milyen volt a gazdája?|hálás|mérges|szomorú
Vasárnap kirándulni mentünk a hegyre. A csúcsról láttuk a várost és a folyót. Fent szendvicset ettünk.//Hová mentek kirándulni?|a hegyre|a tengerhez|az erdőbe//Mit láttak a csúcsról?|a várost és a folyót|a tengert|a sivatagot//Mit ettek fent?|szendvicset|levest|fagyit
Réka elfelejtette otthon a tízóraiját. A barátnője megfelezte vele a szendvicsét. Másnap Réka hozott neki egy almát.//Mit felejtett otthon Réka?|a tízóraiját|a füzetét|a kabátját//Mit tett a barátnője?|megfelezte a szendvicsét|kinevette|elszaladt//Mit hozott másnap Réka?|egy almát|egy könyvet|egy virágot
Az öreg halász egy aranyhalat fogott. A hal azt kérte, engedje el. A halász visszaengedte, és a hal teljesítette egy kívánságát.//Mit fogott a halász?|egy aranyhalat|egy cápát|egy csizmát//Mit kért a hal?|hogy engedje el|hogy etesse meg|hogy vigye haza//Mit kapott a halász?|egy kívánságot|egy hajót|egy hálót
Ősszel a fecskék délre repülnek. Ott meleg van, és sok a rovar. Tavasszal visszatérnek a fészkükhöz.//Mikor repülnek délre a fecskék?|ősszel|tavasszal|nyáron//Miért mennek délre?|mert ott meleg van|mert ott hó van|mert ott nincs rovar//Mihez térnek vissza?|a fészkükhöz|a tengerhez|a barlanghoz
Az űrhajós kinézett az ablakon. A Föld olyan volt, mint egy kék golyó. Integetett neki, pedig senki sem látta.//Hol nézett ki az űrhajós?|az ablakon|az ajtón|a kulcslyukon//Milyen volt a Föld?|mint egy kék golyó|mint egy piros alma|mint egy sárga lufi//Ki látta, hogy integet?|senki|mindenki|a pilóta
Tomi leejtette a nagymama vázáját, és eltört. Bevallotta az igazat, és bocsánatot kért. Nagymama megölelte, mert őszinte volt.//Mi tört el?|egy váza|egy pohár|egy tányér//Mit tett Tomi?|bevallotta az igazat|elbújt|a cicára fogta//Miért ölelte meg nagymama?|mert őszinte volt|mert szülinapja volt|mert sírt
A tanító néni egy zárt dobozt hozott az órára. A dobozból halk kaparászás hallatszott. Amikor kinyitotta, egy kis teknős nézett ki belőle.//Ki hozta a dobozt?|a tanító néni|egy gyerek|a postás//Mi hallatszott a dobozból?|kaparászás|ének|csörgés//Mi volt a dobozban?|egy teknős|egy hörcsög|egy madár
A folyó felett régi híd állt. A kecske és a szamár egyszerre akart átmenni. Végül megegyeztek, hogy a kecske megy elsőnek.//Mi állt a folyó felett?|egy híd|egy ház|egy fa//Kik akartak átmenni?|a kecske és a szamár|a farkas és a bárány|a kutya és a cica//Ki ment át elsőnek?|a kecske|a szamár|egyszerre mentek
Emma levelet írt a nagypapájának, aki messze lakik. Rajzolt bele egy virágot is. Két nap múlva nagypapa telefonált, hogy megkapta.//Kinek írt Emma?|a nagypapájának|a tanárának|a barátjának//Mit rajzolt a levélbe?|egy virágot|egy házat|egy napot//Mikor telefonált nagypapa?|két nap múlva|aznap este|egy év múlva
A mókus ősszel sok mogyorót rejtett el. Télen elfelejtette, hová tette az egyiket. Tavasszal azon a helyen kis mogyoróbokor nőtt.//Mit rejtett el a mókus?|mogyorót|gombát|almát//Mit felejtett el?|hová tette az egyiket|hol lakik|hogy hívják//Mi nőtt a helyén tavasszal?|egy mogyoróbokor|egy virág|egy gomba`).map(l => { const [t, ...q] = l.split('//'); return {t: t.match(/[^.!?]+[.!?]+/g).map(x => x.trim()), q: q.map(x => x.split('|').map(y => y.trim()))}; });

/* ---------- j / ly, hosszú mássalhangzók ---------- */
const JLY = rows(`
gó_a|ly
bago_|ly
go_ó|ly
_uk|ly
fo_ó|ly
he_|ly
kirá_|ly
osztá_|ly
mé_|ly
i_en|ly
mi_en|ly
pá_a|ly
sú_|ly
se_em|ly
ibo_a|ly
ha_|j
_ég|j
te_|j
va_|j
ola_|j
za_|j
ha_ó|j
sa_t|j
ba_|j
papagá_|j
ba_usz|j
a_tó|j
to_ás|j
ma_om|j
_áték|j
a_ándék|j`);

/* ---------- Szöveges feladatok ({a}, {b} = szám szóval) ---------- */
const PROBLEMS = {
 add: [['Annának {a} almája van.','Kap még {b} almát.','Hány almája van összesen?','🍎'],
       ['A tóban {a} hal úszik.','Jön még {b} hal.','Hány hal úszik most a tóban?','🐟'],
       ['A fán {a} madár ül.','Odarepül még {b} madár.','Hány madár ül most a fán?','🐦'],
       ['A dobozban {a} ceruza van.','Beleteszek még {b} ceruzát.','Hány ceruza van most a dobozban?','✏️']],
 sub: [['Bencének {a} lufija van.','Elrepül {b} lufi.','Hány lufija maradt?','🎈'],
       ['A tányéron {a} süti van.','Megeszünk {b} sütit.','Hány süti maradt a tányéron?','🍪'],
       ['A buszon {a} gyerek ül.','Leszáll {b} gyerek.','Hány gyerek maradt a buszon?','🚌'],
       ['A kertben {a} virág nyílik.','Leszedünk {b} virágot.','Hány virág maradt a kertben?','🌼']],
 mul: [['Van {a} doboz.','Mindegyikben {b} ceruza van.','Hány ceruza van összesen?','✏️'],
       ['Van {a} kosár.','Mindegyikben {b} alma van.','Hány alma van összesen?','🍎'],
       ['Van {a} fészek.','Mindegyikben {b} tojás van.','Hány tojás van összesen?','🥚']],
 div: [['Van {a} cukorka.','{b} gyerek egyenlően elosztja.','Hány cukorka jut egy gyereknek?','🍬'],
       ['Van {a} matrica.','{b} gyerek egyenlően elosztja.','Hány matrica jut egy gyereknek?','🦄']]
};

/* ---------- Megszámolható képek (egyes szám a kérdéshez) ---------- */
const COUNTABLE = rows(`alma|🍎
eper|🍓
csibe|🐤
hal|🐟
lepke|🦋
virág|🌼
süti|🍪
csillag|⭐
lufi|🎈
katica|🐞
méh|🐝
banán|🍌
cukorka|🍬
labda|⚽`);

/* ---------- Bíztatás, felület ---------- */
const PRAISE = ['Ügyes vagy!','Szuper!','Nagyszerű!','Remek munka!','Ez az!','Csodás!','Pontosan!','Nagyon jó!','Briliáns!','Így kell ezt!','Fantasztikus!','Helyes!'];
const RETRY = ['Próbáld újra!','Majdnem! Próbáld még egyszer!','Semmi baj, próbáld újra!','Hoppá! Nézd meg még egyszer!','Menni fog! Próbáld újra!'];
const UI = {
 hello:'Szia! Rudi vagyok. Gyere, játsszunk és tanuljunk együtt!',
 welcome:'De jó, hogy újra itt vagy! Folytassuk a kalandot!',
 test:'Szia! Rudi vagyok. Ha jól hallasz engem, minden rendben van a hanggal!',
 soundOn:'A hang bekapcsolva!',
 hint:'Segítek! Nézd, ez a helyes válasz.',
 levelDone:'Hurrá! Megcsináltad a szintet!',
 perfect:'Tökéletes! Egyetlen hibád sem volt!',
 again:'Ez még nehéz volt. Gyakoroljuk még egyszer, segítek!',
 chest:'Kaptál egy ajándékdobozt! Koppints rá!',
 chests:'Három ajándékdobozt kaptál! Nyisd ki őket!',
 newSticker:'Új matricád van!',
 dupSticker:'Ilyen matricád már van. Gyűjts hármat, és csillogni fog!',
 shiny:'Hűha! A matricád most már csillog!',
 rainbow:'Hihetetlen! Szivárványos matrica lett belőle!',
 pageDone:'Betelt egy egész oldal! Rudi új díszt kapott!',
 album:'Ez a te matricaalbumod! Koppints egy matricára, és elmondom, mi az.',
 missing:'Ez a matrica még hiányzik. Játssz tovább, és megtalálod!',
 scene:'Rakd fel a matricáidat a képre! Húzd őket oda, ahová csak szeretnéd.',
 wear:'Öltöztesd fel Rudit!',
 locked:'Ez a szint még zárva van. Előbb játszd végig az előzőt!',
 needWords:'Előbb tanuljuk meg az összes betűt! Utána jönnek a szavak.',
 needLetters:'Ehhez előbb tanuljunk még betűket!',
 needCount:'Ehhez előbb tanuljunk még számolni!',
 abcDone:'Hurrá! Megtanultad az összes betűt! Kinyílt a Szókirakó!',
 jump:'Ugrópróba! Ha legfeljebb egyet hibázol, átugorhatsz ide.',
 jumpOk:'Sikerült az ugrás! Gyere, folytassuk innen!',
 jumpNo:'Ez még egy kicsit nehéz volt. Gyakoroljunk tovább!',
 daily:'Megvan a mai három szint! Itt a napi ajándékod!',
 unitDone:'Végigértél ezen a tájon! Gyere, megyünk tovább!',
 topicDone:'Elérted az ezredik szintet! Te vagy a sziget bajnoka!'
};

root.KD = {GROUPS, WORDS, BY, NO_SYLLABLE, LETTERS, LETTER_EMOJI, OPPOSITES, SYNONYMS, RHYMES, SOUNDS, RIDDLES, FILL, SUFFIX, PLURALS, COMPOUNDS, PROVERBS, COLORS, COLOR_OF, DAYS, MONTHS, SEASONS, VERBS, ADJECTIVES, SENTENCES, STORIES, JLY, PROBLEMS, COUNTABLE, PRAISE, RETRY, UI};
if (typeof module !== 'undefined') module.exports = root.KD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
