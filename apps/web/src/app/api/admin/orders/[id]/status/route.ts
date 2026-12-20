import { changeStatus, getOrderDetail } from "@/server/orders";
import { parseId, withAdmin } from "@/server/guard";
import { badInput, error, json, readJson } from "@/server/http";
import { statusChangeInput } from "@/server/validation";

export const POST = async (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  withAdmin(req, async ({ db, admin }) => {
    const id = parseId((await params).id);
    if (!id) return error(404, "not_found");
    const parsed = statusChangeInput.safeParse(await readJson(req));
    if (!parsed.success) return badInput(parsed.error);
    await changeStatus(db, admin, id, parsed.data.status, parsed.data.publicRemark);
    return json(await getOrderDetail(db, admin, id));
  });
