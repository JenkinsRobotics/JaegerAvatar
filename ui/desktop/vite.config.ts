import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Our copy of Jaeger Agent's UI. `npm run dev` here talks to the app ./run.sh started (port 8796).
export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist", emptyOutDir: true },
  server: {
    proxy: Object.fromEntries(
      ["/api", "/events", "/say", "/health", "/interrupt", "/ui/config", "/agent", "/avatar", "/looks", "/players", "/settings", "/hardware", "/perform", "/texts", "/system", "/assets/file"].map((path) => [
        path,
        {
          target: "http://127.0.0.1:8796",
          changeOrigin: true,
          configure(proxy: {
            on: (
              event: string,
              cb: (request: {
                setHeader: (name: string, value: string) => void;
              }) => void,
            ) => void;
          }) {
            proxy.on("proxyReq", (request) =>
              request.setHeader("Origin", "http://127.0.0.1:8796"),
            );
          },
        },
      ]),
    ),
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
