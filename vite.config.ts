import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/sensory-maze/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "感官推理迷宮",
        short_name: "感官迷宮",
        description: "觀察風、氣味、溫度與濕度，從未知迷宮中找到出口。",
        theme_color: "#0b1110",
        background_color: "#07100e",
        display: "standalone",
        start_url: "/sensory-maze/",
        icons: [
          { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }
        ]
      },
      workbox: { navigateFallback: "/sensory-maze/index.html" }
    })
  ],
  test: { environment: "node" }
});
