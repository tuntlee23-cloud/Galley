import { prisma } from "./db";

export async function logAction(
  userId: string,
  action: string,
  entity: string,
  entityId?: string,
  detail?: string
) {
  await prisma.auditLog.create({
    data: { userId, action, entity, entityId, detail },
  });
}
