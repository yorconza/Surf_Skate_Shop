import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));

const pages = Object.fromEntries(
  readdirSync(resolve(root, "pages"))
    .filter((file) => file.endsWith(".html"))
    .map((file) => [file.replace(".html", ""), resolve(root, "pages", file)])
);

export default defineConfig({
  build: {
    rollupOptions: {
      input: { main: resolve(root, "index.html"), ...pages },
    },
  },
});