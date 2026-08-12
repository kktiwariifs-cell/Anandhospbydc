import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ICONS } from '../constants';
import { getIPDBeds } from '../lib/store';

export default function RoomOccupancy() {
  const [beds, setBeds] = useState(() => getIPDBeds());

  useEffect(() => {
    const handleStorage = () => setBeds(getIPDBeds());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const total = beds.length || 1;
  const occupied = beds.filter((b: any) => b.status === 'Occupied').length;
  const vacant = beds.filter((b: any) => b.status === 'Vacant' || !b.status).length;
  const maintenance = beds.filter((b: any) => b.status === 'Maintenance' || b.status === 'Cleaning').length;

  const occupancyRate = Math.round((occupied / total) * 100);

  const displayData = [
    { name: 'Occupied', value: occupied, color: '#0E848F' },
    { name: 'Vacant', value: vacant, color: '#3B82F6' },
    { name: 'Maintenance', value: maintenance, color: '#F59E0B' },
  ].filter(d => d.value > 0);

  const chartData = displayData.length > 0 ? displayData : [{ name: 'Vacant', value: total, color: '#CBD5E1' }];

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 h-full shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-bold text-slate-800">Room Occupancy</h3>
        <button className="text-slate-400 hover:text-slate-600 transition-colors">
          <ICONS.More size={20} />
        </button>
      </div>

      <div className="h-[200px] w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-4">
          <span className="text-2xl font-bold text-slate-800">{occupancyRate}%</span>
          <span className="text-[10px] text-slate-500 uppercase font-semibold">Total</span>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#0E848F]"></div>
          <span className="text-[10px] font-medium text-slate-600">Occupied ({occupied})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]"></div>
          <span className="text-[10px] font-medium text-slate-600">Vacant ({vacant})</span>
        </div>
        {maintenance > 0 && (
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]"></div>
            <span className="text-[10px] font-medium text-slate-600">Maintenance ({maintenance})</span>
          </div>
        )}
      </div>
    </div>
  );
}
