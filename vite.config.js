import { cpSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function copyAssets() {
    return {
        name: "copy-assets",
        apply: "build",
        closeBundle() {
            cpSync("assets", "dist/assets", { recursive: true });
        },
    };
}

export default defineConfig({
    plugins: [react(), copyAssets()],
    base: "/ponyplanner/",
});
