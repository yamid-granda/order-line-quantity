# Data Model: Change the Quantity of an Order Line

## Entities

### Order

Represents a wholesale order in the in-memory store (`Map<string, Order>` keyed by `id`).

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique identifier, e.g. `SO-1001` |
| `customer` | `string` | Customer display name |
| `status` | `"draft" \| "submitted" \| "shipped"` | Only `draft` orders accept quantity edits |
| `lines` | `OrderLine[]` | One or more order lines; line `id` unique within an order |
| `totalCents` | `number` | Sum of `quantity * unitPriceCents` across all lines |

### OrderLine

Represents a product line within an order.

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique within its order, e.g. `L1` |
| `sku` | `string` | Product stock-keeping unit |
| `description` | `string` | Human-readable product name |
| `packSize` | `number` | Whole number >= 1; quantity must be a multiple of this value |
| `unitPriceCents` | `number` | Price per unit in cents |
| `quantity` | `number` | Whole number of units; after update, must be in 1–999 and a multiple of `packSize` |

Read-only fields: `Order.customer`, `OrderLine.sku`, and `OrderLine.description` are returned unchanged by this feature and are verified against the shared types in T002; no update task modifies them.

### ErrorCode (shared union)

`"NOT_FOUND" | "ORDER_NOT_EDITABLE" | "INVALID_QUANTITY" | "NOT_PACK_MULTIPLE"`

### SaveResult (UI contract, existing in `QuantityEditor.tsx`)

`{ ok: true; line: OrderLine } | { ok: false; error: string }`

## State Transitions

- **Draft order line update**: `draft order + existing line + valid quantity + pack multiple`
  → line quantity replaced, `order.totalCents` recalculated, order remains `draft`.
- **Any validation failure** → no state change; rejection response returned.
- Order status never changes as part of this feature.

## Validation Rules (evaluated in order, stop at first failure)

1. Order with `orderId` exists AND order contains line with `lineId`; else `404 NOT_FOUND`.
2. `order.status === "draft"`; else `409 ORDER_NOT_EDITABLE`.
3. Request body `quantity` is a JSON number, finite integer, `1 <= quantity <= 999`; else
   `422 INVALID_QUANTITY`.
4. `quantity % line.packSize === 0`; else `422 NOT_PACK_MULTIPLE`.
5. Otherwise succeed with updated order.

## Derived Values

- `totalCents = lines.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0)`
