# Technický návrh

Nadväzuje na [zadanie](01-zadanie.md). Schéma je v [schema-navrh.sql](schema-navrh.sql).

## 1. Prehľad

```mermaid
flowchart LR
  P[Prehliadač] -->|stránky| N[Next.js: Server Components]
  P -->|zápisy cez /api| R[Next.js: Route Handlers]
  N --> S[Služby v src/server]
  R --> S
  S --> D[(PostgreSQL)]
  S --> U[Úložisko fotiek: disk, neskôr Blob]
```

Jedna aplikácia v Next.js obsluhuje stránky, API aj administráciu. K databáze a súborom pristupuje iba vrstva služieb na serveri. Prehliadač nemá žiadne prístupové údaje.

| Oblasť | Voľba | Dôvod |
| --- | --- | --- |
| Runtime | Node.js 26 | Aktuálna LTS a [predvolená verzia na Verceli](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) |
| Framework | Next.js 16, App Router, React 19 | SSR a API v jednej aplikácii, priama podpora na Verceli |
| Jazyk | TypeScript 6, `strict` | Verziu 7 zatiaľ nepodporuje `typescript-eslint`, bez ktorého nefunguje lint s pravidlami vrstiev |
| Štýly | Súčasný `styles.css` | Vzhľad ostáva, Tailwind ani knižnicu komponentov nepridávame |
| Preklady | `next-intl` 4 | Slovník, slovenské skloňovanie počtov, typová kontrola kľúčov |
| Validácia | Zod 4 | Jedna schéma pre formulár, server aj typy |
| Databáza | PostgreSQL 18, ovládač `pg` | |
| Dotazy | Kysely, typy generuje `kysely-codegen` | Typovaný SQL bez ORM |
| Migrácie | `node-pg-migrate`, čisté SQL súbory | Funguje s CHECK a čiastočnými indexmi, vie up aj down |
| Fotky | `sharp` | Zmenšenie, odstránenie metadát |
| Testy | Vitest, Playwright | |

**Overené 24. 12. 2026 na prototype** (Next.js 16.5.3, React 19.3, TypeScript 7.1, Zod 4.6, Kysely 0.29, Node 22.24, PostgreSQL 16): produkčný `standalone` build, SSR stránka z databázy, skutočná odpoveď 404, escapovanie HTML v názve, prísna CSP s nonce, nahratie fotky cez `sharp` a test route handlera vo Vitest. Samostatne `next-intl` 4.17: skloňovanie „1 recept, 3 recepty, 35 receptov“ na serveri, preklad v klientskom komponente a chyba typov pri neexistujúcom kľúči. Docker obraz, Node 26 a PostgreSQL 18 potvrdia úlohy U01 a U02.

**Rozhodnutie R8:** Next.js nahradil pôvodne zvolené Fastify aj vanilla JS. Vercel [odporúča začať jedným frameworkom](https://vercel.com/docs/services.md), ak zvládne stránky aj API. Daňou je build krok, prepis UI do Reactu a väčšia závislosť od jedného frameworku. Tú znižuje vrstva služieb, ktorá o Next.js nevie.

**Prečo nie Drizzle:** prechod na verziu 1.0 je ešte v stave release candidate. **Prečo nie Better Auth:** web má jediného poskytovateľa prihlásenia a žiadne heslá, vlastná session je malý kus kódu. Ak pribudnú heslá, treba to prehodnotiť.

## 2. Štruktúra repozitára

```
src/
  app/                 stránky, layouty, route handlery v app/api/
  components/          React komponenty; "use client" len tam, kde treba
  server/              vrstva služieb, každý súbor začína import "server-only"
    <oblasť>/          service.ts (pravidlá, transakcie), schemas.ts (Zod)
    auth/  db/  storage/  config.ts
    http.ts            spoločný obal route handlerov
  lib/                 čisté funkcie pre server aj klienta (formáty, slug, normalize)
  i18n/                nastavenie jazyka, testovací pseudojazyk
  instrumentation.ts   kontrola konfigurácie pri štarte
  proxy.ts             CSP s nonce; ostatné hlavičky sú v next.config.ts, aby platili aj pre súbory
public/                fonts, icons, sw.js
messages/sk.json       texty rozhrania
migrations/            0001_init.sql, ...
seed/                  recepty a pôvodné fotky na import
scripts/               seed, admin, čistenie (spúšťa tsx)
povodny-web/           dnešný web ako predloha, zmaže ho U18
test/  e2e/  docs/
compose.yaml  Dockerfile  .env.example
```

**Pravidlá vrstiev**
- Stránky a route handlery volajú len služby. Import `db`, `pg` alebo `sharp` mimo `src/server` zakáže lint.
- Každá služba dostane volajúceho (`actor`) ako parameter a **oprávnenie overí sama**. Kontrola v layoute alebo v `proxy.ts` slúži iba na presmerovanie, nie ako ochrana.
- Služby nesmú importovať nič z `next/*`.
- Do klientskych komponentov idú len vybrané polia, nikdy celý riadok z databázy.
- Čítanie robia Server Components priamo cez služby. Zápisy idú cez Route Handlers v `/api`. Server Actions nepoužívame, aby existoval jeden spôsob zápisu, ktorý sa dá testovať obyčajnou požiadavkou.

`povodny-web/` nie je v `public/`, preto sa návod ani SQL súbory nedostanú na web.

## 3. Databáza

- Používatelia, identity a sessions sú oddelené. Google neskôr pribudne ako ďalší záznam v `identities`, bez zmeny schémy.
- 35 pôvodných receptov sa importuje do `recipes` s `origin = 'editorial'`. Pôvodné id (`kvaskovy-chlieb`) sa stane `slug`.
- `slug` vznikne z názvu, pri kolízii dostane príponu `-2`. Po prvom zverejnení sa už nemení.
- `search_text` počíta aplikácia pri každom zápise tou istou funkciou `normalize()`, ktorou upravuje hľadaný výraz. Hľadá sa cez `LIKE` s escapovaním `%`, `_` a `\`. Pri tisícoch receptov možno doplniť index `pg_trgm`.
- **Úpravy administrátorom:** keď admin zmení obsah cudzieho receptu, v tej istej transakcii vznikne riadok v `recipe_edits` s obsahom pred a po. Platí to aj pre opravu pri schvaľovaní, nie však pre uloženie bez zmeny. Porovnanie sa počíta pri zobrazení.
- **SEO polia** nie sú súčasťou obsahu receptu. Nemenia `version`, nevytvárajú `recipe_edits` a API ich vracia len administrátorovi.
- `version` chráni pred prepísaním cudzích zmien: klient posiela verziu, pri nezhode dostane 409.
- Fotka vznikne nepripojená a k receptu sa pripojí pri uložení. Cudzí kľúč zámerne bráni zmazať recept s fotkami; služba ich najprv odpojí a súbory po potvrdení transakcie zmaže.

### Migrácie
- `npm run db:migrate` spustí čakajúce, `npm run db:rollback` vráti poslednú, `npm run db:new -- nazov` vytvorí SQL súbor s časťami `-- Up Migration` a `-- Down Migration`.
- Zlúčená migrácia sa nikdy neupravuje, oprava je nová migrácia. Číslo sa prideľuje poradím zlúčenia do `vyvoj`.
- Aplikácia migrácie nespúšťa pri štarte. V Dockeri ich robí samostatná služba `migrate`, v produkcii samostatný krok nasadenia.
- Po migrácii sa spustí `npm run db:types` a vygenerované typy sa commitnú. CI overí, že sú aktuálne.
- Seed je oddelený od migrácií a dá sa spustiť opakovane: chýbajúce recepty doplní, existujúce neprepíše.

## 4. API

Čítanie stránok cez API nejde, tabuľka preto obsahuje hlavne zápisy. JSON je v camelCase, časy v ISO 8601 UTC. Každý handler používa spoločný obal z `http.ts`, ktorý rieši session, `Origin`, limit tela, Zod schému a chyby. Session číta z požiadavky, nie z `next/headers`, aby sa handler dal volať v teste.

Chyba má vždy tvar:

```json
{ "error": { "code": "public_name_taken", "fields": {} } }
```

Text hlášky API neposiela, podľa `code` ho zo slovníka vyberie klient.

Kódy: 400 neplatný vstup, 401 neprihlásený, 403 zakázané, 404 neexistuje **alebo ho volajúci nesmie vidieť**, 409 konflikt, 413 veľké telo, 429 limit.

| Metóda a cesta | Kto | Účel |
| --- | --- | --- |
| `GET /api/health` | všetci | stav aplikácie a databázy |
| `GET /api/recipes/lookup?ids=` | všetci | karty podľa id, najviac 100, pre obľúbené |
| `POST /api/recipes` | člen | nový recept, `photoIds` v poradí |
| `PUT /api/recipes/:id` | autor, admin | autor: len nezverejnený, stav sa vráti na `pending`; admin: každý, prejaví sa hneď, voliteľná poznámka pre autora |
| `DELETE /api/recipes/:id` | autor nezverejneného, admin | zmazanie |
| `PUT /api/recipes/:id/revision` | autor | návrh úpravy zverejneného (R2) |
| `DELETE /api/recipes/:id/revision` | autor | stiahnuť návrh |
| `POST /api/photos` | člen | jedna fotka, multipart |
| `DELETE /api/photos/:id` | vlastník | zmazať nepripojenú fotku |
| `POST /api/auth/dev-login` | len lokálne | testovacie prihlásenie |
| `POST /api/auth/logout` | prihlásený | odhlásenie |
| `GET /api/contact/challenge`, `POST /api/contact` | všetci | úloha pre ochranu formulára; odoslanie správy |
| `PUT /api/me/profile` | prihlásený | verejné meno, súhlas s pravidlami |
| `POST /api/me/recipe-edits/:id/seen` | prihlásený | označiť úpravu od admina ako videnú |
| `POST /api/me/favorites` | prihlásený | hromadné pridanie `{ recipeIds }` |
| `DELETE /api/me/favorites/:recipeId` | prihlásený | odobranie |
| `PUT /api/me/shared-list`, `DELETE /api/me/shared-list` | člen | vytvoriť alebo vrátiť odkaz; zrušiť |
| `GET /api/me/export`, `DELETE /api/me` | prihlásený | export a zmazanie účtu |
| `POST /api/recipes/:id/comments` | člen | nový komentár, čaká na schválenie |
| `DELETE /api/comments/:id` | autor, admin | zmazanie |
| `POST /api/admin/recipes/:id/review` | admin | `approve` alebo `reject` s dôvodom, voliteľne s opraveným obsahom |
| `POST /api/admin/recipes/:id/visibility` | admin | skryť, obnoviť |
| `POST /api/admin/revisions/:id/review` | admin | návrhy úprav |
| `POST /api/admin/comments/:id/review` | admin | `approve` alebo `reject`, aj pri už zverejnenom |
| `PUT /api/admin/recipes/:id/seo` | admin | titulok, popis, neindexovať, alternatívne texty fotiek |
| `PATCH`, `DELETE /api/admin/messages/:id` | admin | správy z kontaktného formulára |
| `PUT /api/admin/featured-recipe` | admin | recept týždňa |
| `POST /api/admin/users/:id/block` | admin | zablokovať, odblokovať |

„Člen“ je prihlásený používateľ s verejným menom, súhlasom a bez blokovania. V App Routeri musia mať dynamické časti na rovnakej úrovni rovnaký názov, API preto používa všade `[id]`.

**Identifikátory v adresách** sú UUID, nie poradové čísla. Verejné stránky receptov a kategórií používajú slug, zdieľaný zoznam náhodný token. Neplatné UUID vráti 404 ešte pred dotazom do databázy. UUID nenahrádza kontrolu oprávnení. Číselné `categories.id` sa z API ani v adresách nepoužíva.

## 5. Prihlásenie a bezpečnosť

- **Session:** náhodný 32-bajtový token v cookie `HttpOnly; SameSite=Lax; Path=/`, pri HTTPS adrese aj `Secure`. V databáze je len SHA-256 odtlačok. Platí 30 dní a pri používaní sa predlžuje najviac raz denne.
- **Testovacie prihlásenie:** zapína ho `AUTH_DEV_LOGIN=1`. Seed vytvorí admina, dvoch používateľov a nový účet bez verejného mena, všetky na doméne `example.test`. Aplikácia sa s ním odmietne spustiť, ak `APP_ENV` nie je `local`, `APP_ORIGIN` nie je localhost alebo existuje premenná `VERCEL`. `NODE_ENV` sa na to nehodí, lebo produkčný build v Dockeri má aj lokálne hodnotu `production`.
- **Predvyplnené meno:** pri prvom prihlásení sa meno od poskytovateľa (Google claim `name`, rozsah `profile`; lokálne testovací účet) upraví na povolené znaky a dĺžku a uloží do `users.suggested_name`. Vidí ho len jeho vlastník na stránke registrácie, pri kolízii s voľnou číselnou príponou. Po potvrdení verejného mena sa vymaže a ďalšie prihlásenia ho neobnovia.
- **Admin:** `npm run admin:grant -- <e-mail>`. Žiadny skutočný e-mail nie je v kóde, migráciách ani seede.
- **CSRF:** každý zápis musí mať hlavičku `Origin` zhodnú s `APP_ORIGIN`.
- **XSS:** React hodnoty escapuje sám. `dangerouslySetInnerHTML` zakáže lint, jedinou výnimkou je komponent pre JSON-LD, ktorý escapuje `<`. Adresy odkazov z databázy sa ako druhá poistka overujú aj pri zobrazení.
- **CSP:** `proxy.ts` vytvorí pre každú stránku nonce, inline skripty bez neho sa nespustia. [Nonce vyžaduje dynamické vykresľovanie](https://nextjs.org/docs/app/guides/content-security-policy), stránky sa preto v prvej verzii negenerujú staticky. Výnimka `unsafe-eval` platí len vo vývoji.
- **Vstupy formulárov:** každý zápis má `z.strictObject` s typmi a dĺžkami, neznáme pole vráti 400. JSON telo má najviac 256 kB a limit sa kontroluje už pri čítaní, nie iba podľa `Content-Length`. Riadiace a neviditeľné znaky meniace smer textu sa odstránia.
- **SQL:** hodnoty idú do dotazov len ako parametre. Skladanie SQL z reťazcov so vstupom je zakázané.
- **Odkazy od ľudí:** ukladajú sa len z povolených domén cez HTTPS, nikdy `javascript:` ani `data:`. V texte receptov, komentárov a správ sa odkazy neaktivujú.
- **Limity** sa počítajú z riadkov v databáze, nie v pamäti: 10 receptov a 50 fotiek za deň, 5 komentárov za 10 minút.
- **Kontaktný formulár** je jediný verejný zápis bez účtu, preto má viac vrstiev:
  1. skryté pole, ktoré človek nevidí, a odmietnutie odoslania do 3 sekúnd od načítania;
  2. [ALTCHA](https://github.com/altcha-org/altcha) (licencia MIT): prehliadač na pozadí vypočíta malú úlohu, ktorú server overí. Beží na našom serveri, funguje aj lokálne a nepotrebuje cookies. Úloha platí 10 minút a dá sa použiť raz. Zber signálov o správaní používateľa vo widgete vypnúť;
  3. limit 3 správy za hodinu a 10 za deň na IP adresu, celkovo 100 za hodinu. Kontrola a zápis bežia pod zámkom v jednej transakcii, aby ich súbežné požiadavky neobišli;
  4. IP sa neukladá, iba HMAC odtlačok s tajným kľúčom `FORM_SECRET` (IPv6 po rozsahoch /64), a po 24 hodinách sa maže. Hlavičke `X-Forwarded-For` aplikácia verí len od nastavenej proxy.

  Ak by to v produkcii nestačilo, ďalší krok je Cloudflare Turnstile alebo Vercel BotID. Oba sú služby tretích strán, BotID navyše [funguje len na Verceli](https://vercel.com/kb/guide/vercel-botid-vs-cloudflare-turnstile.md).
- **Zakázané prípady** zo súboru `povodny-web/supabase/test-bezpecnosti.sql` sa prepíšu na testy API skôr, než sa súbor zmaže.

## 6. Fotky

1. Prehliadač fotku zmenší na 1 600 px (prevziať funkciu `resizeImage`) a pošle po jednej. [Limit Vercelu je 4,5 MB na požiadavku](https://vercel.com/docs/functions/limitations), aplikácia preto prijme najviac 4 MB.
2. Server overí skutočný formát (JPEG, PNG, WebP), otočí podľa EXIF, odstráni metadáta a uloží WebP v šírke 1 600 a 480 px. Podrobnosti sú v časti Ochrana nahrávania.
3. Rozhranie `PhotoStorage` má `put`, `delete` a `url`. Lokálna implementácia zapisuje do `storage/` a vydáva ju route handler `/media/[...key]`. V stránkach je obyčajný `<img>` so `srcset`; `next/image` netreba, zmenšeniny už existujú. Pred spustením pribudne Vercel Blob.
4. Kľúč obsahuje náhodné UUID. Fotky čakajúcich receptov tak nie sú uhádnuteľné, ale kto má priamy odkaz, uvidí ich.
5. `npm run jobs:cleanup` maže nepripojené fotky staršie ako 24 hodín, exspirované sessions a použité úlohy formulára, odtlačky IP po 24 hodinách a vybavené správy po 6 mesiacoch. **Musí vynechať fotky, na ktoré odkazuje čakajúci návrh úpravy.**

### Ochrana nahrávania

| Hrozba | Opatrenie |
| --- | --- |
| Program alebo HTML premenované na `.jpg` | Prípona, názov ani `Content-Type` od klienta nerozhodujú. Server skontroluje úvodné bajty podľa zoznamu povolených formátov **ešte pred** dekódovaním a potom zhodu s formátom, ktorý zistí `sharp`. |
| Skript v SVG | SVG sa neprijíma. Kontrola pred dekódovaním je nutná, `sharp` sám SVG prijme. |
| Kód v metadátach alebo za koncom obrázka | Ukladá sa len obrázok nanovo zakódovaný z pixelov. Originál ostáva iba v pamäti a zahodí sa. |
| Obrázok, ktorý po rozbalení zaplní pamäť | Najviac 4 MB, 40 megapixelov a prvá snímka. Naraz sa spracúvajú najviac 2 fotky na inštanciu, s časovým limitom. |
| Prepísanie súboru na serveri | Názov generuje server, pôvodný sa nepoužije. Úložisko je mimo `public/` a zdrojového kódu a súbory v ňom sa nikdy nespúšťajú. |
| Prehliadač spustí súbor ako stránku | `/media/*` posiela pevne `Content-Type: image/webp`, `X-Content-Type-Options: nosniff` a `Content-Security-Policy: default-src 'none'; sandbox`. |
| Chyba v knižnici na obrázky | Závislosti sú zamknuté a automaticky kontrolované v CI. Kontajner beží bez práv roota a zapisuje len do úložiska. |

**Overené 24. 12. 2026** so `sharp` 0.35.6: skript v EXIF aj dáta prilepené za JPEG po prekódovaní zmizli; SVG, HTML s príponou `.jpg`, falošná hlavička, obrázok s 81 megapixelmi a useknutý súbor boli odmietnuté.

Antivírus sa nepridáva, lebo web neprijíma ani nevydáva iné súbory než prekódované obrázky. Ak pribudnú prílohy iného typu, treba to prehodnotiť.

Pri 35 pôvodných fotkách ostáva autor, licencia a odkaz; seed ich prenesie do `photos`.

## 7. Stránky a klient

| URL | Indexovať |
| --- | :-: |
| `/`, `/recepty`, `/kategoria/[slug]`, `/recept/[slug]`, `/videorecepty` | ✓ |
| `/kontakt`, `/pravidla`, `/cookies`, `/ochrana-osobnych-udajov` | ✓ |
| `/hladat?q=`, `/zoznam/[token]`, `/oblubene`, `/prihlasenie`, `/registracia`, `/vitaj`, `/ucet`, `/moje-recepty`, `/pridat`, `/upravit/[id]`, `/admin/*` | nie |

- Všetky stránky vykreslí server. Klientske komponenty sú len interaktívne časti: prepočet surovín, galéria, obľúbené, menu, formuláre a nezhasínanie obrazovky.
- HTML štruktúra a názvy CSS tried sa preberú z `povodny-web/`, aby sa vzhľad nezmenil.
- Formuláre používajú stav v Reacte a rovnakú Zod schému ako server. Knižnicu na formuláre nepridávame.
- Obľúbené neprihláseného sú v `localStorage` s pôvodným kľúčom `pekari-oblubene`. Stránka `/oblubene` si ich karty načíta cez `lookup`.
- Voľba počítačovej verzie na mobile sa presunie z `localStorage` do cookie, aby server nastavil `viewport` bez inline skriptu.
- Malý klientsky komponent presmeruje staré adresy `/#/recept/...` na nové.
- Neznámy recept alebo kategória volá `notFound()` a vráti HTTP 404. Kontrola musí prebehnúť pred začatím streamovania, preto tieto stránky nemajú `loading.tsx`.
- **SEO údaje od admina** majú prednosť, prázdne sa odvodia z názvu a popisu. Do stránky sa nikdy nevkladá skrytý text ani zoznam kľúčových slov.
- **SEO:** `generateMetadata`, `sitemap.ts`, `robots.ts` a JSON-LD `Recipe`. Google [vyžaduje `name` a `image`](https://developers.google.com/search/docs/appearance/structured-data/recipe); recept bez fotky preto JSON-LD nedostane.
- **Service worker:** stránky obsahujú údaje prihláseného, preto sa ich bežná odpoveď do cache neukladá. Pre offline si service worker stiahne verejnú stránku receptu bez cookies a uloží túto anonymnú verziu spolu so súbormi z `/_next/static`. `/api/*`, účet a administrácia sa neukladajú nikdy.

### Príprava na ďalšie jazyky

Prvá verzia má jediný jazyk `sk` a adresy bez jazykovej predpony. Aby sa ďalší jazyk dal pridať bez prepisu, platí od začiatku:

- Žiadny text rozhrania nie je v komponente. Patrí do `messages/sk.json` vrátane `aria-label`, titulkov stránok a chýb formulárov. Lint odmietne text priamo v JSX. Dlhé právne stránky sú samostatné súbory v `src/content/sk/`.
- Počty, dátumy a čísla formátuje `next-intl`, nie vlastné funkcie. Vety sa neskladajú z častí.
- V databáze sú pri pevných hodnotách kódy, napríklad `easy`, nie slovenské slová.
- Odkazy vytvára spoločný komponent `Link` a funkcie v `src/lib/routes.ts`, žiadna adresa nie je napísaná priamo v stránke.
- `<html lang>` a jazyk v metadátach idú z nastavenia jazyka.

**Keď pribudne druhý jazyk:** slovenské adresy ostanú bez zmeny a nové dostanú predponu, napríklad `/en/...`. Stránky sa presunú do `src/app/[locale]/`, doplní sa prepínač, `hreflang` a sitemap. Ak sa budú prekladať aj recepty, migrácia pridá tabuľky prekladov pre recepty a kategórie s vlastným slugom na jazyk. Teraz ich nevytvárame, lebo závisia od toho, kto a ako bude prekladať.

## 8. Lokálne spustenie

Vývoj, databáza v Dockeri a Next.js v Node:

```
npm install
npm run setup     # .env z .env.example, databáza, migrácie, seed
npm run dev       # http://localhost:3000, zmeny sa prejavia hneď
```

Všetko v Dockeri:

```
docker compose --profile app up --build
```

- Obraz používa `output: "standalone"`. Služby v `compose.yaml`: `db` (Postgres 18, healthcheck, volume), `migrate` (migrácie a seed, potom skončí) a `app`. Posledné dve sú v profile `app`.
- Porty sú naviazané na `127.0.0.1`. Fotky a databáza sú v pomenovaných volumes. Obraz Postgres 18 používa volume na `/var/lib/postgresql`, nie na podpriečinku `data`.
- `npm run db:reset` zmaže lokálnu databázu. Odmietne bežať, ak hostiteľ nie je lokálny.

Premenné: `DATABASE_URL`, `APP_ENV`, `APP_ORIGIN`, `APP_LOCALE`, `PORT`, `STORAGE_DIR`, `AUTH_DEV_LOGIN`, `FORM_SECRET`, `LOG_LEVEL`. Chýbajúca alebo neplatná hodnota zastaví štart so zrozumiteľnou správou. Kontroluje sa v `instrumentation.ts`, nie pri builde. Každá premenná pribudne s úlohou, ktorá ju prvá použije. `PORT` číta priamo Next.js, preto musí byť v prostredí, nie v `.env`. Tajné hodnoty nesmú mať predponu `NEXT_PUBLIC_`.

## 9. Testy a CI

- **Testy služieb a API** bežia vo Vitest proti skutočnému Postgresu v databáze `pekari_test`, bez mockovania databázy. Route handler sa volá priamo s objektom `Request`. Každý paralelný worker má vlastnú databázu alebo schému.
- Každá služba má test úspechu, neplatného vstupu a zakázaného prístupu pre každú rolu, ktorá ju nesmie volať.
- **E2E** v Playwrighte beží proti produkčnému buildu a pokrýva hlavné cesty na počítači aj v mobile.
- `npm run check` spustí lint, typy a testy. GitHub Actions spustí to isté, migrácie up, down, up, `next build`, E2E a build Docker obrazu.

## 10. Vercel neskôr

Návrh s ním počíta, ale prvá verzia ho nerieši:

- Next.js sa nasadí bez vlastného servera. Telo požiadavky je obmedzené na 4,5 MB, preto sa fotky posielajú po jednej.
- Postgres bude externý. Aplikácia použije pooling, migrácie priame pripojenie.
- Stav nie je v pamäti ani na disku, okrem lokálnej implementácie `PhotoStorage`.
- Región funkcie treba nastaviť blízko databázy v EÚ, [predvolený je v USA](https://vercel.com/docs/functions/limitations).
- Ak bude treba stránky cachovať, bude sa musieť zmeniť CSP s nonce. V prvej verzii na to nie je dôvod.
- Do spustenia sa pracuje vo vetve `vyvoj`. Ak je Vercel napojený na `main`, zlúčenie rozpracovanej štruktúry by zmenilo živý web.
