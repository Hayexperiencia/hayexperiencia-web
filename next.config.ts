import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // El catálogo en archivos (CATALOGO_FUENTE=archivos) se lee de disco en el servidor:
  // hay que copiarlo a la salida standalone.
  outputFileTracingIncludes: {
    "/*": ["content/**/*.json"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "hayexperiencia.com" },
      { protocol: "https", hostname: "studio.hayexperiencia.com" },
    ],
  },
};

export default nextConfig;
