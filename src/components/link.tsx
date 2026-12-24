import NextLink from "next/link";
import type { ComponentProps } from "react";
import type { AppPath } from "@/lib/routes";

type Props = Omit<ComponentProps<typeof NextLink>, "href" | "prefetch"> & { href: AppPath };

/**
 * Jediný spôsob, ako odkazovať v rámci webu. Prednačítanie je vypnuté: všetky stránky sa
 * vykresľujú na serveri a hlavička s pätou by pri každom zobrazení spustila desiatky požiadaviek.
 */
export function Link(props: Props) {
  return <NextLink {...props} prefetch={false} />;
}
