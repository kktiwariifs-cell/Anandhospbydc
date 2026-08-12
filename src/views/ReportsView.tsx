import { useState, useEffect } from 'react';
import { ICONS } from '../constants';
import { DataManagementHub } from '../components/DataManagementHub';
import { getPatients, getAppointments, getBills, getPharmacySales } from '../lib/store';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

export default function ReportsView() {
  const [activeTab, setActiveTab] = useState<'HUB' | 'ANALYTICS'>('HUB');

  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [appointments, setAppointments] = useState<any[]>(() => getAppointments());
  const [bills, setBills] = useState<any[]>(() => getBills());
  const [pharmacySales, setPharmacySales] = useState<any[]>(() => getPharmacySales());

  useEffect(() => {
    const handleStorage = () => {
      setPatients(getPatients());
      setAppointments(getAppointments());
      setBills(getBills());
      setPharmacySales(getPharmacySales());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const totalPatients = patients.length;
  const totalAppts = appointments.length;
  const totalBills = bills.length;
  const opdBillsSum = bills.filter((b: any) => b.type === 'OPD').reduce((s: number, b: any) => s + Number(b.amount || 0), 0);
  const ipdBillsSum = bills.filter((b: any) => b.type === 'IPD').reduce((s: number, b: any) => s + Number(b.amount || 0), 0);

  const revenueData = [
    { name: 'OPD Billing', opd: opdBillsSum, ipd: 0 },
    { name: 'IPD Admissions', opd: 0, ipd: ipdBillsSum },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Top Bar Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">Hospital Intelligence & Data Center</h1>
          <p className="text-sm text-slate-500">Download, import, search, filter and analyze patient, OPD, IPD, and billing records</p>
        </div>

        <div className="flex gap-2 bg-white p-1 rounded-2xl border border-slate-200 shadow-sm self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('HUB')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'HUB' 
                ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            Data Import, Export & Search
          </button>

          <button
            onClick={() => setActiveTab('ANALYTICS')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'ANALYTICS' 
                ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            Overview Charts & Analytics
          </button>
        </div>
      </div>

      {activeTab === 'HUB' ? (
        <DataManagementHub />
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Metric Cards */}
          {[
            { label: 'Total Registered Patients', val: totalPatients.toString(), sub: 'In System', color: 'text-emerald-600' },
            { label: 'Total Appointments', val: totalAppts.toString(), sub: 'OPD Schedule', color: 'text-brand-primary' },
            { label: 'Total Central Invoices', val: totalBills.toString(), sub: 'Billing Module', color: 'text-blue-600' },
            { label: 'Pharmacy Sales Count', val: pharmacySales.length.toString(), sub: 'Pharmacy OTC', color: 'text-purple-600' },
          ].map((m, i) => (
            <div key={i} className="col-span-12 md:col-span-3 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm group hover:border-brand-primary transition-all">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{m.label}</p>
              <p className={`text-2xl font-black ${m.color}`}>{m.val}</p>
              <p className="text-[10px] text-slate-500 font-medium mt-1">{m.sub}</p>
            </div>
          ))}

          {/* Big Charts */}
          <div className="col-span-12 lg:col-span-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm h-[400px]">
             <h3 className="text-lg font-bold text-slate-800 mb-6">Revenue Conversion (OPD vs IPD)</h3>
             <ResponsiveContainer width="100%" height="90%">
                <BarChart data={revenueData}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                   <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                   <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                   <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} />
                   <Bar dataKey="opd" name="OPD Billing" fill="#0E848F" radius={[4, 4, 0, 0]} />
                   <Bar dataKey="ipd" name="IPD Admissions" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
             </ResponsiveContainer>
          </div>

          <div className="col-span-12 lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
             <h3 className="text-lg font-bold text-slate-800 mb-6">Patient Queue Summary</h3>
             <div className="space-y-6">
                {[
                  { label: 'New Registrations', val: totalPatients, icon: 'Patients', color: 'bg-blue-50 text-blue-600' },
                  { label: 'Consultations scheduled', val: totalAppts, icon: 'Calendar', color: 'bg-emerald-50 text-emerald-600' },
                  { label: 'Invoices Issued', val: totalBills, icon: 'Billing', color: 'bg-amber-50 text-amber-600' },
                  { label: 'Pharmacy checkouts', val: pharmacySales.length, icon: 'Billing', color: 'bg-purple-50 text-purple-600' },
                ].map((item, i) => {
                  const Icon = ICONS[item.icon as keyof typeof ICONS];
                  return (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                          <Icon size={18} />
                        </div>
                        <span className="text-sm font-semibold text-slate-700">{item.label}</span>
                      </div>
                      <span className="text-lg font-bold text-slate-800">{item.val}</span>
                    </div>
                  );
                })}
             </div>
          </div>
        </div>
      )}
    </div>
  );
}

