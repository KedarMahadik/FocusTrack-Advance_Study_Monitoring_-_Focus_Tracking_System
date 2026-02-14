'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { User, Mail, Shield, Loader2, AlertCircle } from 'lucide-react';

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getProfile = async () => {
      try {
        // 1. Get the authenticated user from Supabase Auth
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          // 2. Fetch extra profile details (using maybeSingle to avoid errors if missing)
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle(); // <--- FIX: Use maybeSingle() instead of single()
          
          if (error) {
             // Only log real errors (like network issues), not "not found" errors
             console.error('Profile fetch error:', error.message);
          }

          // 3. Merge Auth data with Profile table data (if it exists)
          // If 'data' is null (no profile row), we default to an empty object {}
          setProfile({ ...user, ...(data || {}) });
        }
      } catch (error) {
        console.error('Unexpected error:', error);
      } finally {
        setLoading(false);
      }
    };
    
    getProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-white">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-white p-10 flex flex-col items-center gap-4">
        <AlertCircle className="text-red-500 w-10 h-10" />
        <p>Profile not found. Please log in again.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in duration-500 text-white p-6">
      <h1 className="text-3xl font-bold mb-8">User Profile</h1>
      
      <Card className="bg-gray-900 border-gray-800 p-8">
        <div className="flex flex-col md:flex-row items-center gap-6 mb-8">
          {/* Avatar / Initials */}
          <div className="w-24 h-24 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-4xl font-bold text-white shadow-lg border-4 border-gray-900">
            {profile.email?.[0]?.toUpperCase() || 'U'}
          </div>
          
          {/* Main Info */}
          <div className="text-center md:text-left">
            <h2 className="text-2xl font-bold">{profile.full_name || 'Student Account'}</h2>
            <p className="text-gray-400">{profile.email}</p>
            <p className="text-xs text-gray-500 mt-1 font-mono">ID: {profile.id}</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Email Card */}
          <div className="flex items-center gap-4 p-4 bg-black/40 rounded-xl border border-gray-800 hover:border-gray-700 transition-colors">
            <div className="p-3 bg-blue-500/10 rounded-lg text-blue-400">
              <Mail size={24} />
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold">Email Address</div>
              <div className="text-gray-200">{profile.email}</div>
            </div>
          </div>
          
          {/* Status Card */}
          <div className="flex items-center gap-4 p-4 bg-black/40 rounded-xl border border-gray-800 hover:border-gray-700 transition-colors">
            <div className="p-3 bg-green-500/10 rounded-lg text-green-400">
              <Shield size={24} />
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold">Account Status</div>
              <div className="text-green-400 font-bold flex items-center gap-2">
                 Active & Verified <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"/>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Badge (Optional Display) */}
        {profile.is_admin && (
           <div className="mt-6 p-3 bg-red-900/20 border border-red-900/50 rounded-lg text-center">
             <span className="text-red-400 font-bold text-sm tracking-widest uppercase">Admin Privileges Active</span>
           </div>
        )}
      </Card>
    </div>
  );
}