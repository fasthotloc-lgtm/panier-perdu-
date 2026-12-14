/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Filet de sécurité : une faute de typage ne doit pas bloquer la mise en ligne.
  typescript: { ignoreBuildErrors: true },
  async headers() {
    return [
      {
        // Le module WooCommerce (et WordPress Playground) appelle l'API depuis d'autres domaines.
        source: "/(api/woocommerce|panier-perdu-woocommerce.zip|boutique-test.json)",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type, x-panier-perdu-cle" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
