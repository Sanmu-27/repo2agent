import { generateTarget, targets } from "./generate.js";

function hasCommand(scan, name) {
  return scan.commands.some((command) => command.name === name || command.name.includes(name));
}

function agentCoverage(scan) {
  return targets.map((target) => ({
    target,
    present: scan.existingAgentFiles.includes(target.path)
  }));
}

function buildSuggestions(scan) {
  const suggestions = [];
  const coverage = agentCoverage(scan);
  const missingTargets = coverage.filter((item) => !item.present);

  if (missingTargets.length) {
    suggestions.push({
      level: "high",
      title: "Generate missing agent instruction files",
      detail: `Missing: ${missingTargets.map((item) => item.target.path).join(", ")}.`,
      fix: "repo2agent init"
    });
  }

  if (!hasCommand(scan, "test")) {
    suggestions.push({
      level: "high",
      title: "Add or expose a test command",
      detail: "Agents work better when they know the smallest reliable verification command.",
      fix: "Add a test script such as npm run test, python -m pytest, go test ./..., or cargo test."
    });
  }

  if (!hasCommand(scan, "lint")) {
    suggestions.push({
      level: "medium",
      title: "Add a lint command",
      detail: "A lint command gives agents a fast guardrail for formatting and common mistakes.",
      fix: "Add a lint script and rerun repo2agent init --force."
    });
  }

  if (!hasCommand(scan, "typecheck") && scan.stack.includes("TypeScript")) {
    suggestions.push({
      level: "medium",
      title: "Add a TypeScript typecheck command",
      detail: "Type-aware verification catches many agent-introduced regressions before tests run.",
      fix: "Add a typecheck script such as tsc --noEmit, then rerun repo2agent init --force."
    });
  }

  if (!scan.projectMap.length) {
    suggestions.push({
      level: "low",
      title: "Create a recognizable project structure",
      detail: "No common source, test, docs, examples, app, or package directories were detected.",
      fix: "Add conventional directories or document the layout in AGENTS.md."
    });
  }

  if (!scan.packageManager && !scan.stack.length) {
    suggestions.push({
      level: "low",
      title: "Document the stack explicitly",
      detail: "repo2agent could not infer a language or package manager from common project files.",
      fix: "Add package metadata or edit generated instructions with stack details."
    });
  }

  return suggestions;
}

export function doctor(scan) {
  const coverage = agentCoverage(scan);
  const generated = targets.map((target) => generateTarget(scan, target.id));
  return {
    score: scan.score,
    grade: scan.score >= 85 ? "ready" : scan.score >= 65 ? "close" : "needs-work",
    scan,
    coverage,
    suggestions: buildSuggestions(scan),
    generated
  };
}

export function doctorJson(report) {
  return {
    score: report.score,
    grade: report.grade,
    repository: {
      name: report.scan.name,
      packageManager: report.scan.packageManager,
      stack: report.scan.stack,
      projectMap: report.scan.projectMap
    },
    agentFiles: report.coverage.map((item) => ({
      target: item.target.id,
      path: item.target.path,
      present: item.present
    })),
    commands: report.scan.commands,
    suggestions: report.suggestions
  };
}

export function doctorBadge(report) {
  const color = report.score >= 85 ? "brightgreen" : report.score >= 65 ? "yellow" : "red";
  return {
    schemaVersion: 1,
    label: "agent-ready",
    message: `${report.score}/100`,
    color
  };
}

export function formatDoctor(report, { markdown = false } = {}) {
  const lines = [];
  const heading = markdown ? "## repo2agent doctor" : "repo2agent doctor";
  lines.push(heading);
  lines.push("");
  lines.push(`Score: ${report.score}/100 (${report.grade})`);
  lines.push("");
  lines.push(markdown ? "### Agent Files" : "Agent files");
  for (const item of report.coverage) {
    const status = item.present ? "ok" : "missing";
    lines.push(`- ${status}: ${item.target.path}`);
  }
  lines.push("");
  lines.push(markdown ? "### Suggestions" : "Suggestions");
  if (!report.suggestions.length) {
    lines.push("- ok: No actionable issues detected.");
  } else {
    for (const suggestion of report.suggestions) {
      lines.push(`- [${suggestion.level}] ${suggestion.title}`);
      lines.push(`  ${suggestion.detail}`);
      lines.push(`  Fix: ${suggestion.fix}`);
    }
  }
  lines.push("");
  lines.push(markdown ? "### Detected Commands" : "Detected commands");
  if (!report.scan.commands.length) {
    lines.push("- none");
  } else {
    for (const command of report.scan.commands) {
      lines.push(`- ${command.name}: ${command.command}`);
    }
  }
  return lines.join("\n");
}
