'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, History, User, LogOut, Menu, Home } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [userEmail, setUserEmail] = useState(''); // 1. State for User Email
  const pathname = usePathname();
  const router = useRouter();

  // 2. Fetch User Info on Load (Fixes "No Profile Showing" issues)
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) setUserEmail(user.email);
    };
    getUser();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  const navItems = [
    // 3. Renamed to "Dashboard Home" with a Home Icon for clarity
    { name: 'Dashboard Home', href: '/dashboard', icon: Home }, 
    { name: 'History', href: '/dashboard/history', icon: History },
    { name: 'My Profile', href: '/dashboard/profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-black text-white flex">
      {/* SIDEBAR */}
      <aside
        className={`fixed md:relative z-30 h-screen bg-gray-900 border-r border-gray-800 transition-all duration-300 ${
          isSidebarOpen ? 'w-64' : 'w-0 md:w-20'
        } overflow-hidden`}
      >
        <div className="p-6 flex items-center justify-between">
          <div className={`font-bold text-xl bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent ${!isSidebarOpen && 'hidden md:block'}`}>
            FocusTrack
          </div>
        </div>

        <nav className="mt-6 px-4 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${
                  isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <item.icon size={20} />
                <span className={`${!isSidebarOpen && 'hidden'} md:inline-block`}>
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-6 left-0 w-full px-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-4 px-4 py-3 w-full text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
          >
            <LogOut size={20} />
            <span className={`${!isSidebarOpen && 'hidden'} md:inline-block`}>
              Sign Out
            </span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* TOP NAVBAR */}
        <header className="h-16 bg-black/50 backdrop-blur-md border-b border-gray-800 flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!isSidebarOpen)} 
              className="p-2 hover:bg-gray-800 rounded-lg text-gray-400"
            >
              <Menu size={20} />
            </button>
            {/* 4. Display Current Page Name dynamically */}
            <span className="text-white font-semibold capitalize">
               {pathname.split('/').pop()?.replace('dashboard', 'Home') || 'Home'}
            </span>
          </div>
          
          {/* 5. User Email Display */}
          <div className="text-sm text-gray-400 hidden md:block">
             Welcome, <span className="text-white font-medium">{userEmail || 'Student'}</span>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 overflow-auto p-6 relative">
          {children}
          
          {/* FOOTER */}
          <footer className="mt-12 py-6 text-center text-gray-600 text-sm border-t border-gray-900">
            &copy; {new Date().getFullYear()} FocusTrack AI by KM. All systems operational.
          </footer>
        </main>
      </div>
    </div>
  );
}