import React, { useState, useEffect, useMemo } from 'react';
import { 
  getPatients, savePatient, 
  getBills, saveBill, 
  getAppointments, saveAppointment, 
  getPharmacySales, 
  getDoctors, 
  downloadCSV, parseCSVText, undoLastPatientImport, clearAllDemoData 
} from '../lib/store';
import { parseImportFile, downloadExcel, downloadExcelTemplate, normalizePatientRecord, normalizeBillingRecord, normalizeAppointmentRecord } from '../lib/importUtils';
import { ICONS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Upload, Search, Filter, Calendar, FileSpreadsheet, FileText, RefreshCw, CheckCircle, AlertCircle, Trash2, DollarSign, UserCheck, Stethoscope, RotateCcw } from 'lucide-react';

export function DataManagementHub() {
  // Master Datasets loaded from store
  const [patients, setPatients] = useState<any[]>(() => getPatients());
  const [bills, setBills] = useState<any[]>(() => getBills());
  const [appointments, setAppointments] = useState<any[]>(() => getAppointments());
  const [pharmacySales, setPharmacySales] = useState<any[]>(() => getPharmacySales());
  const [doctors] = useState<any[]>(() => getDoctors());

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState<'ALL' | 'PATIENTS' | 'OPD' | 'IPD' | 'APPOINTMENTS' | 'BILLING'>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [doctorFilter, setDoctorFilter] = useState('ALL');
  const [dateRangePreset, setDateRangePreset] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH' | 'CUSTOM'>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Import Modal & Status
  const [showImportModal, setShowImportModal] = useState(false);
  const [importTarget, setImportTarget] = useState<'PATIENTS' | 'OPD' | 'IPD' | 'APPOINTMENTS' | 'BILLING'>('PATIENTS');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [parsedPreview, setParsedPreview] = useState<any[]>([]);
  const [importStatusMsg, setImportStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sync state with storage events
  const loadAllData = () => {
    setPatients(getPatients());
    setBills(getBills());
    setAppointments(getAppointments());
    setPharmacySales(getPharmacySales());
  };

  useEffect(() => {
    window.addEventListener('storage', loadAllData);
    return () => window.removeEventListener('storage', loadAllData);
  }, []);

  // Consolidate all hospital records into unified data rows with standardized fields
  const unifiedRecords = useMemo(() => {
    const list: any[] = [];

    // 1. Patient Records
    patients.forEach((p: any) => {
      const patientAmt = Number(p.amount || 0);
      const paid = Number(p.paidAmount || (patientAmt > 0 && (p.status === 'Discharged' || p.status === 'Registered') ? patientAmt : 0));
      list.push({
        rawId: p.id,
        id: `PAT-00${p.id}`,
        patientName: p.name,
        module: p.treatment?.toLowerCase().includes('surgery') || p.treatment?.toLowerCase().includes('cataract') ? 'IPD' : 'Patients',
        subType: p.treatment || 'Registration / General',
        doctor: p.doctor || 'Dr. Anita Mehta',
        date: p.date || new Date().toLocaleDateString('en-IN'),
        status: p.status || 'Active',
        billAmount: patientAmt,
        paidAmount: paid,
        dueAmount: Math.max(0, patientAmt - paid),
        paymentMode: p.paymentMode || 'Cash',
        phone: p.mobile || 'N/A',
        details: `Age: ${p.age || '30'} | ${p.gender || 'Male'} | Guardian: ${p.fatherName || 'N/A'}`
      });
    });

    // 2. OPD / IPD / Central Bills
    bills.forEach((b: any) => {
      const isPaid = b.status === 'Completed' || b.status === 'Released' || b.status === 'Paid';
      const amt = Number(b.amount || 0);
      const paid = isPaid ? amt : Number(b.paidAmount || 0);
      list.push({
        rawId: b.id,
        id: b.id,
        patientName: b.patient || 'Walk-in Patient',
        module: b.type === 'IPD' ? 'IPD' : (b.type === 'OPD' ? 'OPD' : 'Billing'),
        subType: `${b.type || 'Central'} Invoice (${b.items || 1} items)`,
        doctor: b.doctor || 'Dr. Sameer Kumar',
        date: b.date || new Date().toLocaleDateString('en-IN'),
        status: b.status || 'Completed',
        billAmount: amt,
        paidAmount: paid,
        dueAmount: Math.max(0, amt - paid),
        paymentMode: b.payment || 'Cash',
        phone: b.mobile || 'N/A',
        details: `Invoice Items: ${b.items || 1} | Payment: ${b.payment || 'Cash'}`
      });
    });

    // 3. Appointments
    appointments.forEach((a: any) => {
      const amt = Number(a.amount || a.fees || 0);
      const isConfirmed = a.status === 'Confirmed' || a.status === 'Completed';
      const paid = isConfirmed ? amt : 0;
      list.push({
        rawId: a.id,
        id: a.id || `APT-${a.patientId || '100'}`,
        patientName: a.patient || 'Scheduled Patient',
        module: 'Appointments',
        subType: `${a.department || 'Ophthalmology'} Visit (${a.time || '10:00 AM'})`,
        doctor: a.doctor || 'Dr. Rajesh Gupta',
        date: a.date || new Date().toISOString().split('T')[0],
        status: a.status || 'Confirmed',
        billAmount: amt,
        paidAmount: paid,
        dueAmount: Math.max(0, amt - paid),
        paymentMode: a.paymentMode || 'Cash',
        phone: a.mobile || 'N/A',
        details: `Dept: ${a.department || 'Eye Care'} | Time Slot: ${a.time || '10:00 AM'}`
      });
    });

    // 4. Pharmacy Sales
    pharmacySales.forEach((ps: any) => {
      const amt = Number(ps.total || 0);
      list.push({
        rawId: ps.billNo,
        id: ps.billNo,
        patientName: ps.patient || 'Pharmacy Customer',
        module: 'Billing',
        subType: 'Pharmacy Counter Sale',
        doctor: 'Pharmacy OTC',
        date: ps.date || new Date().toLocaleDateString('en-IN'),
        status: ps.status || 'Completed',
        billAmount: amt,
        paidAmount: amt,
        dueAmount: 0,
        paymentMode: ps.payment || 'UPI',
        phone: 'N/A',
        details: `Pharmacy Bill | Time: ${ps.time || 'N/A'}`
      });
    });

    return list;
  }, [patients, bills, appointments, pharmacySales]);

  // Apply Search, Module, Date & Status filters
  const filteredRecords = useMemo(() => {
    return unifiedRecords.filter((rec) => {
      // 1. Module filter
      if (selectedModule !== 'ALL') {
        if (selectedModule === 'OPD' && rec.module !== 'OPD' && !rec.subType?.toLowerCase().includes('opd')) return false;
        if (selectedModule === 'IPD' && rec.module !== 'IPD' && !rec.subType?.toLowerCase().includes('ipd')) return false;
        if (selectedModule === 'PATIENTS' && rec.module !== 'Patients') return false;
        if (selectedModule === 'APPOINTMENTS' && rec.module !== 'Appointments') return false;
        if (selectedModule === 'BILLING') {
          // Include all billing transactions across Billing, OPD, IPD, Pharmacy, and Patients
          const isBillingRecord = ['Billing', 'OPD', 'IPD'].includes(rec.module) || 
            (rec.billAmount && rec.billAmount > 0) || 
            rec.subType?.toLowerCase().includes('invoice') || 
            rec.subType?.toLowerCase().includes('sale') || 
            rec.subType?.toLowerCase().includes('bill');
          if (!isBillingRecord) return false;
        }
      }

      // 2. Search search text match
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase().trim();
        const matchesName = (rec.patientName || '').toLowerCase().includes(query);
        const matchesId = (rec.id || '').toLowerCase().includes(query);
        const matchesRawId = (rec.rawId || '').toString().toLowerCase().includes(query);
        const matchesDoctor = (rec.doctor || '').toLowerCase().includes(query);
        const matchesSubType = (rec.subType || '').toLowerCase().includes(query);
        const matchesPhone = (rec.phone || '').toLowerCase().includes(query);
        const matchesPayment = (rec.paymentMode || '').toLowerCase().includes(query);
        const matchesStatus = (rec.status || '').toLowerCase().includes(query);
        const matchesDetails = (rec.details || '').toLowerCase().includes(query);
        
        if (!matchesName && !matchesId && !matchesRawId && !matchesDoctor && !matchesSubType && !matchesPhone && !matchesPayment && !matchesStatus && !matchesDetails) {
          return false;
        }
      }

      // 3. Status Filter
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'PAID' && rec.dueAmount > 0) return false;
        if (statusFilter === 'DUE' && rec.dueAmount <= 0) return false;
        if (statusFilter === 'CONFIRMED' && !['Confirmed', 'Completed', 'Released', 'Discharged'].includes(rec.status)) return false;
        if (statusFilter === 'PENDING' && !['Pending', 'Draft', 'Active', 'In Queue'].includes(rec.status)) return false;
      }

      // 4. Doctor Filter
      if (doctorFilter !== 'ALL' && !(rec.doctor || '').toLowerCase().includes(doctorFilter.toLowerCase())) {
        return false;
      }

      // 5. Date Filter Range
      if (dateRangePreset !== 'ALL') {
        const parseDateVal = (dStr: any) => {
          if (!dStr) return null;
          if (typeof dStr === 'string' && dStr.includes('/')) {
            const parts = dStr.split('/');
            if (parts.length === 3) {
              const p1 = parseInt(parts[0], 10);
              const p2 = parseInt(parts[1], 10);
              const p3 = parseInt(parts[2], 10);
              if (p1 > 12) return new Date(p3, p2 - 1, p1);
              return new Date(p3, p1 - 1, p2);
            }
          }
          const dt = new Date(dStr);
          return isNaN(dt.getTime()) ? null : dt;
        };

        const recDate = parseDateVal(rec.date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (recDate) {
          if (dateRangePreset === 'TODAY') {
            if (recDate.toDateString() !== today.toDateString()) return false;
          } else if (dateRangePreset === 'WEEK') {
            const sevenDaysAgo = new Date(today);
            sevenDaysAgo.setDate(today.getDate() - 7);
            if (recDate < sevenDaysAgo) return false;
          } else if (dateRangePreset === 'MONTH') {
            const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            if (recDate < firstDayOfMonth) return false;
          } else if (dateRangePreset === 'CUSTOM') {
            if (fromDate) {
              const fDate = new Date(fromDate);
              if (recDate < fDate) return false;
            }
            if (toDate) {
              const tDate = new Date(toDate);
              tDate.setHours(23, 59, 59, 999);
              if (recDate > tDate) return false;
            }
          }
        }
      }

      return true;
    });
  }, [unifiedRecords, selectedModule, searchTerm, statusFilter, doctorFilter, dateRangePreset, fromDate, toDate]);

  // Aggregate Financial Statistics on currently filtered records!
  const financialSummary = useMemo(() => {
    const totalBilled = filteredRecords.reduce((sum, r) => sum + r.billAmount, 0);
    const totalPaid = filteredRecords.reduce((sum, r) => sum + r.paidAmount, 0);
    const totalDue = filteredRecords.reduce((sum, r) => sum + r.dueAmount, 0);
    const opdTotal = filteredRecords.filter(r => r.module === 'OPD').reduce((sum, r) => sum + r.billAmount, 0);
    const ipdTotal = filteredRecords.filter(r => r.module === 'IPD').reduce((sum, r) => sum + r.billAmount, 0);
    const billingTotal = filteredRecords.filter(r => r.module === 'Billing').reduce((sum, r) => sum + r.billAmount, 0);
    const appointmentsTotal = filteredRecords.filter(r => r.module === 'Appointments').reduce((sum, r) => sum + r.billAmount, 0);

    return {
      totalBilled,
      totalPaid,
      totalDue,
      count: filteredRecords.length,
      opdTotal,
      ipdTotal,
      billingTotal,
      appointmentsTotal
    };
  }, [filteredRecords]);

  // Export Filtered CSV
  const handleExportFilteredCSV = () => {
    const headers = [
      'Record ID', 'Patient Name', 'Module / Dept', 'Sub Type / Description', 
      'Attending Doctor', 'Date', 'Status', 'Billed Amount (INR)', 
      'Paid Amount (INR)', 'Due Balance (INR)', 'Payment Mode', 'Contact Phone'
    ];

    const rows = filteredRecords.map(r => [
      r.id,
      r.patientName,
      r.module,
      r.subType,
      r.doctor,
      r.date,
      r.status,
      r.billAmount,
      r.paidAmount,
      r.dueAmount,
      r.paymentMode,
      r.phone
    ]);

    const moduleLabel = selectedModule === 'ALL' ? 'hospital_all_records' : selectedModule.toLowerCase();
    const fileName = `anand_hospital_${moduleLabel}_${new Date().toISOString().split('T')[0]}`;
    downloadCSV(fileName, headers, rows);
  };

  // Export Filtered Excel (.xlsx)
  const handleExportFilteredExcel = () => {
    const headers = [
      'Record ID', 'Patient Name', 'Module / Dept', 'Sub Type / Description', 
      'Attending Doctor', 'Date', 'Status', 'Billed Amount (INR)', 
      'Paid Amount (INR)', 'Due Balance (INR)', 'Payment Mode', 'Contact Phone'
    ];

    const rows = filteredRecords.map(r => [
      r.id,
      r.patientName,
      r.module,
      r.subType,
      r.doctor,
      r.date,
      r.status,
      r.billAmount,
      r.paidAmount,
      r.dueAmount,
      r.paymentMode,
      r.phone
    ]);

    const moduleLabel = selectedModule === 'ALL' ? 'hospital_all_records' : selectedModule.toLowerCase();
    const fileName = `anand_hospital_${moduleLabel}_${new Date().toISOString().split('T')[0]}`;
    downloadExcel(fileName, selectedModule, headers, rows);
  };

  // Download Sample Import Template
  const handleDownloadTemplate = (type: string, format: 'excel' | 'csv' = 'excel') => {
    if (format === 'excel') {
      downloadExcelTemplate(type);
      return;
    }
    let headers: string[] = [];
    let sampleRow: (string | number)[] = [];

    if (type === 'PATIENTS') {
      headers = ['Patient Name', 'Age', 'Gender', 'Contact Phone', 'Guardian Details', 'Treatment / Dept', 'Date', 'Aadhar Card', 'Address'];
      sampleRow = ['Vijay Shankar', 45, 'Male', '+91 98123 45678', 'Son of K. Shankar', 'Cataract OPD', new Date().toLocaleDateString('en-IN'), '1234 5678 9012', 'Bansi Road, Basti'];
    } else if (type === 'OPD' || type === 'BILLING') {
      headers = ['Bill ID', 'Patient Name', 'Department / Type', 'Date', 'Items Count', 'Total Amount', 'Status', 'Payment Mode'];
      sampleRow = [`B-${Math.floor(Math.random() * 9000 + 1000)}`, 'Anil Kapoor', 'OPD', new Date().toLocaleDateString('en-IN'), 2, 850, 'Completed', 'Cash'];
    } else if (type === 'IPD') {
      headers = ['Admission ID', 'Patient Name', 'Doctor', 'Ward Room', 'Admission Date', 'Total Amount', 'Paid Amount', 'Status'];
      sampleRow = [`IPD-${Math.floor(Math.random() * 900 + 100)}`, 'Sita Devi', 'Dr. Sameer Kumar', 'Deluxe-01', new Date().toLocaleDateString('en-IN'), 35000, 30000, 'Active'];
    } else if (type === 'APPOINTMENTS') {
      headers = ['Appointment ID', 'Patient Name', 'Doctor Name', 'Department', 'Date', 'Time Slot', 'Fee Amount', 'Status'];
      sampleRow = [`APT-${Math.floor(Math.random() * 900 + 100)}`, 'Rakesh Verma', 'Dr. Anita Mehta', 'Retina Services', new Date().toLocaleDateString('en-IN'), '11:00 AM', 500, 'Confirmed'];
    }

    downloadCSV(`sample_${type.toLowerCase()}_import_template`, headers, [sampleRow]);
  };

  // File Upload Handler (Excel / PDF / CSV / JSON)
  const [detectedFormat, setDetectedFormat] = useState<string>('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    setImportStatusMsg({ type: 'info', text: `Processing ${file.name}...` });

    try {
      const { data, fileType } = await parseImportFile(file);
      setParsedPreview(data);
      setDetectedFormat(fileType);
      setImportStatusMsg({ 
        type: 'success', 
        text: `Parsed ${data.length} records from ${fileType.toUpperCase()} file.` 
      });
    } catch (err: any) {
      setParsedPreview([]);
      setImportStatusMsg({ type: 'error', text: `Failed to parse file: ${err.message}` });
    }
  };

  // Execute Import into Store
  const handleExecuteImport = () => {
    if (!parsedPreview || parsedPreview.length === 0) {
      setImportStatusMsg({ type: 'error', text: 'No records found in the uploaded file to import.' });
      return;
    }

    try {
      let importedCount = 0;

      if (importTarget === 'PATIENTS') {
        const current = getPatients();
        localStorage.setItem('hospital_patients_backup', JSON.stringify(current));
        parsedPreview.forEach((row: any, idx: number) => {
          const newP = normalizePatientRecord(row, idx);
          savePatient(newP);
          importedCount++;
        });
      } else if (importTarget === 'BILLING' || importTarget === 'IPD') {
        parsedPreview.forEach((row: any, idx: number) => {
          const newB = normalizeBillingRecord(row, idx, importTarget);
          saveBill(newB);
          importedCount++;
        });
      } else if (importTarget === 'APPOINTMENTS' || importTarget === 'OPD') {
        parsedPreview.forEach((row: any, idx: number) => {
          const newA = normalizeAppointmentRecord(row, idx);
          saveAppointment(newA);
          
          // Also generate matching billing record for OPD fees
          const newB = {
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
          };
          saveBill(newB);
          importedCount++;
        });
      }

      loadAllData();
      setImportStatusMsg({ type: 'success', text: `Successfully imported ${importedCount} ${importTarget} records into system!` });
      setTimeout(() => {
        setShowImportModal(false);
        setImportFile(null);
        setParsedPreview([]);
        setImportStatusMsg(null);
      }, 1800);

    } catch (err: any) {
      setImportStatusMsg({ type: 'error', text: `Error processing import: ${err.message}` });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-brand-primary p-6 md:p-8 rounded-3xl text-white shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-wider text-brand-secondary border border-white/10">
              Central Data Management & Financial Analytics
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black font-display tracking-tight">Import, Download & Search Hospital Records</h2>
          <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Manage Patient details, OPD visits, IPD admissions, Appointments, and Billing & Payments. Apply real-time search and custom date filters to analyze live bill amounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={() => setShowImportModal(true)}
            className="px-5 py-3 bg-white text-slate-800 rounded-2xl text-xs font-bold hover:bg-slate-100 transition-all shadow-lg flex items-center gap-2 group"
          >
            <Upload size={16} className="text-brand-primary group-hover:scale-110 transition-transform" />
            Import Excel / PDF / CSV
          </button>

          <button 
            onClick={() => {
              if (window.confirm('⚠️ Are you sure you want to clear ALL demo/old data across Patients, Bills, Appointments, Pharmacy, and IPD? This will remove all test records.')) {
                clearAllDemoData();
                loadAllData();
                setImportStatusMsg({ type: 'success', text: '🧹 All demo and old records cleared successfully! System is clean.' });
                setTimeout(() => setImportStatusMsg(null), 4000);
              }
            }}
            className="px-5 py-3 bg-rose-600 text-white rounded-2xl text-xs font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-600/20 flex items-center gap-2"
            title="Clear all old and dummy records from local storage"
          >
            <Trash2 size={16} />
            Clear All Demo Records
          </button>

          <button 
            onClick={handleExportFilteredExcel}
            className="px-5 py-3 bg-emerald-600 text-white rounded-2xl text-xs font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2"
            title="Download current filtered records as Excel (.xlsx) file"
          >
            <FileSpreadsheet size={16} />
            Export Excel (.xlsx)
          </button>
          
          <button 
            onClick={handleExportFilteredCSV}
            className="px-5 py-3 bg-slate-700 text-white rounded-2xl text-xs font-bold hover:bg-slate-800 transition-all shadow-lg flex items-center gap-2"
            title="Download current filtered records as CSV file"
          >
            <Download size={16} />
            Export CSV ({financialSummary.count})
          </button>
        </div>
      </div>

      {/* Dynamic Financial Amount Displays against Active Search / Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:border-brand-primary/40 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3 gap-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">Filtered Billed Amount</p>
            <div className="p-2 bg-brand-primary/10 rounded-xl text-brand-primary shrink-0">
              <DollarSign size={18} />
            </div>
          </div>
          <p className="text-xl sm:text-2xl lg:text-xl xl:text-2xl font-black text-slate-800 font-display tracking-tight truncate">
            ₹ {financialSummary.totalBilled.toLocaleString('en-IN')}.00
          </p>
          <p className="text-[11px] text-slate-500 mt-2 font-medium line-clamp-2">
            Sum of all billed services matching active filters ({financialSummary.count} records)
          </p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:border-emerald-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3 gap-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">Total Collected / Paid</p>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600 shrink-0">
              <CheckCircle size={18} />
            </div>
          </div>
          <p className="text-xl sm:text-2xl lg:text-xl xl:text-2xl font-black text-emerald-600 font-display tracking-tight truncate">
            ₹ {financialSummary.totalPaid.toLocaleString('en-IN')}.00
          </p>
          <p className="text-[11px] text-slate-500 mt-2 font-medium line-clamp-2">
            Realized hospital revenue collected in cash, UPI, or card
          </p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:border-rose-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3 gap-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">Outstanding / Due Balance</p>
            <div className="p-2 bg-rose-50 rounded-xl text-rose-500 shrink-0">
              <AlertCircle size={18} />
            </div>
          </div>
          <p className="text-xl sm:text-2xl lg:text-xl xl:text-2xl font-black text-rose-500 font-display tracking-tight truncate">
            ₹ {financialSummary.totalDue.toLocaleString('en-IN')}.00
          </p>
          <p className="text-[11px] text-slate-500 mt-2 font-medium line-clamp-2">
            Pending dues to be collected from patients or insurance
          </p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:border-indigo-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3 gap-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">Matching Records</p>
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600 shrink-0">
              <UserCheck size={18} />
            </div>
          </div>
          <p className="text-xl sm:text-2xl lg:text-xl xl:text-2xl font-black text-indigo-600 font-display tracking-tight truncate">
            {financialSummary.count} <span className="text-xs font-normal text-slate-400">entries</span>
          </p>
          <div className="flex items-center gap-1.5 mt-2 text-[10px] font-bold text-slate-500 overflow-x-auto whitespace-nowrap">
            <span className="bg-sky-50 text-sky-700 px-2 py-0.5 rounded shrink-0">OPD: ₹{financialSummary.opdTotal.toLocaleString()}</span>
            <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded shrink-0">IPD: ₹{financialSummary.ipdTotal.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar Toolbar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
        {/* Module Selection Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'ALL', label: 'All Modules' },
              { id: 'PATIENTS', label: 'Patients' },
              { id: 'OPD', label: 'OPD Details' },
              { id: 'IPD', label: 'IPD Admissions' },
              { id: 'APPOINTMENTS', label: 'Appointments' },
              { id: 'BILLING', label: 'Billing & Payments' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedModule(m.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  selectedModule === m.id 
                    ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/20' 
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>Showing {filteredRecords.length} of {unifiedRecords.length} total entries</span>
          </div>
        </div>

        {/* Search, Date Presets & Advanced Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Main Search Input */}
          <div className="md:col-span-4 flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search Name, ID, Mobile, Doctor, Bill No..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    // Triggers search implicitly on state change
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl py-2.5 pl-10 pr-12 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 transition-all"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')} 
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  Clear
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                // Focus / confirm active search term
              }}
              className="px-4 py-2.5 bg-brand-primary text-white font-bold rounded-2xl text-xs hover:bg-brand-secondary transition-all shadow-md shadow-brand-primary/20 flex items-center gap-1 shrink-0"
            >
              <Search size={14} />
              Search
            </button>
          </div>

          {/* Date Range Presets */}
          <div className="md:col-span-3 flex items-center gap-2 bg-slate-50 p-1 rounded-2xl border border-slate-200/80">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'TODAY', label: 'Today' },
              { id: 'WEEK', label: '7 Days' },
              { id: 'MONTH', label: 'Month' },
              { id: 'CUSTOM', label: 'Custom' },
            ].map((d) => (
              <button
                key={d.id}
                onClick={() => setDateRangePreset(d.id as any)}
                className={`flex-1 py-1.5 rounded-xl text-[10px] font-bold transition-all ${
                  dateRangePreset === d.id ? 'bg-white text-brand-primary shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="md:col-span-2">
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl py-2.5 px-3 text-xs font-bold text-slate-700 outline-none focus:bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="PAID">Fully Paid (Completed)</option>
              <option value="DUE">Outstanding / Due Balance</option>
              <option value="CONFIRMED">Confirmed / Released</option>
              <option value="PENDING">Pending / Draft / Active</option>
            </select>
          </div>

          {/* Doctor Filter */}
          <div className="md:col-span-3">
            <select 
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl py-2.5 px-3 text-xs font-bold text-slate-700 outline-none focus:bg-white"
            >
              <option value="ALL">All Attending Doctors</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.name}>{doc.name} ({doc.spec})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom Date Pickers if CUSTOM selected */}
        {dateRangePreset === 'CUSTOM' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">From Date:</label>
              <input 
                type="date" 
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">To Date:</label>
              <input 
                type="date" 
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
              />
            </div>
            <button 
              onClick={() => { setFromDate(''); setToDate(''); }}
              className="text-xs text-rose-500 font-bold hover:underline"
            >
              Reset Range
            </button>
          </motion.div>
        )}
      </div>

      {/* Main Filtered Records Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="text-brand-primary" size={20} />
            <h3 className="font-bold text-slate-800 text-sm">
              Hospital Master Register ({filteredRecords.length} Results)
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-500">
              Active Total: <span className="text-brand-primary font-black">₹{financialSummary.totalBilled.toLocaleString('en-IN')}.00</span>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 py-3.5">Record ID</th>
                <th className="px-4 py-3.5">Patient Details</th>
                <th className="px-4 py-3.5">Module / Type</th>
                <th className="px-4 py-3.5">Doctor & Service</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5 text-right">Bill Amount</th>
                <th className="px-4 py-3.5 text-right">Paid</th>
                <th className="px-4 py-3.5 text-right">Due Balance</th>
                <th className="px-6 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRecords.map((rec, idx) => (
                <tr key={`${rec.id}-${idx}`} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-4 font-mono font-bold text-slate-600">
                    {rec.id}
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-bold text-slate-800">{rec.patientName}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{rec.details}</p>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                      rec.module === 'IPD' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                      rec.module === 'OPD' ? 'bg-sky-50 text-sky-700 border border-sky-100' :
                      rec.module === 'Patients' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                      rec.module === 'Appointments' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                      'bg-amber-50 text-amber-700 border border-amber-100'
                    }`}>
                      {rec.module}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-700">{rec.doctor}</p>
                    <p className="text-[10px] text-slate-400">{rec.subType}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-500 font-mono text-[11px]">
                    {rec.date}
                  </td>
                  <td className="px-4 py-4 text-right font-black text-slate-800 font-mono">
                    ₹ {rec.billAmount.toLocaleString('en-IN')}.00
                  </td>
                  <td className="px-4 py-4 text-right font-bold text-emerald-600 font-mono">
                    ₹ {rec.paidAmount.toLocaleString('en-IN')}.00
                  </td>
                  <td className="px-4 py-4 text-right font-bold font-mono">
                    {rec.dueAmount > 0 ? (
                      <span className="text-rose-600">₹ {rec.dueAmount.toLocaleString('en-IN')}.00</span>
                    ) : (
                      <span className="text-slate-300">₹ 0.00</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      rec.status === 'Completed' || rec.status === 'Released' || rec.status === 'Discharged' || rec.status === 'Confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {rec.status}
                    </span>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center text-slate-400 italic">
                    <Search className="mx-auto mb-3 text-slate-300" size={32} />
                    <p className="text-sm font-semibold">No records match your active search and filter criteria.</p>
                    <p className="text-xs text-slate-400 mt-1">Try clearing search terms or selecting "All Modules" / "All Time".</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Import Modal */}
      <AnimatePresence>
        {showImportModal && (
          <div className="fixed inset-0 z-[300] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-xl p-6 md:p-8 shadow-2xl border border-slate-100"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Import Patient & Hospital Records</h3>
                  <p className="text-xs text-slate-500">Batch import Excel (.xlsx), PDF (.pdf), CSV, or JSON documents into hospital database</p>
                </div>
                <button 
                  onClick={() => setShowImportModal(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400"
                >
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>

              {/* Step 1: Select Target Dataset Module */}
              <div className="space-y-4 mb-6">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">1. Select Target Category</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {[
                    { id: 'PATIENTS', label: 'Patient Details' },
                    { id: 'OPD', label: 'OPD Registrations' },
                    { id: 'IPD', label: 'IPD Admissions' },
                    { id: 'APPOINTMENTS', label: 'Appointments' },
                    { id: 'BILLING', label: 'Billing & Payments' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setImportTarget(t.id as any)}
                      className={`p-3 rounded-2xl text-xs font-bold border text-left transition-all ${
                        importTarget === t.id 
                          ? 'border-brand-primary bg-brand-primary/5 text-brand-primary shadow-sm' 
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                  <span className="text-slate-400 font-medium">Download sample import template:</span>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleDownloadTemplate(importTarget, 'excel')}
                      className="text-emerald-600 font-bold hover:underline flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100"
                    >
                      <FileSpreadsheet size={13} />
                      Excel Template (.xlsx)
                    </button>
                    <button 
                      onClick={() => handleDownloadTemplate(importTarget, 'csv')}
                      className="text-slate-600 font-bold hover:underline flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200"
                    >
                      <Download size={13} />
                      CSV Template
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 2: File Dropzone */}
              <div className="space-y-4 mb-6">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">2. Select File (Excel, PDF, CSV, or JSON)</label>
                <div className="border-2 border-dashed border-slate-200 hover:border-brand-primary rounded-3xl p-6 text-center cursor-pointer transition-all bg-slate-50/50 relative">
                  <input 
                    type="file" 
                    accept=".xlsx, .xls, .pdf, .csv, .json"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex items-center justify-center gap-2 mb-2 text-slate-400">
                    <FileSpreadsheet size={28} className="text-emerald-600" />
                    <FileText size={28} className="text-rose-500" />
                    <Upload size={28} className="text-brand-primary" />
                  </div>
                  {importFile ? (
                    <div>
                      <div className="flex items-center justify-center gap-2">
                        <p className="text-sm font-bold text-brand-primary">{importFile.name}</p>
                        {detectedFormat && (
                          <span className="px-2 py-0.5 bg-brand-primary/10 text-brand-primary font-mono text-[10px] font-black rounded uppercase">
                            {detectedFormat}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{(importFile.size / 1024).toFixed(1)} KB • {parsedPreview.length} records parsed</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-bold text-slate-700">Click or drag Excel (.xlsx), PDF (.pdf), CSV, or JSON file here</p>
                      <p className="text-[10px] text-slate-400 mt-1">Auto-detects columns and formats automatically</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Message */}
              {importStatusMsg && (
                <div className={`p-4 rounded-2xl text-xs font-bold mb-6 flex items-center gap-2 ${
                  importStatusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  {importStatusMsg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  {importStatusMsg.text}
                </div>
              )}

              {/* Parsed Preview */}
              {parsedPreview.length > 0 && (
                <div className="mb-6 max-h-32 overflow-y-auto bg-slate-50 p-3 rounded-2xl border border-slate-200 text-[10px] font-mono">
                  <p className="font-bold text-slate-600 mb-1 uppercase">Sample Parsed Record (1 of {parsedPreview.length}):</p>
                  <pre className="text-slate-700 whitespace-pre-wrap">{JSON.stringify(parsedPreview[0], null, 2)}</pre>
                </div>
              )}

              {/* Modal Action Buttons */}
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowImportModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-xs text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  disabled={!parsedPreview || parsedPreview.length === 0}
                  onClick={handleExecuteImport}
                  className="flex-1 py-3 bg-brand-primary text-white rounded-xl font-bold text-xs shadow-lg shadow-brand-primary/20 disabled:opacity-50 hover:bg-brand-primary/90 transition-all"
                >
                  Confirm & Batch Import ({parsedPreview.length})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
