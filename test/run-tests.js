import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { commandCheck, commandDoctor, commandInit, commandPrint } from "../bin/repo2agent.js";
import { doctor, doctorBadge, doctorJson, formatDoctor } from "../lib/doctor.js";
import { generateTarget } from "../lib/generate.js";
import { scanRepo } from "../lib/scanner.js";

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

function tempRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "repo2agent-"));
  fs.mkdirSync(path.join(root, "src"));
  fs.mkdirSync(path.join(root, "tests"));
  fs.writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify(
      {
        name: "sample-app",
        scripts: {
          test: "node --test",
          lint: "eslint .",
          build: "vite build"
        },
        dependencies: {
          react: "^19.0.0",
          vite: "^6.0.0"
        },
        devDependencies: {
          typescript: "^5.0.0"
        }
      },
      null,
      2
    )
  );
  fs.writeFileSync(path.join(root, "package-lock.json"), "{}");
  return root;
}

test("scanRepo detects stack, commands, and project map", () => {
  const root = tempRepo();
  const scan = scanRepo(root);
  assert.equal(scan.name, "sample-app");
  assert.equal(scan.packageManager, "npm");
  assert.ok(scan.stack.includes("React"));
  assert.ok(scan.stack.includes("Vite"));
  assert.ok(scan.stack.includes("TypeScript"));
  assert.ok(scan.commands.some((command) => command.command === "npm run test"));
  assert.ok(scan.projectMap.includes("src"));
});

test("generateTarget writes stable fingerprint", () => {
  const root = tempRepo();
  const scan = scanRepo(root);
  const first = generateTarget(scan, "codex");
  const second = generateTarget(scan, "codex");
  assert.equal(first.content, second.content);
  assert.match(first.content, /repo2agent:fingerprint=/);
});

test("init writes selected target files", () => {
  const root = tempRepo();
  commandInit({ dir: root, targets: "codex,claude", quiet: true });
  assert.ok(fs.existsSync(path.join(root, "AGENTS.md")));
  assert.ok(fs.existsSync(path.join(root, "CLAUDE.md")));
  assert.ok(!fs.existsSync(path.join(root, ".github/copilot-instructions.md")));
});

test("check fails when generated files are stale", () => {
  const root = tempRepo();
  commandInit({ dir: root, targets: "codex", quiet: true });
  fs.appendFileSync(path.join(root, "AGENTS.md"), "\nmanual drift\n");
  const originalExitCode = process.exitCode;
  process.exitCode = 0;
  commandCheck({ dir: root, targets: "codex", quiet: true });
  assert.equal(process.exitCode, 1);
  process.exitCode = originalExitCode;
});

test("init output is stable after generated agent files appear", () => {
  const root = tempRepo();
  commandInit({ dir: root, targets: "all", quiet: true });
  const originalExitCode = process.exitCode;
  process.exitCode = 0;
  commandCheck({ dir: root, targets: "all", quiet: true });
  assert.equal(process.exitCode, 0);
  process.exitCode = originalExitCode;
});

test("print outputs one target", () => {
  const root = tempRepo();
  let output = "";
  const originalLog = console.log;
  console.log = (value) => {
    output += `${value}\n`;
  };
  try {
    commandPrint({ _: ["print", "cursor"], dir: root });
  } finally {
    console.log = originalLog;
  }
  assert.match(output, /Cursor Repository Rules/);
  assert.match(output, /alwaysApply: true/);
});

test("doctor reports missing agent files and commands", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "repo2agent-empty-"));
  fs.mkdirSync(path.join(root, "src"));
  const report = doctor(scanRepo(root));
  const text = formatDoctor(report);
  assert.equal(report.grade, "needs-work");
  assert.ok(report.suggestions.some((suggestion) => suggestion.title.includes("Generate missing")));
  assert.match(text, /AGENTS\.md/);
});

test("doctor command sets failing exit code for high priority suggestions", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "repo2agent-doctor-"));
  const originalLog = console.log;
  const originalExitCode = process.exitCode;
  let output = "";
  console.log = (value) => {
    output += `${value}\n`;
  };
  process.exitCode = 0;
  try {
    commandDoctor({ dir: root });
  } finally {
    console.log = originalLog;
  }
  assert.equal(process.exitCode, 1);
  assert.match(output, /repo2agent doctor/);
  process.exitCode = originalExitCode;
});

test("doctor reports no actionable issues after init", () => {
  const root = tempRepo();
  commandInit({ dir: root, targets: "all", quiet: true });
  const report = doctor(scanRepo(root));
  const text = formatDoctor(report);
  assert.equal(report.suggestions.some((suggestion) => suggestion.level === "high"), false);
  assert.match(text, /Agent files/);
});

test("doctorJson returns stable machine-readable shape", () => {
  const root = tempRepo();
  commandInit({ dir: root, targets: "codex", quiet: true });
  const json = doctorJson(doctor(scanRepo(root)));
  assert.equal(json.repository.name, "sample-app");
  assert.ok(json.agentFiles.some((item) => item.target === "codex" && item.present));
  assert.equal(Object.hasOwn(json, "generated"), false);
});

test("doctor command respects min-score threshold", () => {
  const root = tempRepo();
  commandInit({ dir: root, targets: "all", quiet: true });
  const originalLog = console.log;
  const originalExitCode = process.exitCode;
  console.log = () => {};
  process.exitCode = 0;
  try {
    commandDoctor({ dir: root, "min-score": "99" });
  } finally {
    console.log = originalLog;
  }
  assert.equal(process.exitCode, 1);
  process.exitCode = originalExitCode;
});

test("doctor command can print json", () => {
  const root = tempRepo();
  let output = "";
  const originalLog = console.log;
  const originalExitCode = process.exitCode;
  console.log = (value) => {
    output += `${value}\n`;
  };
  process.exitCode = 0;
  try {
    commandDoctor({ dir: root, json: true });
  } finally {
    console.log = originalLog;
  }
  const parsed = JSON.parse(output);
  assert.equal(parsed.repository.name, "sample-app");
  assert.ok(Array.isArray(parsed.suggestions));
  process.exitCode = originalExitCode;
});

test("doctorBadge returns shields-compatible json", () => {
  const root = tempRepo();
  commandInit({ dir: root, targets: "all", quiet: true });
  const badge = doctorBadge(doctor(scanRepo(root)));
  assert.equal(badge.schemaVersion, 1);
  assert.equal(badge.label, "agent-ready");
  assert.match(badge.message, /^\d+\/100$/);
});

test("doctor command can print badge json", () => {
  const root = tempRepo();
  let output = "";
  const originalLog = console.log;
  const originalExitCode = process.exitCode;
  console.log = (value) => {
    output += `${value}\n`;
  };
  process.exitCode = 0;
  try {
    commandDoctor({ dir: root, badge: true });
  } finally {
    console.log = originalLog;
  }
  const parsed = JSON.parse(output);
  assert.equal(parsed.label, "agent-ready");
  process.exitCode = originalExitCode;
});

let failed = 0;
for (const item of tests) {
  try {
    item.fn();
    console.log(`ok - ${item.name}`);
  } catch (error) {
    failed += 1;
    console.error(`not ok - ${item.name}`);
    console.error(error);
  }
}

if (failed) {
  process.exitCode = 1;
} else {
  console.log(`\n${tests.length} tests passed`);
}
