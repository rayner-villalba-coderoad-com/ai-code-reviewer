# Secure AI PR Reviewer

Secure AI PR Reviewer is a tool designed to automatically review pull request diffs for security vulnerabilities and unsafe code patterns using AI. It provides actionable feedback and can post comments directly to pull requests, helping teams maintain secure codebases.

## Features
- **Automated PR Review:** Analyzes code diffs for security issues.
- **Fail-Closed Results:** Optionally enforces fail-closed policies for critical findings.
- **Secret Redaction:** Redacts secrets and sensitive data from review output.
- **Markdown Output:** Converts review results to markdown for easy PR commenting.
- **Customizable Schema:** Define and update security rules in `schema.js`.

## Project Structure
```
index.js                # Main entry point
review.js               # Core review logic
post-pr-comment.js      # Posts comments to PRs
schema.js               # Security rules/schema

data/
  pr.diff               # Example PR diff for testing
  safe.js               # Example of safe code
  vulnerable.js         # Example of vulnerable code

utils/
  fail-closed-result.js # Handles fail-closed logic
  redact-secrets.js     # Redacts secrets from output
  to-markdown.js        # Converts results to markdown
```

## Usage
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Run a review:**
   ```bash
   node review.js data/pr.diff
   ```
3. **Post a PR comment:**
   ```bash
   node post-pr-comment.js <pr_number> <review_result_file>
   ```

## Customization
- Update `schema.js` to add or modify security rules.
- Place new test diffs in the `data/` directory.

## Contributing
Pull requests are welcome! Please ensure your code passes security checks and includes tests for new rules.

## License
MIT License
