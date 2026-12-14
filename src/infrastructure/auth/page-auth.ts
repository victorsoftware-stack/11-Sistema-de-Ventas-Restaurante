import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { getPermissionsForRole } from '@/domain/rbac';
import { getDb } from '@/infrastructure/db';
import { users, type UserRole } from '@/infrastructure/db/schema';
import { getServerSession } from './session';
import type { AuthUser } from '@/types/pos';

export async function requirePageUser(
  allowedRoles?: readonly UserRole[]
): Promise<AuthUser> {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  const db = getDb();
  const [userRecord] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!userRecord || !userRecord.active) {
    redirect('/login');
  }

  if (allowedRoles && !allowedRoles.includes(userRecord.role)) {
    redirect('/');
  }

  return {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    role: userRecord.role,
    permissions: getPermissionsForRole(userRecord.role),
  };
}
