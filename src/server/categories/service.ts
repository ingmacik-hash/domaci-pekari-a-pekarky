import "server-only";

export type Category = { slug: string; name: string; icon: string };

// Dočasne v kóde, kým kategórie nepríjdu z databázy (úloha U04). Poradie je poradie v menu.
const CATEGORIES: Category[] = [
  { slug: "chlieb", name: "Chlieb", icon: "🍞" },
  { slug: "pecivo", name: "Pečivo", icon: "🥖" },
  { slug: "bagety-a-sendvice", name: "Bagety a sendviče", icon: "🥪" },
  { slug: "slane-pecivo", name: "Slané pečivo", icon: "🥨" },
  { slug: "sladke-pecivo", name: "Sladké pečivo", icon: "🥐" },
  { slug: "specialne-pecivo", name: "Špeciálne pečivo", icon: "🍕" },
  { slug: "kolace", name: "Koláče", icon: "🥧" },
  { slug: "zakusky", name: "Zákusky", icon: "🧁" },
  { slug: "kvasok-a-kvaskovanie", name: "Kvások a kváskovanie", icon: "🫙" },
];

export async function listCategories(): Promise<Category[]> {
  return CATEGORIES;
}
