"use client";

import { routes } from "@/lib/routes";
import sk from "../../messages/sk.json";
import "./fonts.css";
import "./styles.css";

/**
 * Posledná záchrana, keď zlyhá samotný layout. Prekladač vtedy nie je k dispozícii, preto
 * číta slovník priamo. Odkaz je obyčajné `<a>`, aby sa web načítal nanovo aj bez JavaScriptu.
 */
export default function GlobalError() {
  const t = sk.serverError;
  return (
    <html lang="sk">
      <body>
        <title>{t.title}</title>
        <main className="container empty">
          <h1 className="page-title">{t.title}</h1>
          <p>{t.text}</p>
          <a className="btn" href={routes.home()}>
            {t.home}
          </a>
        </main>
      </body>
    </html>
  );
}
