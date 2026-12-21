import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ICONS } from '../constants';
import { getHospitalSettings, getDoctors, getPatients, getAppointments, savePatient } from '../lib/store';
import { Trash2, Edit2, Check } from 'lucide-react';

export function PrescriptionTemplate({ patient, onClose }: { patient: any, onClose: () => void }) {
  const settings = getHospitalSettings();
  const [doctors, setDoctors] = useState<any[]>(() => getDoctors());
  const [patientsList, setPatientsList] = useState<any[]>(() => getPatients());
  const [appointments, setAppointments] = useState<any[]>(() => getAppointments());

  useEffect(() => {
    const handleStorage = () => {
      setDoctors(getDoctors());
      setPatientsList(getPatients());
      setAppointments(getAppointments());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Look up freshest patient record if registered in store
  const matchedStorePatient = patientsList.find(
    (p: any) =>
      (patient?.id !== undefined && patient?.id !== null && p.id?.toString() === patient.id?.toString()) ||
      (patient?.customId && p.customId === patient.customId)
  );
  const livePatient = matchedStorePatient ? { ...patient, ...matchedStorePatient } : patient;

  // Resolve patient mobile cleanly
  const rawMobile = livePatient?.mobile || livePatient?.phone || patient?.mobile || patient?.phone || '';
  const patientMobile = rawMobile && rawMobile !== 'N/A' ? rawMobile : 'N/A';

  // Resolve initial consulting doctor from patient record -> recent appointment -> first doctor in master
  const matchingApt = appointments.find(
    (a: any) =>
      (livePatient?.id && a.patientId?.toString() === livePatient.id?.toString()) ||
      (livePatient?.name && (a.patient || a.patientName)?.toLowerCase() === livePatient.name?.toLowerCase())
  );
  const resolvedInitialDoctor =
    livePatient?.doctor ||
    patient?.doctor ||
    matchingApt?.doctor ||
    doctors[0]?.name ||
    '';

  const [selectedDoctorName, setSelectedDoctorName] = useState<string>(resolvedInitialDoctor);

  // Sync selectedDoctorName when doctors list updates or patient changes if current value isn't explicitly customized
  useEffect(() => {
    if (!selectedDoctorName && resolvedInitialDoctor) {
      setSelectedDoctorName(resolvedInitialDoctor);
    } else if (doctors.length > 0 && selectedDoctorName && !doctors.some(d => d.name === selectedDoctorName) && !livePatient?.doctor && !patient?.doctor) {
      setSelectedDoctorName(doctors[0].name);
    }
  }, [doctors, resolvedInitialDoctor]);

  const normalizeDocName = (name?: string) =>
    (name || '').trim().toLowerCase().replace(/^dr\.?\s*/i, '');

  const matchedDoctorObj =
    doctors.find((d: any) => d.name?.trim().toLowerCase() === selectedDoctorName?.trim().toLowerCase()) ||
    doctors.find((d: any) => normalizeDocName(d.name) && normalizeDocName(d.name) === normalizeDocName(selectedDoctorName));

  const doctorDegree = (matchedDoctorObj?.qualification || '').trim();
  const doctorSpec = (matchedDoctorObj?.spec || '').trim();

  // Resolve patient address cleanly
  const initialAddress = livePatient?.address || patient?.address || '';
  const [patientAddress, setPatientAddress] = useState<string>(initialAddress);
  const [isEditingAddress, setIsEditingAddress] = useState<boolean>(false);

  useEffect(() => {
    setPatientAddress(livePatient?.address || patient?.address || '');
  }, [livePatient?.id, livePatient?.address]);

  // Vitals state — strictly uses stored vitals or blank (never auto-generates fake numbers)
  const [vitals, setVitals] = useState({
    bp: livePatient?.vitals?.bp || '',
    pulse: livePatient?.vitals?.pulse || '',
    weight: livePatient?.vitals?.weight || '',
    temp: livePatient?.vitals?.temp || '',
    spo2: livePatient?.vitals?.spo2 || '',
  });
  const [isEditingVitals, setIsEditingVitals] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');

  const handleClearVitals = async () => {
    const emptyVitals = { bp: '', pulse: '', weight: '', temp: '', spo2: '' };
    setVitals(emptyVitals);
    setIsEditingVitals(false);
    if (matchedStorePatient) {
      await savePatient({
        ...matchedStorePatient,
        doctor: selectedDoctorName,
        address: patientAddress.trim(),
        vitals: null,
      });
      setSaveFeedback('Vitals deleted');
      setTimeout(() => setSaveFeedback(''), 2500);
    }
  };

  const handleSaveVitalsAndDoctor = async () => {
    setIsEditingVitals(false);
    setIsEditingAddress(false);
    if (matchedStorePatient) {
      const hasAnyVital = Object.values(vitals).some(v => String(v || '').trim() !== '');
      await savePatient({
        ...matchedStorePatient,
        doctor: selectedDoctorName,
        address: patientAddress.trim(),
        vitals: hasAnyVital ? vitals : null,
      });
      setSaveFeedback('Saved to patient record');
      setTimeout(() => setSaveFeedback(''), 2500);
    } else {
      setSaveFeedback('Updated on prescription');
      setTimeout(() => setSaveFeedback(''), 2500);
    }
  };

  const handleSaveAddressOnly = async () => {
    setIsEditingAddress(false);
    if (matchedStorePatient) {
      await savePatient({
        ...matchedStorePatient,
        address: patientAddress.trim(),
      });
      setSaveFeedback('Address saved');
      setTimeout(() => setSaveFeedback(''), 2500);
    } else {
      setSaveFeedback('Address updated');
      setTimeout(() => setSaveFeedback(''), 2500);
    }
  };

  const handleDoctorChange = async (newDocName: string) => {
    setSelectedDoctorName(newDocName);
    if (matchedStorePatient) {
      await savePatient({
        ...matchedStorePatient,
        doctor: newDocName,
      });
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="print-modal-root fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 print:p-0 print:bg-white"
    >
      <motion.div 
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] print:shadow-none print:rounded-none print:max-h-none print:h-auto"
      >
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 print:hidden">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <ICONS.Reports className="text-brand-primary" size={18} />
            Prescription Template Preview
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDoctorName}
              onChange={(e) => handleDoctorChange(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-brand-primary"
              title="Select Consulting Doctor"
            >
              {doctors.map((d: any) => (
                <option key={d.id} value={d.name}>
                  {d.name}{d.qualification ? ` — ${d.qualification}` : ''}{d.spec ? ` (${d.spec})` : ''}
                </option>
              ))}
              {selectedDoctorName && !doctors.some(d => d.name === selectedDoctorName) && (
                <option value={selectedDoctorName}>{selectedDoctorName}</option>
              )}
              {doctors.length === 0 && !selectedDoctorName && (
                <option value="">No Doctors Configured</option>
              )}
            </select>

            <button
              type="button"
              onClick={() => {
                if (isEditingVitals) {
                  handleSaveVitalsAndDoctor();
                } else {
                  setIsEditingVitals(true);
                }
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                isEditingVitals
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {isEditingVitals ? <Check size={14} /> : <Edit2 size={14} />}
              {isEditingVitals ? 'Save Vitals' : 'Edit Vitals'}
            </button>

            <button
              type="button"
              onClick={handleClearVitals}
              className="px-3 py-2 bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
              title="Clear / Delete all vitals from prescription"
            >
              <Trash2 size={14} />
              Clear Vitals
            </button>

            {saveFeedback && (
              <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                {saveFeedback}
              </span>
            )}

            <button 
              onClick={() => window.print()}
              className="px-4 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 flex items-center gap-2"
            >
              <ICONS.Billing size={14} />
              Print Prescription
            </button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600">
              <ICONS.Plus className="rotate-45" size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-12 print:p-0 print-content print-single-page print:overflow-visible">
          <div className="w-full border-2 border-slate-900 min-h-[800px] flex flex-col bg-white print:min-h-0">
            {/* Header */}
            <div className="p-8 print:px-5 print:py-3 border-b-4 print:border-b-2 border-slate-900 flex justify-between items-center gap-6 print:gap-4 bg-white">
              <div className="flex items-center gap-6 print:gap-4">
                {settings.logoUrl && (
                  <img src={settings.logoUrl} alt="Hospital Logo" className="h-24 w-24 print:h-16 print:w-16 max-w-[220px] object-contain rounded-xl border-2 border-slate-300 p-1.5 print:p-1 bg-white shrink-0 shadow-sm print:shadow-none" />
                )}
                <div>
                  <h1 className="text-4xl print:text-2xl font-black text-slate-950 tracking-tight uppercase leading-tight">{settings.hospitalName || 'Anand Hospital & Eye Care Center'}</h1>
                  <div className="mt-2.5 print:mt-1 text-xs print:text-[10px] text-slate-700 space-y-1 print:space-y-0.5 font-extrabold uppercase tracking-wider">
                    <p>{settings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
                    <p>Phone: {settings.phoneNumbers || '+91 7015022218'} | {settings.primaryEmail || 'info@anand.com'}</p>
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <h2 className="text-2xl print:text-lg font-black text-slate-950 uppercase tracking-widest border-b-4 print:border-b-2 border-brand-primary inline-block pb-0.5 mb-2 print:mb-1">Prescription</h2>
                <p className="text-xs print:text-[10px] font-extrabold text-slate-700">DATE: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
              </div>
            </div>

            {/* Patient Info Bar */}
            <div className="grid grid-cols-4 border-b-2 border-slate-900 bg-slate-50">
              <div className="p-4 print:px-3 print:py-2 border-r-2 border-slate-900">
                <p className="text-[10px] print:text-[9px] font-black text-slate-400 uppercase mb-1 print:mb-0.5">Patient Name</p>
                <p className="text-sm print:text-xs font-black text-slate-800 uppercase">{livePatient?.name || '________________'}</p>
              </div>
              <div className="p-4 print:px-3 print:py-2 border-r-2 border-slate-900">
                <p className="text-[10px] print:text-[9px] font-black text-slate-400 uppercase mb-1 print:mb-0.5">ID / Age / Gender</p>
                <p className="text-sm print:text-xs font-black text-slate-800">
                  #PAT-00{livePatient?.id || '____'} | {livePatient?.age || '__'}Y | {livePatient?.gender || '____'}
                </p>
              </div>
              <div className="p-4 print:px-3 print:py-2 border-r-2 border-slate-900">
                <p className="text-[10px] print:text-[9px] font-black text-slate-400 uppercase mb-1 print:mb-0.5">Contact</p>
                <p className="text-sm print:text-xs font-black text-slate-800">{patientMobile}</p>
              </div>
              <div className="p-4 print:px-3 print:py-2">
                <p className="text-[10px] print:text-[9px] font-black text-slate-400 uppercase mb-1 print:mb-0.5">Consulting Doctor</p>
                <p className="text-sm print:text-xs font-black text-slate-800 uppercase">{selectedDoctorName || '________________'}</p>
                {doctorDegree && (
                  <p className="text-[11px] print:text-[9px] font-bold text-slate-700 mt-0.5 leading-tight">{doctorDegree}</p>
                )}
                {doctorSpec && (
                  <p className="text-[10px] print:text-[8px] font-semibold text-slate-500 uppercase tracking-wide mt-0.5 leading-tight">{doctorSpec}</p>
                )}
              </div>
              <div className="col-span-4 px-4 py-3 print:px-3 print:py-1.5 border-t-2 border-slate-900 bg-white/70 flex items-center justify-between gap-4">
                <div className="flex-1 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] print:text-[9px] font-black text-slate-400 uppercase tracking-wider shrink-0">Patient Address:</span>
                  {isEditingAddress || isEditingVitals ? (
                    <>
                      <div className="flex items-center gap-2 flex-1 max-w-2xl print:hidden">
                        <input
                          type="text"
                          value={patientAddress}
                          onChange={(e) => setPatientAddress(e.target.value)}
                          placeholder="Enter patient residential address..."
                          className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1 text-xs font-bold text-slate-800 outline-none focus:border-brand-primary"
                        />
                        {isEditingAddress && !isEditingVitals && (
                          <button
                            type="button"
                            onClick={handleSaveAddressOnly}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold hover:bg-emerald-700"
                          >
                            Save
                          </button>
                        )}
                      </div>
                      <p className="hidden print:block text-[11px] font-extrabold text-slate-800 uppercase">
                        {patientAddress.trim() || '________________'}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs print:text-[11px] font-extrabold text-slate-800 uppercase">
                      {patientAddress.trim() || '________________'}
                    </p>
                  )}
                </div>
                {!isEditingAddress && !isEditingVitals && (
                  <button
                    type="button"
                    onClick={() => setIsEditingAddress(true)}
                    className="print:hidden px-2.5 py-1 text-[10px] font-bold text-brand-primary bg-brand-primary/5 hover:bg-brand-primary/10 border border-brand-primary/20 rounded-lg flex items-center gap-1 shrink-0"
                  >
                    <Edit2 size={11} />
                    {patientAddress.trim() ? 'Edit Address' : 'Add Address'}
                  </button>
                )}
              </div>
            </div>

            {/* Vitals Record Section */}
            <div className="flex flex-1 border-slate-900">
              <div className="w-1/4 p-4 print:p-3 border-r-2 border-slate-900 bg-slate-50/50">
                <h4 className="text-[11px] print:text-[10px] font-black text-slate-900 uppercase tracking-widest mb-6 print:mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 bg-brand-primary rounded-full"></div>
                  Vital Signs
                </h4>
                <div className="space-y-6 print:space-y-3">
                  {[
                    { key: 'bp', label: 'B.P. (mmHg)', placeholder: '120/80', emptyLine: '___ / ___' },
                    { key: 'pulse', label: 'Pulse (/min)', placeholder: '72', emptyLine: '___' },
                    { key: 'weight', label: 'Weight (Kg)', placeholder: '65kg', emptyLine: '___' },
                    { key: 'temp', label: 'Temp (°F)', placeholder: '98.6F', emptyLine: '___' },
                    { key: 'spo2', label: 'SpO2 (%)', placeholder: '98%', emptyLine: '___' },
                  ].map((field) => (
                    <div key={field.key}>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{field.label}</p>
                      {isEditingVitals ? (
                        <div className="flex items-center gap-1 mt-1 print:hidden">
                          <input
                            type="text"
                            value={(vitals as any)[field.key]}
                            onChange={(e) => setVitals({ ...vitals, [field.key]: e.target.value })}
                            placeholder={field.placeholder}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-sm font-black text-slate-800 outline-none focus:border-brand-primary"
                          />
                          {(vitals as any)[field.key] && (
                            <button
                              type="button"
                              onClick={() => setVitals({ ...vitals, [field.key]: '' })}
                              className="p-1 text-slate-400 hover:text-rose-500"
                              title={`Clear ${field.label}`}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="text-md print:text-xs font-black text-slate-800 border-b border-slate-200 pb-1 print:pb-0.5 mt-1 print:mt-0.5">
                          {(vitals as any)[field.key]?.trim() || field.emptyLine}
                        </p>
                      )}
                      {isEditingVitals && (
                        <p className="hidden print:block text-xs font-black text-slate-800 border-b border-slate-200 pb-0.5 mt-0.5">
                          {(vitals as any)[field.key]?.trim() || field.emptyLine}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Main Prescription Area */}
              <div className="w-3/4 p-10 print:px-6 print:py-4 relative bg-white">
                <div className="absolute top-8 left-8 print:top-3 print:left-5">
                  <span className="text-5xl print:text-4xl font-black text-slate-200 select-none pointer-events-none">Rx</span>
                </div>
                <div className="mt-12 print:mt-8 space-y-8 print:space-y-0">
                  <div className="h-6 print:h-5 w-full border-b border-slate-200 flex items-end">
                    <span className="text-[10px] print:text-[9px] font-bold text-slate-400 uppercase tracking-widest mr-4">Diagnosis / Notes:</span>
                  </div>
                  {[...Array(14)].map((_, i) => (
                    <div key={i} className="h-8 print:h-7 w-full border-b border-slate-200/70"></div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-8 print:px-5 print:py-3 border-t-2 border-slate-900 flex justify-between items-end bg-slate-50/20">
              <div className="space-y-1.5 print:space-y-0.5">
                <p className="text-[10px] print:text-[9px] font-bold text-slate-500 uppercase tracking-widest">Please bring this prescription for follow-up visits</p>
                <p className="text-xs print:text-[11px] font-black text-brand-primary uppercase tracking-wider">Validity: 7 Days from date of issue</p>
              </div>
              <div className="text-center w-64 print:w-52 border-t-2 border-slate-900 pt-2 print:pt-1">
                <p className="text-xs print:text-[11px] font-black text-slate-800 mb-0.5 uppercase">{selectedDoctorName || 'Consulting Doctor'}</p>
                {doctorDegree && (
                  <p className="text-[11px] print:text-[9px] font-bold text-slate-700 leading-snug">{doctorDegree}</p>
                )}
                {(doctorSpec || !doctorDegree) && (
                  <p className="text-[10px] print:text-[8px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5 leading-none">
                    {doctorSpec || 'Ophthalmology'}
                  </p>
                )}
                <p className="text-[10px] print:text-[8px] font-medium text-slate-400 mt-1 print:mt-0.5 uppercase tracking-widest">Authorized Signature</p>
              </div>
            </div>
            <div className="px-8 py-3 print:px-5 print:py-1.5 border-t-2 border-slate-900 bg-slate-100/70 flex items-center justify-between">
              <p className="text-xs print:text-[10px] font-black text-slate-800 uppercase tracking-wider">
                Remarks: Not for Medico legal Purposes
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

