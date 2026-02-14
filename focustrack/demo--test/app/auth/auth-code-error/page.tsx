'use client';
import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export default function AuthErrorPage() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 text-white">
      <div className="max-w-md w-full bg-gray-900 border border-red-900/50 p-8 rounded-2xl text-center">
        <div className="mx-auto w-16 h-16 bg-red-900/20 rounded-full flex items-center justify-center mb-6">
           <AlertTriangle className="text-red-500" size={32} />
        </div>
        <h1 className="text-2xl font-bold mb-2">Authentication Failed</h1>
        <p className="text-gray-400 mb-6">
          We couldn't log you in. This usually happens if the login link expired or was already used.
        </p>
        <Link href="/auth/login" className="block w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-gray-200">
          Try Logging In Again
        </Link>
      </div>
    </div>
  );
}