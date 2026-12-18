import { defineConfig } from "vite";

// The repository's index.html is a complete offline build. Vite serves the
// editable TSX entry instead, so development still supports hot updates.
export default defineConfig({
  build: {
    rolldownOptions: { input: "app.html" },
    modulePreload: false,
  },
  plugins: [
    {
      name: "house-development-entry",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/(?:index\.html)?(?:\?|$)/.test(req.url))
            req.url = req.url.replace(/^\/(?:index\.html)?/, "/app.html");
          next();
        });
      },
    },
  ],
});
