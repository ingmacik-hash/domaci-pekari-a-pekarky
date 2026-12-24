# Domáci pekári a pekárky

Slovenský receptár v Next.js. Čo má web robiť a ako je postavený, je v [docs/](docs/README.md).

## Spustenie

Treba Node.js 26 (na Macu napríklad `brew install node@26`).

```
npm install
cp .env.example .env
npm run dev
```

Web beží na http://localhost:3000. Iný port: `PORT=3005 npm run dev`, a rovnakú adresu nastav v `.env` ako `APP_ORIGIN`.

Produkčný build: `npm run build` a potom `npm run start`.

## Pôvodný web na porovnanie

```
npm run povodny-web
```

Statický web z priečinka `povodny-web/` beží na http://localhost:3001 a je predlohou vzhľadu.

## Kontroly

| Príkaz | Čo robí |
| --- | --- |
| `npm run check` | lint, typy a testy |
| `npm run e2e` | testy v prehliadači proti produkčnému buildu; najprv spusti `npm run build`, treba nainštalovaný Google Chrome |

## Jazyk

Texty rozhrania sú v `messages/sk.json`. S `APP_LOCALE=en-XA` v `.env` sa web zobrazí v testovacom pseudojazyku: všetko zo slovníka je v hranatých zátvorkách, takže text napísaný natvrdo je hneď vidieť.
