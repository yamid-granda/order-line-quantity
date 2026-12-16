# Quickstart: Validate Change the Quantity of an Order Line

## Prerequisites

- Node.js >= 20
- Repository dependencies installed: `npm install`

## Commands

```sh
npm test          # run automated tests
npm run typecheck # strict TypeScript check
npm run check     # project acceptance checks (do not edit check/)
```

## API Validation

Start an Express app from `createApp()` (as in `tests/orders.test.ts`) or mount it in a local
server. Sample data from `src/api/store.ts`:

- Order `SO-1001` is `draft`; line `L1` has `packSize: 6`, `quantity: 12`, `unitPriceCents: 1500`;
  line `L2` has `packSize: 10`, `quantity: 20`, `unitPriceCents: 400`.
- Order `SO-1002` has status `submitted`.

Expected responses matching [contracts/openapi.yaml](./contracts/openapi.yaml):

| Request | Expected |
|---------|----------|
| `PATCH /orders/SO-1001/lines/L1` body `{"quantity": 18}` | `200`; line `L1.quantity = 18`; `totalCents = 18*1500 + 20*400 = 35000` |
| `PATCH /orders/SO-9999/lines/L1` body `{"quantity": 18}` | `404` `{"error":"NOT_FOUND"}` |
| `PATCH /orders/SO-1001/lines/L99` body `{"quantity": 18}` | `404` `{"error":"NOT_FOUND"}` |
| `PATCH /orders/SO-1002/lines/L1` body `{"quantity": 8}` | `409` `{"error":"ORDER_NOT_EDITABLE"}` |
| `PATCH /orders/SO-1001/lines/L1` body `{"quantity": 0}` (also `1000`, `6.5`, `"12"`, missing) | `422` `{"error":"INVALID_QUANTITY"}` |
| `PATCH /orders/SO-1001/lines/L1` body `{"quantity": 7}` | `422` `{"error":"NOT_PACK_MULTIPLE"}` |

After any rejected request, `GET /orders/SO-1001` must return the order exactly as before.

## UI Validation

Render `QuantityEditor` with a `line` (e.g., `packSize: 6`, `quantity: 12`) and an `onSave` stub.
Verify behavior in [contracts/quantity-editor-ui.md](./contracts/quantity-editor-ui.md):

1. Input labelled "Quantity" starts at `12`; Save button is present.
2. Clicking Save calls `onSave(18)` after typing `18`, and Save is disabled until the promise
   resolves.
3. Success shows "Saved" with `role="status"` and no `role="alert"`.
4. Each error code shows its exact mapped message in `role="alert"` (including
   "Quantity must be a multiple of 6." for `NOT_PACK_MULTIPLE`).
