<!--
Sync Impact Report
Version change: template (unversioned) -> 1.0.0
Modified principles: N/A (initial ratification; template placeholders replaced)
Added sections: Core Principles; Technology & Platform Constraints; Development Workflow & Quality Gates; Governance
Removed sections: N/A
Templates requiring updates:
  - .specify/templates/plan-template.md (uses constitution as runtime reference; no edits required)
  - .specify/templates/spec-template.md (no changes required)
  - .specify/templates/tasks-template.md (no changes required)
Follow-up TODOs: none
-->

# Order Line Quantity Constitution

## Core Principles

### I. API-First Contract with Node.js and Express

All backend behavior MUST be exposed through an HTTP API built with Node.js and Express in
TypeScript. Endpoints MUST implement the status codes, error codes, response bodies, and validation
order defined in the approved feature specification, stopping at the first failing rule. Request and
response shapes MUST be represented by shared TypeScript types rather than ad-hoc `object` or
untyped data. Rejected requests MUST NOT mutate stored state.

**Rationale**: Wholesale order edits rely on a precise, predictable contract shared by the UI and its
callers; Express on Node.js is the project's required API stack.

### II. React UI Components with Clear Boundaries

All user-interface behavior MUST be implemented as React components in TypeScript under `src/ui`.
Components MUST receive their data and behavior through typed props and MUST NOT reach directly into
server stores or network internals; asynchronous saves are supplied by callers. Interactive controls
MUST expose accessible labels and roles, and error and success feedback MUST use the roles required
by the specification.

**Rationale**: React is the project's required UI stack, and prop-driven components keep screens
independently testable and decoupled from API details.

### III. TypeScript Strictness (NON-NEGOTIABLE)

Code MUST compile under TypeScript strict mode. The use of `any` and `@ts-ignore` is prohibited.
Public APIs and shared data models MUST have explicit, accurate types, and `npm run typecheck` MUST
pass before work is considered complete.

**Rationale**: Strict typing catches contract mismatches between API and UI at build time and keeps
the small codebase safe to change.

### IV. Test-Verified Behavior

Every new or changed behavior MUST be covered by automated tests. API tests MUST verify success
paths, each validation failure and its precedence, and that rejected requests leave state unchanged.
UI tests MUST verify initial values, save invocation, disabled-while-saving behavior, and exact
success and error messages. `npm test` MUST pass before a feature is reported complete.

**Rationale**: The specification defines exact externally observable behavior; automated tests are
the evidence that the implementation honours it.

### V. Spec Fidelity and Simplicity

Implementation MUST follow the approved specification and plan without inventing unrequested scope,
endpoints, dependencies, or abstractions. Prefer the simplest solution that satisfies the
requirements. When the specification and implementation diverge, the specification MUST be updated
through the Spec Kit workflow rather than silently changing behavior.

**Rationale**: Small, well-specified changes are easier to review and verify, and they keep the
project aligned with its documented intent.

## Technology & Platform Constraints

- **Runtime**: Node.js 20 or later with ES modules (`"type": "module"`).
- **API**: Express with TypeScript; application entry and routes live in `src/api/`.
- **UI**: React 18 with React DOM and TypeScript; components live in `src/ui/`.
- **Testing**: Vitest with Supertest for API tests and Testing Library with jsdom for UI tests.
- **Data**: Orders and lines are held in the project's in-memory sample store; persistence beyond it
  is out of scope unless a specification requires it.
- **Tooling**: The `check/` folder is verification infrastructure and MUST NOT be edited.

## Development Workflow & Quality Gates

Features MUST move through the Spec Kit workflow: specification, plan, tasks, and implementation.
Before any feature is declared complete, all of the following MUST succeed:

1. `npm run typecheck` — strict TypeScript compilation with no errors.
2. `npm test` — the full automated test suite.
3. `npm run check` — the project acceptance checks.

Reviews MUST confirm compliance with the Core Principles, verify that tests cover the acceptance
criteria, and reject unnecessary complexity or unrelated changes. Deviations from this constitution
MUST be documented and justified in the plan.

## Governance

This constitution supersedes ad-hoc development practices for this repository. Amendments require a
written proposal, review and approval by the project maintainer, and an updated constitution file
with a Sync Impact Report. Amendments take effect once merged.

Versioning follows semantic versioning: MAJOR for backward-incompatible principle removals or
redefinitions, MINOR for added principles or materially expanded guidance, and PATCH for
clarifications and non-semantic refinements. Every change MUST update the **Last Amended** date,
and the version line MUST match the Sync Impact Report.

All pull requests and reviews MUST verify compliance with these principles. Complexity must be
justified against the simplest solution, and unresolved violations MUST block completion.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
