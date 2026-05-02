# Commit and publish commands

Use this after creating `https://github.com/Sanmu-27/repo2agent`.

## First commit

```bash
git init
git add .
git commit -m "feat: launch repo2agent"
git branch -M main
git remote add origin https://github.com/Sanmu-27/repo2agent.git
git push -u origin main
```

## Verify before npm publish

```bash
npm test
node ./bin/repo2agent.js check --dir .
node ./bin/repo2agent.js doctor --dir . --min-score 70
npm run demo
npm pack --dry-run
```

## Publish v0.1.0

```bash
npm publish --access public
git tag v0.1.0
git push origin v0.1.0
```

## Commit message body

```text
Add repo2agent, a zero-dependency CLI that makes repositories ready for AI coding agents.

- generate AGENTS.md, CLAUDE.md, Cursor rules, and Copilot instructions
- add doctor, check, JSON, badge, and min-score quality gate commands
- include GitHub Action wrapper, examples, demo assets, tests, and launch docs
```
