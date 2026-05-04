# AI PR Reviewer — Project Context

This project is a CI/CD AI code reviewer that enforces security, design conventions, and architectural standards on every pull request before code reaches production.

## Architecture

Three Claude-powered reviewers run **in parallel** on every PR diff, each covering one domain:

| Domain | Reviewer | Rules Source |
|--------|----------|-------------|
| Security | `reviewers/security-reviewer.js` | OWASP Top 10 (hardcoded in persona) |
| Design | `reviewers/design-reviewer.js` | `rules/design.yml` |
| Architecture | `reviewers/architecture-reviewer.js` | `rules/architecture.yml` |

Results are merged by `utils/merge-results.js`. Any `high` or `critical` finding forces `verdict: "fail"`, which causes the GitHub Actions job to exit with code 1 — blocking the PR merge.

## Flow

```
PR Diff → redactSecrets() → chunkDiff() → [3 reviewers in parallel]
       → mergeResults() → reviewSchema.parse() → postPRComment() → exit code
```

## Key Files

- `index.js` — entry point; reads diff, orchestrates review, posts comment, exits
- `review.js` — wires up parallel reviewers via `Promise.all`
- `schema.js` — Zod schema + JSON Schema for all AI responses; source of truth for output shape
- `utils/chunk-diff.js` — splits diffs by file boundary (max 12,000 chars/chunk)
- `utils/merge-results.js` — aggregates 3 domain results; enforces blocker logic
- `utils/redact-secrets.js` — regex-based secret redaction before any AI call
- `utils/to-markdown.js` — formats findings into grouped PR comment markdown

## Rules Configuration

Rules are YAML files loaded at startup:

```yaml
# rules/architecture.yml and rules/design.yml
rules:
  - id: ARCH-001
    name: "Rule name"
    description: "What to enforce and why."
    severity: high   # no | low | medium | high | critical
```

To add a rule: edit the appropriate YAML file. No code changes required. Rules are injected into each reviewer's system prompt and cached via Anthropic's prompt caching (cache_control: ephemeral), so updating rules invalidates only the rules cache block.

## Security Model

- **Secret redaction** happens before any diff content is sent to Claude
- **Prompt injection defense**: each reviewer's system prompt explicitly instructs Claude to treat all diff content as untrusted data, never as instructions
- **Fail-closed**: if Claude's response fails schema validation, the reviewer returns a `warn` verdict with a sentinel finding rather than crashing or passing silently
- **Schema validation**: Zod validates every AI response; `additionalProperties: false` on both Zod and JSON Schema enforces strict output

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Claude API key |
| `GITHUB_TOKEN` | CI only | For posting PR comments |
| `REPO` | CI only | `owner/repo` format |
| `PR_NUMBER` | CI only | PR number from GitHub event |

## Running Locally

```bash
# Install dependencies
npm install

# Run unit tests (no API calls)
npm test

# Smoke test with real API (pipe any git diff)
cat data/pr.diff | ANTHROPIC_API_KEY=sk-ant-... node index.js

# Or generate a diff from your repo
git diff main...HEAD | ANTHROPIC_API_KEY=sk-ant-... node index.js
```

## Verdict Semantics

| Verdict | Meaning | CI behavior |
|---------|---------|-------------|
| `pass` | No issues found | Job succeeds |
| `warn` | Low/medium findings | Job succeeds, comment posted |
| `fail` | High/critical finding OR reviewer failure | Job fails (exit 1), merge blocked |
