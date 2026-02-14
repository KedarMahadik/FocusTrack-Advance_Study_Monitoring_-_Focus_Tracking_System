import React from 'react';
import ProctorController from '@/components/monitoring/ProctorController';

export default function SessionPage() {
  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      
      {/* This is the "Clean Room" wrapper. 
        We use a black background to minimize external light/distractions 
        and ensure the user focuses entirely on the ProctorController UI.
      */}
      
      <div className="w-full max-w-7xl">
        <ProctorController initialSessionId={0} />
      </div>

    </main>
  );
}