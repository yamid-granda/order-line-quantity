import express from "express";
import type { Order } from "./types";
import { createStore } from "./store";

export function createApp(store: Map<string, Order> = createStore()) {
  const app = express();
  app.use(express.json());

  app.get("/orders/:orderId", (req, res) => {
    const order = store.get(req.params.orderId);
    if (!order) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    res.json(order);
  });

  app.patch("/orders/:orderId/lines/:lineId", (req, res) => {
    const order = store.get(req.params.orderId);
    const line = order?.lines.find((candidate) => candidate.id === req.params.lineId);
    if (!order || !line) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }

    if (order.status !== "draft") {
      res.status(409).json({ error: "ORDER_NOT_EDITABLE" });
      return;
    }

    const body: unknown = req.body;
    const quantity =
      typeof body === "object" && body !== null && "quantity" in body
        ? (body as { quantity?: unknown }).quantity
        : undefined;
    if (
      typeof quantity !== "number" ||
      !Number.isFinite(quantity) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 999
    ) {
      res.status(422).json({ error: "INVALID_QUANTITY" });
      return;
    }

    if (quantity % line.packSize !== 0) {
      res.status(422).json({ error: "NOT_PACK_MULTIPLE" });
      return;
    }

    line.quantity = quantity;
    order.totalCents = order.lines.reduce(
      (sum, current) => sum + current.quantity * current.unitPriceCents,
      0,
    );
    res.status(200).json(order);
  });

  return app;
}
