export const targetDefinitions = [
  {
    id: "codex",
    title: "AGENTS.md",
    path: "AGENTS.md",
    extra: "\n\n## Codex Notes\n\n- Use fast search tools such as `rg` where available.\n- Make manual edits with the repository's normal editing flow.\n"
  },
  {
    id: "claude",
    title: "CLAUDE.md",
    path: "CLAUDE.md",
    extra: "\n\n## Claude Code Notes\n\n- Keep explanations concise and concrete.\n- Ask for clarification only when a wrong assumption could cause real rework.\n"
  },
  {
    id: "cursor",
    title: "Cursor Repository Rules",
    path: ".cursor/rules/repo.mdc",
    extra: "\n\n## Cursor Notes\n\n- Apply these rules to code edits, reviews, refactors, and generated tests.\n"
  },
  {
    id: "copilot",
    title: "GitHub Copilot Instructions",
    path: ".github/copilot-instructions.md",
    extra: "\n\n## Copilot Notes\n\n- Prefer small, reviewable suggestions.\n- Include tests or usage examples for behavior changes.\n"
  }
];
