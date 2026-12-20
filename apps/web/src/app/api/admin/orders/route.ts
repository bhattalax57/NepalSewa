import type { NextRequest } from "next/server";
import { createAdminOrder, listOrders } from "@/server/orders";
import { withAdmin } from "@/server/guard";
import { badInput, json, readJson } from "@/server/http";
import { adminCreateOrderInput, orderListQuery } from "@/server/validation";

export const GET = (req: NextRequest) =>
  withAdmin(req, async ({ db, admin }) => {
    const q = orderListQuery.safeParse(Object.fromEntries(req.nextUrl.searchParams));
    if (!q.success) return badInput(q.error);
    return json(await listOrders(db, admin, q.data));
  });

export const POST = (req: Request) =>
  withAdmin(req, async ({ db, admin }) => {
    const parsed = adminCreateOrderInput.safeParse(await readJson(req));
    if (!parsed.success) return badInput(parsed.error);
    const order = await createAdminOrder(db, parsed.data, admin);
    return json(order, 201);
  });
