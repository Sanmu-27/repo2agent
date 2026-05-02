#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { doctor, doctorBadge, doctorJson, formatDoctor } from "../lib/doctor.js";
import { generateAll, generateTarget, targets } from "../lib/generate.js";
import { scanRepo } from "../lib/scanner.js";

export function parseArgs(argv) {
  const args = { _: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith("--")) {
      args._.push(item);
      continue;
    }
    const key = item.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      index += 1;
    }
  }
  return args;
}

function help() {
  console.log(`repo2agent

Turn any repository into an AI-coding-agent-ready repo in 10 seconds.

Usage:
  repo2agent init [--dir .] [--targets all|codex,claude,cursor,copilot] [--force] [--dry-run]
  repo2agent check [--dir .] [--targets all|codex,claude,cursor,copilot]
  repo2agent doctor [--dir .] [--markdown] [--json] [--badge] [--min-score 75]
  repo2agent print <target> [--dir .]
  repo2agent scan [--dir .]

Targets:
  ${targets.map((target) => target.id).join(", ")}
`);
}

export function selectedTargets(value) {
  if (!value || value === "all") return targets.map((target) => target.id);
  return value.split(",").map((target) => target.trim()).filter(Boolean);
}

export function outputPath(root, targetId) {
  const target = targets.find((item) => item.id === targetId);
  if (!target) throw new Error(`Unknown target: ${targetId}`);
  return path.join(root, target.path);
}

export function writeFileSafe(filePath, content, force) {
  if (fs.existsSync(filePath) && !force) {
    return { status: "skipped", reason: "exists" };
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
  return { status: "written" };
}

export function commandInit(args) {
  const root = path.resolve(String(args.dir || "."));
  const scan = scanRepo(root);
  const ids = selectedTargets(args.targets);
  const generated = generateAll(scan, ids);
  const quiet = Boolean(args.quiet);
  for (const item of generated) {
    const filePath = outputPath(root, item.target.id);
    if (args["dry-run"]) {
      console.log(`--- ${path.relative(root, filePath)} ---\n${item.content}`);
      continue;
    }
    const result = writeFileSafe(filePath, item.content, Boolean(args.force));
    const label = path.relative(root, filePath);
    if (quiet) {
      continue;
    }
    if (result.status === "written") {
      console.log(`created ${label}`);
    } else {
      console.log(`skipped ${label} (${result.reason}; use --force to overwrite)`);
    }
  }
  if (!quiet) {
    console.log(`agent readiness: ${scan.score}/100`);
  }
}

export function commandCheck(args) {
  const root = path.resolve(String(args.dir || "."));
  const scan = scanRepo(root);
  const ids = selectedTargets(args.targets);
  const quiet = Boolean(args.quiet);
  let failures = 0;
  for (const id of ids) {
    const expected = generateTarget(scan, id);
    const filePath = outputPath(root, id);
    if (!fs.existsSync(filePath)) {
      failures += 1;
      if (!quiet) console.log(`missing ${path.relative(root, filePath)}`);
      continue;
    }
    const current = fs.readFileSync(filePath, "utf8");
    if (current !== expected.content) {
      failures += 1;
      if (!quiet) console.log(`stale ${path.relative(root, filePath)}`);
    } else {
      if (!quiet) console.log(`ok ${path.relative(root, filePath)}`);
    }
  }
  if (!quiet) {
    console.log(`agent readiness: ${scan.score}/100`);
  }
  process.exitCode = failures ? 1 : 0;
}

export function commandPrint(args) {
  const targetId = args._[1];
  if (!targetId) throw new Error("Missing target. Example: repo2agent print codex");
  const root = path.resolve(String(args.dir || "."));
  const scan = scanRepo(root);
  console.log(generateTarget(scan, targetId).content);
}

export function commandScan(args) {
  const root = path.resolve(String(args.dir || "."));
  console.log(JSON.stringify(scanRepo(root), null, 2));
}

export function commandDoctor(args) {
  const root = path.resolve(String(args.dir || "."));
  const report = doctor(scanRepo(root));
  const minScore = args["min-score"] === undefined ? null : Number(args["min-score"]);
  if (args.badge) {
    console.log(JSON.stringify(doctorBadge(report), null, 2));
  } else if (args.json) {
    console.log(JSON.stringify(doctorJson(report), null, 2));
  } else {
    console.log(formatDoctor(report, { markdown: Boolean(args.markdown) }));
  }
  const hasHighPriorityIssue = report.suggestions.some((suggestion) => suggestion.level === "high");
  const belowMinScore = Number.isFinite(minScore) ? report.score < minScore : false;
  process.exitCode = hasHighPriorityIssue || belowMinScore ? 1 : 0;
}

export function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];
  try {
    if (!command || command === "help" || args.help) return help();
    if (command === "init") return commandInit(args);
    if (command === "check") return commandCheck(args);
    if (command === "doctor") return commandDoctor(args);
    if (command === "print") return commandPrint(args);
    if (command === "scan") return commandScan(args);
    throw new Error(`Unknown command: ${command}`);
  } catch (error) {
    console.error(`repo2agent: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
