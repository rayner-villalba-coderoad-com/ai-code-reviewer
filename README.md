# Secure AI PR Reviewer

A CI/CD tool that automatically reviews pull request diffs across three domains — security, design conventions, and architectural standards — using AI. Three reviewers run in parallel on every PR, post a structured comment, and block merges on high/critical findings.

## Features

- **Multi-domain review:** Security (OWASP Top 10), design conventions, and architectural standards run in parallel via `Promise.all`
- **Multi-provider:** Supports Anthropic (Claude) and Google (Gemini) via `AI_PROVIDER` env var — swap backends without changing any review logic
- **Secret redaction:** Regex-based scrubbing of secrets before any diff content reaches an AI API
- **Prompt injection defense:** Each reviewer's system prompt explicitly instructs the model to treat diff content as untrusted data
- **Fail-closed:** Schema validation errors produce a `warn` sentinel finding instead of crashing or silently passing
- **Configurable rules:** Design and architecture rules live in YAML files — no code changes needed to add or modify rules
- **Merge blocking:** Any `high` or `critical` finding forces `verdict: "fail"` and exits with code 1

## Project Structure

```
index.ts                    # Entry point: reads diff, orchestrates review, posts comment, exits
review.ts                   # Wires up parallel reviewers via Promise.all
post-pr-comment.ts          # Posts structured markdown comment to the PR
schema.ts                   # Zod schema + types (ReviewResult, Finding, Verdict, etc.)
tsconfig.json

providers/
  ai-client.ts              # AIClient interface + SystemPrompt type
  anthropic-client.ts       # Anthropic Claude implementation (with prompt caching)
  gemini-client.ts          # Google Gemini implementation (with structured output)
  index.ts                  # Factory: reads AI_PROVIDER and returns the right client

reviewers/
  security-reviewer.ts      # OWASP Top 10 security domain
  design-reviewer.ts        # SOLID, naming, DRY, complexity
  architecture-reviewer.ts  # Layering, coupling, observability, config management
  shared.ts                 # Shared chunk iteration + result aggregation

utils/
  chunk-diff.ts             # Splits diffs by file boundary (max 12,000 chars/chunk)
  merge-results.ts          # Aggregates 3 domain results; enforces blocker logic
  redact-secrets.ts         # Regex-based secret redaction
  to-markdown.ts            # Formats findings into grouped PR comment markdown
  load-rules.ts             # Parses rules/*.yml at startup
  fail-closed-result.ts     # Returns sentinel warn result on unhandled errors

rules/
  design.yml                # Design convention rules
  architecture.yml          # Architectural standards rules

tests/
  chunk-diff.test.ts
  merge-results.test.ts
  redact-secrets.test.ts
  schema.test.ts
  to-markdown.test.ts

data/
  pr.diff                   # Example diff for local smoke testing
```

## Review Flow

```
PR Diff → redactSecrets() → chunkDiff() → [security | design | architecture] (parallel)
        → mergeResults() → reviewSchema.parse() → postPRComment() → exit code
```

Each reviewer receives every chunk and returns a `ReviewResult`. The three results are merged: findings are concatenated, the worst verdict wins, and any `high`/`critical` finding forces `fail`.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `AI_PROVIDER` | No | `anthropic` (default) or `gemini` |
| `ANTHROPIC_API_KEY` | When provider is `anthropic` | Claude API key |
| `GEMINI_API_KEY` | When provider is `gemini` | Gemini API key |
| `GITHUB_TOKEN` | CI only | For posting PR comments |
| `REPO` | CI only | `owner/repo` format |
| `PR_NUMBER` | CI only | PR number from the GitHub event |

## Running Locally

```bash
# Install dependencies
npm install

# Run unit tests (no API calls)
npm test

# Type-check without emitting
npm run typecheck

# Smoke test with Anthropic (pipe any git diff)
git diff main...HEAD | ANTHROPIC_API_KEY=sk-ant-... npx tsx index.ts

# Smoke test with Gemini
git diff main...HEAD | AI_PROVIDER=gemini GEMINI_API_KEY=... npx tsx index.ts

# Use the sample diff
cat data/pr.diff | ANTHROPIC_API_KEY=sk-ant-... npx tsx index.ts
```

## Configuring Rules

Rules for the design and architecture reviewers live in `rules/design.yml` and `rules/architecture.yml`. Add or modify entries and the next review picks them up automatically — no code changes required.

```yaml
rules:
  - id: ARCH-001
    name: "No cross-layer imports"
    description: "Service layer must not import from the controller layer."
    severity: high   # no | low | medium | high | critical
```

Security rules are hardcoded in the security reviewer's system prompt and target OWASP Top 10.

## Verdict Semantics

| Verdict | Meaning | CI behavior |
|---|---|---|
| `pass` | No issues found | Job succeeds |
| `warn` | Low/medium findings only | Job succeeds, comment posted |
| `fail` | Any high/critical finding, or reviewer failure | Job fails (exit 1), merge blocked |

## CI/CD Integration

The included `.github/workflows/review.yml` triggers on every pull request open, sync, and reopen. It requires `AI_PROVIDER`, `ANTHROPIC_API_KEY` (or `GEMINI_API_KEY`), and `GITHUB_TOKEN` set as repository secrets.

The workflow fetches the PR diff, exports it to `$GITHUB_ENV` as `PR_DIFF`, then runs the reviewer. The final verdict is written to `$GITHUB_OUTPUT` so downstream jobs can branch on it.

## License

MIT
