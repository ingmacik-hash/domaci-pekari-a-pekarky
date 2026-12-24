import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Pokyny pre agentov sú v CLAUDE.md. V AGENTS.md necháva `next dev` len upozornenia na bezpečnostné aktualizácie.
  agentRules: false,
  // Hlavičky, ktoré nezávisia od požiadavky, platia aj pre statické súbory. CSP s nonce pridáva src/proxy.ts.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    {
      source: "/fonts/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ],
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
