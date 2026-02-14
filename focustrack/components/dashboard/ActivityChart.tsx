import React from 'react';
import { Card } from '@/components/ui/Card';

export default function ActivityChart() {
  // Mock Data: In a real app, you would pass this via props from the database
  const data = [
    { label: 'Mon', value: 2.5 },
    { label: 'Tue', value: 4.0 },
    { label: 'Wed', value: 1.5 },
    { label: 'Thu', value: 5.5 },
    { label: 'Fri', value: 3.0 },
    { label: 'Sat', value: 6.5 },
    { label: 'Sun', value: 2.0 },
  ];

  // Find the max value to calculate bar heights dynamically
  const maxValue = Math.max(...data.map(d => d.value));

  return (
    <Card className="w-full">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-white">Weekly Activity</h3>
        <p className="text-sm text-gray-400">Focus hours over the last 7 days</p>
      </div>

      {/* Chart Area */}
      <div className="flex items-end justify-between h-48 gap-2 md:gap-4 px-2">
        {data.map((item, index) => {
          // Calculate height as a percentage (e.g., 5.5 / 6.5 = 84%)
          // We limit minimum height to 5% so 0 values are still slightly visible lines
          const heightPercent = Math.max((item.value / maxValue) * 100, 5);
          
          return (
            <div key={index} className="flex flex-col items-center justify-end flex-1 h-full gap-2 group cursor-pointer">
              
              {/* Tooltip (Visible on Hover) */}
              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute mb-12 bg-gray-800 border border-gray-700 text-xs py-1 px-2 rounded shadow-xl whitespace-nowrap z-10">
                {item.value} hrs
              </div>

              {/* The Bar */}
              <div 
                className="w-full max-w-[30px] bg-gradient-to-t from-blue-900 to-blue-500 rounded-t-md relative hover:from-blue-800 hover:to-blue-400 transition-all duration-300"
                style={{ height: `${heightPercent}%` }}
              />
              
              {/* Axis Label */}
              <span className="text-xs text-gray-500 font-mono uppercase group-hover:text-white transition-colors">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}