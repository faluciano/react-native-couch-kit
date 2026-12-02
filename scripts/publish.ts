import { join } from "path";
import { appendFileSync, readFileSync, writeFileSync } from "fs";
import { spawnSync } from "child_process";

const PACKAGES_DIR = join(process.cwd(), "packages");
const IS_CI = Boolean(process.env.CI);

// List of packages to publish (order matters if there are strict dep chains, but parallel is usually fine for npm)
const PACKAGES = [
  "core",
  "runtime",
  "client",
  "display",
  "host",
  "cli",
  "devtools",
];

// Only npm's specific "version already exists" message counts as an
// already-published (skippable) error. A bare 403 is NOT safe to treat this
// way: authentication failures and first-publish permission errors (e.g. for a
// brand-new package) also return 403, and swallowing those would silently skip
// a real, unpublished release.
// npm's staged publishing answers a repeat with "Cannot publish over
// previously staged version" (409) instead, which is the same situation.
const ALREADY_PUBLISHED_PATTERN =
  /cannot publish over (the )?previously (published versions|staged version)/i;

function isAlreadyPublishedError(stderr: string): boolean {
  return ALREADY_PUBLISHED_PATTERN.test(stderr);
}

function getPackageJsonPath(pkgName: string) {
  return join(PACKAGES_DIR, pkgName, "package.json");
}

function readPackageJson(pkgName: string) {
  return JSON.parse(readFileSync(getPackageJsonPath(pkgName), "utf-8"));
}

// 1. Gather all current versions
console.log("🔍 Resolving workspace versions...");
const versionMap = new Map<string, string>();
for (const pkg of PACKAGES) {
  const json = readPackageJson(pkg);
  versionMap.set(json.name, json.version);
  console.log(`   ${json.name} -> ${json.version}`);
}

// 2. Publish each package
for (const pkg of PACKAGES) {
  console.log(`\n📦 Preparing to publish ${pkg}...`);
  const pkgPath = getPackageJsonPath(pkg);
  const originalContent = readFileSync(pkgPath, "utf-8");
  const json = JSON.parse(originalContent);

  let modified = false;
  // Set instead of exiting inside the try below: process.exit there would skip
  // the finally that restores package.json, leaving resolved versions behind.
  let failed = false;

  // Helper to replace workspace versions in dependencies
  const replaceWorkspaceDeps = (deps: Record<string, string> | undefined) => {
    if (!deps) return;
    for (const [depName, depVersion] of Object.entries(deps)) {
      if (depVersion.startsWith("workspace:")) {
        const resolvedVersion = versionMap.get(depName);
        if (resolvedVersion) {
          console.log(
            `   Fixing dependency ${depName}: ${depVersion} -> ${resolvedVersion}`,
          );
          deps[depName] = resolvedVersion;
          modified = true;
        } else {
          console.warn(
            `   ⚠️  Warning: Could not resolve workspace dependency: ${depName}`,
          );
        }
      }
    }
  };

  replaceWorkspaceDeps(json.dependencies);
  replaceWorkspaceDeps(json.peerDependencies);
  replaceWorkspaceDeps(json.devDependencies);

  if (modified) {
    writeFileSync(pkgPath, JSON.stringify(json, null, 2) + "\n");
  }

  try {
    console.log(`   🚀 Publishing ${json.name}...`);
    const publishArgs = ["publish", "--access", "public"];
    if (IS_CI) publishArgs.push("--provenance");

    const result = spawnSync("npm", publishArgs, {
      cwd: join(PACKAGES_DIR, pkg),
      stdio: IS_CI ? ["pipe", "inherit", "pipe"] : "inherit",
      timeout: 120_000,
      env: { ...process.env },
    });

    if (result.signal === "SIGTERM") {
      console.error(`   ❌ Publish timed out for @couch-kit/${pkg}`);
      if (IS_CI) failed = true;
    }

    if (failed) {
      // Timed out in CI: already reported above.
    } else if (result.status !== 0) {
      const stderr = result.stderr?.toString() ?? "";

      if (IS_CI) {
        if (isAlreadyPublishedError(stderr)) {
          console.log(
            `   ℹ️  ${json.name} already published at this version, skipping.`,
          );
        } else {
          console.error(`   ❌ Failed to publish ${pkg}`);
          if (stderr) console.error(stderr);
          if (result.stdout) console.error(result.stdout.toString());
          failed = true;
        }
      } else {
        console.error(`   ❌ Failed to publish ${pkg}`);
        console.warn(
          `   ⚠️  Continuing despite error (run with CI=1 for fail-fast behavior)...`,
        );
      }
    } else {
      console.log(`   ✅ Published ${pkg}`);

      // Create the git tag so changesets/action@v1 can push it
      const tag = `${json.name}@${json.version}`;
      const tagResult = spawnSync("git", ["tag", tag], {
        cwd: process.cwd(),
        stdio: "pipe",
      });
      if (tagResult.status === 0) {
        console.log(`   🏷️  Created tag: ${tag}`);
      } else {
        const tagErr = tagResult.stderr?.toString() ?? "";
        // Tag may already exist (e.g., re-run) — not fatal
        console.warn(`   ⚠️  Could not create tag ${tag}: ${tagErr.trim()}`);
      }

      // changesets/action@v1 detected publishes by parsing this stdout line.
      console.log(`🦋  New tag:  ${tag}`);

      // changesets/action@v2 no longer reads stdout: it passes CHANGESETS_OUTPUT,
      // a path to an NDJSON file, and expects one `git-tag` event per published
      // package. Without these events `published` stays false, so git tags are
      // not pushed and no GitHub Release is created (this is why host 1.7.17
      // and 2.0.0 published to npm with no release).
      const outputPath = process.env.CHANGESETS_OUTPUT;
      if (outputPath) {
        const event = { type: "git-tag", tag, packageName: json.name };
        appendFileSync(outputPath, `${JSON.stringify(event)}\n`);
        console.log(`   📝 Recorded ${tag} in CHANGESETS_OUTPUT`);
      }
    }
  } catch (e) {
    console.error(`   ❌ Error publishing ${pkg}:`, e);
    if (IS_CI) failed = true;
  } finally {
    // 4. Revert changes
    if (modified) {
      console.log(`   🔄 Reverting package.json for ${pkg}`);
      writeFileSync(pkgPath, originalContent);
    }
  }

  // Fail fast in CI, now that this package's package.json is restored.
  if (failed) process.exit(1);
}

console.log("\n✨ All done!");
