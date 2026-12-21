import { useState, useEffect, type FormEvent } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ICONS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { ManualBillingModal } from '../components/ManualBillingModal';
import { getBills, getPharmacySales, getPatients, saveBill, deleteBill, getDoctors, getStaffUsers, getHospitalSettings, getBillingConfig, getAppointments, getIPDAdmissions } from '../lib/store';
import { Trash2 } from 'lucide-react';

export default function Billing() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showManualBill, setShowManualBill] = useState(false);

  const tabs = [
    { name: 'OPD Billing', path: 'opd-billing', icon: 'Billing' },
    { name: 'IPD Billing', path: 'ipd-billing', icon: 'Patients' },
    { name: 'Pharmacy/Optical', path: 'pharmacy/optical', icon: 'Dashboard' },
    { name: 'Accounts', path: 'accounts', icon: 'Reports' },
    { name: 'Payment History', path: 'payment-history', icon: 'Clock' },
    { name: 'Sales Register', path: 'register', icon: 'Billing' },
    { name: 'Fee Receipt', path: 'fee-receipt', icon: 'Reports' },
  ];

  const currentTab = location.pathname.includes('/billing/ledgers')
    ? 'accounts'
    : (tabs.find(t => location.pathname.includes(t.path))?.path || 'opd-billing');

  return (
    <div className="p-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">Centralized Billing System</h1>
          <p className="text-sm text-slate-500">Manage all hospital revenues, patient accounts, and payment history</p>
        </div>
        <div className="flex flex-wrap gap-2 bg-white p-1 rounded-2xl border border-slate-200 shadow-sm">
          {tabs.map((tab) => {
            const Icon = ICONS[tab.icon as keyof typeof ICONS] || ICONS.Dashboard;
            return (
              <button
                key={tab.path}
                onClick={() => navigate(`/billing/${tab.path}`)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  currentTab === tab.path ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Icon size={14} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      <div key={location.pathname} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[600px]">
        <Routes>
          <Route index element={<BillEntry />} />
          <Route path="opd-billing" element={<BillEntry />} />
          <Route path="ipd-billing" element={<BillEntry onShowManual={() => setShowManualBill(true)} />} />
          <Route path="pharmacy/optical" element={<PharmacyReport />} />
          <Route path="ledgers" element={<PatientLedger />} />
          <Route path="accounts" element={<PatientLedger />} />
          <Route path="payment-history" element={<PaymentHistoryView />} />
          <Route path="register" element={<SalesRegister />} />
          <Route path="fee-receipt" element={<FeeReceiptView />} />
        </Routes>
      </div>

      <AnimatePresence>
        {showManualBill && (
          <ManualBillingModal onClose={() => setShowManualBill(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function BillEntry({ onShowManual }: { onShowManual?: () => void }) {
  const navigate = useNavigate();
  const hospitalSettings = getHospitalSettings();
  const resolveDocFee = (docName: string, docsList: any[]) => {
    const matched = docsList.find((d: any) => d.name === docName);
    if (matched && matched.fee !== undefined && matched.fee !== null && !isNaN(Number(matched.fee))) {
      return Number(matched.fee);
    }
    return Number(getBillingConfig().standardAppointmentFee || 500);
  };

  const [items, setItems] = useState<any[]>([]);
  const [discountType, setDiscountType] = useState<'amt' | 'pct'>('amt');
  const [discountValue, setDiscountValue] = useState(0);
  const [refundValue, setRefundValue] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showPharmacyModal, setShowPharmacyModal] = useState(false);
  const [activeServiceTab, setActiveServiceTab] = useState<'hospital' | 'doctor' | 'surgical'>('hospital');
  const [generatedInvoice, setGeneratedInvoice] = useState<any | null>(null);

  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientRef, setSelectedPatientRef] = useState<any>(null);
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [billType, setBillType] = useState('OPD Patient');

  // Doctor / Staff Fee Form State
  const [doctorsList, setDoctorsList] = useState<any[]>(() => getDoctors());
  const [staffList] = useState<any[]>(() => getStaffUsers());
  const [docRole, setDocRole] = useState('Visiting Consultant');
  const [selectedDocName, setSelectedDocName] = useState(() => getDoctors()[0]?.name || 'Other / Visiting Doctor');
  const [customDocName, setCustomDocName] = useState('');
  const [procedureScope, setProcedureScope] = useState('OPD Consultation');
  const [docFeeRate, setDocFeeRate] = useState(() => {
    const initialDocs = getDoctors();
    const first = initialDocs[0]?.name || '';
    const matched = initialDocs.find((d: any) => d.name === first);
    return matched && matched.fee !== undefined ? Number(matched.fee) : Number(getBillingConfig().standardAppointmentFee || 500);
  });
  const [billingBasis, setBillingBasis] = useState<'Operation-Wise' | 'Patient-Wise'>('Patient-Wise');

  // Surgical Item Form State
  const [surgicalItemName, setSurgicalItemName] = useState('Foldable Hydrophobic IOL Lens');
  const [surgicalQty, setSurgicalQty] = useState(1);
  const [surgicalRate, setSurgicalRate] = useState(3500);

  // Clinical Procedure / Service Charge Form State
  const [customProcedureName, setCustomProcedureName] = useState('');
  const [customProcedureQty, setCustomProcedureQty] = useState(1);
  const [customProcedureRate, setCustomProcedureRate] = useState<string>('');
  const [savedProcedures, setSavedProcedures] = useState<{ id: string; desc: string; rate: number }[]>(() => {
    try {
      const stored = localStorage.getItem('custom_clinical_procedures');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleStorage = () => {
      setPatients(getPatients());
      const latestDocs = getDoctors();
      setDoctorsList(latestDocs);
      if (selectedDocName && selectedDocName !== 'Other / Visiting Doctor') {
        const matched = latestDocs.find((d: any) => d.name === selectedDocName);
        if (matched && matched.fee !== undefined) {
          setDocFeeRate(Number(matched.fee));
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [selectedDocName]);

  const clearAll = () => {
    setItems([]);
    setDiscountValue(0);
    setRefundValue(0);
  };

  const HOSPITAL_SERVICES = [
    { id: 'S1', desc: 'Cataract Surgery (Phaco)', rate: 25000 },
    { id: 'S2', desc: 'Glaucoma Screening', rate: 1200 },
    { id: 'S3', desc: 'Retinal Examination', rate: 1500 },
    { id: 'S4', desc: 'IOP Measurement', rate: 300 },
    { id: 'S5', desc: 'A-Scan Biometry', rate: 800 },
  ];

  const PRESET_SURGICAL_ITEMS = [
    { name: 'Foldable Hydrophobic IOL Lens', rate: 3500 },
    { name: 'PMMA Intraocular Lens', rate: 1200 },
    { name: 'Viscoelastic OVD (2ml)', rate: 650 },
    { name: '10-0 Nylon Ophthalmic Suture', rate: 450 },
    { name: 'Trypan Blue Staining Dye 1ml', rate: 300 },
    { name: 'Side Port 15° Blade', rate: 180 },
    { name: 'Keratome 2.8mm Blade', rate: 250 },
    { name: 'Phaco Tubing & Cassette Set', rate: 1500 },
    { name: 'Eye OT Disposable Drape Kit', rate: 400 },
    { name: 'Balanced Salt Solution BSS 500ml', rate: 220 },
  ];

  const PENDING_PHARMACY = [
    { id: 'PH1', batch: 'B-902', name: 'Moxikind-CV 625', qty: 1, rate: 120 },
    { id: 'PH2', batch: 'B-112', name: 'Refresh Tears Drops', qty: 2, rate: 240 },
    { id: 'PH3', batch: 'B-741', name: 'Prednisolone Eye Drops', qty: 1, rate: 150 },
  ];

  const allClinicalProcedures = [...HOSPITAL_SERVICES, ...savedProcedures];

  const handleSaveCustomProcedure = () => {
    const trimmed = customProcedureName.trim();
    const numericRate = Number(customProcedureRate);
    if (!trimmed || isNaN(numericRate) || numericRate < 0) return;
    if (allClinicalProcedures.some(p => p.desc.toLowerCase() === trimmed.toLowerCase())) return;
    const next = [...savedProcedures, { id: `CP-${Date.now()}`, desc: trimmed, rate: numericRate }];
    setSavedProcedures(next);
    try {
      localStorage.setItem('custom_clinical_procedures', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const addItem = (desc: string, rate: number, qty: number = 1, category: string = 'Clinical Procedure / Service') => {
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      desc,
      category,
      qty: Math.max(1, Number(qty) || 1),
      rate: Math.max(0, Number(rate) || 0),
      amount: (Math.max(0, Number(rate) || 0)) * (Math.max(1, Number(qty) || 1)),
    };
    setItems(prev => [...prev, newItem]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const discountAmount = discountType === 'pct' ? (subtotal * discountValue) / 100 : discountValue;
  const taxable = subtotal - discountAmount - refundValue;
  const rounding = Math.round(taxable) - taxable;
  const total = Math.max(0, Math.round(taxable));

  return (
    <div className="grid grid-cols-12 h-full min-h-[600px] relative">
      <div className="col-span-8 p-8 border-r border-slate-100">
        <div className="flex items-center justify-between mb-8">
           <h3 className="font-bold text-slate-800 uppercase text-xs tracking-widest">New Bill Generation</h3>
           <div className="flex flex-wrap gap-2">
              <button 
                onClick={clearAll}
                className="px-3 py-1.5 border border-red-200 text-red-500 rounded-lg text-[10px] font-bold hover:bg-red-50 active:scale-95 transition-all"
              >
                Clear All
              </button>
              <button 
                onClick={() => navigate('/billing/fee-receipt')}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[10px] font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all flex items-center gap-1.5"
              >
                <ICONS.Reports size={12} />
                Fee Receipt
              </button>
              {onShowManual && (
                <button 
                  onClick={onShowManual}
                  className="px-4 py-2 bg-orange-500 text-white rounded-xl text-[10px] font-bold shadow-lg shadow-orange-500/20 hover:scale-105 transition-all flex items-center gap-2"
                >
                  <ICONS.Reports size={12} />
                  Comprehensive Manual Bill
                </button>
              )}
              <select 
                value={billType} 
                onChange={e => setBillType(e.target.value)}
                className="bg-slate-50 border-none rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 outline-none border border-slate-200"
              >
                <option>OPD Patient</option>
                <option>IPD Patient</option>
              </select>
           </div>
        </div>

        <div className="space-y-4 mb-8 relative">
           <div className="relative">
              <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                value={patientSearch}
                onChange={(e) => {
                  setPatientSearch(e.target.value);
                  if (selectedPatientRef) setSelectedPatientRef(null);
                }}
                className="w-full bg-slate-50 rounded-xl py-3 pl-10 pr-4 text-sm border-2 border-transparent focus:border-brand-primary/10 outline-none transition-all" 
                placeholder="Search patient by Name, ID or IPD No..." 
              />
              {patientSearch && !selectedPatientRef && (
                <div className="absolute top-full left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-100 rounded-xl shadow-xl z-50 p-2">
                  {(() => {
                    const filtered = patients.filter(p => 
                      p.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
                      (p.mobile && p.mobile.includes(patientSearch)) ||
                      p.id.toString().includes(patientSearch)
                    );
                    if (filtered.length === 0) {
                      return (
                        <div className="p-3 text-xs text-slate-400 italic text-center">
                          No matching registered patient found. Please register patient first.
                        </div>
                      );
                    }
                    return filtered.map(p => (
                      <button 
                        key={p.id}
                        onClick={() => {
                          setSelectedPatientRef(p);
                          setPatientSearch(p.name);
                          if (p.doctor) {
                            setSelectedDocName(p.doctor);
                            setDocFeeRate(resolveDocFee(p.doctor, doctorsList));
                          }
                        }}
                        className="w-full text-left p-2 rounded-lg text-xs hover:bg-brand-primary/10 hover:text-brand-primary block transition-colors"
                      >
                        <div className="font-bold text-slate-800">{p.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          #PAT-00{p.id} {p.mobile ? `• ${p.mobile}` : ''} {p.doctor ? `• ${p.doctor}` : ''}
                        </div>
                      </button>
                    ));
                  })()}
                </div>
              )}
              {selectedPatientRef && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs font-bold text-emerald-800">
                  <span>
                    Selected Patient: {selectedPatientRef.name} (#PAT-00{selectedPatientRef.id})
                    {selectedPatientRef.mobile ? ` • ${selectedPatientRef.mobile}` : ''}
                    {selectedPatientRef.doctor ? ` • ${selectedPatientRef.doctor} (Fee: ₹${resolveDocFee(selectedPatientRef.doctor, doctorsList)})` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const docToUse = selectedPatientRef.doctor || selectedDocName || doctorsList[0]?.name || 'Consulting Doctor';
                        const autoFee = resolveDocFee(docToUse, doctorsList);
                        addItem(`Doctor Consultation Fee: ${docToUse}`, autoFee, 1, 'Doctor & Staff Fee');
                      }}
                      className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-bold hover:bg-indigo-700 transition-colors"
                    >
                      + Add Doctor Fee (₹{resolveDocFee(selectedPatientRef.doctor || selectedDocName, doctorsList)})
                    </button>
                    <button 
                      onClick={() => {
                        setSelectedPatientRef(null);
                        setPatientSearch('');
                      }}
                      className="text-slate-400 hover:text-red-500 font-normal ml-1"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
           </div>
        </div>

        <div className="space-y-2">
           <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <div className="col-span-5">Description</div>
              <div className="col-span-2 text-center">Qty</div>
              <div className="col-span-2 text-right">Rate</div>
              <div className="col-span-2 text-right">Amount</div>
              <div className="col-span-1 text-center">Remove</div>
           </div>
           
           <div className="space-y-1.5">
              {items.map(item => (
                <div key={item.id} className="grid grid-cols-12 px-4 py-3 bg-slate-50 rounded-xl items-center text-sm border border-slate-100">
                   <div className="col-span-5 pr-2">
                     <div className="font-bold text-slate-700 leading-snug">{item.desc}</div>
                     {item.category && (
                       <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{item.category}</span>
                     )}
                   </div>
                   <div className="col-span-2 text-center text-slate-500 font-mono">{item.qty}</div>
                   <div className="col-span-2 text-right text-slate-500 font-mono">₹{item.rate.toFixed(2)}</div>
                   <div className="col-span-2 text-right font-black text-slate-800">₹{item.amount.toFixed(2)}</div>
                   <div className="col-span-1 flex justify-center">
                     <button
                       type="button"
                       onClick={() => removeItem(item.id)}
                       title="Remove item from bill"
                       aria-label={`Remove ${item.desc}`}
                       className="p-1.5 bg-red-50 text-red-500 border border-red-200 rounded-lg hover:bg-red-500 hover:text-white transition-all"
                     >
                       <Trash2 size={14} />
                     </button>
                   </div>
                </div>
              ))}
              {items.length === 0 && (
                <div className="px-4 py-8 bg-slate-50/60 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-400 italic">
                  No bill items added yet. Use the quick clinical procedure form below or select a service category.
                </div>
              )}

              {/* Quick Add Clinical Procedure / Service Charge */}
              <div className="mt-4 p-4 bg-brand-primary/5 border border-brand-primary/20 rounded-2xl">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest">
                    Quick Add Clinical Procedure / Service Charge
                  </span>
                  {customProcedureName.trim() && Number(customProcedureRate) >= 0 && customProcedureRate !== '' && (
                    <button
                      type="button"
                      onClick={handleSaveCustomProcedure}
                      className="text-[10px] font-bold text-slate-500 hover:text-brand-primary underline"
                    >
                      Save to presets
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-12 sm:col-span-6">
                    <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Procedure / Service Name</label>
                    <input
                      type="text"
                      value={customProcedureName}
                      onChange={(e) => setCustomProcedureName(e.target.value)}
                      placeholder="e.g. Syringing, Epilation, Dressing, Foreign Body Removal..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Qty</label>
                    <input
                      type="number"
                      min={1}
                      value={customProcedureQty}
                      onChange={(e) => setCustomProcedureQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-center font-mono outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-2">
                    <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={customProcedureRate}
                      onChange={(e) => setCustomProcedureRate(e.target.value)}
                      placeholder="0"
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-right font-mono outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => {
                        const name = customProcedureName.trim();
                        const rate = Number(customProcedureRate);
                        if (!name || customProcedureRate === '' || isNaN(rate) || rate < 0) return;
                        addItem(name, rate, customProcedureQty, 'Clinical Procedure / Service');
                        setCustomProcedureName('');
                        setCustomProcedureQty(1);
                        setCustomProcedureRate('');
                      }}
                      className="w-full py-2 bg-brand-primary text-white rounded-xl text-xs font-bold hover:bg-brand-secondary transition-all shadow-sm"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                <button 
                  onClick={() => { setActiveServiceTab('hospital'); setShowServiceModal(true); }}
                  className="p-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl text-[11px] font-bold text-slate-600 hover:border-brand-primary hover:text-brand-primary hover:bg-brand-primary/5 transition-all flex flex-col items-center justify-center gap-1.5"
                >
                   <ICONS.Plus size={16} className="text-brand-primary" />
                   <span>+ Clinical Procedure / Service</span>
                </button>
                <button 
                  onClick={() => {
                    setActiveServiceTab('doctor');
                    if (selectedDocName && selectedDocName !== 'Other / Visiting Doctor') {
                      setDocFeeRate(resolveDocFee(selectedDocName, doctorsList));
                    }
                    setShowServiceModal(true);
                  }}
                  className="p-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl text-[11px] font-bold text-slate-600 hover:border-brand-primary hover:text-brand-primary hover:bg-brand-primary/5 transition-all flex flex-col items-center justify-center gap-1.5"
                >
                   <ICONS.Patients size={16} className="text-indigo-600" />
                   <span>+ Doctor & Staff Fee</span>
                </button>
                <button 
                  onClick={() => { setActiveServiceTab('surgical'); setShowServiceModal(true); }}
                  className="p-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl text-[11px] font-bold text-slate-600 hover:border-brand-primary hover:text-brand-primary hover:bg-brand-primary/5 transition-all flex flex-col items-center justify-center gap-1.5"
                >
                   <ICONS.Settings size={16} className="text-amber-600" />
                   <span>+ Surgical Material</span>
                </button>
                <button 
                  onClick={() => setShowPharmacyModal(true)}
                  className="p-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl text-[11px] font-bold text-slate-600 hover:border-brand-primary hover:text-brand-primary hover:bg-brand-primary/5 transition-all flex flex-col items-center justify-center gap-1.5"
                >
                   <ICONS.Billing size={16} className="text-emerald-600" />
                   <span>Pull Pharmacy</span>
                </button>
              </div>
           </div>
        </div>
      </div>

      {/* Side Summary */}
      <div className="col-span-4 bg-slate-50/50 p-8 flex flex-col">
         <h3 className="font-bold text-slate-800 uppercase text-xs tracking-widest mb-6">Summary & Payment</h3>
         
         <div className="space-y-4 flex-1">
            <div className="space-y-2">
               <div className="flex justify-between text-sm">
                  <span className="text-slate-500 font-medium">Subtotal</span>
                  <span className="font-bold text-slate-700">₹{subtotal.toFixed(2)}</span>
               </div>
               
               <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-500 font-medium">Discount</span>
                    <div className="flex bg-white rounded-lg border border-slate-200 p-0.5">
                       <button onClick={() => setDiscountType('amt')} className={`px-2 py-0.5 text-[9px] font-bold rounded ${discountType === 'amt' ? 'bg-brand-primary text-white' : 'text-slate-400'}`}>₹</button>
                       <button onClick={() => setDiscountType('pct')} className={`px-2 py-0.5 text-[9px] font-bold rounded ${discountType === 'pct' ? 'bg-brand-primary text-white' : 'text-slate-400'}`}>%</button>
                    </div>
                  </div>
                  <input 
                    type="number" 
                    value={discountValue || ''}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-20 bg-white border border-slate-200 rounded-lg px-2 py-1 text-right text-sm font-bold no-spinner" 
                  />
               </div>

               <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-100">
                  <span className="text-sm text-slate-500 font-medium">Refund / Advance</span>
                  <input 
                    type="number" 
                    value={refundValue || ''}
                    onChange={(e) => setRefundValue(Number(e.target.value))}
                    className="w-20 bg-white border border-slate-200 rounded-lg px-2 py-1 text-right text-sm font-bold no-spinner" 
                  />
               </div>

               <div className="flex justify-between text-sm items-center pt-2 border-t border-slate-200">
                  <span className="text-slate-400 text-xs italic">Rounding</span>
                  <span className="text-xs font-mono text-slate-400">{(rounding >= 0 ? '+' : '') + rounding.toFixed(2)}</span>
               </div>
            </div>

            <div className="p-6 bg-brand-primary rounded-2xl text-white shadow-xl shadow-brand-primary/20">
               <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-1">Total Amount Payable</p>
               <p className="text-4xl font-black tracking-tighter">₹ {total.toLocaleString('en-IN')}.00</p>
            </div>

            <div className="space-y-4 pt-6">
               <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Payment Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                     {['Cash', 'Bank', 'Card'].map(mode => (
                        <button 
                          key={mode} 
                          onClick={() => setPaymentMode(mode)}
                          className={`py-2.5 rounded-xl border text-[10px] font-bold transition-all ${
                            paymentMode === mode ? 'bg-white border-brand-primary text-brand-primary shadow-sm' : 'bg-transparent border-slate-200 text-slate-400'
                          }`}
                        >
                           {mode === 'Bank' ? 'UPI/Online' : mode}
                        </button>
                     ))}
                  </div>
               </div>

               {paymentMode !== 'Cash' && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                     <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Trans. ID / Ref No.</label>
                     <input className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-mono" placeholder="TXN1234567890" />
                  </motion.div>
               )}
            </div>
         </div>

          <button 
            onClick={() => {
              const pName = selectedPatientRef ? selectedPatientRef.name : patientSearch.trim();
              if (!pName) {
                alert('⚠️ Please search and select a registered patient OR enter a patient name to proceed with billing.');
                return;
              }
              if (items.length === 0) {
                alert('⚠️ Please add at least one hospital service, doctor fee, or surgical material item before generating final invoice.');
                return;
              }

              const invoiceId = `B-${Date.now().toString().slice(-4)}`;
              const invoiceData = {
                id: invoiceId,
                patient: pName,
                patientDetails: selectedPatientRef || { name: pName, age: '35', gender: 'Male', mobile: 'N/A' },
                type: billType === 'IPD Patient' ? 'IPD' : 'OPD',
                date: new Date().toLocaleDateString('en-IN'),
                time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                items: [...items],
                subtotal,
                discountAmount,
                refundValue,
                rounding,
                total,
                status: 'Completed',
                paymentMode
              };

              const mappedCartItems = items.map(it => ({
                name: it.desc,
                category: it.category || 'Clinical Procedure / Service',
                qty: it.qty,
                rate: it.rate,
                total: it.amount,
              }));

              // Save to persistent central bills registry with full amount bifurcation
              saveBill({
                id: invoiceId,
                patient: pName,
                phone: selectedPatientRef?.mobile || 'N/A',
                doctor: selectedPatientRef?.doctor || selectedDocName || '',
                type: billType === 'IPD Patient' ? 'IPD' : 'OPD',
                description: `${billType === 'IPD Patient' ? 'IPD' : 'OPD'} Bill (${items.length} item${items.length === 1 ? '' : 's'})`,
                date: new Date().toLocaleDateString('en-IN'),
                time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                items: items.length,
                cartItems: mappedCartItems,
                subtotal,
                discount: discountAmount,
                refund: refundValue,
                rounding,
                amount: total,
                paidAmount: total,
                dueAmount: 0,
                status: 'Completed',
                payment: paymentMode
              });

              setGeneratedInvoice(invoiceData);
            }}
            className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold font-display shadow-xl shadow-brand-primary/30 mt-8 hover:scale-[1.02] active:scale-100 transition-all active:bg-brand-secondary cursor-pointer"
          >
            Generate Final Invoice & Print
          </button>
      </div>

      {/* Generated Final Invoice & Print Receipt Modal */}
      <AnimatePresence>
        {generatedInvoice && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="print-modal-root fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
              className="print-content print-half-page bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 my-8 print:border print:border-slate-800 print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-lg"
            >
              {/* Receipt Header Banner */}
              <div className="p-6 print:px-4 print:py-2.5 bg-slate-900 text-white flex items-center justify-between print:bg-white print:text-black print:border-b-2 print:border-black">
                <div className="flex items-center gap-3 print:gap-2.5">
                  {hospitalSettings.logoUrl ? (
                    <img src={hospitalSettings.logoUrl} alt="Logo" className="w-12 h-12 print:w-10 print:h-10 object-contain bg-white rounded-xl p-1 border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-10 h-10 bg-brand-primary/20 rounded-2xl flex items-center justify-center text-brand-secondary font-black text-xl border border-brand-primary/30 print:hidden shrink-0">
                      AH
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-lg print:text-sm print:font-black tracking-tight font-display uppercase">{hospitalSettings.hospitalName || 'ANAND HOSPITAL & EYE CARE CENTER'}</h3>
                    <p className="text-[10px] print:text-[9px] text-slate-300 print:text-slate-600">{hospitalSettings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'} | Reg No: {hospitalSettings.registrationId || 'REG-70150-UP'} | Phone: {hospitalSettings.phoneNumbers || '+91 7015022218'}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="px-3 py-1 print:px-2 print:py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[10px] print:text-[9px] font-bold uppercase tracking-wider print:border-slate-800 print:text-black">
                    TAX INVOICE - PAID
                  </span>
                  <p className="text-xs print:text-[10px] font-mono text-slate-300 mt-1 print:mt-0.5 print:text-black font-bold">#{generatedInvoice.id}</p>
                </div>
              </div>

              {/* Invoice Patient & Metadata Grid */}
              <div className="p-6 print:px-4 print:py-2 bg-slate-50 border-b border-slate-100 print:border-slate-300 grid grid-cols-2 sm:grid-cols-4 gap-4 print:gap-2 text-xs print:text-[10px]">
                <div>
                  <span className="text-[10px] print:text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm print:text-[11px] mt-0.5 print:mt-0">{generatedInvoice.patient}</p>
                </div>
                <div>
                  <span className="text-[10px] print:text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Bill Type / Dept</span>
                  <p className="font-bold text-slate-800 mt-0.5 print:mt-0">{generatedInvoice.type} Service</p>
                </div>
                <div>
                  <span className="text-[10px] print:text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5 print:mt-0">{generatedInvoice.date} {generatedInvoice.time}</p>
                </div>
                <div>
                  <span className="text-[10px] print:text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Payment Mode</span>
                  <p className="font-bold text-emerald-600 mt-0.5 print:mt-0">{generatedInvoice.paymentMode}</p>
                </div>
              </div>

              {/* Itemized Services Table */}
              <div className="p-6 print:px-4 print:py-2.5">
                <table className="w-full text-xs print:text-[10px]">
                  <thead>
                    <tr className="border-b border-slate-200 print:border-slate-400 text-slate-400 print:text-slate-700 font-bold uppercase text-[10px] print:text-[9px] text-left">
                      <th className="pb-2 print:pb-1">#</th>
                      <th className="pb-2 print:pb-1">Service / Material Description</th>
                      <th className="pb-2 print:pb-1 text-center">Qty</th>
                      <th className="pb-2 print:pb-1 text-right">Rate (₹)</th>
                      <th className="pb-2 print:pb-1 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {generatedInvoice.items.map((it: any, idx: number) => (
                      <tr key={it.id || idx} className="py-2.5">
                        <td className="py-2.5 print:py-1 font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 print:py-1">
                          <div className="font-bold text-slate-800 leading-tight">{it.desc}</div>
                          {it.category && <div className="text-[10px] print:text-[8px] text-slate-400 font-medium leading-tight">{it.category}</div>}
                        </td>
                        <td className="py-2.5 print:py-1 text-center font-mono">{it.qty}</td>
                        <td className="py-2.5 print:py-1 text-right font-mono">₹{Number(it.rate).toLocaleString()}</td>
                        <td className="py-2.5 print:py-1 text-right font-mono font-bold text-slate-900">₹{Number(it.amount).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Calculation Totals */}
                <div className="mt-6 print:mt-2 pt-4 print:pt-2 border-t border-slate-200 print:border-slate-400 space-y-1.5 print:space-y-0.5 text-xs print:text-[10px] text-right">
                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>Subtotal:</span>
                    <span className="font-mono font-bold">₹{generatedInvoice.subtotal.toLocaleString()}</span>
                  </div>
                  {generatedInvoice.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount Concession:</span>
                      <span className="font-mono font-bold">- ₹{generatedInvoice.discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  {generatedInvoice.refundValue > 0 && (
                    <div className="flex justify-between text-sky-600 font-medium">
                      <span>Advance / Adjustment:</span>
                      <span className="font-mono font-bold">- ₹{generatedInvoice.refundValue.toLocaleString()}</span>
                    </div>
                  )}
                  {Math.abs(generatedInvoice.rounding) > 0.001 && (
                    <div className="flex justify-between text-slate-400 font-medium">
                      <span>Rounding:</span>
                      <span className="font-mono">{(generatedInvoice.rounding >= 0 ? '+' : '') + generatedInvoice.rounding.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-800 font-black text-sm print:text-xs pt-2 print:pt-1 border-t border-slate-200 print:border-slate-800">
                    <span>Total Amount Paid:</span>
                    <span className="font-mono text-emerald-600 print:text-black text-lg print:text-sm">₹{generatedInvoice.total.toLocaleString()}.00</span>
                  </div>
                </div>

                {/* Print Footer / Signatures */}
                <div className="mt-8 print:mt-4 pt-6 print:pt-2 border-t border-dashed border-slate-200 print:border-slate-400 flex items-end justify-between text-[11px] print:text-[9px] text-slate-400">
                  <div>
                    <p className="font-bold text-slate-600">Computer Generated Tax Invoice</p>
                    <p>Thank you for choosing Anand Hospital & Eye Care Center.</p>
                  </div>
                  <div className="text-center border-t border-slate-300 pt-2 print:pt-1 w-36">
                    <span className="font-bold text-slate-700 block">Authorized Signatory</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 print:hidden">
                <button 
                  onClick={() => {
                    window.focus();
                    window.print();
                  }}
                  className="px-5 py-2.5 bg-slate-800 text-white font-bold rounded-xl text-xs hover:bg-black transition-all flex items-center gap-2 shadow-md"
                >
                  <ICONS.Reports size={14} />
                  Print Official Receipt
                </button>
                <button 
                  onClick={() => {
                    setGeneratedInvoice(null);
                    clearAll();
                    setPatientSearch('');
                    setSelectedPatientRef(null);
                  }}
                  className="px-5 py-2.5 bg-brand-primary text-white font-bold rounded-xl text-xs hover:bg-brand-secondary transition-all shadow-md shadow-brand-primary/20"
                >
                  Done & Start New Bill
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Service & Items Selection Modal */}
      <AnimatePresence>
        {showServiceModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl border border-slate-100 my-8"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="font-bold text-slate-800 font-display text-base">Add Billable Item / Service</h3>
                  <p className="text-xs text-slate-500">Record hospital procedures, doctor/staff fees, or surgical materials</p>
                </div>
                <button onClick={() => setShowServiceModal(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>

              {/* Tabs Header */}
              <div className="flex border-b border-slate-100 bg-slate-100/50 p-1.5 gap-1.5 text-xs font-bold">
                <button 
                  onClick={() => setActiveServiceTab('hospital')}
                  className={`flex-1 py-2.5 rounded-xl transition-all ${
                    activeServiceTab === 'hospital' 
                      ? 'bg-white text-brand-primary shadow-sm font-black' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Hospital Services
                </button>
                <button 
                  onClick={() => setActiveServiceTab('doctor')}
                  className={`flex-1 py-2.5 rounded-xl transition-all ${
                    activeServiceTab === 'doctor' 
                      ? 'bg-white text-indigo-600 shadow-sm font-black' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Doctor / Staff Fee
                </button>
                <button 
                  onClick={() => setActiveServiceTab('surgical')}
                  className={`flex-1 py-2.5 rounded-xl transition-all ${
                    activeServiceTab === 'surgical' 
                      ? 'bg-white text-amber-600 shadow-sm font-black' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Surgical Items
                </button>
              </div>

              <div className="p-6 max-h-[500px] overflow-y-auto">
                {/* TAB 1: CLINICAL PROCEDURES & HOSPITAL SERVICES */}
                {activeServiceTab === 'hospital' && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                        Quick Presets (Click to fill or edit amount)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {allClinicalProcedures.map(service => (
                          <button
                            key={service.id}
                            type="button"
                            onClick={() => {
                              setCustomProcedureName(service.desc);
                              setCustomProcedureRate(String(service.rate));
                              setCustomProcedureQty(1);
                            }}
                            className={`text-left px-3.5 py-2.5 rounded-xl border transition-all flex justify-between items-center gap-2 ${
                              customProcedureName === service.desc
                                ? 'border-brand-primary bg-brand-primary/5 text-brand-primary'
                                : 'border-slate-100 hover:border-brand-primary/60 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span className="text-xs font-bold truncate">{service.desc}</span>
                            <span className="text-xs font-black font-mono shrink-0">₹{service.rate.toLocaleString()}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <p className="text-[10px] font-bold text-brand-primary uppercase tracking-widest">
                        Clinical Procedure / Service Charge Details
                      </p>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                          Procedure / Service Name
                        </label>
                        <input
                          type="text"
                          value={customProcedureName}
                          onChange={(e) => setCustomProcedureName(e.target.value)}
                          placeholder="e.g. Syringing, Epilation, Dressing, OCT Scan..."
                          className="w-full bg-slate-50 rounded-xl p-3 text-xs font-bold border border-slate-200 outline-none focus:border-brand-primary"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Qty</label>
                          <input
                            type="number"
                            min={1}
                            value={customProcedureQty}
                            onChange={(e) => setCustomProcedureQty(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full bg-slate-50 rounded-xl p-3 text-sm font-bold border border-slate-200 text-center font-mono outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Amount / Rate (₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={customProcedureRate}
                            onChange={(e) => setCustomProcedureRate(e.target.value)}
                            placeholder="0"
                            className="w-full bg-slate-50 rounded-xl p-3 text-sm font-bold border border-slate-200 text-right font-mono outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-brand-primary uppercase tracking-widest mb-1.5">Total (₹)</label>
                          <div className="w-full bg-brand-primary/5 rounded-xl p-3 text-sm font-black text-brand-primary text-right font-mono border border-brand-primary/20">
                            ₹{((Number(customProcedureRate) || 0) * customProcedureQty).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleSaveCustomProcedure}
                          disabled={!customProcedureName.trim() || customProcedureRate === ''}
                          className="px-4 py-3.5 border border-slate-200 text-slate-600 font-bold rounded-xl text-xs hover:bg-slate-50 disabled:opacity-40 transition-all"
                        >
                          Save Preset
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const name = customProcedureName.trim();
                            const rate = Number(customProcedureRate);
                            if (!name || customProcedureRate === '' || isNaN(rate) || rate < 0) return;
                            addItem(name, rate, customProcedureQty, 'Clinical Procedure / Service');
                            setCustomProcedureName('');
                            setCustomProcedureQty(1);
                            setCustomProcedureRate('');
                            setShowServiceModal(false);
                          }}
                          className="flex-1 py-3.5 bg-brand-primary text-white font-bold rounded-xl text-xs shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all"
                        >
                          + Add Clinical Procedure / Service (₹{((Number(customProcedureRate) || 0) * customProcedureQty).toLocaleString()})
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: DOCTORS, VISITING CONSULTANTS & SUPPORTIVE STAFF */}
                {activeServiceTab === 'doctor' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Role / Provider Type</label>
                      <select 
                        value={docRole}
                        onChange={(e) => setDocRole(e.target.value)}
                        className="w-full bg-slate-50 rounded-xl p-3 text-xs font-bold border border-slate-200 outline-none focus:border-indigo-500"
                      >
                        <option>Visiting Consultant</option>
                        <option>Primary Surgeon</option>
                        <option>Anesthetist</option>
                        <option>OT Assistant / RMO</option>
                        <option>Nursing & Supportive Staff</option>
                        <option>Optometrist / Technician</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Doctor / Staff Name</label>
                      <div className="space-y-2">
                        <select 
                          value={selectedDocName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedDocName(val);
                            if (val !== 'Other / Visiting Doctor') {
                              setCustomDocName('');
                              setDocFeeRate(resolveDocFee(val, doctorsList));
                            }
                          }}
                          className="w-full bg-slate-50 rounded-xl p-3 text-xs font-bold border border-slate-200 outline-none focus:border-indigo-500"
                        >
                          {doctorsList.map(d => (
                            <option key={d.id} value={d.name}>{d.name} ({d.spec}) — ₹{d.fee ?? 500}</option>
                          ))}
                          <option value="Other / Visiting Doctor">+ Enter Visiting Doctor / Custom Name</option>
                        </select>

                        {(selectedDocName === 'Other / Visiting Doctor' || customDocName) && (
                          <input 
                            type="text"
                            value={customDocName}
                            onChange={(e) => setCustomDocName(e.target.value)}
                            placeholder="Enter Visiting Doctor / Staff Name (e.g. Dr. K. N. Rao)"
                            className="w-full bg-slate-50 rounded-xl p-3 text-xs font-bold border border-indigo-200 outline-none"
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Operation / Procedure Name</label>
                        <input 
                          type="text"
                          value={procedureScope}
                          onChange={(e) => setProcedureScope(e.target.value)}
                          placeholder="e.g. Cataract Phaco / Vitrectomy / Anaesthesia"
                          className="w-full bg-slate-50 rounded-xl p-3 text-xs font-bold border border-slate-200 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Billing Basis</label>
                        <select 
                          value={billingBasis}
                          onChange={(e: any) => setBillingBasis(e.target.value)}
                          className="w-full bg-slate-50 rounded-xl p-3 text-xs font-bold border border-slate-200 outline-none"
                        >
                          <option value="Operation-Wise">Operation-Wise</option>
                          <option value="Patient-Wise">Patient-Wise</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fee Rate (₹)</label>
                        {selectedDocName !== 'Other / Visiting Doctor' && (
                          <span className="text-[10px] font-bold text-indigo-600">Auto-fetched from Doctor Master</span>
                        )}
                      </div>
                      <input 
                        type="number"
                        value={docFeeRate || ''}
                        onChange={(e) => setDocFeeRate(Number(e.target.value))}
                        className="w-full bg-slate-50 rounded-xl p-3 text-sm font-black border border-slate-200 outline-none font-mono"
                        placeholder="Fee amount in INR"
                      />
                    </div>

                    <button 
                      onClick={() => {
                        const providerName = selectedDocName === 'Other / Visiting Doctor' ? (customDocName || 'Visiting Doctor') : selectedDocName;
                        const desc = `Doctor Fee: ${providerName} (${docRole}) - ${procedureScope} [${billingBasis}]`;
                        addItem(desc, docFeeRate, 1, 'Doctor & Staff Fee');
                        setShowServiceModal(false);
                      }}
                      className="w-full py-3.5 bg-indigo-600 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all mt-2"
                    >
                      + Add Doctor / Staff Fee to Bill
                    </button>
                  </div>
                )}

                {/* TAB 3: SURGICAL ITEMS & MATERIALS */}
                {activeServiceTab === 'surgical' && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Preset Surgical Materials</p>
                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-100">
                        {PRESET_SURGICAL_ITEMS.map((item, idx) => (
                          <button 
                            key={idx}
                            onClick={() => {
                              setSurgicalItemName(item.name);
                              setSurgicalRate(item.rate);
                            }}
                            className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 hover:border-amber-500 hover:text-amber-700 transition-all"
                          >
                            {item.name} (₹{item.rate})
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Surgical Item / Consumable Name</label>
                      <input 
                        type="text"
                        value={surgicalItemName}
                        onChange={(e) => setSurgicalItemName(e.target.value)}
                        placeholder="e.g. Foldable Hydrophobic IOL Lens, 10-0 Nylon Suture..."
                        className="w-full bg-slate-50 rounded-xl p-3 text-xs font-bold border border-slate-200 outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Quantity</label>
                        <input 
                          type="number"
                          min={1}
                          value={surgicalQty}
                          onChange={(e) => setSurgicalQty(Math.max(1, Number(e.target.value)))}
                          className="w-full bg-slate-50 rounded-xl p-3 text-sm font-bold border border-slate-200 text-center font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Rate / Unit (₹)</label>
                        <input 
                          type="number"
                          value={surgicalRate || ''}
                          onChange={(e) => setSurgicalRate(Number(e.target.value))}
                          className="w-full bg-slate-50 rounded-xl p-3 text-sm font-bold border border-slate-200 text-right font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1.5">Total Value (₹)</label>
                        <div className="w-full bg-amber-50 rounded-xl p-3 text-sm font-black text-amber-800 text-right font-mono border border-amber-200">
                          ₹{(surgicalQty * surgicalRate).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={() => {
                        if (!surgicalItemName) return;
                        const desc = `Surgical Material: ${surgicalItemName} (Qty: ${surgicalQty} @ ₹${surgicalRate}/ea)`;
                        addItem(desc, surgicalRate, surgicalQty, 'Surgical Material');
                        setShowServiceModal(false);
                      }}
                      className="w-full py-3.5 bg-amber-600 text-white font-bold rounded-xl text-xs shadow-lg shadow-amber-600/20 hover:bg-amber-700 transition-all mt-2"
                    >
                      + Add Surgical Item to Bill (₹{(surgicalQty * surgicalRate).toLocaleString()})
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pharmacy Pull Modal */}
      <AnimatePresence>
        {showPharmacyModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-8"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-800">Pull Pending Pharmacy Items</h3>
                <button onClick={() => setShowPharmacyModal(false)} className="text-slate-400 hover:text-slate-600">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>
              <div className="p-4 max-h-[400px] overflow-y-auto space-y-2">
                {PENDING_PHARMACY.map(item => (
                  <button 
                    key={item.id}
                    onClick={() => { addItem(item.name, item.rate, item.qty, 'Pharmacy'); setShowPharmacyModal(false); }}
                    className="w-full text-left p-4 rounded-2xl border border-slate-100 hover:border-brand-primary hover:bg-brand-primary/5 transition-all"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="block text-sm font-bold text-slate-700">{item.name}</span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Qty: {item.qty} • Batch: {item.batch}</span>
                      </div>
                      <span className="text-sm font-black text-slate-800 font-mono">₹{item.rate * item.qty}</span>
                    </div>
                  </button>
                ))}
                {PENDING_PHARMACY.length === 0 && (
                  <div className="p-8 text-center text-slate-400 italic text-sm">No pending items found for this patient</div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function extractPatientBaseName(label: string): string {
  return (label || '').split('(#PAT-')[0].split('[')[0].trim().toLowerCase();
}

function extractPatientPatId(label: string): string | null {
  const match = (label || '').match(/#PAT-00(\d+)/i);
  return match ? match[1] : null;
}

function buildAllPaymentRecords() {
  const bills = getBills();
  const pharmSales = getPharmacySales();
  const appointments = getAppointments();
  const admissions = getIPDAdmissions();

  const billIds = new Set(bills.map((b: any) => String(b.id || '')));
  const records: any[] = [];

  bills.forEach((b: any) => {
    const billed = Number(b.amount || 0);
    const paid = Number(b.paidAmount ?? billed);
    const due = Math.max(0, Number(b.dueAmount ?? (billed - paid)));
    records.push({
      id: b.id,
      patient: b.patient || 'Patient',
      type: b.type || 'OPD',
      doctor: b.doctor || '',
      date: b.date || '',
      time: b.time || '',
      amount: billed,
      paidAmount: paid,
      dueAmount: due,
      payment: b.payment || 'Cash',
      status: due > 0 ? 'Due' : (b.status || 'Completed'),
      phone: b.phone || '',
      description: b.description || `${b.type || 'OPD'} Bill`,
      cartItems: b.cartItems,
      subtotal: b.subtotal,
      discount: b.discount,
      refund: b.refund,
      rounding: b.rounding,
      source: 'bill',
      raw: b,
    });
  });

  pharmSales.forEach((s: any) => {
    const billId = String(s.billNo || s.id || '');
    if (billIds.has(billId)) return;
    const totalAmt = Number(s.total ?? s.totalAmount ?? 0);
    records.push({
      id: billId,
      patient: s.patient || s.patientName || 'Patient',
      patientId: s.patientId,
      type: 'Pharmacy',
      doctor: s.doctor || '',
      date: s.date || '',
      time: s.time || '',
      amount: totalAmt,
      paidAmount: totalAmt,
      dueAmount: 0,
      payment: s.payment || s.paymentMode || 'Cash',
      status: s.status || 'Completed',
      phone: s.phone || '',
      description: `Pharmacy Medicines (${s.items ?? s.itemsCount ?? 1} item(s))`,
      cartItems: s.cartItems,
      source: 'pharmacy',
      raw: s,
    });
  });

  appointments.forEach((a: any) => {
    const aptId = String(a.appointmentId || a.id || '');
    if (billIds.has(aptId)) return;
    const fee = Number(a.fees ?? a.amount ?? 0);
    if (fee <= 0) return;
    records.push({
      id: aptId,
      patient: a.patient || a.patientName || 'Patient',
      patientId: a.patientId,
      type: 'Appointment',
      doctor: a.doctor || '',
      date: a.date || '',
      time: a.time || '',
      amount: fee,
      paidAmount: fee,
      dueAmount: 0,
      payment: a.paymentMode || 'Cash',
      status: a.status || 'Confirmed',
      phone: a.mobile || '',
      description: `OPD Appointment Consultation`,
      source: 'appointment',
      raw: a,
    });
  });

  admissions.forEach((adm: any) => {
    const adv = Number(adm.advancePaid || 0);
    if (adv <= 0) return;
    const advId = `ADV-${adm.id}`;
    if (billIds.has(advId)) return;
    records.push({
      id: advId,
      patient: `${adm.patientName}${adm.patientId ? ` (#PAT-00${adm.patientId})` : ''}`,
      patientId: adm.patientId,
      type: 'IPD Advance',
      doctor: adm.doctor || '',
      date: adm.admissionDate || '',
      time: adm.admissionTime || '',
      amount: adv,
      paidAmount: adv,
      dueAmount: 0,
      payment: 'Advance',
      status: 'Paid',
      phone: adm.mobile || '',
      description: `IPD Admission Advance (${adm.wardName || 'Ward'} • ${adm.bedNo || ''})`,
      source: 'ipd',
      raw: adm,
    });
  });

  return records;
}

function PatientLedger() {
  const navigate = useNavigate();
  const hospitalSettings = getHospitalSettings();
  const [records, setRecords] = useState<any[]>(() => buildAllPaymentRecords());
  const [search, setSearch] = useState('');
  const [receiptBill, setReceiptBill] = useState<any | null>(null);
  const [selectedHistoryPatient, setSelectedHistoryPatient] = useState<string | null>(null);

  useEffect(() => {
    const handleStorage = () => setRecords(buildAllPaymentRecords());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const filtered = records.filter((b: any) => 
    (b.patient || '').toLowerCase().includes(search.toLowerCase()) ||
    (b.id || '').toLowerCase().includes(search.toLowerCase()) ||
    (b.type || '').toLowerCase().includes(search.toLowerCase())
  );

  const totalReceivables = records.reduce((sum: number, b: any) => sum + Number(b.amount || 0), 0);
  const totalCollections = records.reduce((sum: number, b: any) => sum + Number(b.paidAmount ?? b.amount ?? 0), 0);
  const outstandingDues = records.reduce((sum: number, b: any) => sum + Number(b.dueAmount || 0), 0);

  const handleMarkPaid = async (rec: any) => {
    if (rec.source !== 'bill') return;
    await saveBill({
      ...rec.raw,
      paidAmount: rec.amount,
      dueAmount: 0,
      status: 'Completed',
    });
    setRecords(buildAllPaymentRecords());
  };

  return (
    <div className="p-8 space-y-8">
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl text-white">
             <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60 mb-2">Total Receivables</p>
             <p className="text-3xl font-black tracking-tighter">₹ {totalReceivables.toLocaleString('en-IN')}.00</p>
             <p className="mt-3 text-[10px] font-bold text-emerald-400">Across OPD, IPD, Pharmacy & Optical</p>
          </div>
          <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Total Collections</p>
             <p className="text-3xl font-black text-emerald-600 tracking-tighter">₹ {totalCollections.toLocaleString('en-IN')}.00</p>
             <p className="mt-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Received Payments ({records.length} Entries)</p>
          </div>
          <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Outstanding Dues</p>
             <p className="text-3xl font-black text-rose-500 tracking-tighter">₹ {outstandingDues.toLocaleString('en-IN')}.00</p>
             <button
               onClick={() => navigate('/billing/payment-history')}
               className="mt-3 text-[11px] font-bold text-brand-primary hover:underline"
             >
               Open Full Payment History →
             </button>
          </div>
       </div>

       <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-800 font-display">Financial Data: Patient Accounts</h3>
            <p className="text-xs text-slate-500">Click any patient row or "Payment History" to open their complete transaction timeline</p>
          </div>
          <div className="flex gap-2">
             <input 
               className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs outline-none focus:border-brand-primary w-64" 
               placeholder="Search accounts by patient or bill ID..." 
               value={search}
               onChange={(e) => setSearch(e.target.value)}
             />
          </div>
       </div>

       <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
          <table className="w-full text-left">
             <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                   <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient Details</th>
                   <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Type</th>
                   <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Billed</th>
                   <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Paid</th>
                   <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Outstanding</th>
                   <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                   <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Actions</th>
                </tr>
             </thead>
             <tbody className="divide-y divide-slate-50">
                {filtered.map((b: any, i: number) => {
                  const billed = Number(b.amount || 0);
                  const paid = Number(b.paidAmount ?? billed);
                  const due = Math.max(0, billed - paid);
                  const status = due === 0 ? 'Cleared' : 'Due';

                  return (
                    <tr
                      key={`${b.source}-${b.id}-${i}`}
                      onClick={() => setSelectedHistoryPatient(b.patient)}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    >
                       <td className="px-6 py-4">
                          <p className="text-sm font-bold text-slate-700 group-hover:text-brand-primary transition-colors">{b.patient}</p>
                          <p className="text-[10px] text-slate-400 font-mono">Ref: {b.id} • {b.date}</p>
                       </td>
                       <td className="px-4 py-4"><span className="text-xs font-bold text-slate-500">{b.type || 'OPD'}</span></td>
                       <td className="px-4 py-4 text-xs font-mono text-slate-600">₹{billed.toLocaleString()}</td>
                       <td className="px-4 py-4 text-xs font-mono text-green-600">₹{paid.toLocaleString()}</td>
                       <td className="px-4 py-4 text-xs font-mono text-red-500 font-bold">₹{due.toLocaleString()}</td>
                       <td className="px-4 py-4">
                          <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider ${
                            status === 'Cleared' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}>
                             {status}
                          </span>
                       </td>
                       <td className="px-4 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setSelectedHistoryPatient(b.patient)}
                              className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-bold hover:bg-indigo-600 hover:text-white transition-all"
                            >
                              Payment History
                            </button>
                            <button
                              onClick={() => setReceiptBill(b)}
                              className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold hover:bg-emerald-600 hover:text-white transition-all"
                            >
                              Fee Receipt
                            </button>
                          </div>
                       </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-slate-400 italic text-sm">
                      No patient ledger accounts found.
                    </td>
                  </tr>
                )}
             </tbody>
          </table>
       </div>

       <AnimatePresence>
         {selectedHistoryPatient && (
           <PatientPaymentHistoryModal
             patientLabel={selectedHistoryPatient}
             allRecords={records}
             onClose={() => setSelectedHistoryPatient(null)}
             onPrintReceipt={(rec) => setReceiptBill(rec)}
             onMarkPaid={handleMarkPaid}
           />
         )}
       </AnimatePresence>

       <AnimatePresence>
         {receiptBill && (
           <FeeReceiptPrintModal
             receipt={receiptBill}
             hospitalSettings={hospitalSettings}
             onClose={() => setReceiptBill(null)}
           />
         )}
       </AnimatePresence>
    </div>
  );
}

function PatientPaymentHistoryModal({
  patientLabel,
  allRecords,
  onClose,
  onPrintReceipt,
  onMarkPaid,
}: {
  patientLabel: string;
  allRecords: any[];
  onClose: () => void;
  onPrintReceipt: (rec: any) => void;
  onMarkPaid: (rec: any) => void;
}) {
  const baseName = extractPatientBaseName(patientLabel);
  const patId = extractPatientPatId(patientLabel);

  const patientRecords = allRecords.filter((r: any) => {
    const rBase = extractPatientBaseName(r.patient);
    const rPatId = extractPatientPatId(r.patient) || (r.patientId ? String(r.patientId) : null);
    if (patId && rPatId && patId === rPatId) return true;
    return baseName && rBase === baseName;
  });

  const totalBilled = patientRecords.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalPaid = patientRecords.reduce((s, r) => s + Number(r.paidAmount ?? r.amount ?? 0), 0);
  const totalDue = patientRecords.reduce((s, r) => s + Number(r.dueAmount || 0), 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.95, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 12 }}
        className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden my-8"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <p className="text-[10px] font-black text-brand-primary uppercase tracking-widest">Patient Payment History</p>
            <h3 className="text-lg font-bold text-slate-800 mt-0.5">{patientLabel}</h3>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200/50">
            <ICONS.Plus className="rotate-45" size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Total Billed</p>
              <p className="text-xl font-black text-slate-800 mt-1">₹{totalBilled.toLocaleString('en-IN')}.00</p>
            </div>
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
              <p className="text-[10px] font-bold text-emerald-600 uppercase">Total Paid</p>
              <p className="text-xl font-black text-emerald-700 mt-1">₹{totalPaid.toLocaleString('en-IN')}.00</p>
            </div>
            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
              <p className="text-[10px] font-bold text-rose-600 uppercase">Balance Due</p>
              <p className="text-xl font-black text-rose-600 mt-1">₹{totalDue.toLocaleString('en-IN')}.00</p>
            </div>
          </div>

          <div className="border border-slate-100 rounded-2xl overflow-hidden max-h-[380px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Receipt / Bill #</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Date</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Department</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Mode</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">Amount</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patientRecords.map((rec, idx) => (
                  <tr key={`${rec.id}-${idx}`} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-slate-700">{rec.id}</td>
                    <td className="px-4 py-3 text-slate-500">{rec.date || '—'} {rec.time || ''}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">{rec.type}</span>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700">{rec.payment}</td>
                    <td className="px-4 py-3 text-right font-mono font-black text-slate-800">
                      ₹{Number(rec.amount || 0).toLocaleString('en-IN')}.00
                      {rec.dueAmount > 0 && (
                        <span className="block text-[9px] text-rose-500">Due: ₹{rec.dueAmount}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {rec.dueAmount > 0 && rec.source === 'bill' && (
                          <button
                            onClick={() => onMarkPaid(rec)}
                            className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-bold hover:bg-amber-600 hover:text-white transition-all"
                          >
                            Collect Due
                          </button>
                        )}
                        <button
                          onClick={() => onPrintReceipt(rec)}
                          className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold hover:bg-emerald-600 hover:text-white transition-all"
                        >
                          Receipt
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {patientRecords.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 italic">No payment records found for this patient.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-black transition-all"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function PharmacyReport() {
  const hospitalSettings = getHospitalSettings();
  const [sales, setSales] = useState(() => getPharmacySales());
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);

  useEffect(() => {
    const handleStorage = () => setSales(getPharmacySales());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const totalSales = sales.reduce((sum: number, s: any) => sum + Number(s.total ?? s.totalAmount ?? 0), 0);

  return (
    <div className="p-8">
       <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="font-bold text-slate-800">Pharmacy Revenue Sync</h3>
            <p className="text-xs text-slate-500">Live sales data compiled from Pharmacy module — click any transaction to print receipt</p>
          </div>
          <div className="flex gap-4">
             <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Sales</p>
                <p className="text-xl font-black text-brand-primary">₹ {totalSales.toLocaleString('en-IN')}.00</p>
             </div>
          </div>
       </div>
       
       <div className="space-y-4">
          {sales.map((sale: any, i: number) => {
            const billNo = sale.billNo || sale.id || `PH-${i}`;
            const patientName = sale.patient || sale.patientName || 'Patient';
            const totalAmt = Number(sale.total ?? sale.totalAmount ?? 0);
            const paymentMode = sale.payment || sale.paymentMode || 'Cash';
            return (
             <div
               key={billNo + i}
               onClick={() => setSelectedReceipt({
                 ...sale,
                 id: billNo,
                 patient: patientName,
                 type: 'Pharmacy',
                 amount: totalAmt,
                 payment: paymentMode,
                 description: `Pharmacy Medicines (${sale.items ?? sale.itemsCount ?? 1} item(s))`
               })}
               className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl group hover:border-brand-primary/30 transition-all cursor-pointer"
             >
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500 group-hover:bg-brand-primary group-hover:text-white transition-all">
                      <ICONS.Check size={20} />
                   </div>
                   <div>
                      <p className="text-sm font-bold text-slate-700">Bill #{billNo}</p>
                      <p className="text-[10px] text-slate-400 uppercase">{patientName} • {sale.date} {sale.time}</p>
                   </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                     <p className="text-sm font-black text-slate-800 italic">₹ {totalAmt.toFixed(2)}</p>
                     <p className="text-[10px] font-bold text-green-600 uppercase">{paymentMode} • Synced</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedReceipt({
                        ...sale,
                        id: billNo,
                        patient: patientName,
                        type: 'Pharmacy',
                        amount: totalAmt,
                        payment: paymentMode,
                        description: `Pharmacy Medicines (${sale.items ?? sale.itemsCount ?? 1} item(s))`
                      });
                    }}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-600 hover:text-white transition-all"
                  >
                    Print Receipt
                  </button>
                </div>
             </div>
            );
          })}
          {sales.length === 0 && (
            <div className="p-20 text-center text-slate-400 italic">No pharmacy transactions found</div>
          )}
       </div>

       <AnimatePresence>
         {selectedReceipt && (
           <FeeReceiptPrintModal
             receipt={selectedReceipt}
             hospitalSettings={hospitalSettings}
             onClose={() => setSelectedReceipt(null)}
           />
         )}
       </AnimatePresence>
    </div>
  );
}

function getConsolidatedSales() {
  const bills = getBills();
  const pharmSales = getPharmacySales();
  const existingIds = new Set(bills.map((b: any) => String(b.id || '')));
  const mappedPharm = pharmSales
    .filter((s: any) => !existingIds.has(String(s.billNo || s.id || '')))
    .map((s: any) => ({
      id: s.billNo || s.id,
      date: s.date,
      time: s.time,
      patient: s.patient || s.patientName || 'Patient',
      type: 'Pharmacy',
      doctor: s.doctor,
      payment: s.payment || s.paymentMode || 'Cash',
      amount: Number(s.total ?? s.totalAmount ?? 0),
      cartItems: s.cartItems,
      subtotal: s.subtotal,
      discount: s.discount,
      status: s.status || 'Completed',
    }));
  return [...bills, ...mappedPharm];
}

function SalesRegister() {
  const hospitalSettings = getHospitalSettings();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [allSales, setAllSales] = useState(() => getConsolidatedSales());
  const [selectedSaleForPrint, setSelectedSaleForPrint] = useState<any>(null);

  useEffect(() => {
    const handleStorage = () => setAllSales(getConsolidatedSales());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const filteredSales = allSales.filter((s: any) => 
    (filterType === 'All' || s.type === filterType) &&
    ((s.patient || '').toLowerCase().includes(searchTerm.toLowerCase()) || (s.id || '').toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalRevenue = allSales.reduce((sum: number, s: any) => sum + Number(s.amount || 0), 0);
  const totalOPD_IPD = allSales.filter((s: any) => s.type === 'OPD' || s.type === 'IPD').reduce((sum: number, s: any) => sum + Number(s.amount || 0), 0);
  const totalPharmacy = allSales.filter((s: any) => s.type === 'Pharmacy').reduce((sum: number, s: any) => sum + Number(s.amount || 0), 0);
  const totalOptical = allSales.filter((s: any) => s.type === 'Optical').reduce((sum: number, s: any) => sum + Number(s.amount || 0), 0);

  const handleDownloadExcel = () => {
    const headers = ['Bill ID', 'Date', 'Patient Name', 'Department', 'Payment Mode', 'Grand Total (INR)'];
    const rows = filteredSales.map(s => [s.id, s.date, (s.patient || '').replace(/,/g, ' '), s.type, s.payment, `${s.amount}`]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `anand_hospital_sales_register_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h3 className="font-bold text-slate-800 font-display">Hospital Consolidated Sales Register</h3>
          <p className="text-xs text-slate-500">Real-time revenue tracking across all hospital departments</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select 
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-600 outline-none"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option>All</option>
            <option>OPD</option>
            <option>IPD</option>
            <option>Pharmacy</option>
            <option>Optical</option>
          </select>
          <div className="relative">
            <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input 
              className="bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs w-56 outline-none" 
              placeholder="Search Bill No or Patient..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={handleDownloadExcel}
            className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
          >
            Download CSV / Excel
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="p-6 bg-slate-800 rounded-3xl text-white">
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-1">Total Revenue</p>
          <p className="text-2xl font-black italic">₹ {totalRevenue.toLocaleString()}.00</p>
        </div>
        <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100">
          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-1">OPD/IPD Billing</p>
          <p className="text-2xl font-black text-blue-800">₹ {totalOPD_IPD.toLocaleString()}.00</p>
        </div>
        <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-100">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Pharmacy Sales</p>
          <p className="text-2xl font-black text-emerald-800">₹ {totalPharmacy.toLocaleString()}.00</p>
        </div>
        <div className="p-6 bg-amber-50 rounded-3xl border border-amber-100">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1">Optical Sales</p>
          <p className="text-2xl font-black text-amber-800">₹ {totalOptical.toLocaleString()}.00</p>
        </div>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bill #</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Department</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Payment</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Amount</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Print</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredSales.map((sale, idx) => (
              <tr key={`${sale.id}-${idx}`} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4 font-mono text-xs font-bold text-slate-500">{sale.id}</td>
                <td className="px-4 py-4 text-xs font-medium text-slate-400">{sale.date}</td>
                <td className="px-4 py-4">
                  <p className="text-sm font-bold text-slate-700">{sale.patient}</p>
                </td>
                <td className="px-4 py-4">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                    sale.type === 'IPD' ? 'bg-indigo-50 text-indigo-600' :
                    sale.type === 'OPD' ? 'bg-sky-50 text-sky-600' :
                    sale.type === 'Pharmacy' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                    {sale.type}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className="text-[10px] font-bold text-slate-500">{sale.payment}</span>
                </td>
                <td className="px-4 py-4 text-right">
                  <p className="text-sm font-black text-slate-800 italic">₹ {Number(sale.amount || 0).toLocaleString()}.00</p>
                </td>
                <td className="px-6 py-4 text-center">
                  <button 
                    onClick={() => setSelectedSaleForPrint(sale)}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-600 hover:text-white transition-all"
                  >
                    Fee Receipt
                  </button>
                </td>
              </tr>
            ))}
            {filteredSales.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400 italic text-sm">No sales records found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Printable Bill Modal */}
      <AnimatePresence>
        {selectedSaleForPrint && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="print-modal-root fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="print-content print-half-page bg-white rounded-3xl p-8 print:p-0 max-w-lg w-full shadow-2xl border border-slate-200 print:border-none print:shadow-none print:rounded-none"
            >
              <div id="printable-bill-receipt" className="border-2 print:border border-slate-800 p-6 print:p-3 rounded-2xl print:rounded-lg bg-white text-slate-900">
                <div className="text-center border-b-2 print:border-b border-slate-800 pb-4 mb-4 print:pb-2 print:mb-2 flex flex-col items-center">
                  {hospitalSettings.logoUrl && (
                    <img src={hospitalSettings.logoUrl} alt="Hospital Logo" className="h-16 print:h-10 max-w-[200px] object-contain mb-2 print:mb-1" />
                  )}
                  <h2 className="text-xl print:text-sm font-black uppercase tracking-wider text-slate-900 font-display leading-tight">{hospitalSettings.hospitalName || 'ANAND HOSPITAL & EYE CARE CENTER'}</h2>
                  <p className="text-[11px] print:text-[9px] font-bold text-slate-700 leading-tight">{hospitalSettings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
                  <p className="text-[10px] print:text-[8.5px] text-slate-500 font-mono font-semibold">Reg. No: {hospitalSettings.registrationId || 'REG-70150-UP'} • Phone: {hospitalSettings.phoneNumbers || '+91 7015022218'}</p>
                </div>

                <div className="flex justify-between items-center text-xs print:text-[10px] font-bold border-b border-slate-200 pb-3 mb-4 print:pb-1.5 print:mb-2">
                  <div>
                    <p className="text-slate-500 uppercase text-[10px] print:text-[8px]">Invoice / Bill No</p>
                    <p className="font-mono text-slate-800">{selectedSaleForPrint.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-500 uppercase text-[10px] print:text-[8px]">Date & Time</p>
                    <p className="font-mono text-slate-800">{selectedSaleForPrint.date}</p>
                  </div>
                </div>

                <div className="space-y-2 print:space-y-0 print:grid print:grid-cols-2 print:gap-x-4 print:gap-y-1 text-xs print:text-[10px] mb-6 print:mb-2 bg-slate-50 p-4 print:px-2.5 print:py-1.5 rounded-xl print:rounded-md border border-slate-200">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-slate-500">Patient Name:</span>
                    <span className="font-black text-slate-800 truncate">{selectedSaleForPrint.patient}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-slate-500">Department / Type:</span>
                    <span className="font-bold text-brand-primary">{selectedSaleForPrint.type}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-slate-500">Payment Mode:</span>
                    <span className="font-bold text-slate-700">{selectedSaleForPrint.payment || 'Cash'}</span>
                  </div>
                </div>

                {/* Amount Bifurcation Table */}
                <div className="mb-4 print:mb-2 text-xs print:text-[10px] border-t border-slate-200 pt-3 print:pt-1.5">
                  <p className="text-[10px] print:text-[8.5px] font-black uppercase tracking-wider text-slate-500 mb-2 print:mb-1">Fee / Amount Bifurcation</p>
                  <table className="w-full text-[11px] print:text-[9.5px] border border-slate-200 rounded-lg overflow-hidden">
                    <thead className="bg-slate-100 text-slate-600 uppercase text-[9px] print:text-[8px] font-black">
                      <tr>
                        <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-left w-7">#</th>
                        <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-left">Particulars / Fee Head</th>
                        <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-center w-12">Qty</th>
                        <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-right w-20">Rate (₹)</th>
                        <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-right w-24">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedSaleForPrint.cartItems && selectedSaleForPrint.cartItems.length > 0
                        ? selectedSaleForPrint.cartItems
                        : [{
                            name: selectedSaleForPrint.description || `${selectedSaleForPrint.type || 'OPD'} Charges / Fee`,
                            qty: 1,
                            rate: Number(selectedSaleForPrint.amount || 0),
                            total: Number(selectedSaleForPrint.amount || 0),
                          }]
                      ).map((it: any, idx: number) => {
                        const qty = Number(it.billedQty ?? it.qty ?? 1);
                        const totalVal = Number(it.total ?? it.amount ?? (Number(it.rate ?? it.price ?? 0) * qty));
                        const rateVal = Number(it.rate ?? it.price ?? (qty > 0 ? totalVal / qty : totalVal));
                        return (
                          <tr key={idx}>
                            <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-slate-400 font-bold">{idx + 1}</td>
                            <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-slate-800 font-semibold leading-tight">
                              {it.name || it.desc || 'Charge'}
                              {it.category && <span className="block text-[9px] print:text-[7.5px] text-slate-400 font-normal leading-tight">{it.category}</span>}
                            </td>
                            <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-center font-mono">{qty}</td>
                            <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-right font-mono">₹{rateVal.toFixed(2)}</td>
                            <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-right font-mono font-bold">₹{totalVal.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="border-t-2 print:border-t border-slate-800 pt-3 mb-6 print:pt-1.5 print:mb-2 space-y-1 print:space-y-0.5 text-xs print:text-[10px]">
                  {Number(selectedSaleForPrint.discount || 0) > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal:</span>
                      <span className="font-mono font-bold">₹{Number(selectedSaleForPrint.subtotal ?? (Number(selectedSaleForPrint.amount || 0) + Number(selectedSaleForPrint.discount || 0))).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(selectedSaleForPrint.discount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount (-):</span>
                      <span className="font-mono font-bold">-₹{Number(selectedSaleForPrint.discount).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(selectedSaleForPrint.refund || 0) > 0 && (
                    <div className="flex justify-between text-sky-700">
                      <span>Advance / Refund (-):</span>
                      <span className="font-mono font-bold">-₹{Number(selectedSaleForPrint.refund).toFixed(2)}</span>
                    </div>
                  )}
                  {Math.abs(Number(selectedSaleForPrint.rounding || 0)) > 0.001 && (
                    <div className="flex justify-between text-slate-500">
                      <span>Rounding:</span>
                      <span className="font-mono">{(Number(selectedSaleForPrint.rounding) >= 0 ? '+' : '') + Number(selectedSaleForPrint.rounding).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-base print:text-xs font-black pt-1 print:pt-0.5">
                    <span>Total Amount Paid:</span>
                    <span className="font-mono text-slate-900">₹{Number(selectedSaleForPrint.amount || 0).toLocaleString()}.00</span>
                  </div>
                </div>

                <div className="pt-6 print:pt-3 flex justify-between items-end text-[10px] print:text-[8.5px] text-slate-500">
                  <div>
                    <p>Printed on: {new Date().toLocaleString()}</p>
                    <p className="italic font-medium">Computer Generated Receipt</p>
                  </div>
                  <div className="text-center border-t border-slate-400 pt-2 print:pt-1 px-4">
                    <p className="font-bold text-slate-800">Authorized Signatory</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6 print:hidden">
                <button 
                  onClick={() => window.print()}
                  className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2"
                >
                  <ICONS.Billing size={16} /> Print Official Receipt
                </button>
                <button 
                  onClick={() => setSelectedSaleForPrint(null)}
                  className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FeeReceiptPrintModal({ receipt, hospitalSettings, onClose }: { receipt: any; hospitalSettings: any; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="print-modal-root fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        className="print-content print-half-page bg-white rounded-3xl p-8 print:p-0 max-w-lg w-full shadow-2xl border border-slate-200 my-8 print:my-0 print:shadow-none print:border-none print:rounded-none"
      >
        <div id="printable-fee-receipt" className="border-2 print:border border-slate-800 p-6 print:p-3 rounded-2xl print:rounded-lg bg-white text-slate-900">
          <div className="text-center border-b-2 print:border-b border-slate-800 pb-4 mb-4 print:pb-2 print:mb-2 flex flex-col items-center">
            {hospitalSettings.logoUrl && (
              <img src={hospitalSettings.logoUrl} alt="Hospital Logo" className="h-16 print:h-10 max-w-[200px] object-contain mb-2 print:mb-1" />
            )}
            <h2 className="text-xl print:text-sm font-black uppercase tracking-wider text-slate-900 font-display leading-tight">{hospitalSettings.hospitalName || 'ANAND HOSPITAL & EYE CARE CENTER'}</h2>
            <p className="text-[11px] print:text-[9px] font-bold text-slate-700 leading-tight">{hospitalSettings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
            <p className="text-[10px] print:text-[8.5px] text-slate-500 font-mono font-semibold">Reg. No: {hospitalSettings.registrationId || 'REG-70150-UP'} • Phone: {hospitalSettings.phoneNumbers || '+91 7015022218'}</p>
            <span className="mt-2 print:mt-1 px-3 py-0.5 print:px-2 bg-slate-900 text-white text-[10px] print:text-[8.5px] font-black uppercase tracking-widest rounded-full">
              Official Fee Receipt
            </span>
          </div>

          <div className="flex justify-between items-center text-xs print:text-[10px] font-bold border-b border-slate-200 pb-3 mb-4 print:pb-1.5 print:mb-2">
            <div>
              <p className="text-slate-500 uppercase text-[10px] print:text-[8px]">Receipt / Bill No</p>
              <p className="font-mono text-slate-800">{receipt.id || receipt.billNo}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-500 uppercase text-[10px] print:text-[8px]">Date</p>
              <p className="font-mono text-slate-800">{receipt.date || new Date().toLocaleDateString('en-IN')}</p>
            </div>
          </div>

          <div className="space-y-2 print:space-y-0 print:grid print:grid-cols-2 print:gap-x-4 print:gap-y-1 text-xs print:text-[10px] mb-6 print:mb-2 bg-slate-50 p-4 print:px-2.5 print:py-1.5 rounded-xl print:rounded-md border border-slate-200">
            <div className="flex justify-between gap-2">
              <span className="font-bold text-slate-500 shrink-0">Patient Name:</span>
              <span className="font-black text-slate-800 truncate">{receipt.patient || receipt.patientName}</span>
            </div>
            {receipt.phone && receipt.phone !== 'N/A' && (
              <div className="flex justify-between gap-2">
                <span className="font-bold text-slate-500 shrink-0">Mobile No:</span>
                <span className="font-mono font-bold text-slate-700">{receipt.phone}</span>
              </div>
            )}
            {receipt.doctor && (
              <div className="flex justify-between gap-2">
                <span className="font-bold text-slate-500 shrink-0">Doctor:</span>
                <span className="font-bold text-slate-800 truncate">{receipt.doctor}</span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="font-bold text-slate-500 shrink-0">Payment Mode:</span>
              <span className="font-bold text-emerald-700">{receipt.payment || receipt.paymentMode || 'Cash'}</span>
            </div>
            <div className="flex justify-between gap-2 print:col-span-2">
              <span className="font-bold text-slate-500 shrink-0">Department / Particulars:</span>
              <span className="font-bold text-brand-primary truncate">{receipt.description || `${receipt.type || 'OPD'} Consultation Fee`}</span>
            </div>
          </div>

          {/* Amount Bifurcation Table */}
          <div className="mb-4 print:mb-2 text-xs print:text-[10px] border-t border-slate-200 pt-3 print:pt-1.5">
            <p className="text-[10px] print:text-[8.5px] font-black uppercase tracking-wider text-slate-500 mb-2 print:mb-1">Fee Receipt Amount Bifurcation</p>
            <table className="w-full text-[11px] print:text-[9.5px] border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[9px] print:text-[8px] font-black">
                <tr>
                  <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-left w-7">#</th>
                  <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-left">Particulars / Fee Head</th>
                  <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-center w-12">Qty</th>
                  <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-right w-20">Rate (₹)</th>
                  <th className="px-2 py-1.5 print:px-1.5 print:py-1 text-right w-24">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(receipt.cartItems && receipt.cartItems.length > 0
                  ? receipt.cartItems
                  : [{
                      name: receipt.description || `${receipt.type || 'OPD'} Consultation Fee`,
                      category: receipt.type || 'OPD',
                      qty: 1,
                      rate: Number(receipt.amount ?? receipt.total ?? receipt.fees ?? 0),
                      total: Number(receipt.amount ?? receipt.total ?? receipt.fees ?? 0),
                    }]
                ).map((it: any, idx: number) => {
                  const qty = Number(it.billedQty ?? it.qty ?? 1);
                  const totalVal = Number(it.total ?? it.amount ?? (Number(it.rate ?? it.price ?? 0) * qty));
                  const rateVal = Number(it.rate ?? it.price ?? (qty > 0 ? totalVal / qty : totalVal));
                  return (
                    <tr key={idx}>
                      <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-slate-800 font-semibold leading-tight">
                        {it.name || it.desc || 'Fee Head'}
                        {it.category && <span className="block text-[9px] print:text-[7.5px] text-slate-400 font-normal leading-tight">{it.category}</span>}
                      </td>
                      <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-center font-mono">{qty}</td>
                      <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-right font-mono">₹{rateVal.toFixed(2)}</td>
                      <td className="px-2 py-1.5 print:px-1.5 print:py-0.5 text-right font-mono font-bold">₹{totalVal.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="border-t-2 print:border-t border-slate-800 pt-3 mb-6 print:pt-1.5 print:mb-2 space-y-1 print:space-y-0.5 text-xs print:text-[10px]">
            {(() => {
              const totalAmt = Number(receipt.amount ?? receipt.total ?? receipt.fees ?? 0);
              const disc = Number(receipt.discount || 0);
              const refAmt = Number(receipt.refund || 0);
              const roundAmt = Number(receipt.rounding || 0);
              const subAmt = Number(receipt.subtotal ?? (totalAmt + disc + refAmt - roundAmt));
              const paidAmt = Number(receipt.paidAmount ?? totalAmt);
              const dueAmt = Math.max(0, Number(receipt.dueAmount ?? (totalAmt - paidAmt)));
              return (
                <>
                  {(disc > 0 || refAmt > 0 || Math.abs(roundAmt) > 0.001) && (
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal:</span>
                      <span className="font-mono font-bold">₹{subAmt.toFixed(2)}</span>
                    </div>
                  )}
                  {disc > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount Concession (-):</span>
                      <span className="font-mono font-bold">-₹{disc.toFixed(2)}</span>
                    </div>
                  )}
                  {refAmt > 0 && (
                    <div className="flex justify-between text-sky-700">
                      <span>Advance / Refund (-):</span>
                      <span className="font-mono font-bold">-₹{refAmt.toFixed(2)}</span>
                    </div>
                  )}
                  {Math.abs(roundAmt) > 0.001 && (
                    <div className="flex justify-between text-slate-500">
                      <span>Rounding:</span>
                      <span className="font-mono">{(roundAmt >= 0 ? '+' : '') + roundAmt.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-base print:text-xs font-black pt-1 print:pt-0.5">
                    <span>Fee Received:</span>
                    <span className="font-mono text-slate-900">₹{totalAmt.toLocaleString()}.00</span>
                  </div>
                  {dueAmt > 0 && (
                    <div className="flex justify-between text-[11px] print:text-[9px] font-bold text-rose-600 pt-1 print:pt-0.5 border-t border-dashed border-slate-200">
                      <span>Paid: ₹{paidAmt.toLocaleString()}.00</span>
                      <span>Balance Due: ₹{dueAmt.toLocaleString()}.00</span>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          <div className="pt-6 print:pt-3 flex justify-between items-end text-[10px] print:text-[8.5px] text-slate-500">
            <div>
              <p>Printed on: {new Date().toLocaleString()}</p>
              <p className="italic font-medium">Computer Generated Fee Receipt</p>
            </div>
            <div className="text-center border-t border-slate-400 pt-2 print:pt-1 px-4">
              <p className="font-bold text-slate-800">Authorized Signatory</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6 print:hidden">
          <button
            onClick={() => {
              window.focus();
              window.print();
            }}
            className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2"
          >
            <ICONS.Billing size={16} /> Print Fee Receipt
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function FeeReceiptView() {
  const hospitalSettings = getHospitalSettings();
  const resolveDocFee = (docName: string, docsList: any[]) => {
    const matched = docsList.find((d: any) => d.name === docName);
    if (matched && matched.fee !== undefined && matched.fee !== null && !isNaN(Number(matched.fee))) {
      return Number(matched.fee);
    }
    return Number(getBillingConfig().standardAppointmentFee || 500);
  };

  const initialDocList = getDoctors();
  const initialFirstDoc = initialDocList[0]?.name || '';
  const initialMatchedDoc = initialDocList.find((d: any) => d.name === initialFirstDoc);
  const initialDocFee = initialMatchedDoc && initialMatchedDoc.fee !== undefined
    ? Number(initialMatchedDoc.fee)
    : Number(getBillingConfig().standardAppointmentFee || 500);

  const [doctorsList, setDoctorsList] = useState<any[]>(initialDocList);
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [bills, setBills] = useState<any[]>(() => getBills());
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [doctor, setDoctor] = useState(initialFirstDoc);
  const [feeItems, setFeeItems] = useState<{ id: string; category: string; name: string; qty: number; rate: number }[]>([
    {
      id: 'consult-fee',
      category: 'Consultation Fee',
      name: initialFirstDoc ? `OPD Consultation Fee - ${initialFirstDoc}` : 'OPD Consultation Fee',
      qty: 1,
      rate: initialDocFee,
    },
  ]);
  const [newHeadCategory, setNewHeadCategory] = useState('Clinical Procedure / Service Charge');
  const [newHeadName, setNewHeadName] = useState('');
  const [newHeadQty, setNewHeadQty] = useState(1);
  const [newHeadRate, setNewHeadRate] = useState<string>('');
  const [discountAmt, setDiscountAmt] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [activeReceipt, setActiveReceipt] = useState<any | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const syncConsultFeeForDoctor = (nextDoc: string, docsList: any[]) => {
    const autoFee = resolveDocFee(nextDoc, docsList);
    setFeeItems(prev => {
      const idx = prev.findIndex(it => it.id === 'consult-fee');
      const consultRow = {
        id: 'consult-fee',
        category: 'Consultation Fee',
        name: nextDoc ? `OPD Consultation Fee - ${nextDoc}` : 'OPD Consultation Fee',
        qty: 1,
        rate: autoFee,
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = consultRow;
        return copy;
      }
      return prev;
    });
  };

  useEffect(() => {
    const handleStorage = () => {
      const latestDocs = getDoctors();
      setDoctorsList(latestDocs);
      setPatients(getPatients());
      setBills(getBills());
      if (doctor) {
        syncConsultFeeForDoctor(doctor, latestDocs);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [doctor]);

  const feeSubtotal = feeItems.reduce((sum, it) => sum + (Number(it.qty) || 1) * (Number(it.rate) || 0), 0);
  const feeTotal = Math.max(0, feeSubtotal - (Number(discountAmt) || 0));

  const handleAddFeeHead = () => {
    const rate = Number(newHeadRate);
    if (newHeadRate === '' || isNaN(rate) || rate < 0) return;
    const label = newHeadName.trim() || newHeadCategory;
    setFeeItems(prev => [
      ...prev,
      {
        id: `FH-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        category: newHeadCategory,
        name: label,
        qty: Math.max(1, Number(newHeadQty) || 1),
        rate,
      },
    ]);
    setNewHeadName('');
    setNewHeadQty(1);
    setNewHeadRate('');
  };

  const handleUpdateFeeItem = (id: string, field: 'name' | 'qty' | 'rate', value: string | number) => {
    setFeeItems(prev => prev.map(it => {
      if (it.id !== id) return it;
      if (field === 'qty') return { ...it, qty: Math.max(1, Number(value) || 1) };
      if (field === 'rate') return { ...it, rate: Math.max(0, Number(value) || 0) };
      return { ...it, name: String(value) };
    }));
  };

  const handleRemoveFeeItem = (id: string) => {
    setFeeItems(prev => prev.filter(it => it.id !== id));
  };

  const handleGenerateReceipt = (e: FormEvent) => {
    e.preventDefault();
    const pName = selectedPatient ? selectedPatient.name : patientSearch.trim();
    if (!pName) {
      alert('Please select a registered patient or enter a patient name.');
      return;
    }
    if (feeItems.length === 0) {
      alert('Please add at least one fee head or clinical procedure charge before generating the receipt.');
      return;
    }

    const receiptId = `FR-${Date.now().toString().slice(-5)}`;
    const mappedCartItems = feeItems.map(it => ({
      name: it.name,
      category: it.category,
      qty: it.qty,
      rate: it.rate,
      total: it.qty * it.rate,
    }));
    const newReceipt = {
      id: receiptId,
      patient: pName,
      phone: selectedPatient?.mobile || 'N/A',
      doctor,
      type: 'OPD',
      description: feeItems.length === 1 ? feeItems[0].name : `${feeItems[0].category} + ${feeItems.length - 1} more head(s)`,
      date: new Date().toLocaleDateString('en-IN'),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      items: feeItems.length,
      cartItems: mappedCartItems,
      subtotal: feeSubtotal,
      discount: Number(discountAmt) || 0,
      refund: 0,
      rounding: 0,
      amount: feeTotal,
      paidAmount: feeTotal,
      dueAmount: 0,
      status: 'Completed',
      payment: paymentMode,
    };

    saveBill(newReceipt);
    setBills(getBills());
    setActiveReceipt(newReceipt);
  };

  const handleDeleteSavedBill = async (id: string) => {
    await deleteBill(id);
    setBills(getBills());
    setConfirmDeleteId(null);
  };

  const filteredBills = bills.filter((b: any) =>
    (b.patient || '').toLowerCase().includes(historySearch.toLowerCase()) ||
    (b.id || '').toLowerCase().includes(historySearch.toLowerCase()) ||
    (b.doctor || '').toLowerCase().includes(historySearch.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-bold text-slate-800 font-display text-lg">OPD / Doctor Fee Receipt Counter</h3>
          <p className="text-xs text-slate-500">Itemize consultation fee, clinical procedure service charges, and other fee heads with full receipt bifurcation</p>
        </div>
      </div>

      <form onSubmit={handleGenerateReceipt} className="space-y-6 bg-slate-50/70 p-6 rounded-2xl border border-slate-200/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 relative">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Patient Name / Search *</label>
            <input
              value={patientSearch}
              onChange={(e) => {
                setPatientSearch(e.target.value);
                if (selectedPatient) setSelectedPatient(null);
              }}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary font-medium"
              placeholder="Search or enter patient name..."
            />
            {patientSearch && !selectedPatient && (
              <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl z-40 p-1.5">
                {patients
                  .filter((p: any) =>
                    (p.name || '').toLowerCase().includes(patientSearch.toLowerCase()) ||
                    (p.mobile && p.mobile.includes(patientSearch)) ||
                    p.id.toString().includes(patientSearch)
                  )
                  .map((p: any) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        setSelectedPatient(p);
                        setPatientSearch(p.name);
                        if (p.doctor) {
                          setDoctor(p.doctor);
                          syncConsultFeeForDoctor(p.doctor, doctorsList);
                        }
                      }}
                      className="w-full text-left p-2 rounded-lg text-xs hover:bg-brand-primary/10 hover:text-brand-primary transition-colors"
                    >
                      <div className="font-bold text-slate-800">{p.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">#PAT-00{p.id} {p.mobile ? `• ${p.mobile}` : ''} {p.doctor ? `• ${p.doctor}` : ''}</div>
                    </button>
                  ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Consulting Doctor</label>
            <select
              value={doctor}
              onChange={(e) => {
                const nextDoc = e.target.value;
                setDoctor(nextDoc);
                syncConsultFeeForDoctor(nextDoc, doctorsList);
              }}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary font-medium"
            >
              {doctorsList.map((d: any) => (
                <option key={d.id} value={d.name}>{d.name} ({d.spec}) — ₹{d.fee ?? 500}</option>
              ))}
              {doctor && !doctorsList.some((d: any) => d.name === doctor) && (
                <option value={doctor}>{doctor}</option>
              )}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Payment Mode</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary font-medium"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI / Online</option>
              <option value="Card">Card</option>
              <option value="Net Banking">Net Banking</option>
            </select>
          </div>
        </div>

        {/* Itemized Fee Bifurcation Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-100/70 border-b border-slate-200 flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">Fee Amount Bifurcation</span>
            <span className="text-[10px] font-bold text-slate-500">{feeItems.length} item{feeItems.length === 1 ? '' : 's'}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 text-left">Fee Head / Category</th>
                  <th className="px-4 py-2.5 text-left">Particulars</th>
                  <th className="px-3 py-2.5 text-center w-20">Qty</th>
                  <th className="px-3 py-2.5 text-right w-28">Rate (₹)</th>
                  <th className="px-4 py-2.5 text-right w-28">Amount (₹)</th>
                  <th className="px-3 py-2.5 text-center w-20">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feeItems.map((it) => (
                  <tr key={it.id}>
                    <td className="px-4 py-2.5 font-bold text-slate-600 text-[11px] whitespace-nowrap">{it.category}</td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={it.name}
                        onChange={(e) => handleUpdateFeeItem(it.id, 'name', e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand-primary"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={1}
                        value={it.qty}
                        onChange={(e) => handleUpdateFeeItem(it.id, 'qty', e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold text-center font-mono outline-none focus:border-brand-primary"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={it.rate}
                        onChange={(e) => handleUpdateFeeItem(it.id, 'rate', e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold text-right font-mono outline-none focus:border-brand-primary"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-black text-slate-800">
                      ₹{(it.qty * it.rate).toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveFeeItem(it.id)}
                        title="Remove fee head"
                        className="p-1.5 bg-red-50 text-red-500 border border-red-200 rounded-lg hover:bg-red-500 hover:text-white transition-all"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
                {feeItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-400 italic text-xs">
                      No fee heads added yet. Add consultation fee or clinical procedure charge below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Add Fee Head / Clinical Procedure Row */}
          <div className="p-4 bg-brand-primary/5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-3">
              <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Fee Head</label>
              <select
                value={newHeadCategory}
                onChange={(e) => setNewHeadCategory(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold outline-none focus:border-brand-primary"
              >
                <option>Clinical Procedure / Service Charge</option>
                <option>Consultation Fee</option>
                <option>Registration Fee</option>
                <option>Investigation / Lab Charge</option>
                <option>Nursing / Dressing Charge</option>
                <option>Other Charges</option>
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Particulars</label>
              <input
                type="text"
                value={newHeadName}
                onChange={(e) => setNewHeadName(e.target.value)}
                placeholder="e.g. Syringing, IOP Check, Dressing..."
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-brand-primary"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={newHeadQty}
                onChange={(e) => setNewHeadQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 text-xs font-bold text-center font-mono outline-none focus:border-brand-primary"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Amount (₹)</label>
              <input
                type="number"
                min={0}
                value={newHeadRate}
                onChange={(e) => setNewHeadRate(e.target.value)}
                placeholder="0"
                className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-right font-mono outline-none focus:border-brand-primary"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={handleAddFeeHead}
                className="w-full py-2 bg-brand-primary text-white rounded-xl text-xs font-bold hover:bg-brand-secondary transition-all"
              >
                + Add Charge
              </button>
            </div>
          </div>
        </div>

        {/* Totals & Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Subtotal</span>
              <span className="text-lg font-mono font-black text-slate-700">₹{feeSubtotal.toFixed(2)}</span>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={discountAmt || ''}
                onChange={(e) => setDiscountAmt(Math.max(0, Number(e.target.value) || 0))}
                placeholder="0"
                className="w-24 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-right text-sm font-mono font-bold outline-none focus:border-emerald-500"
              />
            </div>
            <div className="px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-xl">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">Total Fee Payable</span>
              <span className="text-2xl font-mono font-black text-emerald-700">₹{feeTotal.toLocaleString('en-IN')}.00</span>
            </div>
          </div>
          <button
            type="submit"
            className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
          >
            <ICONS.Reports size={15} />
            Generate & Print Fee Receipt
          </button>
        </div>
      </form>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h4 className="font-bold text-slate-800 text-sm">Saved Fee Receipts & Bills ({filteredBills.length})</h4>
          <input
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            placeholder="Search by receipt no, patient, or doctor..."
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs outline-none focus:border-brand-primary w-72"
          />
        </div>

        <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Receipt #</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Patient</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Doctor / Dept</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Amount</th>
                <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredBills.map((b: any, idx: number) => (
                <tr key={b.id || idx} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3 font-mono text-xs font-bold text-slate-600">{b.id}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{b.date}</td>
                  <td className="px-4 py-3 text-sm font-bold text-slate-800">{b.patient}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{b.doctor || b.type || 'OPD'}</div>
                    {b.cartItems && b.cartItems.length > 0 && (
                      <span className="text-[10px] text-slate-400">{b.cartItems.length} fee head{b.cartItems.length === 1 ? '' : 's'}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-sm font-black text-slate-800">₹{Number(b.amount || 0).toLocaleString()}.00</td>
                  <td className="px-5 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setActiveReceipt(b)}
                        className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-600 hover:text-white transition-all"
                      >
                        Fee Receipt
                      </button>
                      {confirmDeleteId === b.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDeleteSavedBill(b.id)}
                            className="px-2 py-1.5 bg-red-600 text-white rounded-lg text-[10px] font-bold hover:bg-red-700"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-200"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(b.id)}
                          title="Remove receipt"
                          className="p-1.5 bg-red-50 text-red-500 border border-red-200 rounded-lg hover:bg-red-500 hover:text-white transition-all"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBills.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-400 italic text-sm">
                    No receipts generated yet. Use the form above to generate and print a Fee Receipt.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {activeReceipt && (
          <FeeReceiptPrintModal
            receipt={activeReceipt}
            hospitalSettings={hospitalSettings}
            onClose={() => setActiveReceipt(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function PaymentHistoryView() {
  const hospitalSettings = getHospitalSettings();
  const [records, setRecords] = useState<any[]>(() => buildAllPaymentRecords());
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [activeReceipt, setActiveReceipt] = useState<any | null>(null);

  useEffect(() => {
    const handleStorage = () => setRecords(buildAllPaymentRecords());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const filtered = records.filter((r: any) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      (r.patient || '').toLowerCase().includes(q) ||
      (r.id || '').toLowerCase().includes(q) ||
      (r.doctor || '').toLowerCase().includes(q) ||
      (r.phone || '').toLowerCase().includes(q);
    const matchesDept = deptFilter === 'All' || r.type === deptFilter;
    const modeStr = (r.payment || '').toLowerCase();
    const matchesMode =
      modeFilter === 'All' ||
      (modeFilter === 'Cash' && modeStr.includes('cash')) ||
      (modeFilter === 'UPI' && (modeStr.includes('upi') || modeStr.includes('online') || modeStr.includes('bank'))) ||
      (modeFilter === 'Card' && modeStr.includes('card')) ||
      (modeFilter === 'Advance' && modeStr.includes('advance'));
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Due' && r.dueAmount > 0) ||
      (statusFilter === 'Paid' && r.dueAmount === 0);
    return matchesSearch && matchesDept && matchesMode && matchesStatus;
  });

  const totalBilled = filtered.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const totalPaid = filtered.reduce((sum, r) => sum + Number(r.paidAmount ?? r.amount ?? 0), 0);
  const totalDue = filtered.reduce((sum, r) => sum + Number(r.dueAmount || 0), 0);

  const handleCollectDue = async (rec: any) => {
    if (rec.source !== 'bill') return;
    await saveBill({
      ...rec.raw,
      paidAmount: rec.amount,
      dueAmount: 0,
      status: 'Completed',
    });
    setRecords(buildAllPaymentRecords());
  };

  const handleExportCSV = () => {
    const headers = ['Receipt/Bill No', 'Date', 'Time', 'Patient', 'Department', 'Doctor', 'Payment Mode', 'Billed', 'Paid', 'Due', 'Status'];
    const rows = filtered.map(r => [
      r.id,
      r.date || '',
      r.time || '',
      (r.patient || '').replace(/,/g, ' '),
      r.type,
      (r.doctor || '').replace(/,/g, ' '),
      r.payment,
      r.amount,
      r.paidAmount,
      r.dueAmount,
      r.status,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `payment_history_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 font-display text-lg">Consolidated Payment History</h3>
          <p className="text-xs text-slate-500">Complete transaction history across OPD, IPD, Pharmacy, Optical, and Appointments</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-black transition-all flex items-center gap-2 self-start"
        >
          <ICONS.Reports size={14} />
          Export Payment History CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-slate-800 text-white rounded-3xl">
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Total Billed</p>
          <p className="text-2xl font-black mt-1">₹ {totalBilled.toLocaleString('en-IN')}.00</p>
        </div>
        <div className="p-5 bg-emerald-50 rounded-3xl border border-emerald-100">
          <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest">Total Paid</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">₹ {totalPaid.toLocaleString('en-IN')}.00</p>
        </div>
        <div className="p-5 bg-rose-50 rounded-3xl border border-rose-100">
          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">Pending Dues</p>
          <p className="text-2xl font-black text-rose-600 mt-1">₹ {totalDue.toLocaleString('en-IN')}.00</p>
        </div>
        <div className="p-5 bg-slate-50 rounded-3xl border border-slate-100">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Transactions</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{filtered.length}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
        <div className="relative flex-1 min-w-[220px]">
          <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient name, receipt no, doctor, mobile..."
            className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs outline-none focus:border-brand-primary"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none"
        >
          <option value="All">All Departments</option>
          <option value="OPD">OPD</option>
          <option value="IPD">IPD</option>
          <option value="IPD Advance">IPD Advance</option>
          <option value="Pharmacy">Pharmacy</option>
          <option value="Optical">Optical</option>
          <option value="Appointment">Appointments</option>
        </select>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none"
        >
          <option value="All">All Payment Modes</option>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI / Bank / Online</option>
          <option value="Card">Card</option>
          <option value="Advance">Advance</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none"
        >
          <option value="All">All Status</option>
          <option value="Paid">Paid / Cleared</option>
          <option value="Due">Pending Due</option>
        </select>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-5 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Receipt / Bill #</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date & Time</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Department</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mode</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Amount</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
              <th className="px-5 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-xs">
            {filtered.map((rec, idx) => (
              <tr key={`${rec.source}-${rec.id}-${idx}`} className="hover:bg-slate-50/60 transition-colors">
                <td className="px-5 py-3.5 font-mono font-bold text-slate-700">{rec.id}</td>
                <td className="px-4 py-3.5 text-slate-500">{rec.date || '—'} {rec.time || ''}</td>
                <td className="px-4 py-3.5">
                  <p className="font-bold text-slate-800">{rec.patient}</p>
                  {rec.doctor && <p className="text-[10px] text-slate-400">{rec.doctor}</p>}
                </td>
                <td className="px-4 py-3.5">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">{rec.type}</span>
                </td>
                <td className="px-4 py-3.5 font-bold text-emerald-700">{rec.payment}</td>
                <td className="px-4 py-3.5 text-right font-mono font-black text-slate-800">
                  ₹{Number(rec.amount || 0).toLocaleString('en-IN')}.00
                  {rec.dueAmount > 0 && <span className="block text-[9px] text-rose-500">Due: ₹{rec.dueAmount}</span>}
                </td>
                <td className="px-4 py-3.5">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                    rec.dueAmount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {rec.dueAmount > 0 ? 'Due' : 'Paid'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    {rec.dueAmount > 0 && rec.source === 'bill' && (
                      <button
                        onClick={() => handleCollectDue(rec)}
                        className="px-2.5 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-bold hover:bg-amber-600 hover:text-white transition-all"
                      >
                        Collect Due
                      </button>
                    )}
                    <button
                      onClick={() => setActiveReceipt(rec)}
                      className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold hover:bg-emerald-600 hover:text-white transition-all"
                    >
                      Receipt
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-12 text-center text-slate-400 italic">
                  No payment transactions match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {activeReceipt && (
          <FeeReceiptPrintModal
            receipt={activeReceipt}
            hospitalSettings={hospitalSettings}
            onClose={() => setActiveReceipt(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
