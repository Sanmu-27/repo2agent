# Release checklist

## Commit

```bash
git add .
git commit -m "feat: launch repo2agent"
```

Suggested first commit body:

```text
Add repo2agent, a zero-dependency CLI that makes repositories ready for AI coding agents.

- generate AGENTS.md, CLAUDE.md, Cursor rules, and Copilot instructions
- add doctor, check, JSON, badge, and min-score quality gate commands
- include GitHub Action wrapper, examples, demo assets, tests, and launch docs
```

## Push

```bash
git branch -M main
git remote add origin https://github.com/Sanmu-27/repo2agent.git
git push -u origin main
```

## Before publishing

```bash
npm test
node ./bin/repo2agent.js check --dir .
node ./bin/repo2agent.js doctor --dir . --min-score 70
npm run demo
npm pack --dry-run
```

## Publish

```bash
npm publish --access public
git tag v0.1.0
git push origin v0.1.0
```

## GitHub release

Title:

```text
v0.1.0 - repo2agent launch
```

Body:

```md
repo2agent is ESLint for AI coding agents.

This first release includes:

- `repo2agent init` to generate AGENTS.md, CLAUDE.md, Cursor rules, and GitHub Copilot instructions
- `repo2agent doctor` to score repository agent-readiness
- `repo2agent check` to detect stale generated instruction files
- `--json` and `--badge` output for bots, dashboards, and README badges
- `--min-score` for CI quality gates
- bundled GitHub Action support
- Next.js and Python example repos
- terminal GIF demo and launch docs

Try:

```bash
npx repo2agent init
npx repo2agent doctor
```
```

## After publishing

- Update README install snippets if the package name changes.
- Create GitHub release `v0.1.0`.
- Attach or paste the terminal demo from `docs/demo.txt`.
- Post the launch copy from `LAUNCH.md`.
