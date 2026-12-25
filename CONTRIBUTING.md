# Contributing to ReconcileGST

Thank you for contributing to ReconcileGST.

## Development Setup

```bash
npm ci
npm run dev
```

Open http://localhost:3000 in your browser.

## Quality Checks

Run all checks locally before opening a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Contribution Guidelines

1. **Financial Correctness First:** Use exact integer Paise (`BigInt`) via `toPaise()` / `lib/memory-buffer.ts` for monetary calculations. Never use floating-point arithmetic for reconciliation totals or tolerances.
2. **Honest Documentation:** Only document features, benchmarks, and technologies that actually exist and have been verified in this repository.
3. **Synthetic Data Only:** Never commit real GST returns, client invoices, credentials, or personally identifiable information.
4. **Tests Required:** Add or update Vitest tests in `tests/` for any change affecting matching, parsing, validation, statutory rules, or exports.
5. **Security:** Neutralize spreadsheet formula prefixes on any new CSV/Excel export fields.

## Commit Message Convention

Use conventional commit prefixes:

- `feat:` new functionality
- `fix:` bug or financial calculation fix
- `refactor:` code cleanup without behavior change
- `test:` automated tests
- `build:` build system, dependencies, or Docker
- `ci:` GitHub Actions workflows
- `docs:` documentation updates
- `chore:` repository hygiene and maintenance

## Pull Request Process

1. Fork the repository or create a feature branch from `main`.
2. Make focused, minimal changes.
3. Ensure `typecheck`, `lint`, `test`, and `build` all pass.
4. Fill out the pull request template clearly, noting any test commands executed.
