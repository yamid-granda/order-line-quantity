# Feature Specification: Change the Quantity of an Order Line

**Feature Branch**: `001-order-line-quantity`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "@SPEC.md"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Update quantity of a draft order line (Priority: P1)

A wholesale buyer preparing a draft order changes the number of units they want for one product line. The quantity must be a whole number of units from 1 to 999 that is a multiple of the line's pack size, and the order total is recalculated to reflect the new quantity.

**Why this priority**: This is the core capability: without a successful quantity update and recalculated total, the feature delivers no value.

**Independent Test**: Submit a valid whole-pack quantity for a line in a draft order and verify the line's quantity and the order's total are updated.

**Acceptance Scenarios**:

1. **Given** a draft order with a line whose pack size is 6, **When** the buyer sets the line quantity to 12, **Then** the line quantity becomes 12 and the order total reflects 12 units of that line.
2. **Given** a draft order with multiple lines, **When** one line's quantity changes, **Then** the order total is recalculated across all lines.
3. **Given** a draft order, **When** the buyer updates the quantity through the editor screen, **Then** the editor shows the current quantity, submits the typed quantity as a number, shows "Saved" on success, and clears any prior error.

---

### User Story 2 - Reject invalid or disallowed edits (Priority: P1)

A buyer receives clear, specific feedback when an edit cannot be accepted, and a rejected edit leaves the order completely unchanged.

**Why this priority**: Wholesale quantities are pack-based and draft-only; accepting invalid edits would corrupt order totals and business rules.

**Independent Test**: Submit requests that violate each validation rule in priority order and verify the exact error, status, message, and that the order is unchanged.

**Acceptance Scenarios**:

1. **Given** an order or line that does not exist, **When** an update is requested, **Then** the API returns 404 with `{ "error": "NOT_FOUND" }`.
2. **Given** an order whose status is not `draft`, **When** an update is requested, **Then** the API returns 409 with `{ "error": "ORDER_NOT_EDITABLE" }`.
3. **Given** a draft order, **When** quantity is missing, not a whole number (including a numeric string like `"12"`), or outside 1–999, **Then** the API returns 422 with `{ "error": "INVALID_QUANTITY" }`.
4. **Given** a draft order, **When** quantity is valid but not a multiple of the line's pack size, **Then** the API returns 422 with `{ "error": "NOT_PACK_MULTIPLE" }`.
5. **Given** a request that fails multiple checks, **When** it is evaluated, **Then** the first failing rule in the defined order determines the response.
6. **Given** any rejected update, **When** the order is inspected afterwards, **Then** the order is exactly as it was before the request.
7. **Given** the editor screen receives an error result, **When** the save finishes, **Then** an alert shows the mapped message for `INVALID_QUANTITY`, `NOT_PACK_MULTIPLE` (including the line's pack size), `ORDER_NOT_EDITABLE`, or a generic fallback for any other code.

---

### User Story 3 - Prevent duplicate submissions while saving (Priority: P2)

While a save is in progress, the buyer cannot send the same change twice.

**Why this priority**: Prevents accidental duplicate updates and confusing UI states, but the core edit works without it.

**Independent Test**: Trigger a save that has not yet resolved and verify the Save control is disabled until it settles.

**Acceptance Scenarios**:

1. **Given** the buyer clicks Save, **When** the save has not yet finished, **Then** the Save button is disabled.
2. **Given** the save finishes, **When** the result resolves, **Then** the Save button is re-enabled.

---

### Edge Cases

- The order exists but the line does not: treated as not found (404).
- Quantity is zero, negative, fractional, above 999, missing, or provided as a string: invalid quantity (422).
- Quantity is a valid whole number in range but not divisible by the line's pack size: not a pack multiple (422).
- Order exists with a non-draft status and the quantity is also invalid: the status check wins over quantity validation.
- A rejected request must not partially update the line or total.
- A line's pack size of 1 accepts any whole number from 1 to 999 (including boundary values 1 and 999).
- The editor does not validate input client-side; an empty or non-numeric input is converted to a number (e.g., `0` or `NaN`) and submitted, and the API rejects it with 422 `INVALID_QUANTITY`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow changing the quantity of a line in an order via `PATCH /orders/{orderId}/lines/{lineId}` with body `{ "quantity": <number> }`.
- **FR-002**: The system MUST return 404 with `{ "error": "NOT_FOUND" }` when the order or line does not exist.
- **FR-003**: The system MUST return 409 with `{ "error": "ORDER_NOT_EDITABLE" }` when the order status is not `draft`.
- **FR-004**: The system MUST return 422 with `{ "error": "INVALID_QUANTITY" }` when `quantity` is missing, not a whole number, not a JSON number (e.g., a string like `"12"`), or outside the range 1 to 999 inclusive.
- **FR-005**: The system MUST return 422 with `{ "error": "NOT_PACK_MULTIPLE" }` when the quantity is not a multiple of the line's `packSize`.
- **FR-006**: The system MUST validate in the order: existence, order status, quantity validity, pack multiple, stopping at the first failure.
- **FR-007**: On success, the system MUST return 200 with the whole updated order, with the line's new quantity and `totalCents` recalculated for the whole order, and with unchanged fields (`Order.customer`, `OrderLine.sku`, `OrderLine.description`, `OrderLine.packSize`, `OrderLine.unitPriceCents`) preserved exactly.
- **FR-008**: A rejected request MUST leave the order exactly as it was before the request.
- **FR-009**: The `QuantityEditor` screen MUST show a number input labelled "Quantity" initialized to the line's current quantity and a "Save" button.
- **FR-010**: Clicking Save MUST convert the input value to a number (e.g., with `Number(value)`) and call `onSave` with that number. The editor performs no client-side quantity validation and relies on the API to reject invalid quantities, including values converted from an empty or non-numeric input.
- **FR-011**: While `onSave` is pending, the Save button MUST be disabled. Starting a save MUST clear any prior success status or error alert.
- **FR-012**: On `{ ok: false, error }`, the screen MUST show an element with `role="alert"` containing: "Enter a whole number from 1 to 999." for `INVALID_QUANTITY`; "Quantity must be a multiple of {packSize}." for `NOT_PACK_MULTIPLE`; "This order can no longer be changed." for `ORDER_NOT_EDITABLE`; and "Something went wrong. Please try again." for any other code.
- **FR-013**: On `{ ok: true }`, the screen MUST show "Saved" in an element with `role="status"` and no error alert. On `{ ok: false, error }`, any prior "Saved" status MUST be removed.

### Key Entities

- **Order**: A wholesale order with an identifier, customer, status (`draft`, `submitted`, `shipped`), one or more lines, and a total in cents.
- **Order Line**: A product in an order with an identifier, SKU, description, pack size, unit price in cents, and quantity.
- **Save Result**: The outcome of a UI save: success with the updated line, or failure with an error code.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of valid draft-order quantity updates return success and produce a total matching the sum of quantity × unit price across all lines.
- **SC-002**: 100% of rejected requests return the exact specified status and error code, with the order unchanged.
- **SC-003**: Validation precedence is deterministic: every request violating multiple rules returns the response for the earliest failing rule.
- **SC-004**: 100% of specified UI error codes display their exact mapped alert message, and successful saves display "Saved" without an error.
- **SC-005**: A buyer cannot submit a second save while the first is in progress.

## Assumptions

- Existing orders and lines are loaded from the project's sample in-memory data store; no persistence changes are required beyond updating the stored order.
- Callers are authenticated and authorized elsewhere; this feature does not introduce its own authentication or authorization.
- Error codes and messages are part of the contract consumed by the buyer-facing screen.
- Quantities are whole numbers of units; pack size is a property of each order line and is at least 1.
