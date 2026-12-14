import { asc } from 'drizzle-orm';
import { getDb } from '@/infrastructure/db';
import { users } from '@/infrastructure/db/schema';
import { requirePageUser } from '@/infrastructure/auth/page-auth';
import { AppShell } from '@/components/AppShell';
import { UsersAdminClient } from '@/components/UsersAdminClient';

export default async function UsuariosPage() {
  const currentUser = await requirePageUser(['ADMIN']);
  const db = getDb();

  const staff = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.id));

  const staffDto = staff.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <AppShell user={currentUser}>
      <UsersAdminClient currentUser={currentUser} initialUsers={staffDto} />
    </AppShell>
  );
}
