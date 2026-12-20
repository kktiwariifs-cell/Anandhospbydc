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
        doctor: p.raw_data?.doctor || p.doctor || '',
        vitals: p.raw_data?.vitals || p.vitals || undefined,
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
      let existingLocalBills: any[] = [];
      try {
        existingLocalBills = JSON.parse(localStorage.getItem('hospital_bills') || '[]');
      } catch {
        existingLocalBills = [];
      }
      const localBillMap = new Map<string, any>(
        existingLocalBills.map((lb: any) => [String(lb.id), lb])
      );

      const formattedBills = billData
        .filter(b => !['B-9285', 'B-0054', 'B-9696'].includes(b.id) && !['Neha Gupta', 'Walk-in central Patient'].includes(b.patient))
        .map(b => {
          const local = localBillMap.get(String(b.id)) || {};
          return {
            ...local,
            id: b.id,
            patient: b.patient,
            type: b.type || local.type || 'OPD',
            doctor: b.doctor ?? local.doctor,
            date: b.date || local.date,
            items: b.items || local.items || 1,
            amount: Number(b.amount ?? local.amount ?? 500),
            paidAmount: Number(b.paid_amount ?? local.paidAmount ?? b.amount ?? 500),
            dueAmount: Number(b.due_amount ?? local.dueAmount ?? 0),
            status: b.status || local.status || 'Completed',
            payment: b.payment || local.payment || 'Cash',
            billImageUrl: b.bill_image_url ?? local.billImageUrl,
            phone: b.phone ?? local.phone
          };
        });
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

    // 9. Sync Pharmacy Sales
    const { data: pharmSalesData } = await supabase.from('pharmacy_sales').select('*').order('created_at', { ascending: false });
    if (pharmSalesData && pharmSalesData.length > 0) {
      const formattedPharmSales = pharmSalesData.map(s => {
        const billNo = s.bill_no || s.id;
        const patientName = s.patient_name || 'Walk-in Patient';
        const itemsCount = Number(s.items_count || (Array.isArray(s.cart_items) ? s.cart_items.length : 1));
        const totalAmount = Number(s.total_amount || 0);
        const paymentMode = s.payment_mode || 'Cash';
        return {
          id: s.id,
          billNo,
          patient: patientName,
          patientName,
          patientId: s.patient_id,
          doctor: s.doctor,
          prescriptionId: s.prescription_id,
          saleType: s.sale_type,
          date: s.date,
          time: s.time,
          items: itemsCount,
          itemsCount,
          subtotal: Number(s.subtotal || totalAmount),
          discount: Number(s.discount || 0),
          total: totalAmount,
          totalAmount,
          payment: paymentMode,
          paymentMode,
          status: s.status || 'Completed',
          cartItems: Array.isArray(s.cart_items) ? s.cart_items : []
        };
      });
      localStorage.setItem('pharmacy_sales', JSON.stringify(formattedPharmSales));
    }

    // 10. Sync Pharmacy Inventory
    const { data: pharmInvData } = await supabase.from('pharmacy_inventory').select('*');
    if (pharmInvData && pharmInvData.length > 0) {
      const formattedPharmInv = pharmInvData.map(i => ({
        id: i.id,
        name: i.name,
        salt: i.salt,
        batch: i.batch,
        expiry: i.expiry,
        sellingUnit: i.selling_unit,
        looseUnit: i.loose_unit,
        packingRatio: Number(i.packing_ratio || 10),
        stock: Number(i.calculated_qty || 0),
        price: Number(i.price_per_strip || 0)
      }));
      localStorage.setItem('pharmacy_inventory', JSON.stringify(formattedPharmInv));
    }

    // 11. Sync Optical Inventory
    const { data: optInvData } = await supabase.from('optical_inventory').select('*');
    if (optInvData && optInvData.length > 0) {
      const formattedOptInv = optInvData.map(o => ({
        id: o.id,
        category: o.category,
        name: o.name,
        code: o.code,
        qty: Number(o.qty || 0),
        price: Number(o.price || 0)
      }));
      localStorage.setItem('optical_inventory', JSON.stringify(formattedOptInv));
    }

    // 12. Sync Optical Glass Orders
    const { data: glassOrdersData } = await supabase.from('lab_glass_orders').select('*').order('created_at', { ascending: false });
    if (glassOrdersData && glassOrdersData.length > 0) {
      const formattedGlassOrders = glassOrdersData.map(g => ({
        id: g.id,
        patient: g.patient_name,
        patientId: g.patient_id,
        prescription: g.prescription_note,
        status: g.status,
        date: g.created_at ? new Date(g.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      }));
      localStorage.setItem('optical_glass_orders', JSON.stringify(formattedGlassOrders));
    }

    // 13. Sync OT Bookings
    const { data: otData } = await supabase.from('ot_bookings').select('*').order('created_at', { ascending: false });
    if (otData && otData.length > 0) {
      const formattedOt = otData.map(o => ({
        id: o.id,
        patientName: o.patient_name,
        patientId: o.patient_id,
        surgeryType: o.surgery_type,
        surgeon: o.surgeon,
        anesthetist: o.anesthetist,
        scrubNurse: o.scrub_nurse,
        otRoom: o.ot_room,
        startTime: o.start_time,
        expectedDuration: o.expected_duration,
        surgeryNotes: o.surgery_notes,
        status: o.status
      }));
      localStorage.setItem('ot_bookings', JSON.stringify(formattedOt));
    }

    // 14. Sync OT Checklists
    const { data: otCheckData } = await supabase.from('ot_checklists').select('*');
    if (otCheckData && otCheckData.length > 0) {
      localStorage.setItem('ot_checklists', JSON.stringify(otCheckData));
    }

    // 15. Sync Surgical Records
    const { data: surgRecData } = await supabase.from('surgical_records').select('*').order('created_at', { ascending: false });
    if (surgRecData && surgRecData.length > 0) {
      localStorage.setItem('surgical_records', JSON.stringify(surgRecData));
    }

    // 16. Sync Discharge Summaries
    const { data: dischargeData } = await supabase.from('discharge_summaries').select('*').order('created_at', { ascending: false });
    if (dischargeData && dischargeData.length > 0) {
      localStorage.setItem('discharge_summaries', JSON.stringify(dischargeData));
    }

    // 17. Sync OPD Diagnoses
    const { data: opdDiagData } = await supabase.from('opd_diagnoses').select('*').order('created_at', { ascending: false });
    if (opdDiagData && opdDiagData.length > 0) {
      localStorage.setItem('opd_diagnoses', JSON.stringify(opdDiagData));
    }

    // 18. Sync Clinical Exams
    const { data: examData } = await supabase.from('clinical_exams').select('*').order('created_at', { ascending: false });
    if (examData && examData.length > 0) {
      localStorage.setItem('clinical_exams', JSON.stringify(examData));
    }

    // 19. Sync Purchase Entries
    const { data: purchaseData } = await supabase.from('purchase_entries').select('*').order('created_at', { ascending: false });
    if (purchaseData && purchaseData.length > 0) {
      localStorage.setItem('purchase_entries', JSON.stringify(purchaseData));
    }

    // 20. Sync Medicine Master
    const { data: medMasterData } = await supabase.from('medicine_master').select('*');
    if (medMasterData && medMasterData.length > 0) {
      localStorage.setItem('medicine_master', JSON.stringify(medMasterData));
      const existingLocalMasterRaw = localStorage.getItem('pharmacy_master_medicines');
      const existingLocalMaster: any[] = existingLocalMasterRaw ? JSON.parse(existingLocalMasterRaw) : [];
      const mappedFromDb = medMasterData.map((m: any) => ({
        id: m.id,
        category: m.category || 'Tablet',
        product: m.name,
        generic: m.salt_name || '',
        hsn: m.hsn_code || '3004',
        boxSize: m.box_size || '10x10',
        unit: m.unit || 'Strips'
      }));
      const merged = [...mappedFromDb];
      for (const localItem of existingLocalMaster) {
        if (!merged.some(dbItem => dbItem.product.toLowerCase() === String(localItem.product || '').toLowerCase())) {
          merged.push(localItem);
        }
      }
      localStorage.setItem('pharmacy_master_medicines', JSON.stringify(merged));
    }

    // 20b. Sync Pharmacy Vendors
    const { data: vendorsData } = await supabase.from('pharmacy_vendors').select('*').order('created_at', { ascending: false });
    if (vendorsData && vendorsData.length > 0) {
      localStorage.setItem('pharmacy_vendors', JSON.stringify(vendorsData.map((v: any) => ({
        id: v.id,
        name: v.name,
        phone: v.phone || '',
        gstin: v.gstin || '',
        address: v.address || ''
      }))));
    }

    // 20c. Sync Medicine Units
    const { data: unitsData } = await supabase.from('medicine_units').select('*');
    if (unitsData && unitsData.length > 0) {
      const mergedUnits = [...DEFAULT_MEDICINE_UNITS];
      for (const u of unitsData) {
        const cleanName = String(u.name || '').trim();
        if (cleanName && !mergedUnits.some(x => x.toLowerCase() === cleanName.toLowerCase())) {
          mergedUnits.push(cleanName);
        }
      }
      localStorage.setItem('pharmacy_medicine_units', JSON.stringify(mergedUnits));
    }

    // 21. Sync Eye Tests Master
    const { data: eyeTestsData } = await supabase.from('eye_tests_master').select('*');
    if (eyeTestsData && eyeTestsData.length > 0) {
      localStorage.setItem('eye_tests_master', JSON.stringify(eyeTestsData));
    }

    // 22. Sync OPD Queue
    const { data: queueData } = await supabase.from('opd_queue').select('*').order('created_at', { ascending: false });
    if (queueData && queueData.length > 0) {
      localStorage.setItem('opd_queue', JSON.stringify(queueData));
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
export const normalizePharmacySale = (s: any) => {
  if (!s) return s;
  const billNo = s.billNo || s.bill_no || s.id || `PH-${Date.now().toString().slice(-6)}`;
  const patientName = s.patient || s.patientName || s.patient_name || 'Walk-in Patient';
  const cartItems = Array.isArray(s.cartItems) ? s.cartItems : (Array.isArray(s.cart_items) ? s.cart_items : []);
  const itemsCount = Number(s.items ?? s.itemsCount ?? s.items_count ?? (cartItems.length || 1));
  const totalAmount = Number(s.total ?? s.totalAmount ?? s.total_amount ?? 0);
  const paymentMode = s.payment || s.paymentMode || s.payment_mode || 'Cash';
  return {
    ...s,
    id: s.id || billNo,
    billNo,
    patient: patientName,
    patientName,
    items: itemsCount,
    itemsCount,
    total: totalAmount,
    totalAmount,
    subtotal: Number(s.subtotal ?? totalAmount),
    discount: Number(s.discount ?? 0),
    payment: paymentMode,
    paymentMode,
    status: s.status || 'Completed',
    cartItems,
  };
};

export const getPharmacySales = () => {
  const saved = localStorage.getItem('pharmacy_sales');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.map(normalizePharmacySale) : [];
    } catch {
      return [];
    }
  }
  return [];
};

export const savePharmacySale = async (sale: any) => {
  const normalizedSale = normalizePharmacySale(sale);
  const sales = getPharmacySales();
  const idx = sales.findIndex((s: any) => s.id === normalizedSale.id || s.billNo === normalizedSale.billNo);
  const isNewSale = idx < 0;
  if (idx >= 0) {
    sales[idx] = { ...sales[idx], ...normalizedSale };
  } else {
    sales.unshift(normalizedSale);
  }
  localStorage.setItem('pharmacy_sales', JSON.stringify(sales));
  if (isNewSale && normalizedSale.cartItems && normalizedSale.cartItems.length > 0) {
    deductPharmacyStock(normalizedSale.cartItems);
  }
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: normalizedSale.id,
      bill_no: normalizedSale.billNo,
      patient_name: normalizedSale.patientName,
      patient_id: normalizedSale.patientId || null,
      doctor: normalizedSale.doctor || null,
      prescription_id: normalizedSale.prescriptionId || null,
      sale_type: normalizedSale.saleType || 'Retail',
      date: normalizedSale.date || new Date().toISOString().split('T')[0],
      time: normalizedSale.time || new Date().toLocaleTimeString(),
      items_count: normalizedSale.itemsCount,
      subtotal: normalizedSale.subtotal,
      discount: normalizedSale.discount,
      total_amount: normalizedSale.totalAmount,
      payment_mode: normalizedSale.paymentMode,
      status: normalizedSale.status,
      cart_items: normalizedSale.cartItems
    };
    await supabase.from('pharmacy_sales').upsert(payload);
  } catch (err) {
    console.warn('Error saving pharmacy sale to Supabase:', err);
  }

  return sales;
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

export const savePharmacyInventory = async (inventory: any[]) => {
  localStorage.setItem('pharmacy_inventory', JSON.stringify(inventory));
  window.dispatchEvent(new Event('storage'));

  try {
    const payloads = inventory.map(item => ({
      id: item.id || `MED-${item.name.replace(/\s+/g, '-').toLowerCase()}`,
      name: item.name,
      salt: item.salt || null,
      batch: item.batch || null,
      expiry: item.expiry || null,
      selling_unit: item.sellingUnit || 'Strip',
      loose_unit: item.looseUnit || 'Tablet',
      packing_ratio: item.packingRatio || 10,
      calculated_qty: item.stock || 0,
      price_per_strip: item.price || 0
    }));
    if (payloads.length > 0) {
      await supabase.from('pharmacy_inventory').upsert(payloads);
    }
  } catch (err) {
    console.warn('Error saving pharmacy inventory to Supabase:', err);
  }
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
      const unitStr = String(item.unit || '').trim();
      const isStripLike = !unitStr || /strip|box|pack/i.test(unitStr);
      const ratio = Number(item.packingRatio) || (isStripLike ? 10 : 1);
      inventory.push({
        name: item.name,
        salt: item.salt || 'Generic Compound',
        stock: Number(item.qty || 0) * ratio,
        batch: item.batch || 'NEW',
        expiry: item.expiry || '2026-12',
        power: item.power || 'Standard',
        price: Number(item.purRate || 100) * 1.25,
        type: item.category || 'Tablet',
        category: item.category || 'Tablet',
        packingRatio: ratio,
        sellingUnit: item.sellingUnit || unitStr || 'Strip',
        looseUnit: item.looseUnit || (isStripLike ? 'Tablet' : unitStr)
      });
    }
  });
  savePharmacyInventory(inventory);
};

// --- Pharmacy Vendors Store ---
const DEFAULT_PHARMACY_VENDORS = [
  { id: 'V-01', name: 'Universal Medico Labs', phone: '+91 98765 43210', gstin: '09AAACU1234F1Z5', address: 'Lucknow Road, Basti UP' },
  { id: 'V-02', name: 'Global Eye Care Supplies', phone: '+91 98111 22334', gstin: '09AAACG5678H1Z2', address: 'Medical Market, Gorakhpur UP' }
];

export const getPharmacyVendors = () => {
  try {
    const saved = localStorage.getItem('pharmacy_vendors');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore invalid localStorage data
  }
  localStorage.setItem('pharmacy_vendors', JSON.stringify(DEFAULT_PHARMACY_VENDORS));
  return DEFAULT_PHARMACY_VENDORS;
};

export const savePharmacyVendor = (vendor: { id?: string; name: string; phone?: string; gstin?: string; address?: string }) => {
  const list = getPharmacyVendors();
  const cleanName = vendor.name.trim();
  if (!cleanName) return list;
  const existingIdx = list.findIndex((v: any) => v.name.toLowerCase() === cleanName.toLowerCase());
  const record = {
    id: vendor.id || `V-${Date.now().toString().slice(-5)}`,
    name: cleanName,
    phone: (vendor.phone || '').trim(),
    gstin: (vendor.gstin || '').trim().toUpperCase(),
    address: (vendor.address || '').trim()
  };
  if (existingIdx >= 0) {
    list[existingIdx] = { ...list[existingIdx], ...record };
  } else {
    list.unshift(record);
  }
  localStorage.setItem('pharmacy_vendors', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));
  supabase.from('pharmacy_vendors').upsert(record).then(({ error }) => {
    if (error) console.warn('Error saving vendor to Supabase:', error);
  });
  return list;
};

// --- Pharmacy Medicine Units Store ---
export const DEFAULT_MEDICINE_UNITS = [
  'Strips',
  'Strip',
  'Tablet',
  'Capsule',
  'Bottle',
  'Tube',
  'Vial',
  'Ampoule',
  'Ml',
  'Drops',
  'Sachet',
  'Box',
  'Pack',
  'Piece',
  'Unit'
];

export const getMedicineUnits = (): string[] => {
  try {
    const saved = localStorage.getItem('pharmacy_medicine_units');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore invalid localStorage data
  }
  localStorage.setItem('pharmacy_medicine_units', JSON.stringify(DEFAULT_MEDICINE_UNITS));
  return DEFAULT_MEDICINE_UNITS;
};

export const saveMedicineUnit = (unitName: string): string[] => {
  const clean = unitName.trim();
  const units = getMedicineUnits();
  if (!clean) return units;
  if (!units.some(u => u.toLowerCase() === clean.toLowerCase())) {
    const updated = [...units, clean];
    localStorage.setItem('pharmacy_medicine_units', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
    const unitId = `UNIT-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    supabase.from('medicine_units').upsert({ id: unitId, name: clean }).then(({ error }) => {
      if (error) console.warn('Error saving medicine unit to Supabase:', error);
    });
    return updated;
  }
  return units;
};

// --- Optical Glass Orders Store ---
export const getOpticalOrders = () => {
  const saved = localStorage.getItem('optical_glass_orders');
  if (saved) return JSON.parse(saved);
  return [];
};

export const saveOpticalOrder = async (order: any) => {
  const orders = getOpticalOrders();
  const idx = orders.findIndex((o: any) => o.id === order.id);
  if (idx >= 0) {
    orders[idx] = { ...orders[idx], ...order };
  } else {
    orders.unshift(order);
  }
  localStorage.setItem('optical_glass_orders', JSON.stringify(orders));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: order.id,
      patient_name: order.patient || order.patientName,
      patient_id: order.patientId || null,
      prescription_note: order.prescription || null,
      status: order.status || 'Pending Lab'
    };
    await supabase.from('lab_glass_orders').upsert(payload);
  } catch (err) {
    console.warn('Error saving glass order to Supabase:', err);
  }
  return orders;
};

export const deleteOpticalOrder = async (id: string) => {
  const orders = getOpticalOrders();
  const filtered = orders.filter((o: any) => o.id !== id);
  localStorage.setItem('optical_glass_orders', JSON.stringify(filtered));
  window.dispatchEvent(new Event('storage'));

  try {
    await supabase.from('lab_glass_orders').delete().eq('id', id);
  } catch (err) {
    console.warn('Error deleting glass order from Supabase:', err);
  }
  return filtered;
};

// --- OT & Surgery Store ---
export const getOTBookings = () => {
  const saved = localStorage.getItem('ot_bookings');
  if (saved) return JSON.parse(saved);
  return [];
};

export const saveOTBooking = async (booking: any) => {
  const bookings = getOTBookings();
  const idx = bookings.findIndex((b: any) => b.id === booking.id);
  if (idx >= 0) {
    bookings[idx] = { ...bookings[idx], ...booking };
  } else {
    bookings.unshift(booking);
  }
  localStorage.setItem('ot_bookings', JSON.stringify(bookings));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: booking.id,
      patient_name: booking.patientName || booking.patient,
      patient_id: booking.patientId || null,
      surgery_type: booking.surgeryType || 'Cataract Phaco',
      surgeon: booking.surgeon,
      anesthetist: booking.anesthetist || null,
      scrub_nurse: booking.scrubNurse || null,
      ot_room: booking.otRoom || 'OT-1',
      start_time: booking.startTime || null,
      expected_duration: booking.expectedDuration || '60 Mins',
      surgery_notes: booking.surgeryNotes || null,
      status: booking.status || 'Scheduled'
    };
    await supabase.from('ot_bookings').upsert(payload);
  } catch (err) {
    console.warn('Error saving OT booking to Supabase:', err);
  }
  return bookings;
};

export const deleteOTBooking = async (id: string) => {
  const bookings = getOTBookings();
  const filtered = bookings.filter((b: any) => b.id !== id);
  localStorage.setItem('ot_bookings', JSON.stringify(filtered));
  window.dispatchEvent(new Event('storage'));

  try {
    await supabase.from('ot_bookings').delete().eq('id', id);
  } catch (err) {
    console.warn('Error deleting OT booking from Supabase:', err);
  }
  return filtered;
};

export const getOTChecklists = () => {
  const saved = localStorage.getItem('ot_checklists');
  return saved ? JSON.parse(saved) : [];
};

export const saveOTChecklist = async (checklist: any) => {
  const list = getOTChecklists();
  const idx = list.findIndex((c: any) => c.id === checklist.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...checklist };
  else list.unshift(checklist);
  localStorage.setItem('ot_checklists', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: checklist.id,
      ot_booking_id: checklist.otBookingId || null,
      patient_id: checklist.patientId || null,
      patient_identity_verified: !!checklist.patientIdentityVerified,
      consent_form_signed: !!checklist.consentFormSigned,
      operative_site_marked: !!checklist.operativeSiteMarked,
      allergies_noted: !!checklist.allergiesNoted,
      blood_reports_verified: !!checklist.bloodReportsVerified,
      npo_status_confirmed: !!checklist.npoStatusConfirmed,
      vital_signs_stable: !!checklist.vitalSignsStable,
      pre_medication_given: !!checklist.preMedicationGiven,
      status: checklist.status || 'Ready for Surgery'
    };
    await supabase.from('ot_checklists').upsert(payload);
  } catch (err) {
    console.warn('Error saving OT checklist to Supabase:', err);
  }
  return list;
};

export const getSurgicalRecords = () => {
  const saved = localStorage.getItem('surgical_records');
  return saved ? JSON.parse(saved) : [];
};

export const saveSurgicalRecord = async (record: any) => {
  const list = getSurgicalRecords();
  const idx = list.findIndex((r: any) => r.id === record.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...record };
  else list.unshift(record);
  localStorage.setItem('surgical_records', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: record.id,
      ot_booking_id: record.otBookingId || null,
      patient_id: record.patientId || null,
      eye_operated: record.eyeOperated || 'Right',
      lens_serial_no: record.lensSerialNo || null,
      iol_power: record.iolPower || null,
      instruments_used: record.instrumentsUsed || null,
      complications: record.complications || 'None',
      outcome: record.outcome || 'Successful',
      detailed_surgery_notes: record.detailedSurgeryNotes || null
    };
    await supabase.from('surgical_records').upsert(payload);
  } catch (err) {
    console.warn('Error saving surgical record to Supabase:', err);
  }
  return list;
};

export const getDischargeSummaries = () => {
  const saved = localStorage.getItem('discharge_summaries');
  return saved ? JSON.parse(saved) : [];
};

export const saveDischargeSummary = async (summary: any) => {
  const list = getDischargeSummaries();
  const idx = list.findIndex((s: any) => s.id === summary.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...summary };
  else list.unshift(summary);
  localStorage.setItem('discharge_summaries', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: summary.id,
      patient_id: summary.patientId,
      patient_name: summary.patientName,
      discharge_type: summary.dischargeType || 'Routine / Improved',
      follow_up_date: summary.followUpDate || null,
      medication_on_discharge: summary.medicationOnDischarge || null,
      financial_clearance_status: summary.financialClearanceStatus || 'Financial Clearance Done',
      status: summary.status || 'Discharged'
    };
    await supabase.from('discharge_summaries').upsert(payload);
  } catch (err) {
    console.warn('Error saving discharge summary to Supabase:', err);
  }
  return list;
};

export const getOpdDiagnoses = () => {
  const saved = localStorage.getItem('opd_diagnoses');
  return saved ? JSON.parse(saved) : [];
};

export const saveOpdDiagnosis = async (diag: any) => {
  const list = getOpdDiagnoses();
  const idx = list.findIndex((d: any) => d.id === diag.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...diag };
  else list.unshift(diag);
  localStorage.setItem('opd_diagnoses', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: diag.id,
      patient_id: diag.patientId,
      patient_name: diag.patientName || null,
      doctor: diag.doctor || null,
      diagnosis_notes: diag.diagnosisNotes || null,
      icd10_codes: diag.icd10Codes || null,
      prescription: diag.prescription || [],
      status: diag.status || 'Finalized'
    };
    await supabase.from('opd_diagnoses').upsert(payload);
  } catch (err) {
    console.warn('Error saving OPD diagnosis to Supabase:', err);
  }
  return list;
};

export const getClinicalExams = () => {
  const saved = localStorage.getItem('clinical_exams');
  return saved ? JSON.parse(saved) : [];
};

export const saveClinicalExam = async (exam: any) => {
  const list = getClinicalExams();
  const idx = list.findIndex((e: any) => e.id === exam.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...exam };
  else list.unshift(exam);
  localStorage.setItem('clinical_exams', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: exam.id,
      patient_id: exam.patientId,
      patient_name: exam.patientName || null,
      right_eye_distant: exam.rightEyeDistant || '6/6',
      right_eye_near: exam.rightEyeNear || 'N6',
      left_eye_distant: exam.leftEyeDistant || '6/6',
      left_eye_near: exam.leftEyeNear || 'N6',
      anterior_segment_notes: exam.anteriorSegmentNotes || null
    };
    await supabase.from('clinical_exams').upsert(payload);
  } catch (err) {
    console.warn('Error saving clinical exam to Supabase:', err);
  }
  return list;
};

export const getPurchaseEntries = () => {
  const saved = localStorage.getItem('purchase_entries');
  return saved ? JSON.parse(saved) : [];
};

export const savePurchaseEntry = async (entry: any) => {
  const list = getPurchaseEntries();
  const idx = list.findIndex((p: any) => p.id === entry.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...entry };
  else list.unshift(entry);
  localStorage.setItem('purchase_entries', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: entry.id,
      vendor: entry.vendor || null,
      invoice_no: entry.invoiceNo,
      invoice_date: entry.invoiceDate || null,
      gst_type: entry.gstType || 'Local (SGST+CGST)',
      items: entry.items || [],
      taxable_amt: entry.taxableAmt || 0,
      gst_amt: entry.gstAmt || 0,
      net_total: entry.netTotal || 0
    };
    await supabase.from('purchase_entries').upsert(payload);
  } catch (err) {
    console.warn('Error saving purchase entry to Supabase:', err);
  }
  return list;
};

export const getMedicineMaster = () => {
  const saved = localStorage.getItem('medicine_master');
  return saved ? JSON.parse(saved) : [];
};

export const saveMedicineMaster = async (item: any) => {
  const list = getMedicineMaster();
  const idx = list.findIndex((m: any) => m.id === item.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...item };
  else list.unshift(item);
  localStorage.setItem('medicine_master', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: item.id,
      name: item.name,
      category: item.category || null,
      hsn_code: item.hsnCode || '3004',
      salt_name: item.saltName || null,
      box_size: item.boxSize || null,
      unit: item.unit || null
    };
    await supabase.from('medicine_master').upsert(payload);
  } catch (err) {
    console.warn('Error saving medicine master to Supabase:', err);
  }
  return list;
};

export const getEyeTestsMaster = () => {
  const saved = localStorage.getItem('eye_tests_master');
  return saved ? JSON.parse(saved) : [];
};

export const saveEyeTestMaster = async (test: any) => {
  const list = getEyeTestsMaster();
  const idx = list.findIndex((t: any) => t.id === test.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...test };
  else list.unshift(test);
  localStorage.setItem('eye_tests_master', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: test.id,
      test_name: test.testName,
      short_name: test.shortName || null,
      category: test.category || null,
      standard_charges: test.standardCharges || 0
    };
    await supabase.from('eye_tests_master').upsert(payload);
  } catch (err) {
    console.warn('Error saving eye test master to Supabase:', err);
  }
  return list;
};

export const getOpdQueue = () => {
  const saved = localStorage.getItem('opd_queue');
  return saved ? JSON.parse(saved) : [];
};

export const saveOpdQueue = async (item: any) => {
  const list = getOpdQueue();
  const idx = list.findIndex((q: any) => q.id === item.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...item };
  else list.unshift(item);
  localStorage.setItem('opd_queue', JSON.stringify(list));
  window.dispatchEvent(new Event('storage'));

  try {
    const payload = {
      id: item.id,
      patient_id: item.patientId,
      patient_name: item.patientName,
      doctor: item.doctor,
      token_no: item.tokenNo,
      queue_status: item.queueStatus || 'Waiting',
      wait_time: item.waitTime || '~15 Mins',
      date: item.date || new Date().toISOString().split('T')[0]
    };
    await supabase.from('opd_queue').upsert(payload);
  } catch (err) {
    console.warn('Error saving OPD queue item to Supabase:', err);
  }
  return list;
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
      date: patient.date || new Date().toLocaleDateString('en-IN'),
      raw_data: {
        ...(patient.rawData || {}),
        doctor: patient.doctor || '',
        vitals: patient.vitals || null
      }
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

export const propagateDoctorRename = async (oldName: string, newName: string) => {
  if (!oldName || !newName || oldName === newName) return;

  const patients = getPatients();
  let patientsChanged = false;
  for (const p of patients) {
    if (p.doctor === oldName) {
      p.doctor = newName;
      patientsChanged = true;
      await savePatient(p);
    }
  }
  if (patientsChanged) {
    localStorage.setItem('hospital_patients', JSON.stringify(patients));
  }

  const appointments = getAppointments();
  let aptsChanged = false;
  for (const a of appointments) {
    if (a.doctor === oldName) {
      a.doctor = newName;
      aptsChanged = true;
      await saveAppointment(a);
    }
  }
  if (aptsChanged) {
    localStorage.setItem('hospital_appointments', JSON.stringify(appointments));
  }

  const bills = getBills();
  let billsChanged = false;
  for (const b of bills) {
    if (b.doctor === oldName) {
      b.doctor = newName;
      billsChanged = true;
      await saveBill(b);
    }
  }
  if (billsChanged) {
    localStorage.setItem('hospital_bills', JSON.stringify(bills));
  }

  window.dispatchEvent(new Event('storage'));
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
