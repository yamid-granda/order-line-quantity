import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/api/app";
import { createStore } from "../src/api/store";
import type { Order } from "../src/api/types";

const patch = (app: ReturnType<typeof createApp>, order: string, line: string, body: unknown) =>
  request(app).patch(`/orders/${order}/lines/${line}`).send(body as object);

it("returns an order by id", async () => {
  const res = await request(createApp()).get("/orders/SO-1001");
  expect(res.status).toBe(200);
  expect(res.body.totalCents).toBe(26000);
});

describe("PATCH /orders/:orderId/lines/:lineId - success", () => {
  it("updates the line quantity, recalculates totalCents and preserves unchanged fields", async () => {
    const app = createApp(createStore());
    const before = await request(app).get("/orders/SO-1001");
    const res = await patch(app, "SO-1001", "L1", { quantity: 18 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: "SO-1001",
      customer: before.body.customer,
      status: "draft",
      totalCents: 18 * 1500 + 20 * 400,
    });
    expect(res.body.lines).toHaveLength(2);
    expect(res.body.lines[0]).toEqual({
      ...before.body.lines[0],
      quantity: 18,
    });
    expect(res.body.lines[1]).toEqual(before.body.lines[1]);
    expect(res.body.customer).toBe(before.body.customer);
  });

  it("updates persisted order state after a successful patch", async () => {
    const app = createApp(createStore());
    const res = await patch(app, "SO-1001", "L2", { quantity: 50 });
    expect(res.status).toBe(200);
    expect(res.body.totalCents).toBe(12 * 1500 + 50 * 400);

    const stored = await request(app).get("/orders/SO-1001");
    expect(stored.status).toBe(200);
    expect(stored.body.totalCents).toBe(12 * 1500 + 50 * 400);
    expect(stored.body.lines.find((line: { id: string }) => line.id === "L2").quantity).toBe(50);
  });

  it("accepts boundary quantities 1 and 999 when the line packSize is 1", async () => {
    const store = createStore();
    const order: Order = {
      id: "SO-PACK1",
      customer: "Test Customer",
      status: "draft",
      lines: [
        {
          id: "L1",
          sku: "SINGLE",
          description: "Single unit product",
          packSize: 1,
          unitPriceCents: 250,
          quantity: 5,
        },
      ],
      totalCents: 5 * 250,
    };
    store.set(order.id, order);
    const app = createApp(store);

    const low = await patch(app, "SO-PACK1", "L1", { quantity: 1 });
    expect([low.status, low.body.lines[0].quantity, low.body.totalCents]).toEqual([200, 1, 250]);

    const high = await patch(app, "SO-PACK1", "L1", { quantity: 999 });
    expect([high.status, high.body.lines[0].quantity, high.body.totalCents]).toEqual([200, 999, 249750]);
  });
});

describe("PATCH /orders/:orderId/lines/:lineId - validation and precedence", () => {
  it("returns 404 NOT_FOUND when the order or line does not exist", async () => {
    const app = createApp(createStore());
    for (const [orderId, lineId] of [
      ["SO-9999", "L1"],
      ["SO-1001", "L99"],
    ]) {
      const res = await patch(app, orderId, lineId, { quantity: 6 });
      expect([res.status, res.body]).toEqual([404, { error: "NOT_FOUND" }]);
    }
  });

  it("returns 409 ORDER_NOT_EDITABLE for non-draft orders before validating quantity", async () => {
    const app = createApp(createStore());
    for (const quantity of [8, -1, "12", null]) {
      const res = await patch(app, "SO-1002", "L1", { quantity });
      expect([res.status, res.body]).toEqual([409, { error: "ORDER_NOT_EDITABLE" }]);
    }
  });

  it("returns 422 INVALID_QUANTITY for missing, non-integer, string or out-of-range quantities", async () => {
    const app = createApp(createStore());
    const bodies: unknown[] = [
      {},
      { quantity: 0 },
      { quantity: -6 },
      { quantity: 1000 },
      { quantity: 6.5 },
      { quantity: "12" },
      { quantity: null },
    ];
    for (const body of bodies) {
      const res = await patch(app, "SO-1001", "L1", body);
      expect([res.status, res.body], JSON.stringify(body)).toEqual([422, { error: "INVALID_QUANTITY" }]);
    }
  });

  it("returns 422 NOT_PACK_MULTIPLE for a valid quantity that is not a pack multiple", async () => {
    const app = createApp(createStore());
    const res = await patch(app, "SO-1001", "L1", { quantity: 7 });
    expect([res.status, res.body]).toEqual([422, { error: "NOT_PACK_MULTIPLE" }]);
  });

  it("stops at the first failing rule in precedence order", async () => {
    const app = createApp(createStore());
    const missingOrder = await patch(app, "SO-9999", "L1", { quantity: 0 });
    expect([missingOrder.status, missingOrder.body]).toEqual([404, { error: "NOT_FOUND" }]);

    const nonDraftAndInvalid = await patch(app, "SO-1002", "L1", { quantity: 0 });
    expect([nonDraftAndInvalid.status, nonDraftAndInvalid.body]).toEqual([409, { error: "ORDER_NOT_EDITABLE" }]);
  });

  it("leaves the order unchanged after any rejected request", async () => {
    const store = createStore();
    const app = createApp(store);
    const beforeDraft = JSON.stringify(store.get("SO-1001"));
    const beforeNonDraft = JSON.stringify(store.get("SO-1002"));

    const attempts: [string, string, unknown][] = [
      ["SO-9999", "L1", { quantity: 6 }],
      ["SO-1001", "L99", { quantity: 6 }],
      ["SO-1001", "L1", { quantity: 13 }],
      ["SO-1001", "L1", { quantity: 0 }],
      ["SO-1001", "L1", { quantity: "12" }],
      ["SO-1002", "L1", { quantity: 8 }],
    ];
    for (const [orderId, lineId, body] of attempts) {
      const res = await patch(app, orderId, lineId, body);
      expect(res.status).toBeGreaterThanOrEqual(400);
    }
    expect(JSON.stringify(store.get("SO-1001"))).toBe(beforeDraft);
    expect(JSON.stringify(store.get("SO-1002"))).toBe(beforeNonDraft);
  });
});
