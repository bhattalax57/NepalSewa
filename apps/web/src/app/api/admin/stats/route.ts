import { orderStats } from "@/server/orders";
import { withAdmin } from "@/server/guard";
import { json } from "@/server/http";

export const GET = (req: Request) => withAdmin(req, async ({ db, admin }) => json(await orderStats(db, admin)));
