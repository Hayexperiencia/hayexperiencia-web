import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // El catálogo en archivos (CATALOGO_FUENTE=archivos) se lee de disco en el servidor:
  // hay que copiarlo a la salida standalone.
  outputFileTracingIncludes: {
    "/*": ["content/**/*.json"],
  },
  // Una sola página de ALUNA: /aluna. La ficha vieja tenía plan de pagos, 11 lotes y otro
  // WhatsApp. Temporal (307) para poder deshacerlo sin que quede en la caché del navegador.
  async redirects() {
    return [{ source: "/proyectos/aluna", destination: "/aluna", permanent: false }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "hayexperiencia.com" },
      { protocol: "https", hostname: "studio.hayexperiencia.com" },
    ],
  },
};

export default nextConfig;
