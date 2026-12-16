# UI Contract: `QuantityEditor`

Component at `src/ui/QuantityEditor.tsx`.

## Props

```ts
interface Props {
  line: OrderLine;
  onSave: (quantity: number) => Promise<SaveResult>;
}

type SaveResult = { ok: true; line: OrderLine } | { ok: false; error: string };
```

## Behavior

| Trigger | Expected behavior |
|---------|-------------------|
| Initial render | Number input labelled **Quantity**, value initialized to `line.quantity`; **Save** button enabled |
| Click **Save** | Calls `onSave` with the typed quantity as a `number` |
| While `onSave` pending | **Save** button is disabled; duplicate clicks do not call `onSave` |
| `onSave` resolves `{ ok: true }` | Shows "Saved" in an element with `role="status"`; no alert element present |
| `onSave` resolves `{ ok: false, error: "INVALID_QUANTITY" }` | Shows "Enter a whole number from 1 to 999." in `role="alert"` |
| `onSave` resolves `{ ok: false, error: "NOT_PACK_MULTIPLE" }` | Shows "Quantity must be a multiple of {packSize}." in `role="alert"` |
| `onSave` resolves `{ ok: false, error: "ORDER_NOT_EDITABLE" }` | Shows "This order can no longer be changed." in `role="alert"` |
| `onSave` resolves `{ ok: false, error: "<anything else>" }` | Shows "Something went wrong. Please try again." in `role="alert"` |
| Save settles after pending | **Save** button re-enabled |
| New save after success | Prior status is cleared while/unless the new result succeeds |
| New save after error | Prior alert is replaced by the new result |
