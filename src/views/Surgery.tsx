import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ICONS } from '../constants';
import { saveOTBooking, getOTBookings, saveOTChecklist, getOTChecklists, saveSurgicalRecord, getSurgicalRecords, getPatients, getDoctors } from '../lib/store';

export default function Surgery() {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { id: 'schedule-surgery', label: 'Schedule Surgery', icon: 'Dashboard' },
    { id: 'ot-checklist', label: 'OT Checklist', icon: 'Check' },
    { id: 'surgical-record', label: 'Surgical Record', icon: 'Reports' },
    { id: 'post-op', label: 'Post-Op Instructions', icon: 'Clock' },
  ];

  const currentTab = tabs.find(t => location.pathname.includes(t.id))?.id || 'schedule-surgery';

  return (
    <div className="p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">Surgery & OT Management</h1>
          <p className="text-sm text-slate-500">Operation Theater scheduling and clinical documentation</p>
        </div>
        <div className="flex gap-2">
            <div className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-xs font-bold border border-blue-100">
              OT 1: Occupied (Cataract)
            </div>
            <div className="bg-green-50 text-green-600 px-4 py-2 rounded-xl text-xs font-bold border border-green-100">
              OT 2: Available
            </div>
        </div>
      </div>

      <div className="flex gap-2 mb-8 bg-white p-1 rounded-2xl border border-slate-200 w-fit shadow-sm overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = ICONS[tab.icon as keyof typeof ICONS] || ICONS.Dashboard;
          return (
            <button
              key={tab.id}
              onClick={() => navigate(`/surgery/${tab.id}`)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                currentTab === tab.id 
                  ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="min-h-[500px]">
        <Routes>
          <Route index element={<SurgeryScheduler />} />
          <Route path="schedule-surgery" element={<SurgeryScheduler />} />
          <Route path="ot-checklist" element={<PreOpChecklist />} />
          <Route path="surgical-record" element={<SurgicalRecordForm />} />
          <Route path="*" element={<div className="p-20 text-center text-slate-400 font-bold">Module Active - Interface Ready</div>} />
        </Routes>
      </div>
    </div>
  );
}

function SurgeryScheduler() {
  const navigate = useNavigate();
  const [patients] = useState<any[]>(getPatients);
  const [doctors, setDoctors] = useState<any[]>(() => getDoctors());
  const [bookings, setBookings] = useState<any[]>(getOTBookings);
  const [formData, setFormData] = useState({
    patientName: '',
    surgeryType: 'Cataract Phaco',
    surgeon: getDoctors()[0]?.name || '',
    anesthetist: 'Dr. Rajesh Kumar',
    otRoom: 'OT-1',
    startTime: '',
    expectedDuration: '60 Mins',
    surgeryNotes: ''
  });
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const handleStorage = () => {
      setBookings(getOTBookings());
      setDoctors(getDoctors());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleBookOT = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.patientName) {
      alert('Please select or enter patient name');
      return;
    }
    const newBooking = {
      id: `OT-${Date.now()}`,
      ...formData,
      status: 'Scheduled'
    };
    const updated = await saveOTBooking(newBooking);
    setBookings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    setFormData({
      patientName: '',
      surgeryType: 'Cataract Phaco',
      surgeon: doctors[0]?.name || '',
      anesthetist: 'Dr. Rajesh Kumar',
      otRoom: 'OT-1',
      startTime: '',
      expectedDuration: '60 Mins',
      surgeryNotes: ''
    });
  };

  return (
    <div className="max-w-5xl space-y-8">
      {savedSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-sm font-bold flex items-center justify-between">
          <span>✓ Operation Theater Booking Saved to Database & Synchronized Successfully!</span>
        </div>
      )}

      <form onSubmit={handleBookOT} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-50 pb-4">New OT Booking Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Patient Name</label>
            <input 
              type="text"
              list="patient-options"
              value={formData.patientName}
              onChange={e => setFormData({ ...formData, patientName: e.target.value })}
              className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm outline-none transition-all"
              placeholder="Type or select patient..."
            />
            <datalist id="patient-options">
              {patients.map((p, i) => (
                <option key={i} value={p.name}>{p.customId ? `${p.customId} - ` : ''}{p.mobile}</option>
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Surgery Type</label>
            <input 
              type="text"
              value={formData.surgeryType}
              onChange={e => setFormData({ ...formData, surgeryType: e.target.value })}
              className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm outline-none transition-all"
              placeholder="e.g. Cataract Phaco"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Surgeon</label>
            <input 
              type="text"
              list="surgery-doctors-list"
              value={formData.surgeon}
              onChange={e => setFormData({ ...formData, surgeon: e.target.value })}
              className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm outline-none transition-all"
              placeholder="Select or enter Surgeon Name"
            />
            <datalist id="surgery-doctors-list">
              {doctors.map((d: any) => (
                <option key={d.id} value={d.name}>{d.spec}</option>
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Anesthetist</label>
            <input 
              type="text"
              value={formData.anesthetist}
              onChange={e => setFormData({ ...formData, anesthetist: e.target.value })}
              className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm outline-none transition-all"
              placeholder="Anesthetist Name"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">OT Room</label>
            <select
              value={formData.otRoom}
              onChange={e => setFormData({ ...formData, otRoom: e.target.value })}
              className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm outline-none transition-all"
            >
              <option value="OT-1">OT Room 1 (Main)</option>
              <option value="OT-2">OT Room 2 (Laser)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Start Time</label>
            <input 
              type="datetime-local"
              value={formData.startTime}
              onChange={e => setFormData({ ...formData, startTime: e.target.value })}
              className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Expected Duration</label>
            <input 
              type="text"
              value={formData.expectedDuration}
              onChange={e => setFormData({ ...formData, expectedDuration: e.target.value })}
              className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm outline-none transition-all"
              placeholder="60 Mins"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button 
            type="submit"
            className="px-8 py-3 bg-brand-primary text-white rounded-xl font-bold shadow-lg shadow-brand-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            Confirm & Save OT Booking
          </button>
        </div>
      </form>

      {bookings.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6">
          <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider">Scheduled OT Register</h3>
          <div className="divide-y divide-slate-100">
            {bookings.map((b: any, idx: number) => (
              <div key={idx} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800 text-sm">{b.patientName} <span className="text-xs text-brand-primary ml-2">({b.surgeryType})</span></p>
                  <p className="text-xs text-slate-500">Surgeon: {b.surgeon} • Room: {b.otRoom} • {b.startTime || 'Today'}</p>
                </div>
                <span className="text-xs px-3 py-1 bg-amber-50 text-amber-700 font-bold rounded-full border border-amber-200">{b.status || 'Scheduled'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-slate-800">Check Anesthetist Availability</p>
          <p className="text-xs text-slate-500">Dr. Rajesh is assigned to OT schedule today</p>
        </div>
        <button 
          onClick={() => navigate('/appointments/calendar')}
          className="px-6 py-2 bg-slate-100 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
        >
          View OT Calendar
        </button>
      </div>
    </div>
  );
}

function PreOpChecklist() {
  const [checks, setChecks] = useState({
    identity: true,
    consent: true,
    site: true,
    allergies: true,
    blood: true,
    npo: true
  });
  const [patientId, setPatientId] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  const handleSaveChecklist = async () => {
    const payload = {
      id: `CHK-${Date.now()}`,
      patientId: patientId || 'P-001',
      patientIdentityVerified: checks.identity,
      consentFormSigned: checks.consent,
      operativeSiteMarked: checks.site,
      allergiesNoted: checks.allergies,
      bloodReportsVerified: checks.blood,
      npoStatusConfirmed: checks.npo,
      status: 'Ready for Surgery'
    };
    await saveOTChecklist(payload);
    setSavedMessage('OT Pre-Op Checklist saved and synced to database successfully!');
    setTimeout(() => setSavedMessage(''), 3000);
  };

  const items = [
    { key: 'identity', label: 'Patient Identity Verified' },
    { key: 'consent', label: 'Consent Form Signed' },
    { key: 'site', label: 'Operative Site Marked' },
    { key: 'allergies', label: 'Allergies Noted' },
    { key: 'blood', label: 'Blood Reports Verified' },
    { key: 'npo', label: 'NPO Status (Nil Per Oral) Confirmed' },
  ];

  return (
    <div className="max-w-3xl bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-amber-50 p-4 border-b border-amber-100 flex items-center gap-3">
        <ICONS.Check className="text-amber-600" size={20} />
        <span className="text-sm font-bold text-amber-800">Mandatory Safety Checks</span>
      </div>
      <div className="p-8 space-y-4">
        {savedMessage && (
          <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200">
            {savedMessage}
          </div>
        )}
        {items.map((item) => (
          <label key={item.key} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors">
            <input 
              type="checkbox" 
              checked={(checks as any)[item.key]} 
              onChange={e => setChecks({ ...checks, [item.key]: e.target.checked })}
              className="w-5 h-5 rounded border-slate-300 text-brand-primary focus:ring-brand-primary" 
            />
            <span className="text-sm font-semibold text-slate-700">{item.label}</span>
          </label>
        ))}
        <button 
          onClick={handleSaveChecklist}
          className="w-full mt-6 py-4 bg-brand-primary text-white rounded-2xl font-bold shadow-lg shadow-brand-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          Mark Ready for Surgery & Save Checklist
        </button>
      </div>
    </div>
  );
}

function SurgicalRecordForm() {
  const [formData, setFormData] = useState({
    eyeOperated: 'Right',
    lensSerialNo: 'SN-102931',
    iolPower: '+21.5D',
    instrumentsUsed: 'Phaco Tip, Speculum, Keratome 2.8mm',
    complications: 'None',
    outcome: 'Successful',
    detailedSurgeryNotes: 'Phacoemulsification done under topical anesthesia. Foldable IOL placed in capsular bag.'
  });
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async () => {
    const rec = {
      id: `SURG-${Date.now()}`,
      ...formData
    };
    await saveSurgicalRecord(rec);
    setSavedMsg('Surgical record successfully saved to database!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="max-w-6xl space-y-6">
      {savedMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200">
          {savedMsg}
        </div>
      )}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-50 pb-4">Surgical Documentation</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Eye Operated</label>
            <input type="text" value={formData.eyeOperated} onChange={e => setFormData({...formData, eyeOperated: e.target.value})} className="w-full bg-slate-50 rounded-xl py-3 px-4 text-sm outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Lens Serial No</label>
            <input type="text" value={formData.lensSerialNo} onChange={e => setFormData({...formData, lensSerialNo: e.target.value})} className="w-full bg-slate-50 rounded-xl py-3 px-4 text-sm outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">IOL Power</label>
            <input type="text" value={formData.iolPower} onChange={e => setFormData({...formData, iolPower: e.target.value})} className="w-full bg-slate-50 rounded-xl py-3 px-4 text-sm outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Instruments Used</label>
            <input type="text" value={formData.instrumentsUsed} onChange={e => setFormData({...formData, instrumentsUsed: e.target.value})} className="w-full bg-slate-50 rounded-xl py-3 px-4 text-sm outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Complications</label>
            <input type="text" value={formData.complications} onChange={e => setFormData({...formData, complications: e.target.value})} className="w-full bg-slate-50 rounded-xl py-3 px-4 text-sm outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Outcome</label>
            <input type="text" value={formData.outcome} onChange={e => setFormData({...formData, outcome: e.target.value})} className="w-full bg-slate-50 rounded-xl py-3 px-4 text-sm outline-none" />
          </div>
        </div>
      </div>
      
      <div className="bg-white rounded-3xl border border-slate-200 p-8 space-y-4">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Detailed Surgery Notes</label>
        <textarea 
          value={formData.detailedSurgeryNotes} 
          onChange={e => setFormData({...formData, detailedSurgeryNotes: e.target.value})}
          className="w-full min-h-[150px] bg-slate-50 rounded-2xl p-6 text-sm border-2 border-transparent focus:border-brand-primary/20 outline-none"
          placeholder="Describe procedure steps..."
        />
        <div className="flex justify-end">
          <button 
            onClick={handleSave}
            className="px-8 py-3 bg-brand-primary text-white rounded-xl font-bold shadow-lg shadow-brand-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            Save Surgical Documentation
          </button>
        </div>
      </div>
    </div>
  );
}
