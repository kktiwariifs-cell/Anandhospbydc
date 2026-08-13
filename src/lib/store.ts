import { MOCK_ADMISSIONS } from '../constants';
import { supabase, DEFAULT_HOSPITAL_SETTINGS, DEFAULT_FEE_MASTERS, HospitalSettings, StaffUser, DoctorRecord, FeeMasters } from './supabase';

// --- Supabase Async Initializer / Sync Engine ---
export const syncAllDataWithSupabase = async () => {
  try {
    // 1. Sync Settings
    const { data: setArr } = await supabase.from('hospital_settings').select('*').limit(1);
    if (setArr && setArr.length > 0) {
      const s = setArr[0];
      const settingsObj: HospitalSettings = {
        id: s.id,
        hospitalName: s.hospital_name || DEFAULT_HOSPITAL_SETTINGS.hospitalName,
        registrationId: s.registration_id || DEFAULT_HOSPITAL_SETTINGS.registrationId,
        primaryEmail: s.primary_email || DEFAULT_HOSPITAL_SETTINGS.primaryEmail,
        phoneNumbers: s.phone_numbers || DEFAULT_HOSPITAL_SETTINGS.phoneNumbers,
        fullAddress: s.full_address || DEFAULT_HOSPITAL_SETTINGS.fullAddress,
        currency: s.currency || DEFAULT_HOSPITAL_SETTINGS.currency,
        timeZone: s.time_zone || DEFAULT_HOSPITAL_SETTINGS.timeZone,
        logoUrl: s.logo_url || DEFAULT_HOSPITAL_SETTINGS.logoUrl
      };
      localStorage.setItem('hospital_settings', JSON.stringify(settingsObj));
    }

    // 2. Sync Staff Users
    const { data: staffData } = await supabase.from('staff_users').select('*').order('created_at', { ascending: false });
    if (staffData && staffData.length > 0) {
      const formattedStaff = staffData.map(s => ({
        id: s.id,
        name: s.name,
        email: s.email,
        role: s.role,
        status: s.status || 'Active',
        avatarUrl: s.avatar_url,
        phone: s.phone
      }));
      localStorage.setItem('hospital_staff_users', JSON.stringify(formattedStaff));
    }

    // 3. Sync Doctors
    const { data: docData } = await supabase.from('doctors').select('*').order('created_at', { ascending: false });
    if (docData && docData.length > 0) {
      const formattedDocs = docData.map(d => ({
        id: d.id,
        name: d.name,
        spec: d.spec,
        qualification: d.qualification,
        fee: Number(d.fee) || 500,
        status: d.status || 'Online',
        phone: d.phone,
        avatarUrl: d.avatar_url
      }));
      localStorage.setItem('hospital_doctors', JSON.stringify(formattedDocs));
    }

    // 4. Sync Patients
    const { data: patData } = await supabase.from('patients').select('*').order('created_at', { ascending: false });
    if (patData && patData.length > 0) {
      const formattedPats = patData.map(p => ({
        id: p.id,
        customId: p.custom_id,
        name: p.name,
        gender: p.gender,
        age: p.age,
        relation: p.relation,
        relativeName: p.guardian_name,
        fatherName: p.father_name || p.guardian_name,
        mobile: p.mobile,
        email: p.email,
        address: p.address,
        aadhar: p.aadhar,
        bloodGroup: p.blood_group,
        treatment: p.treatment,
        emergencyContact: p.emergency_contact,
        emergencyPhone: p.emergency_phone,
        history: p.medical_history,
        avatar: p.photo_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(p.name)}`,
        status: p.status || 'Registered',
        date: p.date || new Date().toLocaleDateString('en-IN')
      }));
      localStorage.setItem('hospital_patients', JSON.stringify(formattedPats));
    }

    // 5. Sync Appointments
    const { data: aptData } = await supabase.from('appointments').select('*').order('created_at', { ascending: false });
    if (aptData && aptData.length > 0) {
      const formattedApts = aptData.map(a => ({
        id: a.id,
        appointmentId: a.appointment_id || a.id,
        patient: a.patient,
        patientName: a.patient,
        gender: a.gender,
        age: a.age,
        mobile: a.mobile,
        doctor: a.doctor,
        department: a.department,
        date: a.date,
        time: a.time,
        fees: Number(a.fees || a.amount || 500),
        amount: Number(a.amount || a.fees || 500),
        paymentMode: a.payment_mode || 'Cash',
        txnRef: a.txn_ref,
        token: a.token,
        status: a.status || 'Confirmed'
      }));
      localStorage.setItem('hospital_appointments', JSON.stringify(formattedApts));
    }

    // 6. Sync Bills
    try {
      await supabase.from('bills').delete().in('id', ['B-9285', 'B-0054', 'B-9696']);
      await supabase.from('bills').delete().in('patient', ['Neha Gupta', 'Walk-in central Patient']);
    } catch (e) {
      // Ignore cleanup error
    }

    const { data: billData } = await supabase.from('bills').select('*').order('created_at', { ascending: false });
    if (billData) {
      const formattedBills = billData
        .filter(b => !['B-9285', 'B-0054', 'B-9696'].includes(b.id) && !['Neha Gupta', 'Walk-in central Patient'].includes(b.patient))
        .map(b => ({
          id: b.id,
          patient: b.patient,
          type: b.type || 'OPD',
          doctor: b.doctor,
          date: b.date,
          items: b.items || 1,
          amount: Number(b.amount || 500),
          paidAmount: Number(b.paid_amount || 500),
          dueAmount: Number(b.due_amount || 0),
          status: b.status || 'Completed',
          payment: b.payment || 'Cash',
          billImageUrl: b.bill_image_url,
          phone: b.phone
        }));
      localStorage.setItem('hospital_bills', JSON.stringify(formattedBills));
    }

    // 7. Sync IPD Beds
    const { data: bedData } = await supabase.from('ipd_beds').select('*');
    if (bedData && bedData.length > 0) {
      const formattedBeds = bedData.map(b => ({
        id: b.id,
        bedNo: b.bed_no,
        wardName: b.ward_name,
        status: b.status || 'Vacant',
        patientId: b.patient_id,
        patientName: b.patient_name,
        doctor: b.doctor,
        admissionDate: b.admission_date,
        dailyRate: Number(b.daily_rate || 1000)
      }));
      localStorage.setItem('ipd_beds', JSON.stringify(formattedBeds));
    }

    // 8. Sync IPD Admissions
    const { data: admData } = await supabase.from('ipd_admissions').select('*').order('created_at', { ascending: false });
    if (admData && admData.length > 0) {
      const formattedAdms = admData.map(a => ({
        id: a.id,
        patientId: a.patient_id,
        patientName: a.patient_name,
        age: a.age,
        gender: a.gender,
        mobile: a.mobile,
        guardianName: a.guardian_name,
        doctor: a.doctor,
        department: a.department,
        wardName: a.ward_name,
        bedNo: a.bed_no,
        admissionDate: a.admission_date,
        admissionTime: a.admission_time,
        admissionType: a.admission_type,
        condition: a.condition,
        diagnosis: a.diagnosis,
        advancePaid: Number(a.advance_paid || 0),
        status: a.status,
        dischargeDate: a.discharge_date
      }));
      localStorage.setItem('ipd_admissions', JSON.stringify(formattedAdms));
    }

    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.warn('Supabase sync warning:', err);
  }
};

// --- Hospital Settings Store ---
export const getHospitalSettings = (): HospitalSettings => {
  const saved = localStorage.getItem('hospital_settings');
  if (saved) {
    const parsed = JSON.parse(saved);
    return {
      ...DEFAULT_HOSPITAL_SETTINGS,
      ...parsed,
      logoUrl: parsed.logoUrl || DEFAULT_HOSPITAL_SETTINGS.logoUrl,
      fullAddress: parsed.fullAddress || DEFAULT_HOSPITAL_SETTINGS.fullAddress,
      phoneNumbers: parsed.phoneNumbers || DEFAULT_HOSPITAL_SETTINGS.phoneNumbers,
      hospitalName: parsed.hospitalName || DEFAULT_HOSPITAL_SETTINGS.hospitalName,
    };
  }
  localStorage.setItem('hospital_settings', JSON.stringify(DEFAULT_HOSPITAL_SETTINGS));
  return DEFAULT_HOSPITAL_SETTINGS;
};

export const saveHospitalSettings = async (settings: HospitalSettings) => {
  localStorage.setItem('hospital_settings', JSON.stringify(settings));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      hospital_name: settings.hospitalName,
      registration_id: settings.registrationId,
      primary_email: settings.primaryEmail,
      phone_numbers: settings.phoneNumbers,
      full_address: settings.fullAddress,
      currency: settings.currency,
      time_zone: settings.timeZone,
      logo_url: settings.logoUrl,
      updated_at: new Date().toISOString()
    };
    const { data: existing } = await supabase.from('hospital_settings').select('id').limit(1);
    if (existing && existing.length > 0) {
      await supabase.from('hospital_settings').update(payload).eq('id', existing[0].id);
    } else {
      await supabase.from('hospital_settings').insert([payload]);
    }
  } catch (err) {
    console.warn('Error saving hospital settings to Supabase:', err);
  }
  return settings;
};

// --- Staff Users Store ---
const DEFAULT_STAFF: StaffUser[] = [
  { id: 'USR-01', name: 'Dr. Anita Mehta', email: 'anita.mehta@anandhospital.com', role: 'Chief Medical Officer / Doctor', status: 'Active', phone: '+91 7015022218' },
  { id: 'USR-02', name: 'Ramesh Verma', email: 'ramesh.v@anandhospital.com', role: 'Receptionist & Front Desk', status: 'Active', phone: '+91 98765 00001' },
  { id: 'USR-03', name: 'Priya Sharma', email: 'priya.s@anandhospital.com', role: 'Pharmacist', status: 'Active', phone: '+91 98765 00002' },
  { id: 'USR-04', name: 'Sanjay Gupta', email: 'sanjay.g@anandhospital.com', role: 'Billing Administrator', status: 'Active', phone: '+91 98765 00003' },
  { id: 'USR-05', name: 'Vikram Singh', email: 'vikram.opt@anandhospital.com', role: 'Optometrist', status: 'Inactive', phone: '+91 98765 00004' }
];

export const getStaffUsers = (): StaffUser[] => {
  const saved = localStorage.getItem('hospital_staff_users');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('hospital_staff_users', JSON.stringify(DEFAULT_STAFF));
  return DEFAULT_STAFF;
};

export const saveStaffUser = async (user: StaffUser) => {
  const staff = getStaffUsers();
  const idx = staff.findIndex(s => s.id === user.id);
  if (idx >= 0) {
    staff[idx] = { ...staff[idx], ...user };
  } else {
    staff.unshift(user);
  }
  localStorage.setItem('hospital_staff_users', JSON.stringify(staff));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      avatar_url: user.avatarUrl || null,
      phone: user.phone || null
    };
    await supabase.from('staff_users').upsert(payload);
  } catch (err) {
    console.warn('Error saving staff user to Supabase:', err);
  }
  return staff;
};

export const deleteStaffUser = async (id: string) => {
  const staff = getStaffUsers();
  const filtered = staff.filter(s => s.id !== id);
  localStorage.setItem('hospital_staff_users', JSON.stringify(filtered));
  window.dispatchEvent(new Event('storage'));

  try {
    await supabase.from('staff_users').delete().eq('id', id);
  } catch (err) {
    console.warn('Error deleting staff user from Supabase:', err);
  }
  return filtered;
};

// --- Billing Config Store ---
export const getBillingConfig = (): FeeMasters => {
  const saved = localStorage.getItem('hospital_fee_masters');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('hospital_fee_masters', JSON.stringify(DEFAULT_FEE_MASTERS));
  return DEFAULT_FEE_MASTERS;
};

export const saveBillingConfig = (config: FeeMasters) => {
  localStorage.setItem('hospital_fee_masters', JSON.stringify(config));
  window.dispatchEvent(new Event('storage'));
  return config;
};

// --- Bills Store ---
export const getBills = () => {
  const saved = localStorage.getItem('hospital_bills');
  if (saved) {
    const parsed = JSON.parse(saved);
    const cleaned = parsed.filter((b: any) => 
      !['B-9285', 'B-0054', 'B-9696'].includes(b.id) &&
      !['Neha Gupta', 'Walk-in central Patient'].includes(b.patient)
    );
    if (cleaned.length !== parsed.length) {
      localStorage.setItem('hospital_bills', JSON.stringify(cleaned));
      window.dispatchEvent(new Event('storage'));
    }
    return cleaned;
  }
  const defaultBills: any[] = [];
  localStorage.setItem('hospital_bills', JSON.stringify(defaultBills));
  return defaultBills;
};

export const saveBill = async (bill: any) => {
  const bills = getBills();
  const idx = bills.findIndex((b: any) => b.id === bill.id);
  if (idx >= 0) {
    bills[idx] = { ...bills[idx], ...bill };
  } else {
    bills.unshift(bill);
  }
  localStorage.setItem('hospital_bills', JSON.stringify(bills));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: bill.id,
      patient: bill.patient,
      type: bill.type || 'OPD',
      doctor: bill.doctor || null,
      date: bill.date || new Date().toISOString().split('T')[0],
      items: Number(bill.items || 1),
      amount: Number(bill.amount || 500),
      paid_amount: Number(bill.paidAmount || bill.amount || 500),
      due_amount: Number(bill.dueAmount || 0),
      status: bill.status || 'Completed',
      payment: bill.payment || 'Cash',
      bill_image_url: bill.billImageUrl || null,
      phone: bill.phone || null
    };
    await supabase.from('bills').upsert(payload);
  } catch (err) {
    console.warn('Error saving bill to Supabase:', err);
  }
  return bills;
};

export const deleteBill = async (id: string) => {
  const bills = getBills();
  const filtered = bills.filter((b: any) => b.id !== id);
  localStorage.setItem('hospital_bills', JSON.stringify(filtered));
  window.dispatchEvent(new Event('storage'));

  try {
    await supabase.from('bills').delete().eq('id', id);
  } catch (err) {
    console.warn('Error deleting bill from Supabase:', err);
  }
  return filtered;
};

// --- Pharmacy Sales Store ---
export const getPharmacySales = () => {
  const saved = localStorage.getItem('pharmacy_sales');
  if (saved) return JSON.parse(saved);
  return [];
};

export const savePharmacySale = (sale: any) => {
  const sales = getPharmacySales();
  const updatedSales = [sale, ...sales];
  localStorage.setItem('pharmacy_sales', JSON.stringify(updatedSales));
  if (sale.cartItems) {
    deductPharmacyStock(sale.cartItems);
  }
  window.dispatchEvent(new Event('storage'));
  return updatedSales;
};

// Central Stock Inventory
const DEFAULT_INVENTORY = [
  { name: 'Moxikind-CV 625', salt: 'Amoxicillin + Clavulanic Acid', stock: 450, batch: 'B-902', expiry: '2025-08', power: '625mg', price: 120, type: 'Tablet', category: 'Tablet', packingRatio: 10, sellingUnit: 'Strip', looseUnit: 'Tablet' },
  { name: 'Refresh Tears', salt: 'Carboxymethylcellulose', stock: 120, batch: 'B-112', expiry: '2026-11', power: '0.5%', price: 180, type: 'Drops', category: 'Drop', packingRatio: 1, sellingUnit: 'Bottle', looseUnit: 'Bottle' },
  { name: 'Predmet', salt: 'Prednisolone Acetate', stock: 15, batch: 'B-741', expiry: '2024-05', power: '1%', price: 150, type: 'Drops', category: 'Drop', packingRatio: 1, sellingUnit: 'Bottle', looseUnit: 'Bottle' },
  { id: 'I4', name: 'Atropine Eye Ointment', salt: 'Atropine Sulfate', stock: 85, batch: 'B-220', expiry: '2025-12', power: '1%', price: 95, type: 'Ointment', category: 'Ointment', packingRatio: 1, sellingUnit: 'Tube', looseUnit: 'Tube' },
  { name: 'Ciplox D', salt: 'Ciprofloxacin + Dexamethasone', stock: 300, batch: 'B-115', expiry: '2025-10', power: '5ml', price: 65, type: 'Drops', category: 'Drop', packingRatio: 1, sellingUnit: 'Bottle', looseUnit: 'Bottle' },
  { name: 'Toba Eye Drops', salt: 'Tobramycin', stock: 150, batch: 'B-310', expiry: '2026-04', power: '5ml', price: 145, type: 'Drops', category: 'Drop', packingRatio: 1, sellingUnit: 'Bottle', looseUnit: 'Bottle' }
];

export const getPharmacyInventory = () => {
  const saved = localStorage.getItem('pharmacy_inventory');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('pharmacy_inventory', JSON.stringify(DEFAULT_INVENTORY));
  return DEFAULT_INVENTORY;
};

export const savePharmacyInventory = (inventory: any[]) => {
  localStorage.setItem('pharmacy_inventory', JSON.stringify(inventory));
  window.dispatchEvent(new Event('storage'));
};

export const deductPharmacyStock = (cartItems: { name: string; qty: number }[]) => {
  const inventory = getPharmacyInventory();
  cartItems.forEach(cartItem => {
    const stockItem = inventory.find((i: any) => i.name.toLowerCase() === cartItem.name.toLowerCase());
    if (stockItem) {
      stockItem.stock = Math.max(0, stockItem.stock - cartItem.qty);
    }
  });
  savePharmacyInventory(inventory);
};

export const addPharmacyStock = (newItems: any[]) => {
  const inventory = getPharmacyInventory();
  newItems.forEach(item => {
    const stockItem = inventory.find((i: any) => i.name.toLowerCase() === item.name.toLowerCase());
    if (stockItem) {
      const ratio = stockItem.packingRatio || 1;
      stockItem.stock += Number(item.qty || 0) * ratio;
      if (item.batch) stockItem.batch = item.batch;
      if (item.expiry) stockItem.expiry = item.expiry;
    } else {
      const ratio = item.packingRatio || 10;
      inventory.push({
        name: item.name,
        salt: 'Generic Compound',
        stock: Number(item.qty || 0) * ratio,
        batch: item.batch || 'NEW',
        expiry: item.expiry || '2026-12',
        power: 'Standard',
        price: Number(item.purRate || 100) * 1.25,
        type: 'Tablet',
        category: 'Tablet',
        packingRatio: ratio,
        sellingUnit: 'Strip',
        looseUnit: 'Tablet'
      });
    }
  });
  savePharmacyInventory(inventory);
};

// --- Patients Store ---
export const clearAllDemoData = () => {
  localStorage.setItem('hospital_patients', JSON.stringify([]));
  localStorage.setItem('hospital_bills', JSON.stringify([]));
  localStorage.setItem('hospital_appointments', JSON.stringify([]));
  localStorage.setItem('pharmacy_sales', JSON.stringify([]));
  localStorage.setItem('ipd_admissions', JSON.stringify([]));
  localStorage.removeItem('hospital_patients_backup');
  window.dispatchEvent(new Event('storage'));
};

export const getPatients = () => {
  const saved = localStorage.getItem('hospital_patients');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('hospital_patients', JSON.stringify([]));
  return [];
};

export const resetPatients = async () => {
  localStorage.setItem('hospital_patients', JSON.stringify([]));
  localStorage.removeItem('hospital_patients_backup');
  window.dispatchEvent(new Event('storage'));
  return [];
};

export const undoLastPatientImport = () => {
  const backup = localStorage.getItem('hospital_patients_backup');
  if (backup) {
    localStorage.setItem('hospital_patients', backup);
    localStorage.removeItem('hospital_patients_backup');
    window.dispatchEvent(new Event('storage'));
    return JSON.parse(backup);
  }
  return resetPatients();
};

export const savePatient = async (patient: any) => {
  const patients = getPatients();
  const idx = patients.findIndex((p: any) => p.id.toString() === patient.id.toString());
  if (idx >= 0) {
    patients[idx] = { ...patients[idx], ...patient };
  } else {
    patients.unshift(patient);
  }
  localStorage.setItem('hospital_patients', JSON.stringify(patients));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: patient.id.toString(),
      custom_id: patient.customId || `PAT-00${patient.id}`,
      name: patient.name,
      gender: patient.gender || 'Male',
      age: patient.age?.toString() || '30',
      relation: patient.relation || 'Son of',
      guardian_name: patient.relativeName || patient.fatherName || '',
      father_name: patient.fatherName || patient.relativeName || '',
      mobile: patient.mobile || '',
      email: patient.email || '',
      address: patient.address || '',
      aadhar: patient.aadhar || '',
      blood_group: patient.bloodGroup || '',
      treatment: patient.treatment || 'OPD Consultation',
      emergency_contact: patient.emergencyContact || '',
      emergency_phone: patient.emergencyPhone || '',
      medical_history: patient.history || '',
      registration_note: patient.registrationNote || '',
      photo_url: patient.avatar || null,
      status: patient.status || 'Registered',
      date: patient.date || new Date().toLocaleDateString('en-IN')
    };
    await supabase.from('patients').upsert(payload);
  } catch (err) {
    console.warn('Error saving patient to Supabase:', err);
  }
  return patients;
};

export const deletePatient = async (id: string | number) => {
  const patients = getPatients();
  const filtered = patients.filter((p: any) => p.id.toString() !== id.toString());
  localStorage.setItem('hospital_patients', JSON.stringify(filtered));
  window.dispatchEvent(new Event('storage'));

  try {
    await supabase.from('patients').delete().eq('id', id.toString());
  } catch (err) {
    console.warn('Error deleting patient from Supabase:', err);
  }
  return filtered;
};

// --- Optical Inventory ---
const DEFAULT_OPTICAL_INVENTORY = [
  { category: 'Frames', name: 'Titan Edge Slim', code: 'T-992', qty: 24, price: 3400 },
  { category: 'Frames', name: 'Ray-Ban Classic', code: 'RB-01', qty: 12, price: 4500 },
  { category: 'Lenses', name: 'Blue Cut 1.6 Index', code: 'LNS-BC', qty: 40, price: 1200 },
  { category: 'Lenses', name: 'Photochromic Grey', code: 'LNS-PG', qty: 15, price: 1800 },
];

export const getOpticalInventory = () => {
  const saved = localStorage.getItem('optical_inventory');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('optical_inventory', JSON.stringify(DEFAULT_OPTICAL_INVENTORY));
  return DEFAULT_OPTICAL_INVENTORY;
};

export const saveOpticalInventory = (inventory: any[]) => {
  localStorage.setItem('optical_inventory', JSON.stringify(inventory));
  window.dispatchEvent(new Event('storage'));
};

// --- Appointments Store ---
const DEFAULT_APPOINTMENTS: any[] = [];

export const getAppointments = () => {
  const saved = localStorage.getItem('hospital_appointments');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('hospital_appointments', JSON.stringify(DEFAULT_APPOINTMENTS));
  return DEFAULT_APPOINTMENTS;
};

export const saveAppointment = async (appointment: any) => {
  const appointments = getAppointments();
  const idx = appointments.findIndex((a: any) => a.id === appointment.id);
  if (idx >= 0) {
    appointments[idx] = { ...appointments[idx], ...appointment };
  } else {
    appointments.unshift(appointment);
  }
  localStorage.setItem('hospital_appointments', JSON.stringify(appointments));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: appointment.id,
      appointment_id: appointment.appointmentId || appointment.id,
      patient: appointment.patient || appointment.patientName,
      patient_id: appointment.patientId || null,
      gender: appointment.gender || null,
      age: appointment.age || null,
      mobile: appointment.mobile || null,
      doctor: appointment.doctor || null,
      department: appointment.department || null,
      date: appointment.date || null,
      time: appointment.time || null,
      fees: Number(appointment.fees || appointment.amount || 500),
      amount: Number(appointment.amount || appointment.fees || 500),
      payment_mode: appointment.paymentMode || 'Cash',
      txn_ref: appointment.txnRef || null,
      token: appointment.token || null,
      status: appointment.status || 'Confirmed'
    };
    await supabase.from('appointments').upsert(payload);
  } catch (err) {
    console.warn('Error saving appointment to Supabase:', err);
  }
  return appointments;
};

export const deleteAppointment = async (id: string) => {
  const appointments = getAppointments();
  const filtered = appointments.filter((a: any) => a.id !== id);
  localStorage.setItem('hospital_appointments', JSON.stringify(filtered));
  window.dispatchEvent(new Event('storage'));

  try {
    await supabase.from('appointments').delete().eq('id', id);
  } catch (err) {
    console.warn('Error deleting appointment from Supabase:', err);
  }
  return filtered;
};

// CSV & Helper Utilities
export const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
  const escapeCsv = (str: any) => {
    if (str === null || str === undefined) return '""';
    const s = String(str).replace(/"/g, '""');
    return `"${s}"`;
  };

  const csvLines = [
    headers.map(escapeCsv).join(','),
    ...rows.map(row => row.map(escapeCsv).join(','))
  ];
  const csvContent = csvLines.join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const parseCSVText = (text: string) => {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) return [];

  const parseLine = (line: string) => {
    const values = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  };

  const headers = parseLine(lines[0]).map(h => h.replace(/^"|"$/g, '').toLowerCase().trim());
  const records = [];

  for (let i = 1; i < lines.length; i++) {
    const rawVals = parseLine(lines[i]);
    if (rawVals.length === 0) continue;
    const obj: any = {};
    headers.forEach((h, idx) => {
      let val = rawVals[idx] ? rawVals[idx].replace(/^"|"$/g, '') : '';
      obj[h] = val;
    });
    records.push(obj);
  }
  return records;
};

// --- Doctors Store ---
const DEFAULT_DOCTORS: DoctorRecord[] = [
  { id: 'DOC01', name: 'Dr. Anita Mehta', spec: 'Retina Specialist', fee: 500, status: 'Online', phone: '+91 98765 43210', qualification: 'MS (Ophthal), Retina Fellow' },
  { id: 'DOC02', name: 'Dr. Sameer Kumar', spec: 'Cataract Surgeon', fee: 600, status: 'In Surgery', phone: '+91 98765 43211', qualification: 'MD (Ophthal), Phaco Expert' },
  { id: 'DOC03', name: 'Dr. Rajesh Gupta', spec: 'Glaucoma Expert', fee: 500, status: 'Offline', phone: '+91 98765 43212', qualification: 'MS (Ophthal), Glaucoma Fellow' },
  { id: 'DOC04', name: 'Dr. Alok Sharma', spec: 'Pachymetry & Cornea', fee: 500, status: 'Online', phone: '+91 98765 43213', qualification: 'DNB (Ophthal)' }
];

export const getDoctors = (): DoctorRecord[] => {
  const saved = localStorage.getItem('hospital_doctors');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('hospital_doctors', JSON.stringify(DEFAULT_DOCTORS));
  return DEFAULT_DOCTORS;
};

export const saveDoctor = async (doctor: DoctorRecord) => {
  const doctors = getDoctors();
  const idx = doctors.findIndex(d => d.id === doctor.id);
  if (idx >= 0) {
    doctors[idx] = { ...doctors[idx], ...doctor };
  } else {
    doctors.unshift(doctor);
  }
  localStorage.setItem('hospital_doctors', JSON.stringify(doctors));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: doctor.id,
      name: doctor.name,
      spec: doctor.spec,
      qualification: doctor.qualification || '',
      fee: Number(doctor.fee || 500),
      status: doctor.status || 'Online',
      phone: doctor.phone || '',
      avatar_url: doctor.avatarUrl || null
    };
    await supabase.from('doctors').upsert(payload);
  } catch (err) {
    console.warn('Error saving doctor to Supabase:', err);
  }
  return doctors;
};

export const deleteDoctor = async (id: string) => {
  const doctors = getDoctors();
  const filtered = doctors.filter(d => d.id !== id);
  localStorage.setItem('hospital_doctors', JSON.stringify(filtered));
  window.dispatchEvent(new Event('storage'));

  try {
    await supabase.from('doctors').delete().eq('id', id);
  } catch (err) {
    console.warn('Error deleting doctor from Supabase:', err);
  }
  return filtered;
};

// --- IPD Beds & Admissions Engine ---
export interface IPDBed {
  id: string;
  bedNo: string;
  wardName: string;
  status: 'Vacant' | 'Occupied' | 'Housekeeping' | 'Reserved';
  patientId?: string;
  patientName?: string;
  doctor?: string;
  admissionDate?: string;
  dailyRate: number;
}

export interface IPDAdmission {
  id: string;
  patientId: string;
  patientName: string;
  age: string;
  gender: string;
  mobile: string;
  guardianName?: string;
  doctor: string;
  department: string;
  wardName: string;
  bedNo: string;
  admissionDate: string;
  admissionTime: string;
  admissionType: string;
  condition: string;
  diagnosis?: string;
  advancePaid: number;
  status: 'Admitted' | 'Discharged' | 'Transferred';
  dischargeDate?: string;
}

const generateDefaultBeds = (): IPDBed[] => {
  const beds: IPDBed[] = [];
  // General Ward (20)
  for (let i = 1; i <= 20; i++) {
    beds.push({
      id: `GW-${100 + i}`,
      bedNo: `GW-${100 + i}`,
      wardName: 'General Ward',
      status: 'Vacant',
      dailyRate: 800
    });
  }
  // Private Room (8)
  for (let i = 1; i <= 8; i++) {
    beds.push({
      id: `PR-${200 + i}`,
      bedNo: `PR-${200 + i}`,
      wardName: 'Private Room',
      status: 'Vacant',
      dailyRate: 2500
    });
  }
  // Semi-Private (12)
  for (let i = 1; i <= 12; i++) {
    beds.push({
      id: `SP-${300 + i}`,
      bedNo: `SP-${300 + i}`,
      wardName: 'Semi-Private',
      status: 'Vacant',
      dailyRate: 1500
    });
  }
  // ICU / Recovery (4)
  for (let i = 1; i <= 4; i++) {
    beds.push({
      id: `ICU-0${i}`,
      bedNo: `ICU-0${i}`,
      wardName: 'ICU / Recovery',
      status: 'Vacant',
      dailyRate: 5000
    });
  }
  return beds;
};

export const getIPDBeds = (): IPDBed[] => {
  const saved = localStorage.getItem('ipd_beds');
  if (saved) return JSON.parse(saved);
  const def = generateDefaultBeds();
  localStorage.setItem('ipd_beds', JSON.stringify(def));
  return def;
};

export const saveIPDBed = async (bed: IPDBed) => {
  const beds = getIPDBeds();
  const idx = beds.findIndex(b => b.id === bed.id);
  if (idx >= 0) {
    beds[idx] = { ...beds[idx], ...bed };
  } else {
    beds.unshift(bed);
  }
  localStorage.setItem('ipd_beds', JSON.stringify(beds));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: bed.id,
      bed_no: bed.bedNo,
      ward_name: bed.wardName,
      status: bed.status,
      patient_id: bed.patientId || null,
      patient_name: bed.patientName || null,
      doctor: bed.doctor || null,
      admission_date: bed.admissionDate || null,
      daily_rate: bed.dailyRate || 1000,
      updated_at: new Date().toISOString()
    };
    await supabase.from('ipd_beds').upsert(payload);
  } catch (err) {
    console.warn('Error saving bed to Supabase:', err);
  }
  return beds;
};

export const getIPDAdmissions = (): IPDAdmission[] => {
  const saved = localStorage.getItem('ipd_admissions');
  if (saved) return JSON.parse(saved);
  const defaultAdmissions: IPDAdmission[] = [];
  localStorage.setItem('ipd_admissions', JSON.stringify(defaultAdmissions));
  return defaultAdmissions;
};

export const saveIPDAdmission = async (admission: IPDAdmission) => {
  const admissions = getIPDAdmissions();
  const idx = admissions.findIndex(a => a.id === admission.id);
  if (idx >= 0) {
    admissions[idx] = { ...admissions[idx], ...admission };
  } else {
    admissions.unshift(admission);
  }
  localStorage.setItem('ipd_admissions', JSON.stringify(admissions));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: admission.id,
      patient_id: admission.patientId,
      patient_name: admission.patientName,
      age: admission.age,
      gender: admission.gender,
      mobile: admission.mobile,
      guardian_name: admission.guardianName || null,
      doctor: admission.doctor,
      department: admission.department,
      ward_name: admission.wardName,
      bed_no: admission.bedNo,
      admission_date: admission.admissionDate,
      admission_time: admission.admissionTime,
      admission_type: admission.admissionType,
      condition: admission.condition,
      diagnosis: admission.diagnosis || null,
      advance_paid: admission.advancePaid || 0,
      status: admission.status,
      discharge_date: admission.dischargeDate || null
    };
    await supabase.from('ipd_admissions').upsert(payload);
  } catch (err) {
    console.warn('Error saving IPD admission to Supabase:', err);
  }
  return admissions;
};

export const assignBedToPatient = async (bedId: string, patientData: { patientId: string; patientName: string; doctor: string; admissionDate: string }) => {
  const beds = getIPDBeds();
  const bed = beds.find(b => b.id === bedId);
  if (bed) {
    bed.status = 'Occupied';
    bed.patientId = patientData.patientId;
    bed.patientName = patientData.patientName;
    bed.doctor = patientData.doctor;
    bed.admissionDate = patientData.admissionDate;
    await saveIPDBed(bed);
  }
  return getIPDBeds();
};

export const toggleBedCleaningStatus = async (bedId: string) => {
  const beds = getIPDBeds();
  const bed = beds.find(b => b.id === bedId);
  if (bed) {
    if (bed.status === 'Housekeeping') {
      bed.status = 'Vacant';
    } else {
      bed.status = 'Housekeeping';
      bed.patientId = undefined;
      bed.patientName = undefined;
      bed.doctor = undefined;
      bed.admissionDate = undefined;
    }
    await saveIPDBed(bed);
  }
  return getIPDBeds();
};

export const dischargePatientFromBed = async (bedId: string, dischargeDate: string) => {
  const beds = getIPDBeds();
  const bed = beds.find(b => b.id === bedId);
  if (bed) {
    const patId = bed.patientId;
    bed.status = 'Housekeeping';
    bed.patientId = undefined;
    bed.patientName = undefined;
    bed.doctor = undefined;
    bed.admissionDate = undefined;
    await saveIPDBed(bed);

    if (patId) {
      const admissions = getIPDAdmissions();
      const adm = admissions.find(a => a.patientId === patId || a.bedNo === bed.bedNo);
      if (adm) {
        adm.status = 'Discharged';
        adm.dischargeDate = dischargeDate;
        await saveIPDAdmission(adm);
      }
    }
  }
  return getIPDBeds();
};
