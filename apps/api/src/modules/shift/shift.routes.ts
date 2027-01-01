import { type Response, Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { requirePermission } from "../../middlewares/permission.middleware";
import {
  type AuthenticatedRequest,
  tenantMiddleware,
} from "../../middlewares/tenant.middleware";
import { ApiResponse } from "../../utils/api-response";
import { RoleService } from "../role/role.service";
import { ShiftService } from "./shift.service";

type Context = { tenantId: string; userId: string; role: string };

function handle(
  run: (ctx: Context, req: AuthenticatedRequest) => Promise<unknown>,
) {
  return async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ctx = {
        tenantId: req.tenantId as string,
        userId: req.userId as string,
        role: req.userRole as string,
      };
      return ApiResponse.success(res, "OK", await run(ctx, req));
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Gagal memproses shift.";
      return ApiResponse.error(res, message, null, 400);
    }
  };
}

async function canSeeAll(ctx: Context) {
  const permissions = await RoleService.getUserEffectivePermissions(
    ctx.userId,
    ctx.role,
    ctx.tenantId,
  );
  return permissions.includes("*") || permissions.includes("pos:shift_approve");
}

const router = Router();
router.use(tenantMiddleware);
router.use(authMiddleware);

const cashier = requirePermission("pos:access");
const approver = requirePermission("pos:shift_approve");
const viewer = requirePermission("pos:access", "pos:shift_approve");

router.get(
  "/current",
  cashier,
  handle((c) => ShiftService.getCurrent(c.tenantId, c.userId)),
);
router.post(
  "/open",
  cashier,
  handle((c, req) =>
    ShiftService.open(c.tenantId, c.userId, req.body.openingCash),
  ),
);
router.post(
  "/movements",
  cashier,
  handle((c, req) => ShiftService.addMovement(c.tenantId, c.userId, req.body)),
);
router.post(
  "/close",
  cashier,
  handle((c, req) =>
    ShiftService.close(c.tenantId, c.userId, req.body.countedCash),
  ),
);
router.get(
  "/",
  viewer,
  handle(async (c) =>
    ShiftService.list(c.tenantId, c.userId, await canSeeAll(c)),
  ),
);
router.get(
  "/:id",
  viewer,
  handle(async (c, req) =>
    ShiftService.report(
      c.tenantId,
      c.userId,
      String(req.params.id),
      await canSeeAll(c),
    ),
  ),
);
router.post(
  "/:id/note",
  cashier,
  handle((c, req) =>
    ShiftService.addNote(
      c.tenantId,
      c.userId,
      String(req.params.id),
      req.body.note,
    ),
  ),
);
router.post(
  "/:id/approve",
  approver,
  handle((c, req) =>
    ShiftService.approve(c.tenantId, c.userId, c.role, String(req.params.id)),
  ),
);

export const shiftRouter = router;
