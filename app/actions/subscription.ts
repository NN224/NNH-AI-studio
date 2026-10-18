"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  getEntitlementsForProfile,
  type Entitlements,
} from "@/app/data/subscription";

export type ClientEntitlements = Omit<Entitlements, "profileId">;

export const getEntitlementsAction = createSafeAction(
  z.object({}),
  async (_input, ctx): Promise<ClientEntitlements> => {
    const { profileId: _profileId, ...entitlements } =
      await getEntitlementsForProfile(ctx.user.id);
    return entitlements;
  },
);
