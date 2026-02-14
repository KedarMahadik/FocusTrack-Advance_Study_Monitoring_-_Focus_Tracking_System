'use client';

import { usePathname } from 'next/navigation';

export default function GlobalFooter() {
  const pathname = usePathname();

  // 1. HIDE FOOTER IN EXAM ROOM
  if (pathname.includes('/session/')) return null;

  return (
    <footer className="w-full bg-black border-t border-gray-900 py-6 text-center text-gray-500 text-sm">
      <p>© {new Date().getFullYear()} FocusTrack AI. Secure Proctoring System.</p>
    </footer>
  );
}