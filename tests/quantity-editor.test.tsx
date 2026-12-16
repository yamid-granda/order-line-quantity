// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OrderLine } from "../src/api/types";
import { QuantityEditor, type SaveResult } from "../src/ui/QuantityEditor";

afterEach(cleanup);

const line: OrderLine = {
  id: "L1",
  sku: "BALL-5",
  description: "Training ball, size 5",
  packSize: 6,
  unitPriceCents: 1500,
  quantity: 12,
};

type Deferred = {
  onSave: ReturnType<typeof vi.fn<(quantity: number) => Promise<SaveResult>>>;
  input: HTMLInputElement;
  button: HTMLButtonElement;
  finish: (result: SaveResult) => Promise<void>;
};

function setup(): Deferred {
  let finish: (result: SaveResult) => void = () => {};
  const onSave = vi.fn<(quantity: number) => Promise<SaveResult>>(
    () =>
      new Promise<SaveResult>((resolve) => {
        finish = resolve;
      }),
  );
  render(<QuantityEditor line={line} onSave={onSave} />);
  const input = screen.getByLabelText(/quantity/i) as HTMLInputElement;
  const button = screen.getByRole("button", { name: /save/i }) as HTMLButtonElement;
  return {
    onSave,
    input,
    button,
    finish: (result) => act(async () => finish(result)),
  };
}

describe("QuantityEditor success", () => {
  it("initializes the input from the line quantity and calls onSave with a number", async () => {
    const s = setup();
    expect(s.input.value).toBe("12");
    expect(s.input.type).toBe("number");

    fireEvent.change(s.input, { target: { value: "18" } });
    fireEvent.click(s.button);
    expect(s.onSave).toHaveBeenCalledWith(18);
    expect(typeof s.onSave.mock.calls[0][0]).toBe("number");

    await s.finish({ ok: true, line: { ...line, quantity: 18 } });
    expect(screen.getByRole("status").textContent).toContain("Saved");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("QuantityEditor errors", () => {
  it("maps every error code to its exact alert message and clears prior status", async () => {
    const success = setup();
    fireEvent.click(success.button);
    await success.finish({ ok: true, line: { ...line, quantity: 12 } });
    expect(screen.getByRole("status")).toBeTruthy();
    cleanup();

    const cases: [string, string][] = [
      ["INVALID_QUANTITY", "Enter a whole number from 1 to 999."],
      ["NOT_PACK_MULTIPLE", "Quantity must be a multiple of 6."],
      ["ORDER_NOT_EDITABLE", "This order can no longer be changed."],
      ["NOT_FOUND", "Something went wrong. Please try again."],
      ["SOMETHING_ELSE", "Something went wrong. Please try again."],
    ];
    for (const [error, message] of cases) {
      const s = setup();
      fireEvent.change(s.input, { target: { value: "13" } });
      fireEvent.click(s.button);
      await s.finish({ ok: false, error });
      expect(screen.getByRole("alert").textContent).toBe(message);
      expect(screen.queryByRole("status")).toBeNull();
      cleanup();
    }
  });

  it("sends empty or non-numeric input as a converted number without client-side validation", async () => {
    const s = setup();
    fireEvent.change(s.input, { target: { value: "" } });
    expect(s.input.value).toBe("");
    fireEvent.click(s.button);
    expect(s.onSave).toHaveBeenCalledWith(0);
    expect(s.onSave.mock.calls[0][0]).toBe(0);
    await s.finish({ ok: false, error: "INVALID_QUANTITY" });
    expect(screen.getByRole("alert").textContent).toBe("Enter a whole number from 1 to 999.");
  });

  it("clears a prior alert when a new save starts and when it resolves in error", async () => {
    const s = setup();
    fireEvent.click(s.button);
    await s.finish({ ok: false, error: "INVALID_QUANTITY" });
    expect(screen.getByRole("alert").textContent).toBe("Enter a whole number from 1 to 999.");

    fireEvent.click(s.button);
    expect(screen.queryByRole("alert")).toBeNull();
    await s.finish({ ok: false, error: "NOT_PACK_MULTIPLE" });
    expect(screen.getByRole("alert").textContent).toBe("Quantity must be a multiple of 6.");
  });

  it("clears a prior success status when a new save starts and when it resolves in error", async () => {
    const s = setup();
    fireEvent.click(s.button);
    await s.finish({ ok: true, line: { ...line, quantity: 12 } });
    expect(screen.getByRole("status").textContent).toContain("Saved");

    fireEvent.click(s.button);
    expect(screen.queryByRole("status")).toBeNull();
    await s.finish({ ok: false, error: "ORDER_NOT_EDITABLE" });
    expect(screen.getByRole("alert").textContent).toBe("This order can no longer be changed.");
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("QuantityEditor pending state", () => {
  it("disables Save while pending, ignores duplicate clicks, and re-enables on success", async () => {
    const s = setup();
    fireEvent.change(s.input, { target: { value: "18" } });
    fireEvent.click(s.button);
    expect(s.button.disabled).toBe(true);

    fireEvent.click(s.button);
    expect(s.onSave).toHaveBeenCalledTimes(1);

    await s.finish({ ok: true, line: { ...line, quantity: 18 } });
    expect(s.button.disabled).toBe(false);
  });

  it("re-enables Save after an error resolution and clears prior feedback on the next save", async () => {
    const s = setup();
    fireEvent.click(s.button);
    expect(s.button.disabled).toBe(true);
    await s.finish({ ok: false, error: "INVALID_QUANTITY" });
    expect(s.button.disabled).toBe(false);
    expect(screen.getByRole("alert")).toBeTruthy();

    fireEvent.click(s.button);
    expect(s.button.disabled).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
    await s.finish({ ok: true, line: { ...line, quantity: 12 } });
    expect(s.button.disabled).toBe(false);
    expect(screen.getByRole("status").textContent).toContain("Saved");
  });
});
