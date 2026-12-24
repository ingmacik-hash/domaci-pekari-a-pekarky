import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const DATA_ACCESS = [
  {
    regex: "^(pg|pg-.*|kysely|kysely/.*|sharp)$",
    message: "Databáza a fotky patria do src/server. Zavolaj službu.",
  },
  {
    regex: "(^@/|/)server/(db|storage)(/|$)",
    message: "Stránky a komponenty volajú len služby, nie databázu ani úložisko.",
  },
];

const LINK_ONLY = {
  regex: "^next/link$",
  message: "Použi Link z @/components/link a adresu z @/lib/routes.",
};

const HARDCODED_HREF = {
  selector: attributeValues("[name.name='href']", "Literal[value=/^\\u002F/]", "TemplateLiteral"),
  message: "Adresu vytvor funkciou z @/lib/routes.",
};

// Titulky a popisy v metadátach nie sú JSX, pravidlo na text v JSX ich nezachytí.
const HARDCODED_METADATA = {
  selector: "Property[key.name=/^(title|description)$/] > :matches(Literal, TemplateLiteral[expressions.length=0])",
  message: "Text patrí do messages/sk.json.",
};

const HARDCODED_ATTRIBUTE = {
  selector: attributeValues(
    "[name.name=/^(alt|aria-label|aria-description|label|placeholder|title)$/]",
    "Literal[value=/\\S/]",
    "TemplateLiteral",
  ),
  message: "Text patrí do messages/sk.json.",
};

/** Selektor na hodnotu atribútu zapísanú ako `a="x"` aj ako `a={"x"}`. */
function attributeValues(attribute, ...values) {
  return values
    .flatMap((value) => [
      `JSXAttribute${attribute} > ${value}`,
      `JSXAttribute${attribute} > JSXExpressionContainer > ${value}`,
    ])
    .join(", ");
}

const eslintConfig = [
  { ignores: [".next/**", "povodny-web/**", "next-env.d.ts", "test-results/**", "playwright-report/**"] },
  ...next,
  ...typescript,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [...DATA_ACCESS, LINK_ONLY] }],
      "no-restricted-syntax": ["error", HARDCODED_HREF, HARDCODED_METADATA, HARDCODED_ATTRIBUTE],
      "react/no-danger": "error",
      "react/jsx-no-literals": [
        "error",
        {
          noStrings: true,
          ignoreProps: true,
          // Znaky bez významu v jazyku. Všetko, čo sa dá preložiť, patrí do messages/sk.json.
          allowedStrings: ["🥖", "♥", "·", "☰", "✕"],
        },
      ],
    },
  },
  {
    files: ["src/components/link.tsx"],
    rules: { "no-restricted-imports": ["error", { patterns: DATA_ACCESS }] },
  },
  {
    files: ["src/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...DATA_ACCESS,
            { regex: "(^@/|/)(server|app|components)/|^next(/|$)", message: "src/lib sú čisté funkcie pre server aj klienta." },
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { regex: "^(next|next-intl|react|react-dom)(/|$)", message: "Služby o Next.js nevedia, pozri docs/02-technicky-navrh.md." },
            { regex: "(^@/|/)(app|components)/", message: "Vrstva služieb nesmie závisieť od stránok a komponentov." },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program:not(:has(> ImportDeclaration[source.value='server-only']))",
          message: "Súbor v src/server začína riadkom import \"server-only\".",
        },
      ],
    },
  },
];

export default eslintConfig;
