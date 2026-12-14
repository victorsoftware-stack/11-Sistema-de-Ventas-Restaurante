import { NextResponse } from 'next/server';
import { getPermissionsForRole } from '@/domain/rbac';
import { requireSession } from '@/infrastructure/auth/guards';

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    user: {
      id: auth.session.userId,
      name: auth.session.name,
      email: auth.session.email,
      role: auth.session.role,
      permissions: getPermissionsForRole(auth.session.role),
    },
  });
}
