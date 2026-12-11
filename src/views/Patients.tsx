import React, { useState, useRef, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ICONS } from '../constants';
import { PrescriptionTemplate } from '../components/PrescriptionTemplate';
import { getPatients, savePatient, deletePatient, downloadCSV, undoLastPatientImport, resetPatients, getDoctors, getBills, getPharmacySales, getAppointments, getIPDAdmissions, getHospitalSettings } from '../lib/store';
import { parseImportFile, downloadExcel, downloadExcelTemplate, normalizePatientRecord } from '../lib/importUtils';
import { Trash2, Edit, Download, Upload, FileSpreadsheet, FileText, CheckCircle, AlertCircle, RotateCcw, Printer, Receipt } from 'lucide-react';

export default function Patients() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPrescription, setShowPrescription] = useState<any>(null);
  
  const tabs = [
    { name: 'Patient List', path: 'patient-list', icon: 'Patients' },
    { name: 'Register New Patient', path: 'register-new-patient', icon: 'Plus' },
    { name: 'Patient History', path: 'patient-history', icon: 'Reports' },
  ];

  const currentTab = tabs.find(t => location.pathname.includes(t.path))?.path || 'patient-list';

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">Patient Management</h1>
          <p className="text-sm text-slate-500">Manage and register your hospital patients</p>
        </div>
        <div className="flex gap-3 bg-white p-1 rounded-2xl border border-slate-200">
          {tabs.map((tab) => {
            const Icon = ICONS[tab.icon as keyof typeof ICONS] || ICONS.Dashboard;
            return (
              <button 
                key={tab.path}
                onClick={() => navigate(`/patients/${tab.path}`)}
                className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold transition-all ${currentTab === tab.path ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                <Icon size={14} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      <Routes>
        <Route index element={<PatientList onPrint={setShowPrescription} />} />
        <Route path="patient-list" element={<PatientList onPrint={setShowPrescription} />} />
        <Route path="register-new-patient" element={<RegisterPatient />} />
        <Route path="patient-history" element={<PatientHistory />} />
      </Routes>

      <AnimatePresence>
        {showPrescription && (
          <PrescriptionTemplate 
            patient={showPrescription} 
            onClose={() => setShowPrescription(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function PatientHistory() {
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [editingVitals, setEditingVitals] = useState(false);
  const [vitalsDraft, setVitalsDraft] = useState({ bp: '', pulse: '', weight: '', temp: '', spo2: '' });
  const [printPaymentReceipt, setPrintPaymentReceipt] = useState<any>(null);
  const [paymentVersion, setPaymentVersion] = useState(0);

  useEffect(() => {
    const handleStorage = () => {
      const latest = getPatients();
      setPatients(latest);
      setSelectedPatient((prev: any) => prev ? latest.find((p: any) => p.id === prev.id) || prev : null);
      setPaymentVersion(v => v + 1);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    const statePatientId = (location.state as any)?.patientId;
    const queryPatientId = new URLSearchParams(location.search).get('patientId');
    const targetId = statePatientId ?? queryPatientId;
    if (targetId !== undefined && targetId !== null && targetId !== '') {
      const matched = patients.find((p: any) => String(p.id) === String(targetId));
      if (matched) {
        setSelectedPatient(matched);
      }
    }
  }, [location.state, location.search, patients]);

  const startEditVitals = () => {
    setVitalsDraft({
      bp: selectedPatient?.vitals?.bp || '',
      pulse: selectedPatient?.vitals?.pulse || '',
      weight: selectedPatient?.vitals?.weight || '',
      temp: selectedPatient?.vitals?.temp || '',
      spo2: selectedPatient?.vitals?.spo2 || '',
    });
    setEditingVitals(true);
  };

  const handleSaveHistoryVitals = async () => {
    if (!selectedPatient) return;
    const hasAny = Object.values(vitalsDraft).some(v => String(v || '').trim() !== '');
    const updated = { ...selectedPatient, vitals: hasAny ? vitalsDraft : null };
    await savePatient(updated);
    setSelectedPatient(updated);
    setPatients(getPatients());
    setEditingVitals(false);
  };

  const handleDeleteHistoryVitals = async () => {
    if (!selectedPatient) return;
    if (!confirm('Delete all recorded vitals for this patient?')) return;
    const updated = { ...selectedPatient, vitals: null };
    await savePatient(updated);
    setSelectedPatient(updated);
    setPatients(getPatients());
    setEditingVitals(false);
  };
  
  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toString().includes(searchTerm)
  );

  const patientPayments = React.useMemo(() => {
    if (!selectedPatient) return [];
    const patIdStr = String(selectedPatient.id);
    const patNameNorm = (selectedPatient.name || '').trim().toLowerCase();
    const patTagRegex = new RegExp(`#?PAT-0*${patIdStr}(?:\\b|\\)|\\]|$)`, 'i');

    const extractBaseName = (raw: string) =>
      String(raw || '')
        .split('(#PAT-')[0]
        .split('[')[0]
        .trim()
        .toLowerCase();

    const matchesPatient = (rec: any, rawName: string) => {
      if (rec?.patientId !== undefined && rec?.patientId !== null && String(rec.patientId) === patIdStr) {
        return true;
      }
      if (rawName && patTagRegex.test(String(rawName))) {
        return true;
      }
      const base = extractBaseName(rawName);
      return Boolean(patNameNorm && base && base === patNameNorm);
    };

    const records: any[] = [];
    const billIds = new Set<string>();

    for (const b of getBills()) {
      const rawName = b.patient || b.patientName || '';
      if (!matchesPatient(b, rawName)) continue;
      const id = String(b.id || `B-${records.length + 1}`);
      billIds.add(id);
      records.push({
        id,
        date: b.date || 'Today',
        department: b.type || 'Hospital',
        description: b.type ? `${b.type} Bill (${b.items || 1} item${Number(b.items || 1) === 1 ? '' : 's'})` : 'Hospital Bill',
        doctor: b.doctor || selectedPatient.doctor || 'Duty Doctor',
        payment: b.payment || b.paymentMode || 'Cash',
        amount: Number(b.amount || 0),
        status: b.status || 'Completed',
        cartItems: b.cartItems || [],
      });
    }

    for (const s of getPharmacySales()) {
      const id = String(s.billNo || s.id || '');
      if (id && billIds.has(id)) continue;
      const rawName = s.patient || s.patientName || '';
      if (!matchesPatient(s, rawName)) continue;
      records.push({
        id: id || `PH-${records.length + 1}`,
        date: s.date || 'Today',
        department: 'Pharmacy',
        description: `Pharmacy Sale (${s.itemsCount || s.items || (Array.isArray(s.cartItems) ? s.cartItems.length : 1)} items)`,
        doctor: s.doctor || 'Duty Pharmacist',
        payment: s.payment || s.paymentMode || 'Cash',
        amount: Number(s.total ?? s.totalAmount ?? 0),
        status: s.status || 'Paid',
        cartItems: s.cartItems || [],
      });
    }

    for (const a of getAppointments()) {
      const rawName = a.patient || a.patientName || '';
      if (!matchesPatient(a, rawName)) continue;
      const fee = Number(a.fee || 0);
      if (fee <= 0) continue;
      const aptRef = `APT-${a.id}`;
      if (billIds.has(aptRef)) continue;
      records.push({
        id: aptRef,
        date: a.date || 'Today',
        department: a.department || 'OPD',
        description: `${a.type || 'OPD Consultation'}${a.doctor ? ` — ${a.doctor}` : ''}`,
        doctor: a.doctor || 'Duty Doctor',
        payment: a.paymentMode || (a.paymentStatus === 'Paid' ? 'Cash' : 'Pending'),
        amount: fee,
        status: a.paymentStatus === 'Paid' ? 'Paid' : 'Pending',
        cartItems: [{ name: a.type || 'Consultation Fee', qty: 1, rate: fee, total: fee }],
      });
    }

    for (const adm of getIPDAdmissions()) {
      const rawName = adm.patientName || '';
      if (!matchesPatient(adm, rawName)) continue;
      const adv = Number(adm.advancePaid || 0);
      if (adv <= 0) continue;
      const advRef = `IPD-ADV-${adm.id}`;
      if (billIds.has(advRef)) continue;
      records.push({
        id: advRef,
        date: adm.admissionDate || 'Today',
        department: 'IPD',
        description: `IPD Admission Advance (${adm.wardName || 'General'} / ${adm.bedNo || 'Bed'})`,
        doctor: adm.doctor || 'Duty Doctor',
        payment: 'Cash',
        amount: adv,
        status: 'Paid',
        cartItems: [{ name: 'IPD Admission Advance', qty: 1, rate: adv, total: adv }],
      });
    }

    return records;
  }, [selectedPatient, paymentVersion]);

  const paymentSummary = React.useMemo(() => {
    const totalPaid = patientPayments
      .filter(r => r.status === 'Paid' || r.status === 'Completed')
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const totalPending = patientPayments
      .filter(r => r.status !== 'Paid' && r.status !== 'Completed')
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    return {
      totalPaid,
      totalPending,
      totalBilled: totalPaid + totalPending,
    };
  }, [patientPayments]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-12 gap-8">
        {/* Left: Patient Selector */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Select Patient</h3>
            <span className="text-[10px] font-bold text-slate-400">{filteredPatients.length} Results</span>
          </div>
          <div className="relative mb-4">
            <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-3 pl-10 pr-4 text-sm focus:bg-white focus:ring-4 focus:ring-brand-primary/5 transition-all outline-none" 
              placeholder="Search by name or ID..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {filteredPatients.map(p => (
              <button 
                key={p.id}
                onClick={() => setSelectedPatient(p)}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${
                  selectedPatient?.id === p.id 
                    ? 'bg-brand-primary border-brand-primary shadow-lg shadow-brand-primary/20 text-white' 
                    : 'bg-white border-slate-100 hover:border-brand-primary/30 text-slate-600'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                  selectedPatient?.id === p.id ? 'bg-white/20' : 'bg-slate-100 text-slate-400'
                }`}>
                  {p.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold truncate">{p.name}</p>
                  <p className={`text-[10px] font-mono ${selectedPatient?.id === p.id ? 'text-white/60' : 'text-slate-400'}`}>ID: PAT-00{p.id}</p>
                </div>
              </button>
            ))}
            {filteredPatients.length === 0 && (
              <div className="text-center py-10 text-slate-400 italic text-sm">No patients found</div>
            )}
          </div>
        </div>

        {/* Right: History View */}
        <div className="col-span-12 lg:col-span-8">
          {selectedPatient ? (
            <motion.div 
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm">
                <div className="flex justify-between items-start mb-8">
                  <div className="flex gap-6 items-center">
                    <img src={selectedPatient.avatar || `https://i.pravatar.cc/150?u=${selectedPatient.name}`} className="w-20 h-20 rounded-3xl shadow-xl shadow-brand-primary/10 object-cover" alt="" />
                    <div>
                      <h2 className="text-2xl font-black text-slate-800">{selectedPatient.name}</h2>
                      <p className="text-sm text-slate-400 font-medium">{selectedPatient.age} years • {selectedPatient.gender}</p>
                      <div className="flex gap-2 mt-2">
                        <span className="px-2 py-0.5 bg-brand-primary text-white rounded text-[9px] font-black uppercase tracking-widest">{selectedPatient.treatment}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Status</p>
                    <span className="px-3 py-1 bg-green-50 text-green-600 rounded-lg text-xs font-bold border border-green-100">Discharged</span>
                  </div>
                </div>

                <div className="mb-10">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Vital Signs</h4>
                    <div className="flex items-center gap-2">
                      {editingVitals ? (
                        <>
                          <button
                            onClick={() => setEditingVitals(false)}
                            className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSaveHistoryVitals}
                            className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold"
                          >
                            Save Vitals
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={startEditVitals}
                            className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-bold hover:bg-amber-100"
                          >
                            Edit Vitals
                          </button>
                          {selectedPatient.vitals && Object.values(selectedPatient.vitals).some((v: any) => v) && (
                            <button
                              onClick={handleDeleteHistoryVitals}
                              className="px-3 py-1 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-bold hover:bg-rose-100"
                            >
                              Delete Vitals
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-3 text-center">
                    {[
                      { key: 'bp', label: 'BP (mmHg)' },
                      { key: 'pulse', label: 'Pulse (/min)' },
                      { key: 'weight', label: 'Weight' },
                      { key: 'temp', label: 'Temp (°F)' },
                      { key: 'spo2', label: 'SpO2' },
                    ].map(({ key, label }) => (
                      <div key={key} className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter mb-1">{label}</p>
                        {editingVitals ? (
                          <input
                            type="text"
                            value={(vitalsDraft as any)[key]}
                            onChange={(e) => setVitalsDraft({ ...vitalsDraft, [key]: e.target.value })}
                            placeholder="—"
                            className="w-full text-center bg-white border border-slate-200 rounded-lg py-1 px-1 text-xs font-black text-slate-800 outline-none focus:border-brand-primary"
                          />
                        ) : (
                          <p className="text-sm font-black text-slate-800 tabular-nums">
                            {selectedPatient.vitals?.[key] || '—'}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mb-10">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Payment & Billing History</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">OPD, IPD, Pharmacy & Optical transactions</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-100 rounded-xl text-right">
                        <span className="text-[9px] font-bold text-emerald-600 uppercase block">Total Paid</span>
                        <span className="text-xs font-black text-emerald-700 tabular-nums">₹{paymentSummary.totalPaid.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="px-3 py-1.5 bg-amber-50 border border-amber-100 rounded-xl text-right">
                        <span className="text-[9px] font-bold text-amber-600 uppercase block">Pending Due</span>
                        <span className="text-xs font-black text-amber-700 tabular-nums">₹{paymentSummary.totalPending.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  {patientPayments.length > 0 ? (
                    <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-slate-50/70 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">
                            <th className="px-4 py-3">Ref / Bill No</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Details</th>
                            <th className="px-4 py-3">Mode</th>
                            <th className="px-4 py-3 text-right">Amount</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Receipt</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {patientPayments.map((rec) => {
                            const isSettled = rec.status === 'Paid' || rec.status === 'Completed';
                            return (
                              <tr key={`${rec.department}-${rec.id}`} className="hover:bg-slate-50/60 transition-colors">
                                <td className="px-4 py-3 font-mono font-bold text-slate-700">{rec.id}</td>
                                <td className="px-4 py-3 text-slate-500">{rec.date}</td>
                                <td className="px-4 py-3">
                                  <span className="font-bold text-slate-700 block">{rec.description}</span>
                                  <span className="text-[10px] text-slate-400">{rec.department} • {rec.doctor}</span>
                                </td>
                                <td className="px-4 py-3 text-slate-600 font-medium">{rec.payment}</td>
                                <td className="px-4 py-3 text-right font-black text-slate-800 tabular-nums">₹{Number(rec.amount || 0).toLocaleString('en-IN')}</td>
                                <td className="px-4 py-3">
                                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${isSettled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                                    {rec.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setPrintPaymentReceipt(rec)}
                                    className="px-2.5 py-1.5 bg-brand-primary/10 text-brand-primary hover:bg-brand-primary hover:text-white rounded-lg text-[10px] font-bold transition-colors inline-flex items-center gap-1"
                                  >
                                    <Printer size={12} />
                                    Print
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 text-center">
                      <Receipt size={24} className="text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-500">No recorded payment transactions found for this patient.</p>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b pb-4">Clinical Timeline</h3>
                  {[
                    { date: selectedPatient.date || '02/05/2026', title: 'Post-Op Review', desc: 'No inflammation, vision clear. IOP normal.', type: 'review' },
                    { date: selectedPatient.date || '02/05/2026', title: `${selectedPatient.treatment} Procedure`, desc: 'Successfully performed by attending consultant.', type: 'surgery' },
                    { date: '01/05/2026', title: 'Pre-Op Diagnostics', desc: 'Blood work, glucose and patient vitals evaluated.', type: 'test' },
                    { date: '01/05/2026', title: 'Initial OPD Visit', desc: 'Patient checked in complaining of symptoms.', type: 'consult' }
                  ].map((event, i) => (
                    <div key={i} className="flex gap-6 group">
                      <div className="flex flex-col items-center">
                        <div className={`w-3 h-3 rounded-full mt-1.5 outline outline-4 outline-white ${
                          event.type === 'surgery' ? 'bg-red-500 shadow-lg shadow-red-500/20' :
                          event.type === 'review' ? 'bg-green-500' : 'bg-brand-primary'
                        }`}></div>
                        <div className="flex-1 w-0.5 bg-slate-100 my-2 group-last:hidden"></div>
                      </div>
                      <div className="pb-8">
                        <p className="text-[10px] font-mono text-slate-400 mb-1">{event.date}</p>
                        <h4 className="text-sm font-bold text-slate-800 mb-1">{event.title}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">{event.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-20 text-center bg-slate-50/50 rounded-3xl border-2 border-dashed border-slate-200">
              <ICONS.Patients size={64} className="text-slate-200 mb-6" />
              <h3 className="text-xl font-bold text-slate-800">No Patient Selected</h3>
              <p className="text-sm text-slate-500 max-w-sm mt-4">Select a patient from the list on the left to view their complete clinical history, vitals, and surgical records.</p>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {printPaymentReceipt && selectedPatient && (
          <PatientPaymentReceiptModal
            patient={selectedPatient}
            receipt={printPaymentReceipt}
            onClose={() => setPrintPaymentReceipt(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function PatientPaymentReceiptModal({ patient, receipt, onClose }: { patient: any; receipt: any; onClose: () => void }) {
  const settings = getHospitalSettings();
  const items = Array.isArray(receipt.cartItems) && receipt.cartItems.length > 0
    ? receipt.cartItems
    : [{ name: receipt.description || `${receipt.department} Charges`, qty: 1, rate: receipt.amount, total: receipt.amount }];

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[120] flex items-center justify-center p-4 print:p-0 print:bg-white print-modal-root">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden print-content print:shadow-none print:rounded-none print:border-0">
        <div className="p-6 text-center border-b-2 border-brand-primary bg-slate-50/40">
          {settings.logoUrl && (
            <img src={settings.logoUrl} alt="Hospital Logo" className="h-14 mx-auto object-contain mb-2" />
          )}
          <h3 className="text-lg font-black text-brand-primary uppercase tracking-tight">
            {settings.hospitalName || 'Anand Hospital and Eye Care Center'}
          </h3>
          <p className="text-[11px] font-semibold text-slate-600">
            {settings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}
          </p>
          <p className="text-[10px] text-slate-500">
            Phone: {settings.phoneNumbers || '+91 7015022218'}
          </p>
          <p className="mt-2 inline-block px-3 py-0.5 bg-brand-primary/10 text-brand-primary rounded text-[10px] font-black uppercase tracking-widest">
            Payment Receipt
          </p>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase">Receipt / Bill No</p>
              <p className="font-mono font-black text-slate-800">{receipt.id}</p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-bold text-slate-400 uppercase">Date</p>
              <p className="font-bold text-slate-800">{receipt.date}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase">Patient</p>
              <p className="font-bold text-slate-800">{patient.name} (#PAT-00{patient.id})</p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-bold text-slate-400 uppercase">Payment Mode</p>
              <p className="font-bold text-slate-800">{receipt.payment} ({receipt.status})</p>
            </div>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase">
                <th className="py-2">Description</th>
                <th className="py-2 text-center">Qty</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item: any, idx: number) => {
                const qty = item.billedQty || item.qty || 1;
                const amt = Number(item.total ?? (Number(item.rate || item.price || 0) * Number(qty)) ?? receipt.amount ?? 0);
                return (
                  <tr key={idx}>
                    <td className="py-2 font-semibold text-slate-700">{item.name || item.desc || receipt.description}</td>
                    <td className="py-2 text-center text-slate-600">{qty}</td>
                    <td className="py-2 text-right font-bold text-slate-800 tabular-nums">₹{amt.toLocaleString('en-IN')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="pt-3 border-t-2 border-slate-200 flex items-center justify-between">
            <span className="font-black text-slate-500 uppercase text-[11px]">Total Amount</span>
            <span className="text-lg font-black text-brand-primary tabular-nums">₹{Number(receipt.amount || 0).toLocaleString('en-IN')}</span>
          </div>

          <div className="flex gap-3 pt-2 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                window.focus();
                window.print();
              }}
              className="flex-1 py-2.5 bg-brand-primary text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20"
            >
              <Printer size={14} />
              Print Receipt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PatientList({ onPrint }: { onPrint: (patient: any) => void }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [editingPatient, setEditingPatient] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  useEffect(() => {
    const handleStorage = () => {
      setPatients(getPatients());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handlePatientFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportStatus(`Reading ${file.name}...`);
    try {
      const { data, fileType } = await parseImportFile(file);
      if (!data || data.length === 0) {
        alert('No valid records found in the uploaded file.');
        setImportStatus(null);
        return;
      }

      // Save backup before importing
      const current = getPatients();
      localStorage.setItem('hospital_patients_backup', JSON.stringify(current));

      let count = 0;
      data.forEach((row: any, idx: number) => {
        const newP = normalizePatientRecord(row, idx);
        savePatient(newP);
        count++;
      });

      setPatients(getPatients());
      setImportStatus(`🎉 Successfully imported ${count} patient records from ${fileType.toUpperCase()} file!`);
      setTimeout(() => setImportStatus(null), 4000);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      setImportStatus(`Error: ${err.message}`);
      setTimeout(() => setImportStatus(null), 4000);
    }
  };

  const handleUndoImport = () => {
    const restored = undoLastPatientImport();
    setPatients(restored);
    setImportStatus('↺ Patient records successfully restored to baseline!');
    setTimeout(() => setImportStatus(null), 4000);
  };
  
  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toString().includes(searchTerm) ||
    (p.mobile && p.mobile.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (p.treatment && p.treatment.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const suggestions = searchTerm.length >= 1 ? patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toString().includes(searchTerm) ||
    (p.mobile && p.mobile.toLowerCase().includes(searchTerm.toLowerCase()))
  ).slice(0, 5) : [];

  const handleDelete = (id: string | number) => {
    if (confirm('Are you sure you want to delete this patient record?')) {
      const updated = deletePatient(id);
      setPatients(updated);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Hidden File Input for Excel, PDF, CSV, JSON Patient Import */}
      <input 
        type="file" 
        ref={fileInputRef}
        accept=".xlsx, .xls, .pdf, .csv, .json"
        onChange={handlePatientFileImport}
        className="hidden"
      />

      <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-80">
          <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search by ID, Name, Mobile or Treatment" 
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            className="w-full bg-slate-50 border-none rounded-2xl py-3 pl-10 pr-4 text-xs focus:ring-2 focus:ring-brand-primary/10 outline-none transition-all"
          />

          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 overflow-hidden"
              >
                <div className="p-2 border-b border-slate-50 text-[9px] font-black uppercase text-slate-400 tracking-widest bg-slate-50/50">
                  Quick Suggestions
                </div>
                {suggestions.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSearchTerm(p.name);
                      setShowSuggestions(false);
                    }}
                    className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 transition-colors text-left group"
                  >
                    <img src={p.avatar || `https://i.pravatar.cc/150?u=${p.name}`} className="w-8 h-8 rounded-full border border-slate-100 group-hover:border-brand-primary object-cover" alt="" />
                    <div>
                      <p className="text-xs font-bold text-slate-700 group-hover:text-brand-primary">{p.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">#PAT-00{p.id} • Mobile: {p.mobile || 'N/A'}</p>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {importStatus && (
            <span className="text-xs font-bold text-brand-primary animate-pulse px-2 py-1 bg-brand-primary/5 rounded-lg">
              {importStatus}
            </span>
          )}

          <button 
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-sm hover:bg-brand-primary/90 transition-all flex items-center gap-1.5"
            title="Import Patients from Excel (.xlsx), PDF (.pdf), CSV, or JSON file"
          >
            <Upload size={14} />
            Import File (Excel / PDF / CSV)
          </button>

          <button 
            onClick={handleUndoImport}
            className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
            title="Undo recent patient import or reset to default patients"
          >
            <RotateCcw size={14} className="text-amber-600" />
            Undo Patient Import
          </button>

          <button 
            onClick={() => {
              const headers = ['Patient ID', 'Name', 'Guardian Name', 'Mobile', 'Treatment', 'Last Visit Date', 'Age', 'Gender'];
              const rows = filteredPatients.map(p => [`PAT-00${p.id}`, p.name, p.fatherName || 'N/A', p.mobile || 'N/A', p.treatment || 'General Checkup', p.date || 'N/A', p.age || '', p.gender || '']);
              downloadExcel(`hospital_patients_${new Date().toISOString().split('T')[0]}`, 'Patients', headers, rows);
            }}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
            title="Download Patient List as Excel (.xlsx)"
          >
            <FileSpreadsheet size={14} />
            Export Excel (.xlsx)
          </button>

          <button 
            onClick={() => {
              const headers = ['Patient ID', 'Name', 'Guardian Name', 'Mobile', 'Treatment', 'Last Visit Date', 'Age', 'Gender'];
              const rows = filteredPatients.map(p => [`PAT-00${p.id}`, p.name, p.fatherName || 'N/A', p.mobile || 'N/A', p.treatment || 'General Checkup', p.date || 'N/A', p.age || '', p.gender || '']);
              downloadCSV(`hospital_patients_${new Date().toISOString().split('T')[0]}`, headers, rows);
            }}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
            title="Download Patient List CSV"
          >
            <Download size={14} />
            Export CSV
          </button>

          <button 
            onClick={() => navigate('/reports')}
            className="px-3 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm hover:bg-slate-900 transition-all flex items-center gap-1.5"
            title="Open Data Hub for Full Reports & Financial Import/Export"
          >
            <ICONS.Reports size={14} />
            Data Hub
          </button>
        </div>

      </div>
      <table className="w-full">
        <thead>
          <tr className="bg-slate-50/50 text-left">
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Patient ID</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Patient Name</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mobile No.</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Treatment</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Last Visit</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filteredPatients.map((p, i) => (
            <tr key={p.id} className="hover:bg-slate-50/50 transition-colors cursor-pointer group">
              <td onClick={() => navigate('/patients/patient-history', { state: { patientId: p.id } })} className="px-6 py-4 text-sm font-mono text-slate-500">#PAT-00{p.id}</td>
              <td onClick={() => navigate('/patients/patient-history', { state: { patientId: p.id } })} className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <img src={p.avatar || `https://i.pravatar.cc/150?u=${p.name}`} className="w-8 h-8 rounded-full object-cover" alt="" />
                  <div>
                    <span className="text-sm font-semibold text-slate-700 block">{p.name}</span>
                    {p.fatherName && <span className="text-[10px] text-slate-400 block">{p.fatherName}</span>}
                  </div>
                </div>
              </td>
              <td onClick={() => navigate('/patients/patient-history', { state: { patientId: p.id } })} className="px-6 py-4 text-sm font-medium font-mono text-slate-700">
                {p.mobile || 'N/A'}
              </td>
              <td className="px-6 py-4">
                <span className="text-xs px-2 py-1 rounded-lg bg-brand-primary/5 text-brand-primary font-medium">{p.treatment || 'General Checkup'}</span>
              </td>
              <td className="px-6 py-4 text-sm text-slate-500">{p.date}</td>
              <td className="px-6 py-4 text-right flex items-center justify-end gap-1">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onPrint(p);
                  }}
                  className="p-2 text-slate-400 hover:text-brand-primary hover:bg-slate-50 rounded-lg transition-all"
                  title="Generate Blank Prescription"
                >
                  <ICONS.Plus size={16} />
                </button>
                <button 
                  onClick={(e) => {
                     e.stopPropagation();
                     navigate('/patients/patient-history', { state: { patientId: p.id } });
                  }}
                  className="p-2 text-slate-300 hover:text-brand-primary hover:bg-slate-50 rounded-lg transition-all"
                  title="View History Details"
                >
                  <ICONS.Dashboard size={14} />
                </button>
                <button 
                  onClick={(e) => {
                     e.stopPropagation();
                     setEditingPatient(p);
                  }}
                  className="p-2 text-slate-300 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                  title="Edit Patient"
                >
                  <Edit size={14} />
                </button>
                <button 
                  onClick={(e) => {
                     e.stopPropagation();
                     handleDelete(p.id);
                  }}
                  className="p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  title="Delete Patient"
                >
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
          {filteredPatients.length === 0 && (
            <tr>
              <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">No patients found matching your search</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Slide-over or Modal edit patient */}
      <AnimatePresence>
        {editingPatient && (
          <EditPatientModal 
            patient={editingPatient} 
            onClose={() => setEditingPatient(null)} 
            onSave={(updated) => {
              savePatient(updated);
              setPatients(getPatients());
              setEditingPatient(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function EditPatientModal({ patient, onClose, onSave }: { patient: any; onClose: () => void; onSave: (updated: any) => void }) {
  const [doctors] = useState<any[]>(() => getDoctors());
  const [name, setName] = useState(patient.name);
  const [gender, setGender] = useState(patient.gender || 'Male');
  const [age, setAge] = useState(patient.age || '');
  const [treatment, setTreatment] = useState(patient.treatment || 'OPD Consultation');
  const [mobile, setMobile] = useState(patient.mobile && patient.mobile !== 'N/A' ? patient.mobile : '');
  const [fatherName, setFatherName] = useState(patient.fatherName || '');
  const [doctor, setDoctor] = useState(patient.doctor || doctors[0]?.name || '');
  const [vitals, setVitals] = useState({
    bp: patient.vitals?.bp || '',
    pulse: patient.vitals?.pulse || '',
    weight: patient.vitals?.weight || '',
    temp: patient.vitals?.temp || '',
    spo2: patient.vitals?.spo2 || '',
  });

  return (
    <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl w-full max-w-lg p-8 shadow-2xl border border-slate-100 my-8"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-slate-800 text-lg">Modify Patient Profile ({`#PAT-00${patient.id}`})</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400">
            <ICONS.Plus className="rotate-45" size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Gender</label>
              <select value={gender} onChange={e => setGender(e.target.value)} className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary">
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Age</label>
              <input type="number" value={age} onChange={e => setAge(e.target.value)} className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Relative / Guardian Details</label>
            <input value={fatherName} onChange={e => setFatherName(e.target.value)} className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Contact No.</label>
              <input value={mobile} onChange={e => setMobile(e.target.value)} placeholder="+91 00000 00000" className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Treatment</label>
              <input value={treatment} onChange={e => setTreatment(e.target.value)} className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Consulting Doctor</label>
            <select value={doctor} onChange={e => setDoctor(e.target.value)} className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary">
              <option value="">-- Select Doctor --</option>
              {doctors.map((d: any) => (
                <option key={d.id} value={d.name}>{d.name} ({d.spec})</option>
              ))}
              {doctor && !doctors.some(d => d.name === doctor) && (
                <option value={doctor}>{doctor}</option>
              )}
            </select>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Vital Signs (Edit / Clear)</label>
              <button
                type="button"
                onClick={() => setVitals({ bp: '', pulse: '', weight: '', temp: '', spo2: '' })}
                className="text-[10px] font-bold text-rose-600 hover:underline flex items-center gap-1"
              >
                <Trash2 size={11} />
                Delete All Vitals
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[
                { key: 'bp', label: 'BP', placeholder: '120/80' },
                { key: 'pulse', label: 'Pulse', placeholder: '72' },
                { key: 'weight', label: 'Wt', placeholder: '65kg' },
                { key: 'temp', label: 'Temp', placeholder: '98.6F' },
                { key: 'spo2', label: 'SpO2', placeholder: '98%' },
              ].map((v) => (
                <div key={v.key}>
                  <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1">{v.label}</span>
                  <input
                    value={(vitals as any)[v.key]}
                    onChange={(e) => setVitals({ ...vitals, [v.key]: e.target.value })}
                    placeholder={v.placeholder}
                    className="w-full bg-slate-50 rounded-lg p-2 text-xs outline-none border focus:border-brand-primary"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button onClick={onClose} className="flex-1 py-3 bg-slate-50 hover:bg-slate-100 rounded-xl font-bold text-xs text-slate-600">Cancel</button>
          <button 
            onClick={() => {
              const hasAnyVital = Object.values(vitals).some(v => String(v || '').trim() !== '');
              onSave({
                ...patient,
                name,
                gender,
                age,
                treatment,
                mobile: mobile.trim() || 'N/A',
                fatherName,
                doctor,
                vitals: hasAnyVital ? vitals : null,
              });
            }}
            className="flex-1 py-3 bg-brand-primary text-white rounded-xl font-bold text-xs"
          >
            Update Profile
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function RegisterPatient() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<any[]>(() => getDoctors());
  const [successMsg, setSuccessMsg] = useState('');
  const [gender, setGender] = useState('Male');
  const [relation, setRelation] = useState('Son of');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  useEffect(() => {
    const handleStorage = () => setDoctors(getDoctors());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    relativeName: '',
    mobile: '',
    email: '',
    address: '',
    aadhar: '',
    bloodGroup: '',
    emergencyContact: '',
    emergencyPhone: '',
    history: '',
    treatment: 'OPD Consultation',
    doctor: doctors[0]?.name || '',
    vitals: {
      bp: '',
      pulse: '',
      weight: '',
      temp: '',
      spo2: ''
    }
  });

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Update relation options based on gender
  const getRelationOptions = () => {
    if (gender === 'Male') return ['Son of', 'Guardian'];
    if (gender === 'Female') return ['Wife of', 'Daughter of', 'Guardian'];
    return ['Guardian'];
  };

  const handleRegister = (isDraft = false) => {
    if (!formData.name) {
      alert('Please enter patient full name');
      return;
    }

    const currentPatients = getPatients();
    const nextId = currentPatients.length > 0 
      ? Math.max(...currentPatients.map((p: any) => Number(p.id) || 0)) + 1 
      : 1;

    const hasAnyVital = Object.values(formData.vitals).some(v => String(v || '').trim() !== '');

    const newPatient = {
      id: nextId,
      name: formData.name,
      fatherName: `${relation} ${formData.relativeName || 'N/A'}`,
      mobile: formData.mobile.trim() || 'N/A',
      treatment: formData.treatment || 'OPD Consultation',
      doctor: formData.doctor || doctors[0]?.name || '',
      date: new Date().toLocaleDateString('en-IN'),
      age: Number(formData.age) || 30,
      gender: gender,
      avatar: photoPreview || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(formData.name)}`,
      vitals: hasAnyVital ? formData.vitals : null,
      address: formData.address,
      aadhar: formData.aadhar,
      history: formData.history,
      status: isDraft ? 'Draft' : 'Registered'
    };

    savePatient(newPatient);
    setSuccessMsg(isDraft ? 'Draft Saved Successfully!' : 'Patient Registered Successfully!');
    
    setTimeout(() => {
      setSuccessMsg('');
      navigate('/patients/patient-list');
    }, 1500);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 max-w-5xl relative">
      <AnimatePresence>
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-6 left-12 right-12 z-50 bg-emerald-500 text-white p-4 rounded-xl font-bold text-center text-sm shadow-lg shadow-emerald-500/20"
          >
            {successMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
        {/* Left Column: Personal Information */}
        <div className="space-y-8">
          <div className="border-b border-slate-50 pb-4">
            <h3 className="text-lg font-bold text-slate-800">1. Basic Information</h3>
            <p className="text-xs text-slate-500">Essential contact and identity details</p>
          </div>
          
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Full Name</label>
              <input 
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                placeholder="Ex: Rajesh Kumar Koppikar"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Gender</label>
                <select 
                  value={gender}
                  onChange={(e) => {
                    const newGender = e.target.value;
                    setGender(newGender);
                    // Reset relation to first valid option
                    if (newGender === 'Male') setRelation('Son of');
                    else if (newGender === 'Female') setRelation('Wife of');
                    else setRelation('Guardian');
                  }}
                  className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary/20 transition-all outline-none"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Age / Date of Birth</label>
                <input 
                  value={formData.age}
                  onChange={e => setFormData({ ...formData, age: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="Ex: 28"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Relation</label>
                  <select 
                    value={relation}
                    onChange={(e) => setRelation(e.target.value)}
                    className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary/40 transition-all outline-none"
                  >
                    {getRelationOptions().map(opt => <option key={opt}>{opt}</option>)}
                  </select>
               </div>
               <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Relative / Guardian Name</label>
                <input 
                  value={formData.relativeName}
                  onChange={e => setFormData({ ...formData, relativeName: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="Enter name..."
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Contact Number</label>
                <input 
                  value={formData.mobile}
                  onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="+91 00000 00000"
                />
               </div>
               <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Email ID</label>
                <input 
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="patient@example.com"
                />
               </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Address</label>
              <input 
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                placeholder="Full residential address..."
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Aadhar Card / ID Proof</label>
                <input 
                  value={formData.aadhar}
                  onChange={e => setFormData({ ...formData, aadhar: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="UID Number..."
                />
               </div>
               <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Blood Group</label>
                <input 
                  value={formData.bloodGroup}
                  onChange={e => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="Ex: O+"
                />
               </div>
            </div>
          </div>
        </div>
        
        {/* Right Column: Emergency & Medical */}
        <div className="space-y-8">
          <div className="border-b border-slate-50 pb-4">
            <h3 className="text-lg font-bold text-slate-800">2. Medical & Emergency</h3>
            <p className="text-xs text-slate-500">Guardian and health history profile</p>
          </div>
          
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Treatment / Dept</label>
                <select 
                  value={formData.treatment}
                  onChange={e => setFormData({ ...formData, treatment: e.target.value })}
                  className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary/20 transition-all outline-none font-bold text-slate-700"
                >
                  <option>OPD Consultation</option>
                  <option>Cataract Surgery</option>
                  <option>Glaucoma Screening</option>
                  <option>Refraction Vision Test</option>
                  <option>Retinal Detachment</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Consulting Doctor</label>
                <select 
                  value={formData.doctor}
                  onChange={e => setFormData({ ...formData, doctor: e.target.value })}
                  className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary/20 transition-all outline-none font-bold text-slate-700"
                >
                  <option value="">-- Select Doctor --</option>
                  {doctors.map((d: any) => (
                    <option key={d.id} value={d.name}>{d.name} ({d.spec})</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-500 uppercase">Initial Vital Signs (Optional)</label>
                {Object.values(formData.vitals).some(v => v) && (
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, vitals: { bp: '', pulse: '', weight: '', temp: '', spo2: '' } })}
                    className="text-[10px] font-bold text-rose-500 hover:underline"
                  >
                    Clear Vitals
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { key: 'bp', label: 'BP', placeholder: '120/80' },
                  { key: 'pulse', label: 'Pulse', placeholder: '72' },
                  { key: 'weight', label: 'Weight', placeholder: '65kg' },
                  { key: 'temp', label: 'Temp', placeholder: '98.6F' },
                  { key: 'spo2', label: 'SpO2', placeholder: '98%' },
                ].map((v) => (
                  <div key={v.key}>
                    <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1">{v.label}</span>
                    <input
                      value={(formData.vitals as any)[v.key]}
                      onChange={e => setFormData({
                        ...formData,
                        vitals: { ...formData.vitals, [v.key]: e.target.value }
                      })}
                      placeholder={v.placeholder}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2 text-xs outline-none focus:bg-white focus:border-brand-primary"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Emergency Contact</label>
                <input 
                  value={formData.emergencyContact}
                  onChange={e => setFormData({ ...formData, emergencyContact: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="Name & Relationship..."
                />
               </div>
               <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Emergency Phone</label>
                <input 
                  value={formData.emergencyPhone}
                  onChange={e => setFormData({ ...formData, emergencyPhone: e.target.value })}
                  className="w-full bg-slate-50 border-transparent border-2 focus:border-brand-primary/20 focus:bg-white rounded-xl py-3 px-4 text-sm transition-all outline-none" 
                  placeholder="+91 00000 00000"
                />
               </div>
            </div>
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="p-5 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-center border-dashed group cursor-pointer hover:border-brand-primary transition-all overflow-hidden h-32 relative"
            >
               <input 
                 type="file" 
                 ref={fileInputRef} 
                 onChange={handlePhotoChange} 
                 className="hidden" 
                 accept="image/*" 
               />
               {photoPreview ? (
                 <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
               ) : (
                 <div className="text-center">
                    <ICONS.Plus className="mx-auto text-slate-300 group-hover:text-brand-primary transition-colors" size={24} />
                    <p className="text-[10px] font-bold text-slate-500 uppercase mt-2">Upload Photo / ID Scan</p>
                 </div>
               )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Past Medical History</label>
              <textarea 
                value={formData.history}
                onChange={e => setFormData({ ...formData, history: e.target.value })}
                className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm h-24 outline-none focus:ring-2 focus:ring-brand-primary/20" 
                placeholder="Mention any serious conditions or allergies..."
              ></textarea>
            </div>

            <div className="p-4 bg-brand-primary/5 rounded-2xl border border-brand-primary/10">
               <p className="text-[10px] font-bold text-brand-primary uppercase tracking-widest mb-1">Registration Note</p>
               <p className="text-xs text-slate-600 leading-relaxed">
                  Carefully verify identity proofs before completing registration. Unique Patient ID will be generated upon saving.
               </p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="mt-12 pt-8 border-t flex justify-end gap-3">
        <button onClick={() => handleRegister(true)} className="px-6 py-3 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all">Save Draft</button>
        <button onClick={() => handleRegister(false)} className="px-10 py-3 rounded-xl text-sm font-bold text-white bg-brand-primary shadow-xl shadow-brand-primary/20 hover:scale-[1.03] active:scale-[0.97] transition-all">Complete Registration</button>
      </div>
    </div>
  );
}


