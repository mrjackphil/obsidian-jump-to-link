import {defineConfig} from "vitest/config";

export default defineConfig({
    resolve: {
        alias: {
            types: "/types.ts",
            obsidian: "/tests/obsidian-stub.ts",
        },
    },
    test: {
        environment: "node",
        include: ["tests/**/*.test.ts"],
        setupFiles: ["tests/setup.ts"],
    },
});
