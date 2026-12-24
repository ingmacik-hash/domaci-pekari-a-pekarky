type Dictionary = { [key: string]: string | Dictionary };

/**
 * Testovací preklad: `Recepty` -> `[Řečęptý]`. Text, ktorý ostane na stránke bez
 * hranatých zátvoriek, nie je v slovníku. Premenné a značky v správe sa nemenia.
 */
export function pseudoTranslate<T extends Dictionary>(messages: T): T {
  return Object.fromEntries(
    Object.entries(messages).map(([key, value]) => [
      key,
      typeof value === "string" ? `[${accent(value)}]` : pseudoTranslate(value),
    ]),
  ) as T;
}

const ACCENTS: Record<string, string> = { a: "ä", c: "ç", e: "ë", i: "ï", n: "ñ", o: "ö", u: "ü", y: "ÿ" };

function accent(message: string): string {
  // V ICU správe je na párnej úrovni zátvoriek text, na nepárnej názov premennej alebo zápis množného čísla.
  let depth = 0;
  let inTag = false;
  return [...message]
    .map((char) => {
      if (char === "{") depth++;
      else if (char === "}") depth--;
      else if (char === "<") inTag = true;
      else if (char === ">") inTag = false;
      else if (!inTag && depth % 2 === 0) return ACCENTS[char] ?? char;
      return char;
    })
    .join("");
}
