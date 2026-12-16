---
description: "Task list for change-order-line-quantity"
---

# Tasks: Change the Quantity of an Order Line

**Input**: Design documents from `/specs/001-order-line-quantity/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Required by the project constitution (Test-Verified Behavior); test tasks are included and MUST be written to fail before implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root (see `plan.md` Structure Decision)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing project scaffold satisfies the plan before changes begin.

- [X] T001 Verify baseline toolchain and structure: run `npm install`, `npm test`, and `npm run typecheck`, and confirm `src/api/app.ts`, `src/ui/QuantityEditor.tsx`, `src/api/types.ts`, and `tests/orders.test.ts` match `plan.md`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Confirm shared domain types that all stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Verify shared types in `src/api/types.ts` match `data-model.md` fields `Order.id`, `Order.customer`, `Order.status`, `Order.lines`, `Order.totalCents`, `OrderLine.id`, `OrderLine.sku`, `OrderLine.description`, `OrderLine.packSize`, `OrderLine.unitPriceCents`, `OrderLine.quantity`, and `ErrorCode`; `types.ts` is expected to be unchanged — add missing type members only if verification finds them absent, with no `any`. The read-only fields `Order.customer`, `OrderLine.sku`, and `OrderLine.description` are covered by this verification and need no update task.

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Update quantity of a draft order line (Priority: P1) 🎯 MVP

**Goal**: A valid whole-pack quantity on a draft order line updates the line, recalculates the whole order total, and the editor screen submits the typed number and shows "Saved".

**Independent Test**: `PATCH /orders/SO-1001/lines/L1` with `{"quantity":18}` returns 200 with line quantity 18 and `totalCents` 35000; rendering `QuantityEditor` and saving successfully shows "Saved" in `role="status"`.

### Tests for User Story 1 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T003 [US1] Add API success tests in `tests/orders.test.ts`: valid update on `SO-1001` line `L1` returns 200 with the whole updated order, updates `OrderLine.quantity` per `data-model.md`, recalculates `Order.totalCents` across all lines (`OrderLine.unitPriceCents`), asserts unchanged fields (`Order.customer`, `OrderLine.sku`, `OrderLine.description`, `OrderLine.packSize`, `OrderLine.unitPriceCents`) are preserved exactly, and covers an `OrderLine.packSize` of 1 accepting boundary quantities 1 and 999.
- [X] T004 [P] [US1] Add UI success tests in `tests/quantity-editor.test.tsx`: number input labelled "Quantity" initialized from `data-model.md` `OrderLine.quantity`, Save calls `onSave` with a `number`, and `{ ok: true }` shows "Saved" in `role="status"` with no `role="alert"`.

### Implementation for User Story 1

- [X] T005 [US1] Implement the success path of `PATCH /orders/:orderId/lines/:lineId` in `src/api/app.ts` per `contracts/openapi.yaml`: find the order and line, set `OrderLine.quantity` from `data-model.md`, recompute `Order.totalCents` from `Order.lines` and `OrderLine.unitPriceCents`, and return 200 with the updated `Order`.
- [X] T006 [US1] Build the initial `QuantityEditor` in `src/ui/QuantityEditor.tsx`: controlled number input labelled "Quantity" initialized from `data-model.md` `OrderLine.quantity`, Save button calling `onSave(Number(value))` per `contracts/quantity-editor-ui.md`, and "Saved" in `role="status"` on `{ ok: true }`.

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Reject invalid or disallowed edits (Priority: P1)

**Goal**: Invalid or disallowed API requests return the exact status/error code in the specified validation order without changing the order, and the editor shows the exact mapped alert message.

**Independent Test**: API requests for missing order/line, non-draft order, invalid quantities, and non-pack multiples return 404/409/422 bodies per `contracts/openapi.yaml`, leave the order unchanged, and the editor displays each mapped message in `role="alert"`.

### Tests for User Story 2 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T007 [US2] Add API validation and precedence tests in `tests/orders.test.ts`: 404 `NOT_FOUND` for unknown order or line, 409 `ORDER_NOT_EDITABLE` for non-draft `Order.status` per `data-model.md`, 422 `INVALID_QUANTITY` for missing/non-integer/out-of-range/string quantities, 422 `NOT_PACK_MULTIPLE` against `OrderLine.packSize`, first-failure precedence, and no order mutation after any rejection.
- [X] T008 [P] [US2] Add UI error tests in `tests/quantity-editor.test.tsx` per `contracts/quantity-editor-ui.md`: exact `role="alert"` messages for `ErrorCode` values `INVALID_QUANTITY`, `NOT_PACK_MULTIPLE` (with `OrderLine.packSize` interpolation), `ORDER_NOT_EDITABLE`, any other code fallback, and clearing prior status/alert when a new save starts and when it resolves in error.

### Implementation for User Story 2

- [X] T009 [US2] Implement ordered validation in `PATCH /orders/:orderId/lines/:lineId` in `src/api/app.ts` per `contracts/openapi.yaml` and `data-model.md`: check `Order.id`/`OrderLine.id` existence (404), then `Order.status` draft-only (409), then request-body `quantity` per `data-model.md` validation rule 3 (whole number 1–999, rejecting strings/missing; 422 `INVALID_QUANTITY`), then `OrderLine.packSize` multiple check (422), stopping at the first failure and mutating nothing on rejection.
- [X] T010 [US2] Add save-result error handling to `src/ui/QuantityEditor.tsx`: map `ErrorCode` per `contracts/quantity-editor-ui.md` `SaveResult` to exact messages, render them in an element with `role="alert"`, clear prior feedback when a save starts, and ensure prior "Saved" status is removed when an error occurs.

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Prevent duplicate submissions while saving (Priority: P2)

**Goal**: The Save button is disabled while `onSave` is pending so the buyer cannot submit twice.

**Independent Test**: With a deferred `onSave` promise, clicking Save disables the button and a second click does not invoke `onSave`; the button re-enables once the promise resolves.

### Tests for User Story 3 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T011 [US3] Add pending-save tests in `tests/quantity-editor.test.tsx`: Save disabled while `onSave` is unresolved, duplicate clicks do not call `onSave` again, prior success/error feedback is cleared when a new save starts, and Save re-enables after resolution for both success and error outcomes per `contracts/quantity-editor-ui.md`.

### Implementation for User Story 3

- [X] T012 [US3] Add saving state to `src/ui/QuantityEditor.tsx` in `src/ui` component flow per `contracts/quantity-editor-ui.md`: clear any prior success/error feedback when a save starts, set pending before awaiting `onSave`, disable the Save button while pending, and reset and re-enable after the promise settles.

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final verification across all stories.

- [X] T013 Run `npm run typecheck`, `npm test`, and `npm run check` from the repository root and fix any failures in `src/api/app.ts`, `src/ui/QuantityEditor.tsx`, `tests/orders.test.ts`, or `tests/quantity-editor.test.tsx` without editing `check/`.
- [X] T014 Review implemented behavior against `specs/001-order-line-quantity/quickstart.md` and the constitution (strict TypeScript, no `any`, no `@ts-ignore`, tests passing).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (US1 → US2 → US3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - no dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - modifies the endpoint and component from US1 in the same files, so execute after US1 in practice
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) - extends the same component as US1/US2; independently testable with its own pending-save tests

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T003 and T004 can run in parallel (different test files)
- T007 and T008 can run in parallel (different test files)
- No parallel implementation tasks share files (`src/api/app.ts` and `src/ui/QuantityEditor.tsx` are sequential)

---

## Parallel Example: User Story 1

```bash
# Launch API and UI test tasks together (different files):
Task: "Add API success tests in tests/orders.test.ts"
Task: "Add UI success tests in tests/quantity-editor.test.tsx"
```

## Parallel Example: User Story 2

```bash
# Launch API and UI error test tasks together (different files):
Task: "Add API validation and precedence tests in tests/orders.test.ts"
Task: "Add UI error tests in tests/quantity-editor.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → MVP
3. Add User Story 2 → Test independently → error handling complete
4. Add User Story 3 → Test independently → duplicate-submit protection complete
5. Run Phase 6 verification gates (`npm run typecheck`, `npm test`, `npm run check`)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Verify tests fail before implementing
- Do not edit `check/`

---

## Phase 7: Convergence

- [X] T015 Add UI test coverage in `tests/quantity-editor.test.tsx` confirming an empty or non-numeric input is converted to a number and passed to `onSave` without client-side validation per FR-010 and Edge Cases (partial)
- [X] T016 Extend API rejection coverage in `tests/orders.test.ts` to verify a non-draft 409 `ORDER_NOT_EDITABLE` rejection leaves the stored order exactly unchanged per FR-008 (partial)
