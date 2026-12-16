# Implementation Plan: Change the Quantity of an Order Line

**Branch**: `001-order-line-quantity` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-order-line-quantity/spec.md`

## Summary

Implement `PATCH /orders/:orderId/lines/:lineId` in the existing Express app so a draft order line's
quantity can be changed to a whole number of units within 1–999 that is a multiple of the line's
`packSize`, validating in the specified order, recalculating `totalCents`, and leaving state
untouched on any rejection. Build the React
`QuantityEditor` component with a labelled number input, Save button disabled while pending,
clearing of prior feedback when a new save starts, and exact success/error feedback via
`role="status"` and `role="alert"`. Successful responses preserve read-only fields unchanged.

## Technical Context

**Language/Version**: TypeScript 5.6 (strict), Node.js >= 20, ES modules

**Primary Dependencies**: Express 4.21 (API), React 18.3 + React DOM (UI)

**Storage**: In-memory `Map<string, Order>` from `src/api/store.ts` (`createStore()`)

**Testing**: Vitest 2.1, Supertest 7 (API), Testing Library React 16 + jsdom (UI)

**Target Platform**: Node.js web service + browser-rendered React component

**Project Type**: Single repository with API (`src/api/`) and UI (`src/ui/`)

**Performance Goals**: Not specified; request handling is in-memory and immediate

**Constraints**: TypeScript strict, no `any`, no `@ts-ignore`, do not edit `check/`

**Scale/Scope**: Two modules (one endpoint, one component); single-order in-memory sample data

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Evidence in Plan |
|-----------|--------|------------------|
| I. API-First Contract (Node.js + Express) | PASS | Endpoint added to Express app in `src/api/app.ts`; exact status/error codes and validation order from spec; shared types from `src/api/types.ts`; rejections mutate nothing |
| II. React UI Components with Clear Boundaries | PASS | `QuantityEditor` in `src/ui/QuantityEditor.tsx`, typed props (`line`, `onSave`), no direct API access; accessible label and required roles |
| III. TypeScript Strictness | PASS | `tsconfig.json` has `strict: true`; explicit types, no `any`/`@ts-ignore`; `npm run typecheck` gate |
| IV. Test-Verified Behavior | PASS | Tests cover valid update, recalculation, read-only field preservation, `packSize: 1` boundary values 1 and 999, every error code/order, no mutation on rejection, UI initial state, save call, pending disable, feedback clearing on new save, success/error messages |
| V. Spec Fidelity and Simplicity | PASS | Only the specified endpoint and component are built; no new dependencies or abstractions |
| Technology & Platform Constraints | PASS | Express/Node.js API, React UI, Vitest/Supertest/Testing Library, in-memory store, `check/` untouched |
| Development Workflow & Quality Gates | PASS | Plan, tasks, implementation followed by `npm run typecheck`, `npm test`, `npm run check` |

No violations; Complexity Tracking not needed.

## Project Structure

### Documentation (this feature)

```text
specs/001-order-line-quantity/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/
│   ├── openapi.yaml          # API contract for PATCH endpoint
│   └── quantity-editor-ui.md # UI component contract
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── api/
│   ├── app.ts          # Express app; add PATCH /orders/:orderId/lines/:lineId
│   ├── store.ts        # In-memory sample orders (unchanged)
│   └── types.ts        # Order, OrderLine, OrderStatus, ErrorCode (unchanged)
└── ui/
    └── QuantityEditor.tsx  # Implement the component

tests/
├── orders.test.ts      # Existing API test; extend with endpoint tests
└── quantity-editor.test.tsx  # New UI tests

check/                  # Verification harness (DO NOT EDIT)
```

**Structure Decision**: Keep the existing single-project layout (`src/api` + `src/ui`) because the
repository already provides these entry points and types; no new packages or directories in `src/`
are required.

**Path Parameter Notation**: `spec.md` and `contracts/openapi.yaml` write path parameters as
`{orderId}`/`{lineId}` (OpenAPI notation), while this plan and `tasks.md` write them as
`:orderId`/`:lineId` (Express route notation). Both refer to the same route
`PATCH /orders/:orderId/lines/:lineId`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

None.
