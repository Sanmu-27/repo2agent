import fs from "node:fs";
import path from "node:path";

const ignoredDirs = new Set([
  ".git",
  ".hg",
  ".svn",
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".next",
  ".nuxt",
  ".venv",
  "venv",
  "__pycache__"
]);

const agentConfigDirs = new Set([".cursor", ".github"]);

function exists(root, name) {
  return fs.existsSync(path.join(root, name));
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function topLevelDirs(root) {
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !ignoredDirs.has(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function detectPackageManager(root) {
  if (exists(root, "package.json") && !exists(root, "pnpm-lock.yaml") && !exists(root, "yarn.lock") && !exists(root, "bun.lockb") && !exists(root, "bun.lock")) {
    return "npm";
  }
  if (exists(root, "pnpm-lock.yaml")) return "pnpm";
  if (exists(root, "yarn.lock")) return "yarn";
  if (exists(root, "package-lock.json")) return "npm";
  if (exists(root, "bun.lockb") || exists(root, "bun.lock")) return "bun";
  if (exists(root, "uv.lock")) return "uv";
  if (exists(root, "poetry.lock")) return "poetry";
  if (exists(root, "Cargo.lock")) return "cargo";
  if (exists(root, "go.sum")) return "go";
  return null;
}

function commandForPackageManager(manager, script) {
  if (manager === "pnpm") return `pnpm ${script}`;
  if (manager === "yarn") return `yarn ${script}`;
  if (manager === "bun") return `bun run ${script}`;
  return `npm run ${script}`;
}

function detectCommands(root, manager, packageJson) {
  const commands = [];
  const scripts = packageJson?.scripts || {};
  for (const script of ["test", "lint", "typecheck", "build", "dev", "format"]) {
    if (scripts[script]) commands.push({ name: script, command: commandForPackageManager(manager || "npm", script) });
  }
  if (exists(root, "pyproject.toml") || exists(root, "pytest.ini") || exists(root, "tests")) {
    commands.push({ name: "python tests", command: "python -m pytest" });
  }
  if (exists(root, "go.mod")) commands.push({ name: "go tests", command: "go test ./..." });
  if (exists(root, "Cargo.toml")) commands.push({ name: "rust tests", command: "cargo test" });
  if (exists(root, "Makefile")) commands.push({ name: "make", command: "make test" });
  return dedupe(commands, (item) => item.command);
}

function detectStack(root, packageJson) {
  const stack = [];
  const deps = {
    ...(packageJson?.dependencies || {}),
    ...(packageJson?.devDependencies || {})
  };
  const depNames = new Set(Object.keys(deps));
  const checks = [
    ["Next.js", depNames.has("next")],
    ["React", depNames.has("react")],
    ["Vue", depNames.has("vue")],
    ["Svelte", depNames.has("svelte") || depNames.has("@sveltejs/kit")],
    ["Vite", depNames.has("vite")],
    ["Express", depNames.has("express")],
    ["TypeScript", depNames.has("typescript") || exists(root, "tsconfig.json")],
    ["Python", exists(root, "pyproject.toml") || exists(root, "requirements.txt")],
    ["Go", exists(root, "go.mod")],
    ["Rust", exists(root, "Cargo.toml")]
  ];
  for (const [name, enabled] of checks) {
    if (enabled) stack.push(name);
  }
  return stack;
}

function detectProjectMap(root) {
  const dirs = topLevelDirs(root).filter((dir) => !agentConfigDirs.has(dir));
  const preferred = ["src", "app", "lib", "packages", "apps", "components", "pages", "server", "api", "tests", "test", "docs", "examples"];
  return preferred.filter((dir) => dirs.includes(dir)).concat(dirs.filter((dir) => !preferred.includes(dir)).slice(0, 8));
}

function detectExistingAgentFiles(root) {
  return [
    "AGENTS.md",
    "CLAUDE.md",
    ".cursorrules",
    ".cursor/rules/repo.mdc",
    ".github/copilot-instructions.md",
    ".windsurfrules"
  ].filter((file) => exists(root, file));
}

function dedupe(items, keyFn) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const key = keyFn(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

function readinessScore(scan) {
  let score = 20;
  if (scan.stack.length) score += 15;
  if (scan.commands.some((command) => command.name.includes("test"))) score += 20;
  if (scan.commands.some((command) => command.name === "lint")) score += 10;
  if (scan.commands.some((command) => command.name === "typecheck")) score += 10;
  if (scan.projectMap.length) score += 10;
  if (scan.existingAgentFiles.length) score += 15;
  return Math.min(score, 100);
}

export function scanRepo(root) {
  const packagePath = path.join(root, "package.json");
  const packageJson = fs.existsSync(packagePath) ? readJson(packagePath) : null;
  const manager = detectPackageManager(root);
  const scan = {
    root,
    name: packageJson?.name || path.basename(root),
    packageManager: manager,
    stack: detectStack(root, packageJson),
    commands: detectCommands(root, manager, packageJson),
    projectMap: detectProjectMap(root),
    existingAgentFiles: detectExistingAgentFiles(root)
  };
  scan.score = readinessScore(scan);
  return scan;
}
