import { useState, useEffect } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { ICONS } from '../constants';
import { getAppointments } from '../lib/store';

export default function AppointmentsTrends() {
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    const calculateTrends = () => {
      const appointments = getAppointments();
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const counts: Record<string, number> = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };

      appointments.forEach((a: any) => {
        if (a.date) {
          const dayName = new Date(a.date).toLocaleDateString('en-US', { weekday: 'short' });
          if (counts[dayName] !== undefined) {
            counts[dayName] += 1;
          }
        }
      });

      const formatted = days.map(day => ({
        name: day,
        value: counts[day] || 0
      }));

      setChartData(formatted);
    };

    calculateTrends();
    window.addEventListener('storage', calculateTrends);
    return () => window.removeEventListener('storage', calculateTrends);
  }, []);

  const maxValue = Math.max(5, ...chartData.map(d => d.value || 0));

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 h-full shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Appointments Trends</h3>
          <p className="text-xs text-slate-500 mt-1">Appointments Weekly</p>
        </div>
        <button className="text-slate-400 hover:text-slate-600 transition-colors">
          <ICONS.More size={20} />
        </button>
      </div>

      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.1}/>
                <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 10, fill: '#64748B' }} 
              dy={10}
            />
            <YAxis 
              hide 
              domain={[0, maxValue]}
            />
            <Tooltip 
              contentStyle={{ 
                borderRadius: '12px', 
                border: 'none', 
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                fontSize: '12px'
              }} 
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke="#10B981" 
              strokeWidth={3} 
              fillOpacity={1} 
              fill="url(#colorValue)" 
              dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#fff' }}
              activeDot={{ r: 6, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
