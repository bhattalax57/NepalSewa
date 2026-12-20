import { getOrderDetail, updateOrder } from "@/server/orders";
import { parseId, withAdmin } from "@/server/guard";
import { badInput, error, json, readJson } from "@/server/http";
import { parseAdminUpdate } from "@/server/validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = async (req: Request, { params }: Ctx) =>
  withAdmin(req, async ({ db, admin }) => {
    const id = parseId((await params).id);
    return id ? json(await getOrderDetail(db, admin, id)) : error(404, "not_found");
  });

export const PATCH = async (req: Request, { params }: Ctx) =>
  withAdmin(req, async ({ db, admin }) => {
    const id = parseId((await params).id);
    if (!id) return error(404, "not_found");
    const parsed = parseAdminUpdate(await readJson(req));
    if (!parsed.success) return badInput(parsed.error);
    await updateOrder(db, admin, id, parsed.data);
    return json(await getOrderDetail(db, admin, id));
  });
