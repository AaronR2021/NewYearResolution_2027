import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const websiteRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = join(websiteRoot, "../mobile/assets");
const destinationRoot = join(websiteRoot, "public/assets");
const folders = ["branding", "icons", "illustrations", "backgrounds", "progress"];

function copyTree(source, destination) {
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(source)) {
    const from = join(source, entry);
    const to = join(destination, entry);
    if (statSync(from).isDirectory()) {
      copyTree(from, to);
    } else {
      copyFileSync(from, to);
    }
  }
}

mkdirSync(destinationRoot, { recursive: true });

for (const folder of folders) {
  const destination = join(destinationRoot, folder);
  rmSync(destination, { recursive: true, force: true });
  copyTree(join(sourceRoot, folder), destination);
}

copyFileSync(
  join(sourceRoot, "branding/app-icon.svg"),
  join(websiteRoot, "src/app/icon.svg"),
);

console.log(`Synced Life OS production assets to ${destinationRoot}`);
