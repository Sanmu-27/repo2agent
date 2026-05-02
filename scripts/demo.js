import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { commandCheck, commandDoctor, commandInit } from "../bin/repo2agent.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "examples", "nextjs");
const demoRoot = fs.mkdtempSync(path.join(os.tmpdir(), "repo2agent-demo-"));

copyDir(source, demoRoot);

const commands = [
  ["repo2agent doctor --dir examples/nextjs", () => commandDoctor({ dir: demoRoot })],
  ["repo2agent init --dir examples/nextjs", () => commandInit({ dir: demoRoot })],
  ["repo2agent doctor --dir examples/nextjs", () => commandDoctor({ dir: demoRoot })],
  ["repo2agent check --dir examples/nextjs", () => commandCheck({ dir: demoRoot })]
];

const lines = [];
for (const [label, run] of commands) {
  lines.push(`$ ${label}`);
  const output = captureConsole(run);
  if (output.trim()) lines.push(output.trim());
  lines.push("");
}

const output = lines.join("\n").trim() + "\n";
console.log(output);
fs.mkdirSync(path.join(root, "docs"), { recursive: true });
fs.writeFileSync(path.join(root, "docs", "demo.txt"), output);

function captureConsole(run) {
  const originalLog = console.log;
  const originalError = console.error;
  const originalExitCode = process.exitCode;
  let output = "";
  console.log = (value = "") => {
    output += `${value}\n`;
  };
  console.error = (value = "") => {
    output += `${value}\n`;
  };
  process.exitCode = 0;
  try {
    run();
  } finally {
    console.log = originalLog;
    console.error = originalError;
    process.exitCode = originalExitCode;
  }
  return output;
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const sourcePath = path.join(from, entry.name);
    const targetPath = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDir(sourcePath, targetPath);
    } else {
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}
