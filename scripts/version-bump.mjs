/**
 * Auto-bump manifest.json + versions.json to match the version npm just set.
 *
 * Runs during `npm version`, which exposes the new version via
 * process.env.npm_package_version. Mirrors obsidian-composer's version-bump.mjs.
 *
 * Usage (invoked automatically by the package.json "version" script):
 *   $ npm version patch|minor|major
 */

import { readFileSync, writeFileSync } from "node:fs";

const targetVersion = process.env.npm_package_version;
if (!targetVersion) {
  console.error("✗ npm_package_version not set — run this via `npm version`.");
  process.exit(1);
}

// --- manifest.json: set version, keep minAppVersion -------------------------
const manifestPath = "manifest.json";
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const { minAppVersion } = manifest;
manifest.version = targetVersion;
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

// --- versions.json: append the new version -> minAppVersion entry ------------
const versionsPath = "versions.json";
const versions = JSON.parse(readFileSync(versionsPath, "utf8"));
versions[targetVersion] = minAppVersion;
writeFileSync(versionsPath, JSON.stringify(versions, null, 2) + "\n");

console.log(`✓ bumped manifest.json + versions.json -> ${targetVersion}`);
