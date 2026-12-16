# Research: Change the Quantity of an Order Line

All technical choices are fixed by the existing project scaffolding and constitution; no
`NEEDS CLARIFICATION` items remain.

## Decision: Quantity validation predicate

- **Decision**: A valid quantity is a JSON number (`typeof quantity === "number"`), finite, an
  integer (`Number.isInteger`), and `>= 1 && <= 999`. Numeric strings such as `"12"` are rejected.
- **Rationale**: Matches spec rule 3 explicitly: missing, non-whole, out-of-range, or string values
  all yield `INVALID_QUANTITY`. `Number.isInteger` also rejects `NaN`, `Infinity`, and fractions.
- **Alternatives considered**: Coercing strings with `Number(value)` was rejected because the spec
  states `"12"` is invalid.

## Decision: Validation order and response handling

- **Decision**: In the patch handler: (1) look up order and line; (2) check `order.status === "draft"`;
  (3) validate quantity; (4) check `quantity % line.packSize === 0`; else compute new quantity and
  `totalCents = sum(line.quantity * line.unitPriceCents)`, return the updated order with 200.
- **Rationale**: Directly implements the ordered table in spec.md; all checks occur before any
  mutation, so rejected requests change nothing.
- **Alternatives considered**: Middleware/validator libraries were rejected as unnecessary
  dependencies for a single endpoint; validating before loading the line would break precedence
  (404 must win over 422).

## Decision: In-memory mutation strategy

- **Decision**: Mutate the found `Order` object in the `Map` only after all validations pass; derive
  `totalCents` by reducing over all lines after setting the new quantity.
- **Rationale**: `createStore()` returns fresh objects per app instance, so tests are isolated. No
  persistence layer is in scope.
- **Alternatives considered**: Cloning the whole store per request was rejected as unnecessary
  complexity; validation already guarantees no partial writes.

## Decision: React component state management

- **Decision**: `QuantityEditor` keeps local state for the input value (initialized from
  `line.quantity`), a `saving` boolean, and a discriminated feedback state
  (`null | { kind: "success" } | { kind: "error"; message: string }`). On Save click: parse the input
  with `Number(value)` (or `valueAsNumber`), set `saving` true, `await onSave(quantity)`, then update
  feedback and reset `saving` in a `finally`/after-await path. Show `role="status"` with "Saved" on
  success (clearing error), and `role="alert"` with the mapped message on failure.
- **Rationale**: Minimal local state satisfies the spec; disabling Save while `saving` prevents
  double submits; resetting feedback on each attempt ensures success and error are mutually exclusive.
- **Alternatives considered**: Form libraries or global state were rejected as out of scope.

## Decision: Error message mapping

- **Decision**: Map codes with a small `switch`/record in `QuantityEditor`:
  - `INVALID_QUANTITY` → "Enter a whole number from 1 to 999."
  - `NOT_PACK_MULTIPLE` → ``Quantity must be a multiple of ${line.packSize}.``
  - `ORDER_NOT_EDITABLE` → "This order can no longer be changed."
  - default → "Something went wrong. Please try again."
- **Rationale**: Matches spec messages exactly, including pack size interpolation.
- **Alternatives considered**: Shared message map with the API was rejected because the API only
  returns codes and the UI owns user-facing copy.

## Decision: Test tooling

- **Decision**: Extend `tests/orders.test.ts` with Supertest cases against `createApp()` and add a
  jsdom-based `tests/quantity-editor.test.tsx` using Testing Library.
- **Rationale**: Uses already-installed dependencies and mirrors project conventions; no config
  changes needed beyond what Vitest supports.
- **Alternatives considered**: Adding new test runners was rejected.
