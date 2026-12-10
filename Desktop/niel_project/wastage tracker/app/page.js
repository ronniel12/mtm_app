import { authenticated } from '@/lib/server';
import Tracker from '@/components/Tracker';
import Login from '@/components/Login';

export const dynamic = 'force-dynamic';

export default async function Home() {
  return (await authenticated()) ? <Tracker /> : <Login />;
}
