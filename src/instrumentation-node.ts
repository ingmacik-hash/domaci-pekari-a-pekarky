import { getConfig } from "@/server/config";

/** Zastaví štart servera, keď konfigurácia nie je v poriadku. Pri builde sa nespúšťa. */
export function checkConfig() {
  try {
    getConfig();
  } catch (error) {
    // Bez exit by Next.js bežal ďalej a každá stránka by vrátila 500.
    console.error(`\n${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
