import { readFileSync } from "fs";
import { load } from "js-yaml";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface Rule {
    id: string;
    name: string;
    description: string;
    severity: string;
}

export interface RulesFile {
    rules: Rule[];
}

export function loadRules(relativePath: string): RulesFile {
    const fullPath = join(__dirname, "..", relativePath);
    return load(readFileSync(fullPath, "utf-8")) as RulesFile;
}
