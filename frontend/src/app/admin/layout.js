import { Source_Sans_3, IBM_Plex_Mono } from 'next/font/google';
import { getCurrentAdmin } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import AdminShell from '@/components/admin/AdminShell';
import '../../styles/admin-tokens.css';

const adminSans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-admin-sans',
  display: 'swap',
  weight: ['400', '600', '700'],
});

const adminMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-admin-mono',
  display: 'swap',
  weight: ['400', '500'],
});

export const metadata = {
  title: {
    default: 'Admin',
    template: '%s · Admin',
  },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }) {
  const headersList = await headers();
  const pathname = headersList.get('x-pathname') || '';
  const isAuthPage = pathname === '/admin/login' || pathname === '/admin/signup';

  if (!isAuthPage && pathname) {
    const admin = await getCurrentAdmin();
    if (!admin) redirect('/admin/login');
  }

  return (
    <div className={`${adminSans.variable} ${adminMono.variable}`}>
      <AdminShell>{children}</AdminShell>
    </div>
  );
}
