// Genera kb-manifest.json a partir de lo que haya en content/. Se ejecuta en cada despliegue.
import { readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = readdirSync(join(root, "content"), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(root, "content", d.name))
    .filter((f) => f.toLowerCase().endsWith(".md"))
    .map((f) => `content/${d.name}/${f}`))
  .sort();

writeFileSync(join(root, "kb-manifest.json"),
  JSON.stringify({ name: "TacMind OS", version: "2.0.0", files }, null, 2) + "\n");
console.log(`kb-manifest.json: ${files.length} temas`);
