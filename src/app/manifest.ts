import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wandern Ops",
    short_name: "Wandern",
    description: "Internal ops tool for Wandern Co.",
    start_url: "/",
    display: "standalone",
    background_color: "#1c2620",
    theme_color: "#1c2620",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
