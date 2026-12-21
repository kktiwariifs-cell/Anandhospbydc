import React, { useState, useRef, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ICONS, MOCK_ADMISSIONS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { PrescriptionTemplate } from '../components/PrescriptionTemplate';
import { parseImportFile, downloadExcel, normalizeAppointmentRecord } from '../lib/importUtils';
import { getAppointments, saveAppointment, saveBill, getPatients, getHospitalSettings, getDoctors, getBillingConfig } from '../lib/store';
import { Upload, FileSpreadsheet, Download, Banknote, QrCode, CreditCard, Building2, Clock, CheckCircle2, DollarSign } from 'lucide-react';

export default function Appointments() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showToken, setShowToken] = useState<any>(null);
  const [showPrescription, setShowPrescription] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleAptFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportStatus(`Parsing ${file.name}...`);
    try {
      const { data, fileType } = await parseImportFile(file);
      if (!data || data.length === 0) {
        alert('No valid records found in the uploaded file.');
        setImportStatus(null);
        return;
      }

      let count = 0;
      data.forEach((row: any, idx: number) => {
        const newA = normalizeAppointmentRecord(row, idx);
        saveAppointment(newA);

        // Also add corresponding billing entry for financial reports
        saveBill({
          id: `B-${newA.id.replace(/[^0-9]/g, '') || idx}`,
          patient: newA.patient,
          type: 'OPD',
          doctor: newA.doctor,
          date: newA.date,
          items: 1,
          amount: newA.fees || 500,
          paidAmount: newA.fees || 500,
          dueAmount: 0,
          status: 'Completed',
          payment: 'Cash'
        });
        count++;
      });

      alert(`🎉 Successfully imported ${count} OPD Appointments from ${fileType.toUpperCase()} file (${file.name})!`);
      setImportStatus(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      window.location.reload();
    } catch (err: any) {
      alert(`Failed to import file: ${err.message}`);
      setImportStatus(null);
    }
  };

  const handleExportAptsExcel = () => {
    const apts = getAppointments();
    const headers = ['ID', 'Patient ID', 'Appointment ID', 'Fees', 'Date', 'Patient Name', 'Doctor Name', 'Department', 'Time Slot', 'Status'];
    const rows = apts.map((a: any, idx: number) => [
      idx + 1,
      a.patientId || `PAT-00${a.id}`,
      a.id || `APT-10${idx}`,
      a.amount || a.fees || 500,
      a.date || new Date().toLocaleDateString('en-IN'),
      a.patient || a.patientName || 'N/A',
      a.doctor || getDoctors()[0]?.name || '',
      a.department || 'General Eye Care',
      a.time || '10:00 AM',
      a.status || 'Confirmed'
    ]);
    downloadExcel(`anand_hospital_opd_appointments_${new Date().toISOString().split('T')[0]}`, 'OPD Appointments', headers, rows);
  };

  const tabs = [
    { name: 'Doctor Schedule', path: 'doctor-schedule', icon: 'Dashboard' },
    { name: 'Book Appointment', path: 'book-appointment', icon: 'Patients' },
    { name: 'Calendar', path: 'calendar', icon: 'Search' },
  ];

  const currentTab = tabs.find(t => location.pathname.includes(t.path))?.path || 'doctor-schedule';

  return (
    <div className="p-6">
      {/* Hidden File Input for OPD Appointment import */}
      <input 
        type="file" 
        ref={fileInputRef}
        accept=".xlsx, .xls, .pdf, .csv, .json"
        onChange={handleAptFileImport}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">Appointment Scheduling</h1>
          <p className="text-sm text-slate-500">Manage doctor visits and patient OPD appointments</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {importStatus && (
            <span className="text-xs font-bold text-brand-primary animate-pulse px-2 py-1 bg-brand-primary/5 rounded-lg">
              {importStatus}
            </span>
          )}

          <button 
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-brand-primary/90 transition-all flex items-center gap-1.5"
            title="Import OPD Appointments from Excel (.xlsx), PDF (.pdf), CSV, or JSON"
          >
            <Upload size={14} />
            Import OPD File
          </button>

          <button 
            onClick={handleExportAptsExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
            title="Export OPD Appointments as Excel (.xlsx)"
          >
            <FileSpreadsheet size={14} />
            Export Excel (.xlsx)
          </button>

          <div className="flex gap-2 bg-white p-1 rounded-2xl border border-slate-200 shadow-sm">
            {tabs.map((tab) => (
              <button
                key={tab.path}
                onClick={() => navigate(`/appointments/${tab.path}`)}
                className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                  currentTab === tab.path ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
        <Routes>
          <Route index element={<ScheduleView onPrintToken={setShowToken} onPrintPrescription={setShowPrescription} />} />
          <Route path="doctor-schedule" element={<ScheduleView onPrintToken={setShowToken} onPrintPrescription={setShowPrescription} />} />
          <Route path="book-appointment" element={<BookAppointment onShowToken={setShowToken} />} />
          <Route path="calendar" element={<CalendarGridView />} />
          <Route path="*" element={<div className="p-20 text-center text-slate-400">Section Active - Interface Initializing</div>} />
        </Routes>
      </div>

      <AnimatePresence>
        {showToken && (
          <TokenPrint patient={showToken} onClose={() => setShowToken(null)} />
        )}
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

function CalendarGridView() {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const currentMonth = today.toLocaleString('default', { month: 'long', year: 'numeric' });
  
  // Simple view of current month days
  const calendarDays = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-xl font-black text-slate-800 tracking-tight">{currentMonth}</h3>
        <div className="flex gap-2">
           <button className="p-2 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"><ICONS.Plus className="rotate-180" size={16} /></button>
           <button className="p-2 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"><ICONS.Plus size={16} /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-slate-100 border border-slate-100 rounded-2xl overflow-hidden flex-1">
        {days.map(day => (
          <div key={day} className="bg-slate-50 p-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">{day}</div>
        ))}
        {calendarDays.map(day => {
          const hasEvent = day % 4 === 1;
          const isToday = day === today.getDate();
          return (
            <div key={day} className={`bg-white p-4 min-h-[100px] transition-colors hover:bg-slate-50 relative group ${isToday ? 'ring-2 ring-inset ring-brand-primary' : ''}`}>
               <span className={`text-xs font-bold ${isToday ? 'text-brand-primary' : 'text-slate-400'}`}>{day}</span>
               {hasEvent && (
                 <div className="mt-2 space-y-1">
                   <div className="bg-brand-primary/10 text-brand-primary p-1.5 rounded-lg text-[9px] font-bold border border-brand-primary/20 truncate">
                     Cataract - OT 1
                   </div>
                   {day === 9 && (
                     <div className="bg-amber-100 text-amber-700 p-1.5 rounded-lg text-[9px] font-bold border border-amber-200 truncate">
                       Glaucoma Review
                     </div>
                   )}
                 </div>
               )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TokenPrint({ patient, onClose }: { patient: any, onClose: () => void }) {
  const settings = getHospitalSettings();
  return (
    <div className="print-modal-root fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col"
      >
        <div className="flex-1 bg-white print-content print-half-page print:border print:border-slate-800 print:rounded-lg print:p-2">
          <div className="p-8 print:p-2.5 text-center border-b border-dashed border-slate-200">
            <div className="flex flex-col items-center mb-4 print:mb-1.5">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="Hospital Logo" className="h-16 print:h-10 max-w-[200px] object-contain mb-2 print:mb-1" />
              ) : (
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 bg-[#cc0066] text-white flex items-center justify-center rounded-sm font-bold text-xl">
                    +
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-[#cc0066] font-black text-lg leading-tight uppercase tracking-tighter">आनन्द हॉस्पिटल</span>
                    <span className="text-brand-primary text-[10px] font-bold leading-none uppercase">आई केयर सेन्टर</span>
                  </div>
                </div>
              )}
              <h3 className="text-lg print:text-sm font-black text-slate-800 tracking-tight text-center leading-tight">{settings.hospitalName || 'Anand Hospital and Eye Care Center'}</h3>
              <p className="text-[10px] print:text-[9px] text-slate-500 font-medium text-center">{settings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
              <p className="text-[10px] print:text-[9px] text-slate-500 font-bold text-center mt-0.5">Phone: {settings.phoneNumbers || '+91 7015022218'}</p>
            </div>
          </div>
          
          <div className="p-6 print:p-2.5">
            <div className="text-center mb-6 print:mb-2 print:mt-0">
              <p className="text-xs print:text-[10px] text-brand-primary font-bold uppercase tracking-widest border-b border-brand-primary/20 pb-2 print:pb-1 inline-block px-4">OPD Fee Receipt / Token</p>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
              <table className="w-full text-[11px]">
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 w-1/2 border-r border-slate-200">Appointment ID / Token No.</td>
                    <td className="p-2 text-slate-700">A00680 / {patient.token || '5'}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Patient Name</td>
                    <td className="p-2 text-slate-700 uppercase">{patient.patientName}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Age / Gender</td>
                    <td className="p-2 text-slate-700">{patient.age || '—'} / {patient.gender || '—'}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Doctor</td>
                    <td className="p-2 text-slate-700 uppercase">{patient.doctor || getDoctors()[0]?.name || 'Duty Doctor'}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Date</td>
                    <td className="p-2 text-slate-700">{patient.date || new Date().toLocaleDateString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Time</td>
                    <td className="p-2 text-slate-700">{patient.time || '11:15 AM'}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Fees Billed</td>
                    <td className="p-2 text-slate-700 font-bold">₹ {Number(patient.fees ?? patient.amount ?? getDoctors().find((d: any) => d.name === patient.doctor)?.fee ?? getBillingConfig().standardAppointmentFee ?? 500).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Payment Mode</td>
                    <td className="p-2 text-slate-800 font-bold flex items-center gap-1">
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200 text-[10px] uppercase font-black">
                        {patient.paymentMode || patient.payment || 'Cash'}
                      </span>
                      {patient.txnRef && (
                        <span className="text-[9px] text-slate-400 font-normal">({patient.txnRef})</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-8 text-center space-y-4">
              <p className="text-[10px] text-slate-400 max-w-[240px] mx-auto leading-relaxed">
                Thank you for visiting Anand Hospital and Eye Care Center. Wishing you good health and speedy recovery.
              </p>
              
              <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-left print:hidden">
                 <p className="text-xs font-bold text-slate-700 mb-2">नोट :-</p>
                 <ul className="text-[10px] text-slate-600 space-y-1 list-disc pl-4">
                    <li>खुलने का समय (सोमवार से शनिवार) <span className="font-bold">सुबह 9 बजे से शाम 6 बजे तक</span></li>
                    <li>रविवार बन्दी</li>
                 </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 pt-0 flex gap-3 print:hidden">
          <button 
            onClick={onClose}
            className="flex-1 px-4 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
          <button 
            onClick={() => {
              window.focus();
              window.print();
            }}
            className="flex-1 px-4 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all flex items-center justify-center gap-2"
          >
            <ICONS.Check size={14} />
            Print Fee Receipt
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function ScheduleView({ onPrintToken, onPrintPrescription }: { onPrintToken: (data: any) => void, onPrintPrescription: (patient: any) => void }) {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<any[]>(() => getAppointments());
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [doctors, setDoctors] = useState<any[]>(() => getDoctors());
  const [filterDoc, setFilterDoc] = useState('All');

  useEffect(() => {
    const handleStorage = () => {
      setAppointments(getAppointments());
      setPatients(getPatients());
      setDoctors(getDoctors());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const filteredAppointments = appointments.filter((a: any) =>
    filterDoc === 'All' || a.doctor === filterDoc
  );

  const timeSlots = ['09:30 AM', '10:30 AM', '11:30 AM', '12:30 PM', '02:30 PM', '04:30 PM'];
  
  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h3 className="font-bold text-slate-700">Appointments & Doctor Schedule ({filteredAppointments.length})</h3>
        <div className="flex items-center gap-3">
          <select
            value={filterDoc}
            onChange={(e) => setFilterDoc(e.target.value)}
            className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold border border-slate-200 outline-none"
          >
            <option value="All">Filter: All Doctors</option>
            {doctors.map((d: any) => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
          <button
            onClick={() => navigate('/appointments/book-appointment')}
            className="px-4 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-sm hover:scale-105 transition-all"
          >
            + Book Appointment
          </button>
        </div>
      </div>

      {filteredAppointments.length > 0 ? (
        <div className="space-y-3 mb-8">
          {filteredAppointments.map((apt: any, idx: number) => {
            const matchedPat = patients.find((p: any) =>
              (apt.patientId && p.id?.toString() === apt.patientId?.toString()) ||
              p.name?.toLowerCase() === (apt.patient || apt.patientName)?.toLowerCase()
            );
            const mobileVal = apt.mobile || matchedPat?.mobile || 'N/A';
            const docVal = apt.doctor || matchedPat?.doctor || doctors[0]?.name || '';
            return (
              <div key={apt.id || idx} className="flex gap-6 items-center group">
                <span className="text-xs font-bold text-slate-400 w-24 shrink-0">{apt.time || timeSlots[idx % timeSlots.length]}</span>
                <div className="flex-1 p-4 rounded-2xl border bg-brand-primary/5 border-brand-primary/20 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm text-slate-800">
                      {apt.patient || apt.patientName} - <span className="text-brand-primary">{apt.department || 'OPD'}</span>
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium mt-1">
                      Doctor: {docVal || 'Assigned Doctor'} • Mobile: {mobileVal} • Date: {apt.date || 'Today'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => onPrintPrescription && onPrintPrescription({
                        id: matchedPat?.id || apt.patientId || apt.id,
                        name: apt.patient || apt.patientName,
                        age: apt.age || matchedPat?.age,
                        gender: apt.gender || matchedPat?.gender,
                        mobile: mobileVal,
                        doctor: docVal,
                        vitals: matchedPat?.vitals || null
                      })}
                      className="p-2 text-slate-400 hover:text-brand-primary hover:bg-white rounded-lg transition-all"
                      title="Generate Prescription Template"
                    >
                      <ICONS.Plus size={16} />
                    </button>
                    <button 
                      onClick={() => onPrintToken({
                        patientName: apt.patient || apt.patientName,
                        time: apt.time,
                        date: apt.date,
                        doctor: docVal,
                        token: apt.token || (idx + 1),
                        age: apt.age || matchedPat?.age,
                        gender: apt.gender || matchedPat?.gender,
                        fees: apt.fees ?? apt.amount ?? doctors.find((d: any) => d.name === docVal)?.fee ?? getBillingConfig().standardAppointmentFee,
                        paymentMode: apt.paymentMode
                      })}
                      className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5"
                      title="Open Fee Receipt"
                    >
                      <ICONS.Reports size={13} />
                      Fee Receipt
                    </button>
                    <span className="px-3 py-1 bg-brand-primary/10 text-brand-primary rounded-full text-[10px] font-bold">{apt.status || 'Confirmed'}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 mb-8">
          <p className="text-sm font-bold text-slate-500">No appointments booked yet.</p>
          <p className="text-xs text-slate-400 mt-1">Click "+ Book Appointment" to schedule a patient visit.</p>
        </div>
      )}
    </div>
  );
}

function BookAppointment({ onShowToken }: { onShowToken: (data: any) => void }) {
  const resolveDoctorFee = (docName: string, docsList: any[]) => {
    const matched = docsList.find((d: any) => d.name === docName);
    if (matched && matched.fee !== undefined && matched.fee !== null && !isNaN(Number(matched.fee))) {
      return Number(matched.fee);
    }
    return Number(getBillingConfig().standardAppointmentFee || 500);
  };

  const [doctors, setDoctors] = useState<any[]>(() => getDoctors());
  const [patientName, setPatientName] = useState('');
  const [gender, setGender] = useState('Male');
  const [age, setAge] = useState('35');
  const [mobile, setMobile] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState('10:30 AM');
  const [doctor, setDoctor] = useState(() => getDoctors()[0]?.name || '');
  const [department, setDepartment] = useState('General Eye Care');
  const [fees, setFees] = useState(() => {
    const initialDocs = getDoctors();
    const firstDoc = initialDocs[0]?.name || '';
    const matched = initialDocs.find((d: any) => d.name === firstDoc);
    return matched && matched.fee !== undefined ? Number(matched.fee) : Number(getBillingConfig().standardAppointmentFee || 500);
  });
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Card' | 'Net Banking' | 'Pending'>('Cash');
  const [txnRef, setTxnRef] = useState('');
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState('');
  const [lastReceipt, setLastReceipt] = useState<any | null>(null);

  const [registeredPatients, setRegisteredPatients] = useState<any[]>(() => getPatients());

  useEffect(() => {
    const handleStorage = () => {
      const latestDocs = getDoctors();
      setDoctors(latestDocs);
      setRegisteredPatients(getPatients());
      if (latestDocs.length > 0 && !latestDocs.some((d: any) => d.name === doctor)) {
        const nextName = latestDocs[0].name;
        setDoctor(nextName);
        setFees(resolveDoctorFee(nextName, latestDocs));
      } else if (doctor) {
        setFees(resolveDoctorFee(doctor, latestDocs));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [doctor]);

  const handleSelectExistingPatient = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const pId = e.target.value;
    if (!pId) return;
    const found = registeredPatients.find((p: any) => p.id.toString() === pId || p.customId === pId);
    if (found) {
      setPatientName(found.name);
      if (found.gender) setGender(found.gender);
      if (found.age) setAge(found.age.toString());
      if (found.mobile && found.mobile !== 'N/A') setMobile(found.mobile);
      if (found.doctor) {
        setDoctor(found.doctor);
        setFees(resolveDoctorFee(found.doctor, doctors));
      }
    }
  };

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      alert('Please enter patient name');
      return;
    }

    const tokenNum = Math.floor(Math.random() * 80 + 10).toString();
    const aptId = `APT-${Date.now().toString().slice(-5)}`;
    const billId = `B-OPD${Date.now().toString().slice(-4)}`;

    const newAppointment = {
      id: aptId,
      appointmentId: aptId,
      patient: patientName,
      patientName,
      gender,
      age,
      mobile,
      doctor,
      department,
      date,
      time: timeSlot,
      fees: Number(fees),
      amount: Number(fees),
      paymentMode,
      txnRef,
      token: tokenNum,
      status: paymentMode === 'Pending' ? 'Pending Payment' : 'Confirmed'
    };

    // 1. Save Appointment into Store
    saveAppointment(newAppointment);

    // 2. Save OPD Bill into Store with selected Payment Mode
    saveBill({
      id: billId,
      patient: patientName,
      type: 'OPD',
      doctor,
      date,
      items: 1,
      amount: Number(fees),
      paidAmount: paymentMode === 'Pending' ? 0 : Number(fees),
      dueAmount: paymentMode === 'Pending' ? Number(fees) : 0,
      status: paymentMode === 'Pending' ? 'Pending' : 'Completed',
      payment: paymentMode,
      phone: mobile || 'N/A'
    });

    setBookingSuccessMsg(`🎉 Appointment #${aptId} booked successfully!`);
    setTimeout(() => setBookingSuccessMsg(''), 4000);

    // 3. Save last receipt & Open Token / Fee Receipt modal
    setLastReceipt(newAppointment);
    onShowToken(newAppointment);
  };

  const paymentModes = [
    { id: 'Cash', label: 'Cash', icon: Banknote, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { id: 'UPI', label: 'UPI / QR', icon: QrCode, color: 'bg-purple-50 text-purple-700 border-purple-200' },
    { id: 'Card', label: 'Debit / Credit Card', icon: CreditCard, color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { id: 'Net Banking', label: 'Net Banking', icon: Building2, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    { id: 'Pending', label: 'Credit / Pending', icon: Clock, color: 'bg-amber-50 text-amber-700 border-amber-200' },
  ] as const;

  return (
    <form onSubmit={handleBooking} className="p-8 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-black text-slate-800 tracking-tight font-display">Book OPD Appointment</h2>
          <p className="text-xs text-slate-500">Register new visit & collect appointment consultation fee</p>
        </div>
        {bookingSuccessMsg && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl animate-bounce">
            {bookingSuccessMsg}
          </span>
        )}
      </div>

      {/* Patient Information */}
      <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200/80 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-brand-primary"></span>
            1. Patient Details
          </label>

          {registeredPatients.length > 0 && (
            <select 
              onChange={handleSelectExistingPatient}
              className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-600 font-medium outline-none focus:ring-2 focus:ring-brand-primary/20"
            >
              <option value="">-- Auto-fill Registered Patient --</option>
              {registeredPatients.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.customId || `#${p.id}`}) - {p.mobile || 'No Mobile'}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Patient Name *</label>
            <input 
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium text-slate-800" 
              placeholder="e.g. Ramesh Chandra Verma" 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mobile Number</label>
            <input 
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium text-slate-800" 
              placeholder="+91 98765 43210" 
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Age (Years)</label>
            <input 
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary transition-all font-medium text-slate-800" 
              placeholder="35"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Gender</label>
            <select 
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary transition-all font-medium text-slate-800"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* Doctor & Schedule Details */}
      <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200/80 space-y-4">
        <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand-primary"></span>
          2. Doctor & Schedule
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Doctor</label>
            <select 
              value={doctor}
              onChange={(e) => {
                const nextDoc = e.target.value;
                setDoctor(nextDoc);
                setFees(resolveDoctorFee(nextDoc, doctors));
              }}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary transition-all font-medium text-slate-800"
            >
              {doctors.map((d: any) => (
                <option key={d.id} value={d.name}>{d.name} ({d.spec}) — ₹{d.fee ?? 500}</option>
              ))}
              {doctor && !doctors.some((d: any) => d.name === doctor) && (
                <option value={doctor}>{doctor}</option>
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Department</label>
            <select 
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary transition-all font-medium text-slate-800"
            >
              <option value="General Eye Care">General Eye Care</option>
              <option value="Cataract & Refractive">Cataract & Refractive</option>
              <option value="Retina Services">Retina Services</option>
              <option value="Glaucoma Dept">Glaucoma Dept</option>
              <option value="Cornea Services">Cornea Services</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date</label>
            <input 
              type="date" 
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary transition-all font-medium text-slate-800" 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Time Slot</label>
            <select 
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary transition-all font-medium text-slate-800"
            >
              <option value="09:30 AM">09:30 AM</option>
              <option value="10:30 AM">10:30 AM</option>
              <option value="11:30 AM">11:30 AM</option>
              <option value="12:30 PM">12:30 PM</option>
              <option value="02:30 PM">02:30 PM</option>
              <option value="04:30 PM">04:30 PM</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payment Collection & Payment Mode Section */}
      <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-200/80 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-black text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
            <DollarSign size={16} className="text-emerald-600" />
            3. Fee Collection & Payment Mode
          </label>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
            Required
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">OPD Consultation Fee (INR)</label>
              <span className="text-[10px] font-bold text-emerald-700">Auto-fetched from Doctor Master</span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-slate-400 font-bold text-sm">₹</span>
              <input 
                type="number"
                min="0"
                value={fees}
                onChange={(e) => setFees(Number(e.target.value))}
                className="w-full bg-white pl-8 pr-3 py-3 rounded-xl text-base font-bold text-slate-800 border border-slate-200 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Select Payment Mode *</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {paymentModes.map((mode) => {
                const Icon = mode.icon;
                const isSelected = paymentMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPaymentMode(mode.id)}
                    className={`p-2.5 rounded-xl text-xs font-bold transition-all border flex flex-col items-center justify-center gap-1 text-center ${
                      isSelected 
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20 scale-[1.02]' 
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                    }`}
                  >
                    <Icon size={16} className={isSelected ? 'text-white' : 'text-slate-500'} />
                    <span className="text-[11px] leading-tight">{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Transaction Reference Number if UPI/Card/NetBanking */}
        {paymentMode !== 'Cash' && paymentMode !== 'Pending' && (
          <div className="space-y-1.5 pt-1">
            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
              {paymentMode} Transaction Ref / UPI ID / Auth Code (Optional)
            </label>
            <input 
              value={txnRef}
              onChange={(e) => setTxnRef(e.target.value)}
              className="w-full bg-white rounded-xl p-3 text-xs border border-slate-200 outline-none focus:border-emerald-500 transition-all font-mono"
              placeholder={paymentMode === 'UPI' ? 'e.g. UPI-9012384912' : 'e.g. TXN-88491023'}
            />
          </div>
        )}

        {/* Summary Card */}
        <div className="p-4 bg-white rounded-xl border border-emerald-200 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Payable Amount</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xl font-black text-slate-800">₹ {Number(fees).toFixed(2)}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                paymentMode === 'Pending' 
                  ? 'bg-amber-50 text-amber-700 border-amber-200' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                Mode: {paymentMode}
              </span>
            </div>
          </div>
          <CheckCircle2 size={24} className="text-emerald-500" />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button 
          type="submit"
          className="flex-1 py-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-2xl font-bold shadow-xl shadow-brand-primary/20 text-sm hover:scale-[1.01] active:scale-100 transition-all flex items-center justify-center gap-2"
        >
          <CheckCircle2 size={18} />
          Confirm Appointment & Fee Receipt
        </button>
        <button
          type="button"
          onClick={() => {
            const target = lastReceipt || {
              patientName: patientName.trim() || 'Walk-in Patient',
              time: timeSlot,
              date,
              doctor: doctor || doctors[0]?.name || 'Duty Doctor',
              token: 'PREVIEW',
              age,
              gender,
              fees: Number(fees),
              paymentMode,
              txnRef,
            };
            onShowToken(target);
          }}
          className="px-6 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold shadow-lg shadow-emerald-600/20 text-sm transition-all flex items-center justify-center gap-2"
        >
          <ICONS.Reports size={18} />
          Fee Receipt
        </button>
      </div>
    </form>
  );
}
