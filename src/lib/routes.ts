declare const appPath: unique symbol;

/** Adresa v rámci webu. Vzniká len tu, preto sa do `Link` nedá napísať natvrdo. */
export type AppPath = string & { readonly [appPath]: true };

const path = (value: string) => value as AppPath;

export const routes = {
  home: () => path("/"),
  recipes: () => path("/recepty"),
  category: (slug: string) => path(`/kategoria/${encodeURIComponent(slug)}`),
  videos: () => path("/videorecepty"),
  search: () => path("/hladat"),
  favorites: () => path("/oblubene"),
  signIn: () => path("/prihlasenie"),
  register: () => path("/registracia"),
  account: () => path("/ucet"),
  addRecipe: () => path("/pridat"),
  rules: () => path("/pravidla"),
  cookies: () => path("/cookies"),
  privacy: () => path("/ochrana-osobnych-udajov"),
};
