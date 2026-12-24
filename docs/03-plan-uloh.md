# Plán úloh

Jedna úloha = jedna vetva `uloha/uXX-nazov` = jeden PR do vetvy `vyvoj`. Do `main` sa zlúči až hotový celok.

## Pravidlá pre agentov

1. Pred začiatkom si prečítaj [zadanie](01-zadanie.md), časti [technického návrhu](02-technicky-navrh.md) uvedené pri úlohe a zlúčené PR, od ktorých úloha závisí.
2. Rob len to, čo je v úlohe. Čo objavíš navyše, zapíš do popisu PR.
3. Texty rozhrania píš po slovensky a tykaj, ale len do `messages/sk.json`, nikdy priamo do komponentu. Web má byť pripravený na ďalšie jazyky, pozri návrh, kapitola 7. Komentáre v kóde a commity sú po slovensky, identifikátory, kľúče slovníka a hodnoty v databáze po anglicky.
4. Vzhľad nemeň, ak to úloha nežiada. Predlohou je `povodny-web/`, použi existujúce triedy v `styles.css`.
5. Pred použitím funkcie Next.js si over jej správanie v `node_modules/next/dist/docs`, medzi verziami sa mení.
6. Novú závislosť mimo technického návrhu zdôvodni v PR.
7. Zlúčenú migráciu neupravuj.
8. Do repozitára nedávaj osobné údaje ani kľúče. Testovacie účty sú na `example.test`.

**Hotovo znamená:** `npm run check` prejde, akceptačné kritériá majú test, web sa po PR dá spustiť podľa README a dokumentácia sedí s kódom. PR obsahuje postup ručného overenia a pri zmene UI snímky na počítači aj v mobile.

## Prehľad

| # | Úloha | Závisí od | Veľkosť |
| --- | --- | --- | :-: |
| **M1** | **Základ: recepty z databázy** | | |
| U01 | Kostra Next.js a prevzatie dizajnu | | M |
| U02 | Databáza, migrácie, Docker, CI | U01 | M |
| U03 | Spracovanie a úložisko fotiek | U01 | M |
| U04 | Import receptov a služby na čítanie | U02, U03 | M |
| U05 | Verejné stránky | U04 | L |
| U06 | Interaktívne prvky | U05 | M |
| **M2** | **Účty a obsah od používateľov** | | |
| U07 | Prihlásenie, session, verejné meno | U06 | M |
| U08 | Obľúbené a zdieľaný zoznam | U07 | M |
| U09 | Pridanie a úprava vlastných receptov | U07 | L |
| U10 | Administrácia receptov | U09 | L |
| **M3** | **Komunita a dokončenie** | | |
| U11 | Úprava zverejneného receptu (R2) | U10 | M |
| U12 | Komentáre a ich schvaľovanie (R1) | U10 | M |
| U13 | Export údajov a zmazanie účtu | U08, U11, U12 | M |
| U14 | Úvod, videá, reklamy (R3) | U10 | M |
| U15 | SEO a jeho správa adminom | U06, U14 | M |
| U16 | PWA a offline | U08 | M |
| U17 | Kontaktný formulár a správy (R7) | U10 | M |
| U18 | Odstránenie Supabase a záverečná kontrola | všetky | M |

Súbežne môžu ísť U02 s U03, U08 s U09, U11 s U12, U14 a U17, a U16 s čímkoľvek od U09. Migrácie súbežných úloh sa číslujú až pri zlúčení.

---

## M1: Základ

### U01: Kostra Next.js a prevzatie dizajnu
Návrh: kapitoly 1, 2, 5, 8.
- Dnešný web presunúť cez `git mv` do `povodny-web/` ako predlohu, okrem `docs/` a `CREDITS.md`. Písma a ikony skopírovať do `public/`, štýly do `src/app/`.
- Next.js s Node 26, TypeScript `strict`, lint s pravidlami vrstiev, Vitest, `config.ts`, `http.ts` s jednotnými chybami, `proxy.ts` s CSP a hlavičkami, `GET /api/health`.
- `next-intl` s jediným jazykom `sk`, typované kľúče, spoločný `Link` a `routes.ts`, lint proti textu v JSX.
- Layout s hlavičkou, menu a pätou, stránky 404 a 500. Staré `vercel.json` nahradiť.
- `README.md` so spustením vrátane pôvodného webu na porovnanie. `CLAUDE.md` s príkazmi, konvenciami, odkazom na `docs/` a pokynom čítať dokumentáciu nainštalovanej verzie v `node_modules/next/dist/docs`.

**Akceptácia**
- `npm run dev` aj produkčný build zobrazia hlavičku a pätu zhodnú s pôvodným webom na počítači aj v mobile.
- `/docs/01-zadanie.md` a `/povodny-web/index.html` vrátia 404.
- Konzola nemá chyby CSP ani hydratácie, inline skript bez nonce sa nespustí.
- Neznáme pole, nesprávny typ a priveľké telo požiadavky vrátia 400 alebo 413, nič sa ticho nezahodí.
- Import databázy zo stránky alebo komponentu neprejde lintom. Text priamo v JSX tiež nie a neexistujúci kľúč slovníka neprejde kontrolou typov.
- Testovací druhý slovník sa dá prepnúť v konfigurácii a prejaví sa v hlavičke aj päte bez zmeny komponentov.
- Neplatná konfigurácia zastaví štart so zrozumiteľnou správou, build ju nepotrebuje.

### U02: Databáza, migrácie, Docker, CI
Návrh: kapitoly 3, 8, 9. Podklad: [schema-navrh.sql](schema-navrh.sql).
- `migrations/0001_init.sql` bez častí označených ako samostatná migrácia.
- Skripty `db:migrate`, `db:rollback`, `db:new`, `db:types`, `db:reset`, `setup`; pripojenie cez Kysely; `compose.yaml`, `Dockerfile`; testovacia databáza; GitHub Actions.

**Akceptácia**
- Na čistom počítači fungujú oba postupy z kapitoly 8 návrhu.
- CI kontroluje zraniteľnosti závislostí.
- CI spustí migrácie up, down, up a zlyhá pri neaktuálnych typoch.
- `/api/health` vráti 503, keď databáza nebeží, a sám sa zotaví po jej návrate.
- `db:reset` odmietne vzdialenú databázu.

### U03: Spracovanie a úložisko fotiek
Návrh: kapitola 6. Iba knižnica, bez endpointu.
- Rozhranie `PhotoStorage`, disková implementácia, spracovanie cez `sharp`, vydávanie `/media/*`.

**Akceptácia**
- Výstup nemá EXIF ani GPS a fotka otočená cez EXIF je správne natočená.
- Testovacia sada škodlivých súborov: HTML a program s príponou `.jpg`, SVG so skriptom, falošná hlavička, useknutý súbor a obrázok nad 40 megapixelov sa odmietnu bez pádu servera.
- JPEG so skriptom v EXIF a s dátami prilepenými za koncom sa uloží bez nich. Originál sa nikde neuloží.
- `/media/*` má hlavičky podľa návrhu a neexistujúci súbor nevráti výpis priečinka.
- Kľúč s `../` sa nedostane mimo úložiska.

### U04: Import receptov a služby na čítanie
Návrh: kapitoly 2, 3.
- Previesť `povodny-web/js/recipes.js` na dáta v `seed/`, fotky skopírovať do `seed/img/`. Skript `db:seed` naplní kategórie, recepty, fotky s licenciami a testovacie účty.
- Služby: kategórie s počtami, zoznam so stránkovaním a hľadaním, detail podľa slugu, karty podľa id. Endpoint `recipes/lookup`.

**Akceptácia**
- Náročnosť sa prevedie na kódy `easy`, `medium` a `hard`.
- Po seede je v databáze 35 receptov, 9 kategórií a každá fotka má autora, licenciu a odkaz. Druhé spustenie nič nezmení.
- „Najnovšie“ majú rovnaké poradie ako na pôvodnom webe.
- Hľadanie `kvasok` nájde aj „kvások“; `%` nevráti všetko.
- Nezverejnený recept služba návštevníkovi nevydá.

### U05: Verejné stránky
Návrh: kapitola 7.
- Úvod, všetky recepty, kategória, hľadanie, detail, videorecepty a právne stránky ako Server Components. Stránkovanie odkazmi, titulky a popisy stránok.

**Akceptácia**
- `curl /recept/kvaskovy-chlieb` vráti názov, suroviny aj postup a detail je čitateľný s vypnutým JavaScriptom.
- Neexistujúci recept, kategória a stránka zoznamu majú HTTP stav 404.
- Snímky hlavných stránok sa s pôvodným webom zhodujú, okrem stránkovania.
- Recept s názvom `<img src=x onerror=alert(1)>` sa zobrazí ako text.
- Fotka pôvodného receptu uvádza autora a licenciu s odkazom.

### U06: Interaktívne prvky
Návrh: kapitola 7.
- Prepočet surovín, galéria, tlač, nezhasínanie obrazovky, mobilné menu, počítačová verzia, obľúbené bez účtu, presmerovanie adries s `#`.

**Akceptácia**
- E2E na počítači aj v mobile: prepočet, galéria, obľúbené, hľadanie, tlačidlo Späť.
- `/#/recept/rozky` skončí na `/recept/rozky`.
- Obľúbené uložené na pôvodnom webe pod kľúčom `pekari-oblubene` sa nestratia. Previesť pôvodné id na nové.
- Štvrtý obľúbený sa bez účtu neuloží a ukáže sa výzva na registráciu.
- Klientske komponenty sú len pri prvkoch, ktoré ich potrebujú, nie celé stránky.

---

## M2: Účty a obsah

### U07: Prihlásenie, session, verejné meno
Návrh: kapitola 5.
- Session, testovacie prihlásenie, odhlásenie, `me`, profil, `admin:grant`, kontroly rolí, stránky prihlásenia, registrácie a „vitaj“, návrat na pôvodnú stránku.

**Akceptácia**
- V databáze nie je token v čitateľnej podobe. Po odhlásení, exspirácii a zablokovaní session neplatí.
- `AUTH_DEV_LOGIN=1` s `APP_ENV` iným než `local`, s verejnou adresou alebo na Verceli zastaví štart; bez premennej endpoint vracia 404.
- Požiadavka s cudzím `Origin` dostane 403.
- „Peťka“ a „peťka“ sú to isté meno. Bez verejného mena nemožno pridať obsah.
- Nový účet má meno predvyplnené a môže ho prepísať. Obsadené meno dostane voľný variant, prázdne alebo nevhodné meno od poskytovateľa nechá pole prázdne.
- Navrhnuté meno nevidí nikto iný a po potvrdení v databáze nie je.
- Text pri prihlásení už netvrdí, že sa z Google účtu použije len e-mail.
- Návratová adresa mimo webu sa odmietne.

### U08: Obľúbené a zdieľaný zoznam
**Akceptácia**
- Po prihlásení sa lokálne obľúbené zlúčia s účtom.
- Zdieľaný odkaz funguje bez prihlásenia a neobsahuje e-mail ani id používateľa. Skryté recepty v ňom nie sú. Po zrušení vráti 404.
- Zlyhaný zápis vráti tlačidlo do pôvodného stavu.

### U09: Pridanie a úprava vlastných receptov
Návrh: kapitoly 4, 6.
- `POST /api/photos` s limitmi, vytvorenie, úprava a zmazanie, Moje recepty, formulár pre nový aj existujúci recept, `jobs:cleanup`.

**Akceptácia**
- Recept s 5 fotkami sa odošle, poradie aj hlavná fotka sa zachovajú.
- Používateľ nevie poslať `status`, cudziu fotku ani upraviť cudzí recept.
- Úprava zamietnutého receptu ho vráti do fronty. Neplatná verzia vráti 409 a formulár nestratí text.
- Zlyhané nahratie jednej fotky nezahodí formulár.
- Skript vložený do každého textového poľa receptu sa všade zobrazí ako text: detail, zoznam, administrácia, porovnanie úprav aj hlavička stránky.
- Fotku nemožno nahrať bez prihlásenia ani obísť limit počtu a veľkosti.
- Zmazanie receptu zmaže aj súbory fotiek.

### U10: Administrácia receptov
Migrácia `recipe_edits`.
- Úprava cudzieho receptu adminom, upozornenie autora s porovnaním pred a po, doplnenie Pravidiel komunity.
- Fronta, posúdenie, zoznam všetkých receptov, skrytie, obnovenie, zmazanie, blokovanie používateľa, počty v hlavičke.

**Akceptácia**
- Každý admin endpoint vráti návštevníkovi 401 a používateľovi 403. Služby to odmietnu aj bez kontroly v layoute.
- Oprava zverejneného receptu adminom sa prejaví hneď. Autor vidí počet v hlavičke, porovnanie a poznámku; po zobrazení počet klesne.
- Upozornenie vznikne aj pri oprave počas schvaľovania. Nevznikne pri uložení bez zmeny ani pri vlastnom recepte admina.
- Úpravy vidí len autor receptu a admin.
- Zamietnutie bez dôvodu neprejde. Nová fotka nastavená ako hlavná ostane hlavná.
- Skrytý recept zmizne zo zoznamov, hľadania aj obľúbených.
- Dvaja admini naraz: druhý dostane 409.
- Slug môže admin zmeniť pred prvým zverejnením, potom sa nezmení ani pri zmene názvu.

---

## M3: Komunita a dokončenie

### U11: Úprava zverejneného receptu (R2)
Migrácia `recipe_revisions`.

**Akceptácia**
- Do schválenia vidia všetci pôvodnú verziu. Admin vidí rozdiel oproti nej.
- Schválenie prenesie obsah aj fotky v jednej transakcii a nahradené súbory sa zmažú.
- Čistenie nezmaže fotky čakajúceho návrhu.
- Recept má najviac jeden čakajúci návrh, ďalšie uloženie ho nahradí.
- Ak admin medzitým recept zmenil, posúdenie na to upozorní.

### U12: Komentáre a ich schvaľovanie (R1)
Migrácia `comments`. Pravidlá komunity doplniť o komentáre a ich schvaľovanie.

**Akceptácia**
- Nový komentár vidí len autor a admin. Návštevníkovi sa neukáže v API, v HTML ani v počte komentárov.
- Používateľ nevie poslať `status`. Komentár administrátora je zverejnený hneď.
- Admin má frontu a počet v hlavičke. Schválenie, zamietnutie a skrytie už zverejneného komentára fungujú.
- HTML v komentári sa zobrazí ako text, konce riadkov sa zachovajú.
- Šiesty komentár do 10 minút vráti 429. Pri neverejnom recepte sa komentovať nedá.
- Čakajúci komentár je v HTML len pre jeho autora a admina, nie v anonymnej verzii uloženej pre offline.

### U13: Export údajov a zmazanie účtu
**Akceptácia**
- Export obsahuje profil, obľúbené, zdieľaný odkaz, recepty, návrhy úprav, úpravy od admina bez jeho identity a komentáre v každom stave, a nič o iných ľuďoch.
- Zmazanie odstráni všetko podľa zadania 3.2 vrátane súborov fotiek. Zverejnené recepty ostanú bez mena a ich záznamy v `recipe_edits` sa zmažú.
- Zlyhanie uprostred nenechá účet zmazaný napoly.
- Po zmazaní sa dá tým istým účtom registrovať nanovo ako nový používateľ.

### U14: Úvod, videá, reklamy (R3)
Migrácia `featured_recipe`.

**Akceptácia**
- Admin vyberie recept týždňa. Skrytý alebo zmazaný výber nahradí najobľúbenejší recept.
- Prijme sa len odkaz na YouTube. Pred kliknutím neodíde žiadna požiadavka na Google.
- Bez reklám nie je v stránke prázdny rámček ani odkaz Reklama.

### U15: SEO a jeho správa adminom (R6)
Migrácia SEO stĺpcov. Formulár v administrácii s počítadlom znakov a náhľadom výsledku vo vyhľadávaní.

**Akceptácia**
- Vyplnené SEO údaje sú v hlavičke stránky, prázdne sa odvodia z receptu.
- Autor ani iný používateľ SEO polia nedostane v dátach stránky ani z API a nevie ich poslať vo formulári receptu.
- Zmena SEO nevytvorí upozornenie ani konflikt s rozpracovanou úpravou autora.
- Recept s voľbou neindexovať má `noindex` a nie je v sitemap.
- Recept má titulok, popis, canonical, Open Graph a platné JSON-LD `Recipe`.
- Sitemap obsahuje len zverejnené recepty a verejné stránky. `robots.txt` na ňu odkazuje.
- Súkromné stránky, hľadanie a zdieľané zoznamy majú `noindex`.

### U16: PWA a offline
Návrh: kapitola 7.

**Akceptácia**
- Bez siete sa otvorí naposledy navštívený aj obľúbený recept, ostatné ukážu offline stránku.
- Uložené stránky neobsahujú údaje účtu ani počas prihlásenia.
- Existujúca inštalácia so starou cache `pekari-v2` prejde na novú verziu.

### U17: Kontaktný formulár a správy (R7)
Návrh: kapitola 5, časť Kontaktný formulár. Migrácia `contact_messages` a `used_challenges`.
- Stránka `/kontakt`, ochrana formulára, stránka správ v administrácii, čistenie v `jobs:cleanup`. Odkaz Kontakt v päte prestane byť atrapou.

**Akceptácia**
- Správu odošle aj návštevník bez účtu a admin ju uvidí. Ostatní sa k správam nedostanú.
- Štvrtá správa z rovnakej IP do hodiny vráti 429, aj pri súbežných požiadavkách. Podvrhnutá hlavička `X-Forwarded-For` limit neobíde.
- Chýbajúce, neplatné, exspirované aj opakovane použité riešenie úlohy sa odmietne.
- Obsah správy sa v administrácii zobrazí ako text. Odkaz na odpoveď neumožní vložiť ďalších príjemcov ani hlavičky.
- Pri chybe ostane text vo formulári a hláška povie, čo robiť. Formulár sa dá odoslať klávesnicou a s čítačkou obrazovky.
- Stránka nenačíta nič z cudzej domény a v databáze nie je IP adresa.

### U18: Odstránenie Supabase a záverečná kontrola
- Overiť, že každý prípad z `povodny-web/supabase/test-bezpecnosti.sql` má test. Potom zmazať `povodny-web/`. O dizajnoch v `povodny-web/navrhy/` rozhodne Matus. `CREDITS.md` ostáva.
- Bezpečnostná kontrola celého webu: formuláre, nahrávanie, oprávnenia, hlavičky, závislosti.
- Pseudopreklad celého slovníka: na žiadnej stránke neostane natvrdo napísaný slovenský text okrem obsahu z databázy a právnych stránok.
- Prejsť zadanie bod po bode, prístupnosť, mobil, tlač a README na čistom počítači.

**Akceptácia**
- V kóde nie je zmienka o Supabase. Výnimkou sú právne texty, ktoré sa upravia pri spustení.
- Celá cesta v E2E: registrácia, recept, schválenie, komentár a jeho schválenie, úprava, zmazanie účtu.
- Automatická kontrola prístupnosti hlavných stránok nehlási závažné chyby.

---

## Fáza spustenia (odložená, zatiaľ sa nerobí)

S1 skúšobné nasadenie na Vercel · S2 produkčný Postgres a migrácie pri nasadení · S3 Vercel Blob · S4 Google prihlásenie · S5 právne texty a údaje prevádzkovateľa · S6 zálohy, monitoring, ochrana pred zneužitím · S7 doména a zlúčenie `vyvoj` do `main`.

S1 odporúčam skúsiť hneď po M1, aby sa prípadný problém ukázal skoro.
