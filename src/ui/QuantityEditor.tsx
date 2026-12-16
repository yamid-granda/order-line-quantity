import { useId, useRef, useState } from "react";
import type { OrderLine } from "../api/types";

export type SaveResult = { ok: true; line: OrderLine } | { ok: false; error: string };

interface Props {
  line: OrderLine;
  onSave: (quantity: number) => Promise<SaveResult>;
}

type Feedback = { kind: "success" } | { kind: "error"; message: string };

function errorMessage(error: string, packSize: number): string {
  switch (error) {
    case "INVALID_QUANTITY":
      return "Enter a whole number from 1 to 999.";
    case "NOT_PACK_MULTIPLE":
      return `Quantity must be a multiple of ${packSize}.`;
    case "ORDER_NOT_EDITABLE":
      return "This order can no longer be changed.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function QuantityEditor({ line, onSave }: Props) {
  const inputId = useId();
  const [value, setValue] = useState(String(line.quantity));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const savingRef = useRef(false);

  const handleSave = async () => {
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      const result = await onSave(Number(value));
      if (result.ok) {
        setFeedback({ kind: "success" });
      } else {
        setFeedback({ kind: "error", message: errorMessage(result.error, line.packSize) });
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div>
      <div>{line.description}</div>
      <label htmlFor={inputId}>Quantity</label>
      <input
        id={inputId}
        type="number"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="button" onClick={handleSave} disabled={saving}>
        Save
      </button>
      {feedback?.kind === "success" && <div role="status">Saved</div>}
      {feedback?.kind === "error" && <div role="alert">{feedback.message}</div>}
    </div>
  );
}
