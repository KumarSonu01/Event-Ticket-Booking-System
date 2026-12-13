import { prisma } from '../../db/prisma';

/** Admin actions captured by the audit trail. */
export type AdminAuditAction =
  | 'ADMIN_LOGIN'
  | 'ADMIN_LOGIN_FAILED'
  | 'ADMIN_LOGOUT'
  | 'EVENT_CREATE'
  | 'EVENT_UPDATE'
  | 'EVENT_DELETE'
  | 'EVENT_ADD_SEATS';

/** One audit entry to persist. */
export interface AdminAuditEntry {
  adminId?: string | null;
  action: AdminAuditAction;
  entityType: string;
  entityId?: string | null;
  ip?: string | null;
}

/**
 * Appends an immutable admin audit row. Failures here are intentionally
 * surfaced: a mutation without an audit trail must not be reported as success.
 */
export async function recordAdminAudit(entry: AdminAuditEntry): Promise<void> {
  await prisma.adminAuditLog.create({
    data: {
      adminId: entry.adminId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      ip: entry.ip ?? null,
    },
  });
}
