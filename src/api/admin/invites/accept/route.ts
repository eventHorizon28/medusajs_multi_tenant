import { acceptInviteWorkflow } from "@medusajs/core-flows";
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  if (req.auth_context.actor_id) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "The user is already authenticated and cannot accept an invite."
    );
  }

  const inviteToken = req.filterableFields.token as string;
  const userService = req.scope.resolve(Modules.USER) as any;
  const link = req.scope.resolve(ContainerRegistrationKeys.LINK) as any;

  // Read invite metadata before acceptance (accept flow deletes the invite).
  const invite = await userService.validateInviteToken(inviteToken);
  const inviteStoreId =
    invite?.metadata && typeof invite.metadata.store_id === "string"
      ? invite.metadata.store_id
      : undefined;

  const input = {
    invite_token: inviteToken,
    auth_identity_id: req.auth_context.auth_identity_id,
    user: req.validatedBody,
  };

  let users: Array<{ id: string }> = [];
  try {
    const { result } = await acceptInviteWorkflow(req.scope).run({ input });
    users = result as Array<{ id: string }>;
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const acceptedUser = users[0];

  if (acceptedUser?.id && inviteStoreId) {
    try {
      await link.create({
        [Modules.USER]: { user_id: acceptedUser.id },
        [Modules.STORE]: { store_id: inviteStoreId },
      });
    } catch (error: any) {
      const message = String(error?.message || "");
      const isDuplicate =
        message.includes("already exists") ||
        message.includes("duplicate key") ||
        message.includes("unique");

      if (!isDuplicate) {
        return res.status(500).json({
          message: "Invite accepted, but failed to link user to store",
          details: message,
        });
      }
    }
  }

  return res.status(200).json({ user: acceptedUser });
};

export const AUTHENTICATE = false;
