# repo2agent examples

These tiny projects are here to make the launch demo concrete.

Run doctor before generating agent files:

```bash
node ../bin/repo2agent.js doctor --dir nextjs
node ../bin/repo2agent.js doctor --dir python-fastapi
```

Then generate instructions:

```bash
node ../bin/repo2agent.js init --dir nextjs
node ../bin/repo2agent.js init --dir python-fastapi
```

Run doctor again to see the score and missing-file suggestions improve:

```bash
node ../bin/repo2agent.js doctor --dir nextjs
node ../bin/repo2agent.js doctor --dir python-fastapi
```

Use `--dry-run` if you want to preview generated files without writing them.
