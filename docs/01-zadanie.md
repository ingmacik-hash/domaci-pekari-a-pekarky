# Zadanie: Domáci pekári a pekárky

## 1. Cieľ

Slovenský receptár pre ľudí, ktorí pečú doma. Návštevník nájde overený recept a upečie podľa neho. Registrovaný používateľ si recepty ukladá, pridáva vlastné a diskutuje. Administrátor stráži kvalitu.

Prvá verzia je hotová, keď všetko z kapitol 3 a 4 funguje **lokálne**. Verejné spustenie je samostatná fáza (kapitola 7).

**Východiskový stav:** 35 receptov v 9 kategóriách, hotový dizajn, statický web bez vlastného servera. Účty a pridávanie receptov sú napísané pre Supabase, ktorú nahradí vlastný backend. Dizajn, slovenské texty a tykanie ostávajú.

## 2. Roly

| Akcia | Návštevník | Používateľ | Administrátor |
| --- | :-: | :-: | :-: |
| Čítať, hľadať, prepočítať suroviny, tlačiť | ✓ | ✓ | ✓ |
| Obľúbené | najviac 3, v prehliadači | bez limitu, v účte | bez limitu, v účte |
| Zdieľať zoznam obľúbených | | ✓ | ✓ |
| Pridať recept | | ✓, po schválení | ✓, zverejní sa hneď |
| Upraviť alebo zmazať vlastný recept | | ✓, podľa 3.4 | ✓ |
| Poslať správu cez kontaktný formulár | ✓ | ✓ | ✓ |
| Komentovať | | ✓, po schválení | ✓, zverejní sa hneď |
| Schvaľovať, upravovať a skrývať všetky recepty | | | ✓, aj bez súhlasu autora |
| Upravovať SEO údaje receptu | | | ✓ |
| Moderovať komentáre, vybrať recept týždňa | | | ✓ |

Pridávať recepty, komentovať a zdieľať môže len používateľ, ktorý má verejné meno a súhlasil s pravidlami. Verejne sa zobrazuje iba verejné meno, nikdy e-mail.

## 3. Funkcie

### 3.1 Prehliadanie
- Úvod: recept týždňa, 5 najnovších, kategórie, najobľúbenejšie recepty, výzva na pridanie receptu.
- Zoznam všetkých receptov a zoznam podľa kategórie, od najnovších, po 24 na stránku.
- Hľadanie v názve, popise, kategórii a surovinách, bez ohľadu na diakritiku a veľkosť písmen.
- Detail: fotky, čas, náročnosť, dávka, suroviny s prepočtom, postup, autor, komentáre, ďalšie recepty z kategórie.
- Tlač, nezhasínanie obrazovky a prepínač mobilnej a počítačovej verzie ostávajú.
- **Každý recept a kategória majú vlastnú URL**, napríklad `/recept/kvaskovy-chlieb`. Server vráti hotové HTML s obsahom receptu. Staré odkazy `#/recept/...` presmerujú na nové.

### 3.2 Účet
- Lokálne sa prihlasuje výberom testovacieho účtu. V produkcii bude jediný spôsob Google. Heslá web nepozná.
- Po prvom prihlásení používateľ potvrdí verejné meno (3 – 30 znakov, jedinečné), vek nad 16 rokov a pravidlá.
- Verejné meno je **predvyplnené menom z Google účtu a používateľ ho môže prepísať**. Ak je obsadené, formulár ponúkne voľný variant, napríklad „Ján Novák 2“. Pri poli je napísané, že meno uvidia všetci. Bez potvrdenia sa nikde nezverejní.
- Verejné meno sa dá kedykoľvek zmeniť v časti Môj účet. Zmena sa prejaví aj pri starších receptoch a komentároch.
- Obľúbené uložené pred prihlásením sa presunú do účtu.
- Používateľ si vie stiahnuť svoje údaje v JSON a zmazať účet. Zmažú sa obľúbené, zdieľaný odkaz, komentáre a nezverejnené recepty. Zverejnené recepty ostanú bez mena autora.

### 3.3 Obľúbené a zdieľanie
- Zdieľaný zoznam má jeden tajný odkaz, funguje bez prihlásenia a ukazuje aktuálny stav obľúbených.
- Používateľ vie odkaz zrušiť. Nové zdieľanie vytvorí iný odkaz. *(Zrušenie dnes chýba, hoci s ním text stránky počíta.)*

### 3.4 Recepty od používateľov
Formulár: názov, kategória, náročnosť, popis, čas, dávka, 1 – 40 surovín, 1 – 30 krokov, najviac 5 fotiek. Poradie fotiek určuje používateľ a prvá je hlavná.

| Stav | Kto recept vidí | Čo môže autor |
| --- | --- | --- |
| Čaká na schválenie | autor, admin | upraviť, zmazať |
| Zamietnutý (s dôvodom) | autor, admin | upraviť a znova odoslať, zmazať |
| Zverejnený | všetci | navrhnúť úpravu (rozhodnutie R2) |
| Skrytý administrátorom | autor, admin | len čítať |

Zverejnený recept autor sám nezmaže, požiada administrátora. Zodpovedá to súčasným pravidlám webu.

**Posledné slovo má administrátor.** Každá zmena od autora prejde pred zverejnením schválením. Autor nevie vrátiť úpravu administrátora sám, môže len navrhnúť novú.

**Úprava administrátorom:**
- Admin môže opraviť gramatiku, preklepy a formát bez súhlasu autora. Pri zverejnenom recepte sa oprava prejaví hneď.
- Zmenu významu, napríklad množstva alebo postupu, má admin radšej vrátiť autorovi s dôvodom. Je to pravidlo pre adminov, web to technicky nevynucuje.
- Autor dostane upozornenie priamo na webe: počet v hlavičke a pri recepte v časti Moje recepty porovnanie textu pred úpravou a po nej. Admin môže pridať poznámku.

### 3.5 Administrácia
- Fronta čakajúcich receptov a úprav s počtom v hlavičke. Admin recept opraví a zverejní, alebo zamietne s povinným dôvodom.
- Zoznam všetkých receptov s hľadaním a filtrom podľa stavu; úprava, skrytie, obnovenie a zmazanie.
- SEO údaje receptu: titulok a popis pre vyhľadávače, alternatívny text fotiek a voľba neindexovať. Prázdne polia sa vyplnia automaticky z názvu a popisu. Adresu receptu môže admin zmeniť len pred prvým zverejnením.
- SEO polia vidí a mení len admin, na stránke receptu sa nezobrazujú a autor o ich zmene upozornenie nedostáva. Tajné však nie sú: titulok je v karte prehliadača, popis môže ukázať Google a alternatívny text čítajú čítačky obrazovky.
- Poradie fotiek sa po uložení zachová. *(Dnes nová fotka skončí vždy na konci.)*
- Prijaté správy z kontaktného formulára.
- Výber receptu týždňa. Bez výberu sa použije najobľúbenejší recept.
- Fronta čakajúcich komentárov s počtom v hlavičke: schváliť, zamietnuť alebo zmazať. Už zverejnený komentár vie admin skryť.
- Zablokovanie používateľa: účet sa odhlási a už sa neprihlási.
- Admina určuje rola v databáze, nastavuje sa príkazom na serveri, nie v UI.

### 3.6 Komentáre
- Prostý text 2 – 2 000 znakov, bez vlákien a bez príloh. Najnovšie sú hore.
- Komentár sa zverejní **až po schválení administrátorom**. Dovtedy ho vidí len autor s označením „Čaká na schválenie“ a admin.
- Komentár administrátora sa zverejní hneď.
- Neschválený komentár vidí jeho autor označený ako zamietnutý, dôvod sa neuvádza.
- Autor svoj komentár môže zmazať v každom stave, upraviť ho nemôže.
- Limit 5 komentárov za 10 minút na používateľa.

### 3.7 Videá, kontakt, reklama
- **Videá:** admin pri recepte vyplní odkaz na YouTube. Prehrávač sa načíta až po kliknutí. Položka Videorecepty sa v menu ukáže, až keď existuje aspoň jedno video.
- **Kontakt:** stránka s formulárom, bez údajov prevádzkovateľa. Polia sú meno, e-mail a správa (10 – 5 000 znakov), všetky povinné. Píše aj návštevník bez účtu, prihlásenému sa e-mail predvyplní. Pod formulárom je odkaz na Ochranu osobných údajov.
- **Prijaté správy** majú vlastnú stránku v administrácii s počtom nových v hlavičke. Admin správu označí ako vybavenú, zmaže ju alebo odpíše zo svojho e-mailu cez odkaz. Web sám e-maily neposiela. Vybavené správy sa po 6 mesiacoch zmažú.
- **Ochrana formulára:** limit na odosielateľa a neviditeľná kontrola proti robotom, bez obrázkových hádaniek a bez služby tretej strany.
- **Reklama:** pri spustení žiadna (R3). Prázdne rámčeky aj odkaz Reklama v päte zmiznú.

### 3.8 Aplikácia a offline
- Web sa dá nainštalovať na plochu.
- Bez internetu sa dajú čítať naposledy otvorené a obľúbené recepty.
- Zapisovanie bez internetu nefunguje a web to jasne povie.

## 4. Požiadavky na kvalitu

- **Spustenie:** nový vývojár spustí web dvoma až tromi príkazmi, alebo celý v Dockeri bez nainštalovaného Node.
- **Databáza:** každá zmena schémy je migrácia v repozitári.
- **Bezpečnosť:** všetky oprávnenia kontroluje server a testy overujú aj zakázané prístupy. Obsah od používateľov sa vždy escapuje.
- **Bezpečné formuláre:** server overí každé pole, aj keď ho už skontroloval prehliadač, a neznáme polia odmietne. Vložený kód sa nikde nespustí, vždy sa zobrazí ako text.
- **Bezpečné nahrávanie:** prijímajú sa len fotky JPEG, PNG a WebP. Pôvodný súbor sa nikdy neuloží ani nezverejní, server z neho vytvorí nový čistý obrázok. Škodlivý súbor tak nemá ohroziť server ani prehliadač návštevníka.
- **Súkromie:** z fotiek sa odstránia metadáta vrátane GPS. Písma sa načítavajú z vlastného servera a web nemá sledovacie cookies.
- **Prístupnosť:** ovládanie klávesnicou, popisy polí, cieľ WCAG 2.2 AA.
- **Výkon:** fotky v zoznamoch sú zmenšeniny, detail receptu je čitateľný aj bez JavaScriptu.
- **SEO:** titulok, popis, kanonická URL, štruktúrované dáta receptu, sitemap.
- **Jazyky:** všetky texty rozhrania sú v slovníku, pridanie jazyka nevyžaduje zásah do komponentov.

## 5. Mimo prvej verzie

Hviezdičkové hodnotenie, vlákna komentárov, nahlasovanie komentárov, e-mailové notifikácie, odpovedanie na správy priamo z webu, verejné profily autorov, rozpracované koncepty receptov, ďalšie jazykové verzie (web je na ne pripravený, pozri R9), prihlásenie heslom, natívne aplikácie, analytika, administrácia kategórií v UI.

## 6. Rozhodnutia

**Schválené:** vlastný backend medzi prehliadačom a databázou; vývoj hlavne lokálne; databáza a voliteľne aplikácia v Dockeri; migrácie; produkcia neskôr na Verceli.

**R2 (schválené 24. 12. 2026):** úprava zverejneného receptu čaká na schválenie, pôvodná verzia ostáva dovtedy na webe.

**R3 (schválené 24. 12. 2026):** web sa spustí bez reklám.

**R1 (schválené 24. 12. 2026):** komentáre sa zverejnia až po schválení administrátorom.

**R4 (schválené 24. 12. 2026):** verejné meno sa predvyplní menom z Google účtu a používateľ ho môže zmeniť.

**R5 (schválené 24. 12. 2026):** admin môže recept jazykovo upraviť bez súhlasu autora a autor je o tom informovaný. Posledné slovo má admin.

**R6 (schválené 24. 12. 2026):** SEO údaje receptu upravuje len admin.

**R9 (24. 12. 2026):** web sa spustí po slovensky, ale stavia sa tak, aby sa dali pridať ďalšie jazyky. Texty rozhrania sú oddelené od kódu. Ktoré jazyky pribudnú a či sa budú prekladať aj recepty a komentáre, sa rozhodne neskôr.

**R8 (schválené 24. 12. 2026):** celý web vrátane API a administrácie bude v Next.js. Nahrádza to skoršie rozhodnutie pre Fastify a vanilla JS.

**R7 (schválené 24. 12. 2026):** kontakt je formulár bez údajov prevádzkovateľa, správy sa čítajú v administrácii.

**Predvolené voľby, ktoré stačí namietnuť:** prihlásenie len cez Google, 3 obľúbené bez účtu, videá pridáva len admin, recept týždňa vyberá admin, po zmazaní účtu sa zmažú aj jeho komentáre, upozornenia len na webe a nie e-mailom.

## 7. Spustenie (odložené)

Google prihlásenie, produkčná databáza a úložisko fotiek, Vercel, doména, zálohy a doplnenie právnych údajov prevádzkovateľa. Texty GDPR a cookies treba prispôsobiť novému riešeniu, pretože dnes uvádzajú Supabase, nespomínajú komentáre, správy z kontaktného formulára ani použitie mena z Google účtu na predvyplnenie. Pred zverejnením ich má skontrolovať právnik. Má posúdiť aj to, kde a v akom rozsahu musí web uviesť prevádzkovateľa, keď nie je na stránke Kontakt (čl. 13 GDPR, § 4 zákona č. 22/2004 Z. z.).
