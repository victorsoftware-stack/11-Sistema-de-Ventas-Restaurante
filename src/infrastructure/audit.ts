import { getDb } from './db';
import { auditLogs } from './db/schema';

export interface AuditInput {
  userId?: number | null;
  action: string;
  entity: string;
  entityId?: string | number | null;
  details?: string;
  ipAddress?: string;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    const db = getDb();
    await db.insert(auditLogs).values({
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId != null ? String(input.entityId) : null,
      details: input.details ?? null,
      ipAddress: input.ipAddress ?? null,
    });
  } catch (error) {
    console.error('[AuditLog] No se pudo registrar auditoría:', error);
  }
}
