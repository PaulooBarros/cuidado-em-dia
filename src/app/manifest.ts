import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cuidado em dia", short_name: "Cuidado", lang: "pt-BR", description: "Remédios da família, um de cada vez.",
    start_url: "/painel", display: "standalone", background_color: "#faf7f7", theme_color: "#26141f",
    icons: [192, 512].map((n) => ({ src: `/icone-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  };
}
