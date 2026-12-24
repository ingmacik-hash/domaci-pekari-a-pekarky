# Domáci pekári a pekárky

Slovenský receptár v Next.js (App Router). Pred prácou si prečítaj [docs/README.md](docs/README.md): zadanie, technický návrh a plán úloh s pravidlami pre agentov.

**Next.js sa medzi verziami mení. Pred použitím jeho funkcie si prečítaj dokumentáciu nainštalovanej verzie v `node_modules/next/dist/docs`**, nespoliehaj sa na pamäť.

## Príkazy

- `npm run dev`: vývoj na http://localhost:3000
- `npm run check`: lint, typy a testy, musí prejsť pred každým PR
- `npm run build && npm run e2e`: testy v prehliadači
- `npm run povodny-web`: pôvodný web na http://localhost:3001, predloha vzhľadu

## Konvencie

- Komentáre a commity po slovensky, identifikátory, kľúče slovníka a hodnoty v databáze po anglicky.
- Texty rozhrania len v `messages/sk.json`, tykáme. Platí aj pre `aria-label` a titulky stránok.
- Vzhľad preberáme z `povodny-web/`: rovnaké HTML a triedy zo `src/app/styles.css`.
- Odkaz v rámci webu je vždy `Link` z `@/components/link` s adresou z `@/lib/routes`.
- Dáta číta stránka cez službu zo `src/server/<oblasť>/service.ts`. Databázu, `sharp` ani úložisko mimo `src/server` neimportuj a služby nesmú importovať `next/*`. Stráži to lint.
- Route handler obaľuje `handle` zo `src/server/http.ts`: kontroluje `Origin`, veľkosť tela a schému (`z.strictObject`). Očakávanú chybu hoď ako `ApiError`; nový kód pridaj do `src/lib/error-codes.ts` a do slovníka, časť `errors`.
- Novú premennú prostredia pridaj do `src/server/config.ts` aj `.env.example`.
- `"use client"` len pri prvku, ktorý ho potrebuje.
- Jedna úloha je jedna vetva `uloha/uXX-nazov` a jeden PR do `vyvoj`. Do `main` sa počas vývoja nezlučuje.
