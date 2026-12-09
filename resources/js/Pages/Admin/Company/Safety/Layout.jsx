import { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import Navbar from '@/Pages/Layouts_Admin/Navbar';
import Sidebar from '@/Pages/Layouts_Admin/Sidebar';
import Toast from '@/Components/Toast';

export default function Layout({ children, title }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { trialNotice, auth } = usePage().props;

  return (
    <div className="flex h-[100dvh] bg-gray-100 overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileSidebarOpen={mobileSidebarOpen}
        setMobileSidebarOpen={setMobileSidebarOpen}
      />

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <Navbar
          title={title}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileSidebarOpen={mobileSidebarOpen}
          setMobileSidebarOpen={setMobileSidebarOpen}
        />
        {trialNotice && <div role="status" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-brand-400 px-4 py-2 text-sm font-semibold text-ink-950">
          <span>Free trial: {trialNotice.days_left} {trialNotice.days_left === 1 ? 'day' : 'days'} left · ends {new Date(`${trialNotice.end_date}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          {Number(auth?.user?.role_id) === 2 && <Link href="/plans" className="rounded-full bg-ink-950 px-4 py-1 text-xs font-bold text-white">Upgrade</Link>}
        </div>}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 lg:p-6">
          {children}
        </main>
        <Toast />
      </div>
    </div>
  );
}
