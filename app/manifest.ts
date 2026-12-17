import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Plainfield Fantasy",
    short_name: "Plainfield",
    description: "Standings, history, records, rivalries and analytics for Plainfield Fantasy.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c1812",
    theme_color: "#0c1812",
    icons: [
      { src: "/icon", sizes: "192x192", type: "image/png" },
      { src: "/icon", sizes: "512x512", type: "image/png" },
    ],
  };
}
