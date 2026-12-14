import { redirect } from 'next/navigation';
import { getServerSession } from '@/infrastructure/auth/session';
import { LoginForm } from '@/components/LoginForm';

export default async function LoginPage() {
  const session = await getServerSession();
  if (session) {
    redirect('/');
  }

  return <LoginForm />;
}
