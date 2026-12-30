import { StaffPage } from '@/components/staff';
import Screen from '@/auth/screen';
import { useAuth } from '@/auth/session';
import { Redirect } from 'expo-router';
export default function Route() {
  const { user } = useAuth();
  if (user?.role === 'CONSUMER') return <Redirect href="/home" />;
  if (user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN')
    return <Redirect href="/admin/home" />;
  if (user?.role === 'EMPLOYER_ADMIN')
    return <StaffPage key={user.id} page="company" />;
  return <Screen page="account" />;
}
