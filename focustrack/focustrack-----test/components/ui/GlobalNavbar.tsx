'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Video } from 'lucide-react';

export default function GlobalNavbar() {
  const pathname = usePathname();

  // 1. HIDE NAVBAR IN EXAM ROOM
  // If the URL contains "/session/", we return null (render nothing)
  if (pathname.includes('/session/')) return null;

  return (
    <nav className="w-full h-16 bg-black border-b border-gray-800 flex items-center justify-between px-6 md:px-12 fixed top-0 z-50 backdrop-blur-md bg-opacity-80">
      
      {/* LOGO (Clicks to Home) */}
      <Link href="/" className="flex items-center gap-2 font-bold text-xl text-white">
        <Video className="text-blue-500" />
        <span>FocusTrack</span>
      </Link>

      {/* LINKS */}
      <div className="flex items-center gap-6 text-sm font-medium">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          Home
        </Link>
        <Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors">
          Dashboard
        </Link>
        <Link 
          href="/auth/login" 
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full transition-all"
        >
          Sign In
        </Link>
      </div>
    </nav>
  );
}