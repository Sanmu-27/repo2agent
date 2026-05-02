# repo2agent launch plan

## One-liner

repo2agent is ESLint for AI coding agents: it generates AGENTS.md, CLAUDE.md, Cursor rules, Copilot instructions, and a CI-ready agent-readiness score.

## GitHub repository setup

Description:

```text
ESLint for AI coding agents: generate AGENTS.md, CLAUDE.md, Cursor rules, Copilot instructions, and a CI-ready agent-readiness score.
```

Topics:

```text
ai-agent
coding-agent
codex
claude-code
cursor
github-copilot
agents-md
developer-tools
cli
github-action
```

## Short pitch

AI coding agents are useful, but most repositories do not tell them how to work safely. repo2agent scans a repo, detects stack and verification commands, generates instruction files for the major coding-agent tools, checks drift, and lets CI enforce an agent-readiness score.

## Show HN

Title:

```text
Show HN: repo2agent - ESLint for AI coding agents
```

Body:

```text
I built repo2agent, a tiny zero-dependency CLI that makes a repository ready for AI coding agents before they touch the code.

It scans your repo and generates:
- AGENTS.md for Codex-style agents
- CLAUDE.md for Claude Code
- Cursor repository rules
- GitHub Copilot instructions

It also has:
- repo2agent check, to detect stale generated agent instructions
- repo2agent doctor, to score agent readiness
- --json and --badge outputs for bots and dashboards
- a bundled GitHub Action quality gate

The idea is simple: not another coding agent, but the missing quality gate around coding agents.

Try:

npx repo2agent init
npx repo2agent doctor
```

## X / Twitter

```text
I built repo2agent: ESLint for AI coding agents.

npx repo2agent init

It generates:
- AGENTS.md
- CLAUDE.md
- Cursor rules
- GitHub Copilot instructions

Then:

npx repo2agent doctor

gives your repo an agent-readiness score for CI.
```

Thread version:

```text
1/ I built repo2agent: ESLint for AI coding agents.

It makes a repo agent-ready before Codex, Claude Code, Cursor, or Copilot touches the code.

npx repo2agent init
```

```text
2/ It generates the files coding agents already look for:

- AGENTS.md
- CLAUDE.md
- .cursor/rules/repo.mdc
- .github/copilot-instructions.md
```

```text
3/ It also adds a quality gate:

npx repo2agent doctor --min-score 70

You get an agent-readiness score, stale-file checks, JSON output, badge output, and a bundled GitHub Action.
```

```text
4/ Zero API keys. Zero model calls. Works in private repos.

The goal: not another coding agent, but the safety layer around coding agents.
```

## Reddit / V2EX

```text
I made a small CLI called repo2agent.

The problem: Codex, Claude Code, Cursor, and Copilot all need repo-specific instructions, but every tool wants a different file.

repo2agent scans the project and generates the right instruction files automatically:
- AGENTS.md
- CLAUDE.md
- .cursor/rules/repo.mdc
- .github/copilot-instructions.md

It also checks whether those files are stale and gives the repo an agent-readiness score for CI.

It is local, zero-dependency, no API key, no model calls.
```

## Product Hunt / short listing

```text
repo2agent is ESLint for AI coding agents. It scans a repository, generates AGENTS.md, CLAUDE.md, Cursor rules, and GitHub Copilot instructions, then gives CI an agent-readiness score it can enforce.
```

## Launch checklist

- Record a 20-30 second terminal demo.
- Add screenshots or GIF to README.
- Publish npm package.
- Create GitHub release `v0.1.0`.
- Post Show HN.
- Post X thread with demo.
- Post Reddit and V2EX.
- Submit to awesome AI coding agent lists.
- Open discussions/issues with AGENTS.md and coding-agent communities.
