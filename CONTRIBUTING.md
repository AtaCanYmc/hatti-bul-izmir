# Contributing

Thanks for considering a contribution to İzmir Transit Puzzle.

## Before starting

- Read `PROJECT_BRIEF.md` and `AGENTS.md`.
- Check `docs/MVP_SCOPE.md` to confirm the work belongs in the current release.
- Search existing issues and the roadmap to avoid duplicate work.
- For transport data changes, read `docs/TRANSPORT_DATA.md` and `docs/PRIVACY_LEGAL_AND_ATTRIBUTION.md`.

## Contribution principles

- Prefer small, focused changes.
- Keep domain logic independent of UI and data-source adapters.
- Add tests for new rules and edge cases.
- Preserve provenance for imported data.
- Avoid introducing new dependencies without explaining their purpose and maintenance cost.
- Do not include live API responses, user secrets or personal data in fixtures.

## Suggested workflow

1. Create a focused branch.
2. Implement one issue or coherent change.
3. Add tests and update relevant documentation.
4. Run lint, type-check and tests.
5. Open a pull request with context, screenshots for visible UI changes, test results and known limitations.

## Pull request checklist

- [ ] Scope matches the current roadmap/MVP.
- [ ] Relevant tests were added or updated.
- [ ] Lint and type-check pass.
- [ ] Data-source assumptions are documented and verified.
- [ ] Documentation and decision records are updated where necessary.
- [ ] No keys, tokens, personal data or unlicensed datasets were committed.
- [ ] UI changes include desktop and narrow-screen checks where applicable.

## Commit messages

Use clear, action-oriented messages. Conventional Commits are recommended, for example:

- `feat(game): add daily challenge seed`
- `feat(routing): validate directed route segments`
- `fix(data): reject invalid stop coordinates`
- `docs(data): clarify ferry source limitations`
- `test(scoring): cover transfer constraint failures`

## Data contributions

A data contribution must identify the source, access date, license/terms, transformation process and validation method. A screenshot or map appearance is not sufficient proof that two stops are connected. If the source does not establish a fact, mark it as unresolved instead of guessing.
