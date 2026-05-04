import { readFileSync } from "fs";
import { load } from "js-yaml";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function loadRules(relativePath) {
    const fullPath = join(__dirname, "..", relativePath);
    return load(readFileSync(fullPath, "utf-8"));
}
