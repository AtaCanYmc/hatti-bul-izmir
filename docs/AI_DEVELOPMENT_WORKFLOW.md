# AI-Assisted Development Workflow

## 1. Goal

Use coding agents to accelerate implementation without allowing them to invent transport data, silently change product scope or make large unreviewed architectural changes.

## 2. Single source of truth

- Product vision: `PROJECT_BRIEF.md`
- Current release boundary: `docs/MVP_SCOPE.md`
- Architecture: `docs/TECHNICAL_ARCHITECTURE.md`
- Data truth and source integration: `docs/TRANSPORT_DATA.md`
- Domain contracts: `docs/DOMAIN_MODEL.md`
- Routing behavior: `docs/ROUTING_ENGINE.md`
- Challenge/scoring behavior: `docs/CHALLENGES_AND_SCORING.md`
- Accepted decisions: `docs/DECISIONS.md`

If the same rule appears in multiple files, keep the detailed definition in the relevant source document and link to it elsewhere.

## 3. Recommended task prompt structure

Give the agent:

1. One issue-sized objective.
2. Relevant document links/paths.
3. Exact expected behavior.
4. Files/packages that may be touched, if known.
5. Explicit non-goals.
6. Acceptance criteria.
7. Required tests.

Avoid vague prompts such as “finish the game” or “improve the architecture”.

## 4. Agent workflow

Ask the agent to:

1. Inspect the actual repository state before editing.
2. Read `AGENTS.md` and applicable docs.
3. Summarize existing architecture and identify the smallest implementation path.
4. List assumptions and data dependencies.
5. Implement one coherent change.
6. Add tests before or alongside implementation.
7. Run available checks.
8. Update docs if contracts change.
9. Report changed files, test commands/results and unresolved risks.

For larger work, ask for a plan first and then approve one milestone at a time. Do not ask an agent to implement all roadmap milestones in one pass.

## 5. Data-source prompts

When working on Open Data CS integration, explicitly instruct the agent to:

- inspect the installed SDK version;
- read the current exported types and method signatures;
- use source fixtures and schema validation;
- record exact source fields and provenance;
- verify the underlying dataset terms;
- never invent routes, stop order, service frequency or transfer links;
- distinguish absent data from empty data and endpoint failure.

## 6. Suggested implementation order

1. Repository/tooling scaffold.
2. Source inspection scripts and manifests.
3. Canonical domain types.
4. Small source fixtures.
5. One verified transport mode end-to-end.
6. Graph validation.
7. Route validation and routing algorithms.
8. Seeded challenge and score engine.
9. Map UI and first playable task.
10. Expand verified modes and content.

## 7. Code review checklist for AI-generated changes

- Does the change follow the accepted decisions?
- Does it add any unverified data assumption?
- Is the domain independent from UI/source SDK?
- Are IDs stable and directional semantics correct?
- Are transfer edges evidence-based?
- Are deterministic functions still deterministic?
- Are tests meaningful, not just snapshot updates?
- Is the UI honest about estimated values?
- Are dependencies and abstractions justified?
- Are docs updated where necessary?

## 8. Avoid these failure patterns

- Implementing every transport mode before validating one.
- Replacing uncertain source data with guessed values.
- Treating every close pair of stops as a transfer.
- Building a route engine inside React components.
- Adding accounts, APIs or multiplayer before proving single-player fun.
- Optimizing for Steam packaging before the web prototype is validated.
- Treating an AI-generated plan as evidence that a feature is implemented or tested.
