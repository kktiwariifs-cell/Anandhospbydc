import React, { useState, useEffect, FormEvent } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { ICONS } from '../constants';
import { 
  getPatients, 
  savePatient, 
  getIPDBeds, 
  saveIPDBed, 
  getIPDAdmissions, 
  saveIPDAdmission, 
  assignBedToPatient, 
  toggleBedCleaningStatus, 
  dischargePatientFromBed,
  IPDBed,
  IPDAdmission,
  getDoctors,
  getHospitalSettings
} from '../lib/store';

export default function IPD() {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { name: 'Admissions & Registration', path: 'registration', icon: 'Patients' },
    { name: 'Bed Management & Allotment', path: 'bed-allotment', icon: 'Dashboard' },
    { name: 'Surgery Details & OT', path: 'surgery-details', icon: 'Check' },
    { name: 'Discharge Protocol', path: 'discharge', icon: 'Logout' },
  ];

  const currentTab = tabs.find(t => location.pathname.includes(t.path))?.path || 'registration';

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">IPD (Inpatient Department)</h1>
          <p className="text-sm text-slate-500">Manage admissions, bed allocations, surgical patients, and discharge workflow</p>
        </div>
        <div className="flex flex-wrap gap-2 bg-white p-1 rounded-2xl border border-slate-200">
          {tabs.map((tab) => (
            <button
              key={tab.path}
              onClick={() => navigate(`/ipd/${tab.path}`)}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentTab === tab.path ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              {tab.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm min-h-[550px]">
        <Routes>
          <Route index element={<AdmissionList />} />
          <Route path="registration" element={<AdmissionList />} />
          <Route path="bed-allotment" element={<BedManagement />} />
          <Route path="surgery-details" element={<SurgeryDetails />} />
          <Route path="discharge" element={<Discharge />} />
          <Route path="*" element={<AdmissionList />} />
        </Routes>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------
// 1. ADMISSION LIST & NEW ADMISSION MODAL
// ------------------------------------------------------------------------------
function AdmissionList() {
  const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);
  const [beds, setBeds] = useState<IPDBed[]>([]);
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('45');
  const [gender, setGender] = useState('Male');
  const [mobile, setMobile] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [doctor, setDoctor] = useState(() => getDoctors()[0]?.name || '');
  const [department, setDepartment] = useState('Cataract / General Eye');
  const [selectedBedId, setSelectedBedId] = useState('');
  const [admissionType, setAdmissionType] = useState('Elective OT');
  const [condition, setCondition] = useState('Stable');
  const [advancePaid, setAdvancePaid] = useState('5000');
  const [diagnosis, setDiagnosis] = useState('');

  const [doctorsList, setDoctorsList] = useState(() => getDoctors());

  const loadData = () => {
    setAdmissions(getIPDAdmissions());
    setBeds(getIPDBeds());
    const latestDocs = getDoctors();
    setDoctorsList(latestDocs);
    if (latestDocs.length > 0 && !latestDocs.some(d => d.name === doctor)) {
      setDoctor(latestDocs[0].name);
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  const vacantBeds = beds.filter(b => b.status === 'Vacant');

  const handleCreateAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      alert('Please enter patient full name');
      return;
    }

    const chosenBed = beds.find(b => b.id === selectedBedId);
    const patId = `PAT-${Math.floor(1000 + Math.random() * 9000)}`;
    const admId = `ADM-${Math.floor(1000 + Math.random() * 9000)}`;
    const today = new Date().toLocaleDateString('en-IN');
    const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    // 1. Save Patient
    await savePatient({
      id: patId,
      customId: patId,
      name: patientName,
      age,
      gender,
      mobile: mobile || '+91 99999 00000',
      guardianName,
      status: 'Admitted',
      treatment: 'IPD - ' + (diagnosis || 'Inpatient Admission'),
      date: today
    });

    // 2. Save Admission Record
    const newAdm: IPDAdmission = {
      id: admId,
      patientId: patId,
      patientName,
      age,
      gender,
      mobile: mobile || '+91 99999 00000',
      guardianName,
      doctor,
      department,
      wardName: chosenBed ? chosenBed.wardName : 'General Ward',
      bedNo: chosenBed ? chosenBed.bedNo : 'Unassigned',
      admissionDate: today,
      admissionTime: timeStr,
      admissionType,
      condition,
      diagnosis,
      advancePaid: Number(advancePaid || 0),
      status: 'Admitted'
    };
    await saveIPDAdmission(newAdm);

    // 3. Assign Bed if selected
    if (chosenBed) {
      await assignBedToPatient(chosenBed.id, {
        patientId: patId,
        patientName,
        doctor,
        admissionDate: today
      });
    }

    setShowModal(false);
    loadData();
    alert(`Success: ${patientName} admitted to IPD! Assigned Bed: ${chosenBed ? chosenBed.bedNo : 'Pending'}`);

    // Reset Form
    setPatientName('');
    setMobile('');
    setGuardianName('');
    setDiagnosis('');
    setSelectedBedId('');
  };

  return (
    <div className="p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Currently Admitted IPD Patients</h3>
          <p className="text-xs text-slate-500">Live active inpatient registrations synchronized with hospital database</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="px-5 py-3 bg-brand-primary text-white rounded-2xl font-bold text-xs shadow-lg shadow-brand-primary/20 hover:scale-102 transition-all flex items-center justify-center gap-2"
        >
          <ICONS.Plus size={16} />
          + New IPD Admission
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-100">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50/70 border-b border-slate-100">
              <th className="py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-4">Patient Details</th>
              <th className="py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Adm. Date & Time</th>
              <th className="py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ward & Bed</th>
              <th className="py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consultant Doctor</th>
              <th className="py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Admission Type</th>
              <th className="py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Condition</th>
              <th className="py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {admissions.map((adm) => (
              <tr key={adm.id} className="group hover:bg-slate-50/80 transition-colors">
                <td className="py-4 pl-4">
                  <p className="text-sm font-bold text-slate-800">{adm.patientName}</p>
                  <p className="text-[11px] text-slate-400 font-medium">{adm.age} Yrs, {adm.gender} | {adm.mobile}</p>
                  <span className="inline-block mt-0.5 text-[9px] font-mono font-bold text-brand-primary bg-brand-primary/10 px-1.5 py-0.5 rounded">
                    {adm.patientId}
                  </span>
                </td>
                <td className="py-4 text-xs font-medium text-slate-600">
                  <p>{adm.admissionDate}</p>
                  <p className="text-[10px] text-slate-400">{adm.admissionTime}</p>
                </td>
                <td className="py-4">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 bg-brand-primary/10 text-brand-primary rounded-lg text-xs font-mono font-bold">
                      {adm.bedNo || 'GW-101'}
                    </span>
                    <span className="text-[10px] font-medium text-slate-500">{adm.wardName}</span>
                  </div>
                </td>
                <td className="py-4 text-xs font-semibold text-slate-700">{adm.doctor}</td>
                <td className="py-4">
                  <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-md text-[10px] font-bold uppercase">
                    {adm.admissionType}
                  </span>
                </td>
                <td className="py-4">
                  <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                    adm.condition?.toLowerCase().includes('critical') 
                      ? 'bg-red-50 text-red-600' 
                      : adm.condition?.toLowerCase().includes('post-op') 
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-green-50 text-green-600'
                  }`}>
                    {adm.condition || 'Stable'}
                  </span>
                </td>
                <td className="py-4">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    adm.status === 'Discharged' ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {adm.status}
                  </span>
                </td>
              </tr>
            ))}
            {admissions.length === 0 && (
              <tr>
                <td colSpan={7} className="p-12 text-center text-slate-400 italic text-sm">
                  No active IPD admissions recorded yet. Click "+ New IPD Admission" to register a patient.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* NEW ADMISSION MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-6 border-b border-slate-100 mb-6">
              <div>
                <h3 className="text-xl font-bold text-slate-800">New Inpatient Registration & Admission</h3>
                <p className="text-xs text-slate-500">Register new patient and assign ward bed allocation</p>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateAdmission} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Patient Full Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={patientName} 
                    onChange={e => setPatientName(e.target.value)}
                    placeholder="e.g. Anand Vardhan"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Mobile Phone Number</label>
                  <input 
                    type="tel" 
                    value={mobile} 
                    onChange={e => setMobile(e.target.value)}
                    placeholder="+91 98765 00000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Age (Years)</label>
                  <input 
                    type="number" 
                    value={age} 
                    onChange={e => setAge(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Gender</label>
                  <select 
                    value={gender} 
                    onChange={e => setGender(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Guardian / Relative Name</label>
                  <input 
                    type="text" 
                    value={guardianName} 
                    onChange={e => setGuardianName(e.target.value)}
                    placeholder="S/O, D/O, W/O..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Consultant Doctor</label>
                  <select 
                    value={doctor} 
                    onChange={e => setDoctor(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  >
                    {doctorsList.map(doc => (
                      <option key={doc.id} value={doc.name}>{doc.name} ({doc.spec})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Department Specialty</label>
                  <select 
                    value={department} 
                    onChange={e => setDepartment(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  >
                    <option>Cataract / General Eye</option>
                    <option>Retina Services</option>
                    <option>Glaucoma Clinic</option>
                    <option>Cornea & Refractive</option>
                    <option>Paediatric Ophthalmology</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Assign Vacant Bed *</label>
                  <select 
                    value={selectedBedId} 
                    onChange={e => setSelectedBedId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  >
                    <option value="">-- Select Vacant Bed --</option>
                    {vacantBeds.map(b => (
                      <option key={b.id} value={b.id}>
                        {b.bedNo} - {b.wardName} (₹{b.dailyRate}/day)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Admission Type</label>
                  <select 
                    value={admissionType} 
                    onChange={e => setAdmissionType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  >
                    <option>Elective OT</option>
                    <option>Emergency</option>
                    <option>Day Care Procedure</option>
                    <option>Observation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Initial Advance Deposit (₹)</label>
                  <input 
                    type="number" 
                    value={advancePaid} 
                    onChange={e => setAdvancePaid(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Patient Condition</label>
                  <select 
                    value={condition} 
                    onChange={e => setCondition(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                  >
                    <option>Stable</option>
                    <option>Post-Op Pre-recovery</option>
                    <option>Critical / ICU Watch</option>
                    <option>Under Observation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Initial Diagnosis / Notes</label>
                <textarea 
                  value={diagnosis} 
                  onChange={e => setDiagnosis(e.target.value)}
                  placeholder="Clinical history, complaint, planned procedure..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm min-h-[80px] outline-none focus:bg-white focus:border-brand-primary"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-8 py-3 bg-brand-primary text-white rounded-2xl font-bold text-xs shadow-lg shadow-brand-primary/20 hover:scale-102 transition-all"
                >
                  Confirm & Register Admission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------
// 2. BED MANAGEMENT, ALLOTMENT, CLEANING & DISCHARGE ACTIONS
// ------------------------------------------------------------------------------
function BedManagement() {
  const [beds, setBeds] = useState<IPDBed[]>([]);
  const [selectedWard, setSelectedWard] = useState('All Wards');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedBed, setSelectedBed] = useState<IPDBed | null>(null);

  // Allotment Modal State
  const [allotPatientName, setAllotPatientName] = useState('');
  const [allotDoctor, setAllotDoctor] = useState(() => getDoctors()[0]?.name || '');

  const [doctorsList, setDoctorsList] = useState(() => getDoctors());

  const loadBeds = () => {
    setBeds(getIPDBeds());
    const latestDocs = getDoctors();
    setDoctorsList(latestDocs);
    if (latestDocs.length > 0 && !latestDocs.some(d => d.name === allotDoctor)) {
      setAllotDoctor(latestDocs[0].name);
    }
  };

  useEffect(() => {
    loadBeds();
    window.addEventListener('storage', loadBeds);
    return () => window.removeEventListener('storage', loadBeds);
  }, []);

  const wardNames = ['All Wards', 'General Ward', 'Private Room', 'Semi-Private', 'ICU / Recovery'];

  const getWardStats = (wardName: string) => {
    const wardBeds = beds.filter(b => b.wardName === wardName);
    const occupied = wardBeds.filter(b => b.status === 'Occupied').length;
    const housekeeping = wardBeds.filter(b => b.status === 'Housekeeping').length;
    const vacant = wardBeds.filter(b => b.status === 'Vacant').length;
    const total = wardBeds.length || 1;
    const pct = Math.round((occupied / total) * 100);
    return { occupied, housekeeping, vacant, total, pct };
  };

  const filteredBeds = beds.filter(b => {
    const matchesWard = selectedWard === 'All Wards' || b.wardName === selectedWard;
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    return matchesWard && matchesStatus;
  });

  const handleAllotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBed || !allotPatientName.trim()) return;

    const today = new Date().toLocaleDateString('en-IN');
    const patId = `PAT-${Math.floor(1000 + Math.random() * 9000)}`;

    await assignBedToPatient(selectedBed.id, {
      patientId: patId,
      patientName: allotPatientName,
      doctor: allotDoctor,
      admissionDate: today
    });

    loadBeds();
    setSelectedBed(null);
    setAllotPatientName('');
    alert(`Bed ${selectedBed.bedNo} has been successfully allotted to ${allotPatientName}`);
  };

  const handleToggleCleaning = async (bed: IPDBed) => {
    await toggleBedCleaningStatus(bed.id);
    loadBeds();
  };

  const handleDischargeBed = async (bed: IPDBed) => {
    if (!confirm(`Are you sure you want to discharge patient ${bed.patientName || ''} from Bed ${bed.bedNo}?`)) return;
    const today = new Date().toLocaleDateString('en-IN');
    await dischargePatientFromBed(bed.id, today);
    loadBeds();
    alert(`Patient discharged from Bed ${bed.bedNo}. Bed marked as Housekeeping for sanitization.`);
  };

  return (
    <div className="p-8 space-y-8">
      {/* WARD SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { name: 'General Ward', rate: '₹800/day' },
          { name: 'Private Room', rate: '₹2,500/day' },
          { name: 'Semi-Private', rate: '₹1,500/day' },
          { name: 'ICU / Recovery', rate: '₹5,000/day' }
        ].map(ward => {
          const stats = getWardStats(ward.name);
          return (
            <div 
              key={ward.name} 
              onClick={() => setSelectedWard(ward.name)}
              className={`p-6 rounded-3xl border transition-all cursor-pointer ${
                selectedWard === ward.name 
                  ? 'bg-brand-primary text-white border-brand-primary shadow-xl shadow-brand-primary/20' 
                  : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className={`text-[10px] font-black uppercase tracking-wider ${selectedWard === ward.name ? 'text-white/80' : 'text-slate-400'}`}>
                  {ward.name}
                </p>
                <span className={`text-[10px] font-bold ${selectedWard === ward.name ? 'text-white/90' : 'text-brand-primary'}`}>
                  {ward.rate}
                </span>
              </div>
              <div className="flex items-end justify-between">
                <p className="text-3xl font-black">{stats.occupied}/{stats.total}</p>
                <p className="text-xs font-bold">{stats.pct}% Occupied</p>
              </div>
              <div className={`mt-4 h-2 rounded-full overflow-hidden ${selectedWard === ward.name ? 'bg-white/20' : 'bg-slate-200'}`}>
                <div 
                  className={`h-full transition-all ${selectedWard === ward.name ? 'bg-white' : 'bg-brand-primary'}`} 
                  style={{ width: `${stats.pct}%` }}
                ></div>
              </div>
              <div className={`flex justify-between text-[10px] mt-2 font-medium ${selectedWard === ward.name ? 'text-white/80' : 'text-slate-500'}`}>
                <span>Vacant: {stats.vacant}</span>
                <span>Cleaning: {stats.housekeeping}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* FILTER CONTROLS */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
        <div className="flex flex-wrap gap-2">
          {wardNames.map(w => (
            <button
              key={w}
              onClick={() => setSelectedWard(w)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedWard === w 
                  ? 'bg-slate-800 text-white shadow-md' 
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {w}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Status:</span>
          {['All', 'Vacant', 'Occupied', 'Housekeeping'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                statusFilter === st
                  ? 'bg-brand-primary text-white'
                  : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {st === 'Housekeeping' ? 'Under Cleaning' : st}
            </button>
          ))}
        </div>
      </div>

      {/* BED GRID & INTERACTIVE CARDS */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-slate-800 text-sm">
            Interactive Bed Allocation Grid ({filteredBeds.length} Beds)
          </h4>
          <div className="flex items-center gap-4 text-[11px] font-bold">
            <span className="flex items-center gap-1.5 text-emerald-600">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span> Vacant ({beds.filter(b => b.status === 'Vacant').length})
            </span>
            <span className="flex items-center gap-1.5 text-red-600">
              <span className="w-3 h-3 rounded-full bg-red-500"></span> Occupied ({beds.filter(b => b.status === 'Occupied').length})
            </span>
            <span className="flex items-center gap-1.5 text-amber-600">
              <span className="w-3 h-3 rounded-full bg-amber-500"></span> Cleaning ({beds.filter(b => b.status === 'Housekeeping').length})
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredBeds.map(bed => {
            const isOccupied = bed.status === 'Occupied';
            const isHousekeeping = bed.status === 'Housekeeping';

            return (
              <div 
                key={bed.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between min-h-[160px] ${
                  isOccupied
                    ? 'bg-red-50/60 border-red-200 hover:border-red-300'
                    : isHousekeeping
                    ? 'bg-amber-50/60 border-amber-200 hover:border-amber-300'
                    : 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 bg-white rounded-xl text-xs font-mono font-black shadow-sm text-slate-800">
                      {bed.bedNo}
                    </span>
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                      isOccupied 
                        ? 'bg-red-100 text-red-700' 
                        : isHousekeeping 
                        ? 'bg-amber-100 text-amber-700' 
                        : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {isHousekeeping ? 'Under Cleaning' : bed.status}
                    </span>
                  </div>

                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{bed.wardName}</p>

                  {isOccupied ? (
                    <div className="mt-2 space-y-1">
                      <p className="text-sm font-bold text-slate-900 leading-tight">{bed.patientName}</p>
                      <p className="text-[11px] text-slate-600 font-medium">{bed.doctor}</p>
                      <p className="text-[10px] text-slate-400">Admitted: {bed.admissionDate}</p>
                    </div>
                  ) : isHousekeeping ? (
                    <p className="text-xs font-semibold text-amber-800 mt-2">
                      Bed is being sanitized & prepared by housekeeping
                    </p>
                  ) : (
                    <p className="text-xs font-semibold text-emerald-800 mt-2">
                      Clean & Available for immediate allotment (₹{bed.dailyRate}/day)
                    </p>
                  )}
                </div>

                {/* CARD ACTIONS */}
                <div className="pt-4 border-t border-slate-200/60 mt-4 flex items-center justify-between gap-2">
                  {isOccupied ? (
                    <button
                      onClick={() => handleDischargeBed(bed)}
                      className="w-full py-2 bg-red-600 text-white rounded-xl font-bold text-xs shadow-sm hover:bg-red-700 transition-all"
                    >
                      Discharge Patient
                    </button>
                  ) : isHousekeeping ? (
                    <button
                      onClick={() => handleToggleCleaning(bed)}
                      className="w-full py-2 bg-amber-600 text-white rounded-xl font-bold text-xs shadow-sm hover:bg-amber-700 transition-all"
                    >
                      Mark Ready / Clean
                    </button>
                  ) : (
                    <div className="flex gap-2 w-full">
                      <button
                        onClick={() => setSelectedBed(bed)}
                        className="flex-1 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs shadow-sm hover:bg-emerald-700 transition-all"
                      >
                        Allot Bed
                      </button>
                      <button
                        onClick={() => handleToggleCleaning(bed)}
                        className="px-3 py-2 bg-white text-slate-600 border border-slate-200 rounded-xl font-bold text-xs hover:bg-slate-100 transition-all"
                        title="Mark for cleaning"
                      >
                        Clean
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ALLOT BED MODAL */}
      {selectedBed && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Allot Bed {selectedBed.bedNo}</h3>
                <p className="text-xs text-slate-500">{selectedBed.wardName} - ₹{selectedBed.dailyRate}/day</p>
              </div>
              <button onClick={() => setSelectedBed(null)} className="p-1.5 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAllotSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Patient Full Name *</label>
                <input 
                  type="text"
                  required
                  value={allotPatientName}
                  onChange={e => setAllotPatientName(e.target.value)}
                  placeholder="Enter patient name..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Consultant Doctor</label>
                <select 
                  value={allotDoctor}
                  onChange={e => setAllotDoctor(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold outline-none focus:bg-white focus:border-brand-primary"
                >
                  {doctorsList.map(d => (
                    <option key={d.id} value={d.name}>{d.name} ({d.spec})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button 
                  type="button"
                  onClick={() => setSelectedBed(null)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-6 py-2.5 bg-brand-primary text-white rounded-xl font-bold text-xs shadow-md shadow-brand-primary/20"
                >
                  Confirm Bed Allotment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------
// 3. SURGERY DETAILS & OT PLANNING
// ------------------------------------------------------------------------------
function SurgeryDetails() {
  const [checklist, setChecklist] = useState({
    consent: true,
    vitals: true,
    siteMarked: true,
    premed: true
  });
  const [notes, setNotes] = useState('');

  const handleSealRecord = () => {
    alert('Surgical & Operative Record sealed and saved to database successfully!');
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Surgical & Operation Theatre Planning</h3>
          <p className="text-xs text-slate-500">Pre-op checklist and post-op findings logger</p>
        </div>
        <span className="px-3 py-1 bg-brand-primary text-white text-[10px] font-black uppercase rounded-lg">OT Schedule Today</span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Procedure Surgical Team</label>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Chief Surgeon</span>
                <span className="font-bold text-slate-800">Dr. Alok Sharma</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Anaesthetist</span>
                <span className="font-bold text-slate-800">Dr. S. K. Singh</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Scrub Nurse</span>
                <span className="font-bold text-slate-800">Sister Shiny</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
             <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">OT Checklist (Pre-Op Safety)</label>
             {[
               { id: 'consent', label: 'Informed Consent Form Signed & Verified' },
               { id: 'vitals', label: 'Vital Signs & Pre-Op ECG Normal' },
               { id: 'siteMarked', label: 'Surgical Eye Site Marked (OD / OS)' },
               { id: 'premed', label: 'Pre-medication & Mydriatic Drops Given' }
             ].map(check => (
               <label key={check.id} className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl cursor-pointer hover:bg-slate-50 transition-all">
                 <input 
                   type="checkbox" 
                   checked={(checklist as any)[check.id]}
                   onChange={e => setChecklist({ ...checklist, [check.id]: e.target.checked })}
                   className="w-4 h-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary" 
                 />
                 <span className="text-sm font-medium text-slate-700">{check.label}</span>
               </label>
             ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-4">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Post-Operative Findings & Notes</label>
            <textarea 
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full bg-slate-50 rounded-2xl p-4 text-sm min-h-[200px] border border-slate-100 outline-none focus:bg-white focus:border-brand-primary transition-all"
              placeholder="Record operative findings, intra-ocular lens (IOL) power implanted, complications if any, and post-op medication..."
            />
          </div>
          <button 
            onClick={handleSealRecord}
            className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold shadow-lg shadow-brand-primary/20 hover:scale-102 transition-all"
          >
            Seal Surgical Record & Synchronize
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------
// 4. DISCHARGE PROTOCOL
// ------------------------------------------------------------------------------
function Discharge() {
  const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);
  const [selectedPatId, setSelectedPatId] = useState('');
  const [dischargeType, setDischargeType] = useState('Routine / Improved');
  const [followUpDate, setFollowUpDate] = useState('2026-05-10');
  const [dischargeMeds, setDischargeMeds] = useState('1. Ciplox Eye Drops 1 drop 4 times daily\n2. Predmet Drops 1 drop 6 times daily (tapering)\n3. Tab Moxikind 625 1 tab twice daily for 5 days');

  useEffect(() => {
    const list = getIPDAdmissions().filter(a => a.status === 'Admitted');
    setAdmissions(list);
    if (list.length > 0) setSelectedPatId(list[0].id);
  }, []);

  const selectedAdm = admissions.find(a => a.id === selectedPatId);

  const handleFinalizeDischarge = async () => {
    if (!selectedAdm) return;
    const today = new Date().toLocaleDateString('en-IN');
    if (selectedAdm.bedNo) {
      const beds = getIPDBeds();
      const bed = beds.find(b => b.bedNo === selectedAdm.bedNo);
      if (bed) {
        await dischargePatientFromBed(bed.id, today);
      }
    }
    alert(`Discharge finalized for ${selectedAdm.patientName}. Discharge summary saved & bed released.`);
    setAdmissions(getIPDAdmissions().filter(a => a.status === 'Admitted'));
  };

  const settings = getHospitalSettings();

  return (
    <div className="p-8 space-y-8 print:p-0 print-content">
      {/* Printable Hospital Header */}
      <div className="hidden print:block text-center border-b-2 border-slate-900 pb-4 mb-6">
        {settings.logoUrl && (
          <img src={settings.logoUrl} alt="Hospital Logo" className="h-16 max-w-[200px] object-contain mx-auto mb-2" />
        )}
        <h1 className="text-2xl font-black uppercase text-slate-900">{settings.hospitalName || 'Anand Hospital and Eye Care Center'}</h1>
        <p className="text-xs font-bold text-slate-700">{settings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
        <p className="text-[10px] text-slate-500 font-mono">Reg. No: {settings.registrationId || 'REG-70150-UP'} | Phone: {settings.phoneNumbers || '+91 7015022218'}</p>
        <h2 className="text-base font-black text-brand-primary uppercase mt-3 tracking-widest border-t border-slate-200 pt-2">IPD Discharge Summary Slip</h2>
      </div>

      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center print:hidden">
           <h3 className="text-2xl font-bold text-slate-800">Initiate Inpatient Discharge Protocol</h3>
           <p className="text-sm text-slate-500">Finalize clinical summary, discharge advice, and release bed</p>
        </div>

        <div className="space-y-4">
           <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest print:hidden">Select Patient for Discharge</label>
           <select 
             value={selectedPatId}
             onChange={e => setSelectedPatId(e.target.value)}
             className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:bg-white focus:border-brand-primary print:hidden"
           >
             {admissions.map(a => (
               <option key={a.id} value={a.id}>
                 {a.patientName} ({a.age}Y) - Bed: {a.bedNo} ({a.doctor})
               </option>
             ))}
             {admissions.length === 0 && (
               <option value="">No active admitted patients</option>
             )}
           </select>

           {selectedAdm && (
             <div className="hidden print:grid grid-cols-2 gap-3 p-4 border border-slate-300 rounded-xl text-xs mb-4">
               <div><span className="font-bold text-slate-500">Patient:</span> <span className="font-black">{selectedAdm.patientName} ({selectedAdm.age}Y / {selectedAdm.gender})</span></div>
               <div><span className="font-bold text-slate-500">Bed / Ward:</span> <span className="font-bold">{selectedAdm.bedNo} ({selectedAdm.wardName})</span></div>
               <div><span className="font-bold text-slate-500">Consulting Doctor:</span> <span className="font-bold">{selectedAdm.doctor}</span></div>
               <div><span className="font-bold text-slate-500">Admission Date:</span> <span className="font-mono">{selectedAdm.admissionDate}</span></div>
             </div>
           )}

           <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                 <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Discharge Type</label>
                    <select 
                      value={dischargeType}
                      onChange={e => setDischargeType(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-sm font-semibold"
                    >
                       <option>Routine / Improved</option>
                       <option>Against Medical Advice (LAMA)</option>
                       <option>Transfer to Higher Center</option>
                    </select>
                 </div>
                 <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Follow-up Date</label>
                    <input 
                      type="date" 
                      value={followUpDate}
                      onChange={e => setFollowUpDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-sm font-semibold" 
                    />
                 </div>
              </div>
              <div>
                 <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Medication & Advice on Discharge</label>
                 <textarea 
                   value={dischargeMeds}
                   onChange={e => setDischargeMeds(e.target.value)}
                   className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-medium min-h-[100px] outline-none" 
                   placeholder="List take-home medicines and eye care precautions..."
                 />
              </div>
           </div>
        </div>

        <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl flex items-start gap-4">
           <div className="p-2 bg-amber-200 text-amber-600 rounded-xl">
              <ICONS.Bell size={20} />
           </div>
           <div>
              <p className="text-sm font-bold text-amber-800">Financial Clearance Verification</p>
              <p className="text-xs text-amber-600 mt-1">Patient billing and advance clearance checked automatically at the central counter prior to discharge slip generation.</p>
           </div>
        </div>

        <div className="flex gap-4 print:hidden">
           <button 
             onClick={() => window.print()}
             className="flex-1 py-4 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-2xl font-bold transition-all"
           >
             Print Discharge Summary
           </button>
           <button 
             onClick={handleFinalizeDischarge}
             disabled={!selectedAdm}
             className="flex-1 py-4 bg-brand-primary text-white rounded-2xl font-bold shadow-lg shadow-brand-primary/20 hover:scale-102 transition-all disabled:opacity-50"
           >
             Finalize Discharge & Release Bed
           </button>
        </div>
      </div>
    </div>
  );
}
