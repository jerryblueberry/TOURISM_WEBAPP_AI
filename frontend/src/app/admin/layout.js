// Fonts are kept in the project: fetching them from Google sometimes failed and broke the build
import localFont from "next/font/local";
import { getCurrentAdmin } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import AdminShell from '@/components/admin/AdminShell';
import '../../styles/admin-tokens.css';

const adminSans = localFont({
  src: '../assets/fonts/source-sans-3.woff2',
  variable: '--font-admin-sans',
  display: 'swap',
  weight: '400 700',
});

const adminMono = localFont({
  src: [
    { path: '../assets/fonts/ibm-plex-mono-400.woff2', weight: '400' },
    { path: '../assets/fonts/ibm-plex-mono-500.woff2', weight: '500' },
  ],
  variable: '--font-admin-mono',
  display: 'swap',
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
  const isAuthPage = pathname === '/admin/login' || pathname === '/admin/signup' || pathname === '/admin/forgot-password';
  let admin = null;

  if (!isAuthPage && pathname) {
    admin = await getCurrentAdmin();
    if (!admin) redirect('/admin/login');
  }

  return (
    <div className={`${adminSans.variable} ${adminMono.variable}`}>
      {/* The admin comes with the page, so the sidebar shows the name without a second request */}
      <AdminShell admin={admin}>{children}</AdminShell>
    </div>
  );
}
