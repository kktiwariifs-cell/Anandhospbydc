import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ICONS } from '../constants';
import { getPatients, getDoctors, getBillingConfig, saveBill, getHospitalSettings } from '../lib/store';

export default function OPD() {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { name: 'Registration', path: 'registration', icon: 'Patients' },
    { name: 'Clinical Exam', path: 'clinical-exam', icon: 'Search' },
    { name: 'Eye Tests', path: 'eye-tests', icon: 'Reports' },
    { name: 'Diagnosis', path: 'diagnosis', icon: 'Check' },
    { name: 'Billing', path: 'billing', icon: 'Billing' },
  ];

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 font-display">OPD (Outpatient Department)</h1>
        <p className="text-sm text-slate-500">Clinical examination and outpatient care management</p>
      </div>

      <div className="flex gap-2 mb-8 bg-white p-1 rounded-2xl border border-slate-200 w-fit shadow-sm overflow-x-auto">
        {menuItems.map((item) => {
          const Icon = ICONS[item.icon as keyof typeof ICONS];
          const isActive = location.pathname.includes(`/opd/${item.path}`) || (location.pathname.endsWith('/opd') && item.path === 'registration');
          return (
            <button
              key={item.path}
              onClick={() => navigate(`/opd/${item.path}`)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive 
                  ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Icon size={14} />
              {item.name}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 min-h-[400px]">
        <Routes>
          <Route index element={<OPDRegistration />} />
          <Route path="registration" element={<OPDRegistration />} />
          <Route path="clinical-exam" element={<ClinicalExam />} />
          <Route path="eye-tests" element={<EyeTests />} />
          <Route path="diagnosis" element={<Diagnosis />} />
          <Route path="billing" element={<OPDBilling />} />
          <Route path="*" element={<div className="text-center py-20 text-slate-400">Operational Module Ready - Data Binding Pending</div>} />
        </Routes>
      </div>
    </div>
  );
}

function Diagnosis() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Diagnosis & Prescription</h3>
        <button className="text-xs font-bold text-brand-primary flex items-center gap-1">
          <ICONS.Plus size={14} />
          Load ICD-10 Codes
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <label className="block text-[10px] font-bold text-slate-400 uppercase">Diagnosis Notes</label>
          <textarea 
            className="w-full bg-slate-50 rounded-2xl p-4 text-sm min-h-[150px] border border-slate-100 focus:bg-white focus:ring-4 focus:ring-brand-primary/5 transition-all outline-none" 
            placeholder="Describe findings, impressions, and ICD codes..."
          ></textarea>
        </div>
        <div className="space-y-4">
          <label className="block text-[10px] font-bold text-slate-400 uppercase">Prescription (Eye Drops / Meds)</label>
          <div className="space-y-2">
            {[1, 2].map(i => (
              <div key={i} className="flex gap-2">
                <input className="flex-1 bg-slate-50 p-3 rounded-xl text-sm border border-slate-100" placeholder="Medicine Name" />
                <input className="w-24 bg-slate-50 p-3 rounded-xl text-sm border border-slate-100" placeholder="Dosage" />
              </div>
            ))}
            <button className="w-full py-2 border-2 border-dashed border-slate-100 rounded-xl text-[10px] font-bold text-slate-400 uppercase hover:border-brand-primary/30 hover:text-brand-primary transition-all">
              + Add Medicine
            </button>
          </div>
        </div>
      </div>

      <div className="pt-8 border-top border-slate-100 flex justify-end gap-3">
        <button className="px-8 py-3 bg-slate-100 rounded-xl text-xs font-bold text-slate-500">Save Draft</button>
        <button className="px-10 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20">Finalize Diagnosis</button>
      </div>
    </div>
  );
}

function OPDBilling() {
  const hospitalSettings = getHospitalSettings();
  const resolveDocFee = (docName: string, docsList: any[]) => {
    const matched = docsList.find((d: any) => d.name === docName);
    if (matched && matched.fee !== undefined && matched.fee !== null && !isNaN(Number(matched.fee))) {
      return Number(matched.fee);
    }
    return Number(getBillingConfig().standardAppointmentFee || 500);
  };

  const [doctors, setDoctors] = useState<any[]>(() => getDoctors());
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [selectedDoctor, setSelectedDoctor] = useState(() => getDoctors()[0]?.name || '');
  const [patientName, setPatientName] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [billItems, setBillItems] = useState<{ id: string; name: string; price: number }[]>([]);
  const [feeReceiptData, setFeeReceiptData] = useState<any | null>(null);

  useEffect(() => {
    const handleStorage = () => {
      const latestDocs = getDoctors();
      setDoctors(latestDocs);
      setPatients(getPatients());
      if (latestDocs.length > 0 && !latestDocs.some((d: any) => d.name === selectedDoctor)) {
        setSelectedDoctor(latestDocs[0].name);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [selectedDoctor]);

  const currentDocFee = resolveDocFee(selectedDoctor, doctors);

  const opdServices = [
    { id: 'O1', name: `OPD Consultation (${selectedDoctor || 'Doctor'})`, price: currentDocFee },
    { id: 'O2', name: 'Refraction / Vision Test', price: 100 },
    { id: 'O3', name: 'Fundus Examination', price: 300 },
    { id: 'O4', name: 'IOP Measurement', price: 150 },
  ];

  const addServiceItem = (svc: { id: string; name: string; price: number }) => {
    setBillItems(prev => [...prev, { id: `${svc.id}-${Date.now()}-${Math.random()}`, name: svc.name, price: svc.price }]);
  };

  const removeServiceItem = (id: string) => {
    setBillItems(prev => prev.filter(it => it.id !== id));
  };

  const subtotal = billItems.reduce((sum, it) => sum + Number(it.price || 0), 0);
  const total = subtotal;

  const handleOpenFeeReceipt = () => {
    const itemsToBill = billItems.length > 0
      ? billItems
      : [{ id: 'O1', name: `OPD Consultation (${selectedDoctor || 'Doctor'})`, price: currentDocFee }];
    const finalTotal = itemsToBill.reduce((sum, it) => sum + Number(it.price || 0), 0);
    const pName = selectedPatient?.name || patientName.trim() || 'Walk-in Patient';
    const receiptId = `OPD-${Date.now().toString().slice(-5)}`;

    const billPayload = {
      id: receiptId,
      patient: pName,
      phone: selectedPatient?.mobile || 'N/A',
      doctor: selectedDoctor,
      type: 'OPD',
      description: itemsToBill.map(i => i.name).join(', '),
      date: new Date().toLocaleDateString('en-IN'),
      items: itemsToBill.length,
      lineItems: itemsToBill,
      amount: finalTotal,
      paidAmount: finalTotal,
      dueAmount: 0,
      status: 'Completed',
      payment: paymentMode,
    };

    saveBill(billPayload);
    setFeeReceiptData(billPayload);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Direct OPD Billing</h3>
          <p className="text-[10px] font-bold text-slate-500 mt-1">Doctor consultation fee is automatically fetched from Doctor Master</p>
        </div>
        <button
          onClick={handleOpenFeeReceipt}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2"
        >
          <ICONS.Reports size={14} />
          Fee Receipt
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Registered / Walk-in Patient</label>
          <select
            value={selectedPatient?.id || ''}
            onChange={(e) => {
              const found = patients.find((p: any) => p.id.toString() === e.target.value);
              setSelectedPatient(found || null);
              if (found) {
                setPatientName(found.name);
                if (found.doctor) setSelectedDoctor(found.doctor);
              }
            }}
            className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="">-- Walk-in / Enter Name Below --</option>
            {patients.map((p: any) => (
              <option key={p.id} value={p.id}>{p.name} (#PAT-00{p.id})</option>
            ))}
          </select>
          {!selectedPatient && (
            <input
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Walk-in Patient Name"
              className="mt-2 w-full bg-white border border-slate-200 rounded-xl p-2 text-xs font-medium outline-none"
            />
          )}
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Consulting Doctor</label>
          <select
            value={selectedDoctor}
            onChange={(e) => setSelectedDoctor(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            {doctors.map((d: any) => (
              <option key={d.id} value={d.name}>{d.name} ({d.spec}) — ₹{d.fee ?? 500}</option>
            ))}
            {selectedDoctor && !doctors.some((d: any) => d.name === selectedDoctor) && (
              <option value={selectedDoctor}>{selectedDoctor}</option>
            )}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Payment Mode</label>
          <select
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="Cash">Cash</option>
            <option value="UPI">UPI / QR</option>
            <option value="Card">Card</option>
            <option value="Net Banking">Net Banking</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-8 space-y-4">
          <div className="border border-slate-100 rounded-2xl overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase">Service</th>
                  <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase text-right">Amount</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {opdServices.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-sm font-bold text-slate-700">{s.name}</td>
                    <td className="px-6 py-4 text-sm font-black text-slate-800 text-right italic">₹{s.price}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => addServiceItem(s)}
                        className="px-3 py-1 bg-brand-primary/10 text-brand-primary hover:bg-brand-primary hover:text-white rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1"
                      >
                        <ICONS.Plus size={14} /> Add
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {billItems.length > 0 && (
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase">Selected Bill Items ({billItems.length})</p>
              {billItems.map(it => (
                <div key={it.id} className="flex items-center justify-between bg-white px-4 py-2 rounded-xl border border-slate-100 text-xs">
                  <span className="font-bold text-slate-700">{it.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-800">₹{it.price}</span>
                    <button onClick={() => removeServiceItem(it.id)} className="text-red-400 hover:text-red-600 font-bold">✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="col-span-12 lg:col-span-4 bg-slate-50 rounded-3xl p-6 border border-slate-100 h-fit">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Summary</h4>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-xs font-bold text-slate-600">
              <span>Doctor Consultation Fee</span>
              <span>₹{currentDocFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-slate-600">
              <span>Selected Items Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between text-lg font-black text-brand-primary">
              <span>Total</span>
              <span>₹{(billItems.length > 0 ? total : currentDocFee).toFixed(2)}</span>
            </div>
          </div>
          <button
            onClick={handleOpenFeeReceipt}
            className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold shadow-lg shadow-brand-primary/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
          >
            <ICONS.Reports size={16} />
            Collect Payment & Fee Receipt
          </button>
        </div>
      </div>

      <AnimatePresence>
        {feeReceiptData && (
          <OPDFeeReceiptModal
            receipt={feeReceiptData}
            hospitalSettings={hospitalSettings}
            onClose={() => setFeeReceiptData(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function OPDFeeReceiptModal({ receipt, hospitalSettings, onClose }: { receipt: any; hospitalSettings: any; onClose: () => void }) {
  return (
    <div className="print-modal-root fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="print-content print-half-page bg-white rounded-3xl p-8 print:p-0 max-w-md w-full shadow-2xl border border-slate-200 print:shadow-none print:border-none print:rounded-none"
      >
        <div className="border-2 print:border border-slate-800 p-5 print:p-3 rounded-2xl print:rounded-lg bg-white text-slate-900">
          <div className="text-center border-b-2 print:border-b border-slate-800 pb-3 mb-4 print:pb-2 print:mb-2 flex flex-col items-center">
            {hospitalSettings.logoUrl && (
              <img src={hospitalSettings.logoUrl} alt="Logo" className="h-14 print:h-10 object-contain mb-2 print:mb-1" />
            )}
            <h2 className="text-lg print:text-sm font-black uppercase text-slate-900 font-display leading-tight">{hospitalSettings.hospitalName || 'ANAND HOSPITAL & EYE CARE CENTER'}</h2>
            <p className="text-[10px] print:text-[9px] text-slate-600">{hospitalSettings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
            <span className="mt-2 print:mt-1 px-3 py-0.5 print:px-2 bg-slate-900 text-white text-[10px] print:text-[8.5px] font-black uppercase tracking-widest rounded-full">
              OPD Fee Receipt
            </span>
          </div>
          <div className="space-y-2 print:space-y-0 print:grid print:grid-cols-2 print:gap-x-4 print:gap-y-1 text-xs print:text-[10px] mb-4 print:mb-2 bg-slate-50 p-3 print:px-2.5 print:py-1.5 rounded-xl print:rounded-md border border-slate-200">
            <div className="flex justify-between gap-2"><span className="font-bold text-slate-500">Receipt No:</span><span className="font-mono font-bold">{receipt.id}</span></div>
            <div className="flex justify-between gap-2"><span className="font-bold text-slate-500">Date:</span><span className="font-mono">{receipt.date}</span></div>
            <div className="flex justify-between gap-2"><span className="font-bold text-slate-500">Patient:</span><span className="font-black truncate">{receipt.patient}</span></div>
            {receipt.doctor && <div className="flex justify-between gap-2"><span className="font-bold text-slate-500">Doctor:</span><span className="font-bold truncate">{receipt.doctor}</span></div>}
            <div className="flex justify-between gap-2"><span className="font-bold text-slate-500">Payment:</span><span className="font-bold text-emerald-700">{receipt.payment || 'Cash'}</span></div>
          </div>
          {receipt.lineItems && receipt.lineItems.length > 0 && (
            <div className="mb-4 print:mb-2 text-xs print:text-[10px] border-t border-slate-200 pt-2 print:pt-1 space-y-1 print:space-y-0.5">
              {receipt.lineItems.map((it: any, idx: number) => (
                <div key={idx} className="flex justify-between">
                  <span className="text-slate-700">{it.name}</span>
                  <span className="font-mono font-bold">₹{it.price}</span>
                </div>
              ))}
            </div>
          )}
          <div className="border-t-2 print:border-t border-slate-800 pt-3 print:pt-1.5 flex justify-between text-base print:text-xs font-black">
            <span>Total Fee Paid:</span>
            <span className="font-mono">₹{Number(receipt.amount || 0).toLocaleString()}.00</span>
          </div>
        </div>
        <div className="flex gap-3 mt-5 print:hidden">
          <button
            onClick={() => {
              window.focus();
              window.print();
            }}
            className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2"
          >
            <ICONS.Billing size={15} /> Print Fee Receipt
          </button>
          <button
            onClick={onClose}
            className="px-5 py-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function OPDRegistration() {
  const hospitalSettings = getHospitalSettings();
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [doctors, setDoctors] = useState<any[]>(() => getDoctors());
  const [assignedDoctor, setAssignedDoctor] = useState(() => getDoctors()[0]?.name || '');
  const [tokenNo, setTokenNo] = useState(42);
  const [waitMins, setWaitMins] = useState(15);
  const [queueCount, setQueueCount] = useState(3);
  const [feeReceiptData, setFeeReceiptData] = useState<any | null>(null);

  const selectedDocObj = doctors.find((d: any) => d.name === assignedDoctor);
  const consultationFee = selectedDocObj?.fee !== undefined ? Number(selectedDocObj.fee) : Number(getBillingConfig().standardAppointmentFee || 500);

  useEffect(() => {
    const handleStorage = () => {
      const latestDocs = getDoctors();
      setPatients(getPatients());
      setDoctors(latestDocs);
      if (latestDocs.length > 0 && !latestDocs.some((d: any) => d.name === assignedDoctor)) {
        setAssignedDoctor(latestDocs[0].name);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [assignedDoctor]);

  const handleCheckIn = () => {
    if (!selectedPatient) {
      alert('⚠️ Registration Restricted: Please search and select a registered patient from the list.');
      return;
    }
    const patientName = selectedPatient.name;
    setTokenNo(prev => prev + 1);
    setQueueCount(prev => prev + 1);
    setWaitMins(prev => prev + 10);
    alert(`Success: Check-in complete for patient "${patientName}".\nToken generated: #${tokenNo + 1}\nDoctor: ${assignedDoctor}\nQueue position: ${queueCount + 1}`);
  };

  return (
    <div className="max-w-4xl space-y-8">
       <div className="grid grid-cols-2 gap-8">
          <div className="space-y-4 relative">
             <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Patient</label>
             <div className="relative">
                <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  value={patientSearch}
                  onChange={(e) => {
                    setPatientSearch(e.target.value);
                    if (selectedPatient) setSelectedPatient(null);
                  }}
                  className="w-full bg-slate-50 rounded-xl py-3 pl-10 pr-4 text-sm" 
                  placeholder="Search by name/ID..." 
                />
             </div>
             {patientSearch && !selectedPatient && (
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
                         setSelectedPatient(p);
                         setPatientSearch(p.name);
                         if (p.doctor) setAssignedDoctor(p.doctor);
                       }}
                       className="w-full text-left p-2 rounded-lg text-xs hover:bg-brand-primary/10 hover:text-brand-primary block transition-colors"
                     >
                       <div className="font-bold text-slate-800">{p.name}</div>
                       <div className="text-[10px] text-slate-400 font-mono">
                         #PAT-00{p.id} {p.mobile ? `• ${p.mobile}` : ''}
                       </div>
                     </button>
                   ));
                 })()}
               </div>
             )}
             {selectedPatient && (
               <div className="mt-2 flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs font-bold text-emerald-800">
                 <span>Selected Patient: {selectedPatient.name} (#PAT-00{selectedPatient.id}){selectedPatient.mobile ? ` • ${selectedPatient.mobile}` : ''}</span>
                 <button 
                   onClick={() => {
                     setSelectedPatient(null);
                     setPatientSearch('');
                   }}
                   className="text-slate-400 hover:text-red-500 font-normal ml-2"
                 >
                   Clear
                 </button>
               </div>
             )}
          </div>
          <div className="space-y-4">
             <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Assigned Doctor</label>
             <select 
               value={assignedDoctor} 
               onChange={e => setAssignedDoctor(e.target.value)}
               className="w-full bg-slate-50 rounded-xl p-3 text-sm"
             >
                {doctors.map((d: any) => (
                  <option key={d.id} value={d.name}>{d.name} ({d.spec}) — ₹{d.fee ?? 500}</option>
                ))}
                {assignedDoctor && !doctors.some((d: any) => d.name === assignedDoctor) && (
                  <option value={assignedDoctor}>{assignedDoctor}</option>
                )}
             </select>
          </div>
       </div>

       <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
             <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Token No</p>
             <p className="text-3xl font-bold text-brand-primary">#{tokenNo}</p>
          </div>
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
             <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Doctor Fee</p>
             <p className="text-2xl font-black text-emerald-700">₹{consultationFee}</p>
          </div>
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
             <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Queue Status</p>
             <p className="text-xl font-bold text-slate-700">{queueCount} Ahead</p>
          </div>
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
             <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Wait Time</p>
             <p className="text-xl font-bold text-slate-700">~{waitMins} Mins</p>
          </div>
       </div>
       
       <div className="flex flex-wrap gap-3">
         <button 
           onClick={handleCheckIn}
           className="px-10 py-3 bg-brand-primary text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all"
         >
           Check-in Patient
         </button>
         <button
           onClick={() => {
             const pName = selectedPatient?.name || patientSearch.trim() || 'Walk-in Patient';
             const receiptId = `OPD-${Date.now().toString().slice(-5)}`;
             const receipt = {
               id: receiptId,
               patient: pName,
               phone: selectedPatient?.mobile || 'N/A',
               doctor: assignedDoctor,
               type: 'OPD',
               date: new Date().toLocaleDateString('en-IN'),
               items: 1,
               lineItems: [{ name: `OPD Consultation (${assignedDoctor})`, price: consultationFee }],
               amount: consultationFee,
               paidAmount: consultationFee,
               dueAmount: 0,
               status: 'Completed',
               payment: 'Cash',
             };
             saveBill(receipt);
             setFeeReceiptData(receipt);
           }}
           className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-2"
         >
           <ICONS.Reports size={16} />
           Fee Receipt
         </button>
       </div>

       <AnimatePresence>
         {feeReceiptData && (
           <OPDFeeReceiptModal
             receipt={feeReceiptData}
             hospitalSettings={hospitalSettings}
             onClose={() => setFeeReceiptData(null)}
           />
         )}
       </AnimatePresence>
    </div>
  );
}

function ClinicalExam() {
  return (
    <div className="space-y-10">
       <div>
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest border-b pb-4 mb-6">Vision & Refraction</h3>
          <div className="grid grid-cols-2 gap-10">
             <div className="space-y-4">
                <p className="text-xs font-bold text-brand-primary">Right Eye (OD)</p>
                <div className="grid grid-cols-2 gap-4">
                   <FormInput label="Distant Vision" placeholder="6/6" />
                   <FormInput label="Near Vision" placeholder="N6" />
                </div>
             </div>
             <div className="space-y-4">
                <p className="text-xs font-bold text-brand-primary">Left Eye (OS)</p>
                <div className="grid grid-cols-2 gap-4">
                   <FormInput label="Distant Vision" placeholder="6/9" />
                   <FormInput label="Near Vision" placeholder="N6" />
                </div>
             </div>
          </div>
       </div>

       <div>
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest border-b pb-4 mb-6">Anterior Segment</h3>
          <textarea className="w-full bg-slate-50 rounded-2xl p-4 text-sm min-h-[100px]" placeholder="Exam notes for Cornea, Iris, Lens..."></textarea>
       </div>
    </div>
  );
}

function EyeTests() {
  const [tests, setTests] = useState([
    { name: 'Intraocular Pressure', shortName: 'IOP', category: 'Diagnostics', charges: 150 },
    { name: 'Computerized Perimetry', shortName: 'HFA', category: 'Glaucoma', charges: 1200 },
    { name: 'B-Scan Ultrasonography', shortName: 'B-SCAN', category: 'Retina', charges: 800 },
    { name: 'Optical Coherence Tomography', shortName: 'OCT', category: 'General', charges: 2500 },
    { name: 'Pachymetry', shortName: 'PACHY', category: 'Cornea', charges: 500 },
  ]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newTest, setNewTest] = useState({ name: '', shortName: '', category: '', charges: '' });

  const handleAddTest = () => {
    if (!newTest.name || !newTest.charges) return;
    setTests([...tests, { ...newTest, charges: Number(newTest.charges) }]);
    setShowAddModal(false);
    setNewTest({ name: '', shortName: '', category: '', charges: '' });
    alert('Eye test added to master list successfully.');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Eye Test Master</h3>
          <p className="text-xs text-slate-500">Configure diagnostic tests and their base pricing</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-6 py-2.5 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all flex items-center gap-2"
        >
          <ICONS.Plus size={14} />
          Add New Test
        </button>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-sm bg-white">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Test Name</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Short Name</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Charges (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-sm">
            {tests.map((test, idx) => (
              <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4 font-bold text-slate-700 group-hover:text-brand-primary transition-colors">
                  {test.name}
                </td>
                <td className="px-6 py-4">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px] font-black uppercase tracking-wider">
                    {test.shortName}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-500">{test.category}</td>
                <td className="px-6 py-4 text-right font-black text-slate-800 tabular-nums italic">
                  ₹{test.charges.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Test Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-8"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-800">Register New Eye Test</h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>
              <div className="p-8 grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Test Name</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none focus:ring-2 focus:ring-brand-primary/10 transition-all" 
                    placeholder="e.g. Visual Field Analysis"
                    value={newTest.name}
                    onChange={e => setNewTest({...newTest, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Short Name</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none" 
                    placeholder="e.g. VFA"
                    value={newTest.shortName}
                    onChange={e => setNewTest({...newTest, shortName: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Category</label>
                  <select 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none"
                    value={newTest.category}
                    onChange={e => setNewTest({...newTest, category: e.target.value})}
                  >
                    <option value="">Select Category</option>
                    <option>General</option>
                    <option>Retina</option>
                    <option>Glaucoma</option>
                    <option>Diagnostics</option>
                    <option>Cornea</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Standard Charges (₹)</label>
                  <input 
                    type="number"
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none font-bold text-brand-primary" 
                    placeholder="Cost per test"
                    value={newTest.charges}
                    onChange={e => setNewTest({...newTest, charges: e.target.value})}
                  />
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAddTest}
                  className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all"
                >
                  Save Test Master
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FormInput({ label, placeholder }: { label: string; placeholder: string }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-wide">{label}</label>
      <input className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary/20 transition-all outline-none" placeholder={placeholder} />
    </div>
  );
}
