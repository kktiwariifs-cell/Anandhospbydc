import { useState, useEffect } from 'react';
import { ICONS } from '../constants';
import { useNavigate } from 'react-router-dom';
import { getIPDAdmissions } from '../lib/store';

export default function RecentAdmissions() {
  const navigate = useNavigate();
  const [admissions, setAdmissions] = useState<any[]>([]);

  useEffect(() => {
    const load = () => {
      setAdmissions(getIPDAdmissions());
    };
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 h-full shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 tracking-tight">Recent Admissions</h3>
        <button 
          onClick={() => navigate('/ipd')}
          className="text-slate-400 hover:text-slate-600 transition-colors"
        >
          <ICONS.More size={20} />
        </button>
      </div>

      <div className="space-y-4">
        {admissions.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs font-medium">
            No recent IPD admissions recorded.
          </div>
        ) : (
          admissions.slice(0, 5).map((admission) => (
            <div 
              key={admission.id} 
              onClick={() => navigate('/ipd')}
              className="flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-slate-600 ring-2 ring-slate-50 group-hover:ring-brand-primary/10 transition-all shadow-sm text-xs">
                  {(admission.patientName || 'P').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 group-hover:text-brand-primary transition-colors">{admission.patientName}</h4>
                  <p className="text-[11px] text-slate-500">{admission.diagnosis || admission.department || 'IPD Admission'}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-50 text-slate-500">
                  {admission.admissionDate || 'Today'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
      
      <button 
        onClick={() => navigate('/ipd')}
        className="w-full mt-6 text-[11px] font-bold text-brand-primary hover:underline uppercase tracking-wider"
      >
        View All Records
      </button>
    </div>
  );
}
