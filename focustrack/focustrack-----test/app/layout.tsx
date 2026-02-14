import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import GlobalNavbar from '@/components/ui/GlobalNavbar'; // Import Navbar
import GlobalFooter from '@/components/ui/GlobalFooter'; // Import Footer

// 1. Load the Inter font from Google
const inter = Inter({ subsets: ['latin'] });

// 2. Define SEO Metadata (Title & Description)
export const metadata: Metadata = {
  title: 'FocusTrack | AI Proctor',
  description: 'Intelligent exam proctoring powered by AI.',
};

// 3. The Root Layout Component
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-black text-white`}>
        
        {/* 1. Global Navbar (Stays at the top of every page) */}
        <GlobalNavbar />

        {/* 2. Main Content Wrapper 
            'pt-16' adds padding at the top so content doesn't get hidden behind the fixed Navbar 
            'min-h-screen' ensures the footer is pushed to the bottom if content is short
        */}
        <div className="pt-16 min-h-screen flex flex-col">
          {children}
        </div>

        {/* 3. Global Footer (Stays at the bottom) */}
        <GlobalFooter />
        
      </body>
    </html>
  );
}