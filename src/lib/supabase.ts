import { createClient } from '@supabase/supabase-js';

const meta = import.meta as any;
const SUPABASE_URL = meta.env?.VITE_SUPABASE_URL || 'https://qigjghgjphgotuhueqgb.supabase.co';
const SUPABASE_ANON_KEY = meta.env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_TL2Ev6ssvkKQVC12IawYcQ_O9tk_kcW';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface HospitalSettings {
  id?: string;
  logoUrl?: string;
  hospitalName: string;
  registrationId: string;
  primaryEmail: string;
  phoneNumbers: string;
  fullAddress: string;
  currency: string;
  timeZone: string;
  updatedAt?: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Inactive';
  avatarUrl?: string;
  phone?: string;
}

export interface DoctorRecord {
  id: string;
  name: string;
  spec: string;
  qualification: string;
  fee: number;
  status: 'Online' | 'In Surgery' | 'Offline' | string;
  phone: string;
  avatarUrl?: string;
}

export interface FeeMasters {
  standardAppointmentFee: number;
  followUpFee: number;
  emergencyFee: number;
}

// Initial defaults matching user prompt requirements
export const DEFAULT_HOSPITAL_SETTINGS: HospitalSettings = {
  hospitalName: 'Anand Hospital and Eye Care Center',
  registrationId: 'REG-70150-UP',
  primaryEmail: 'info@anandhospital.com',
  phoneNumbers: '+91 7015022218, +91 22 2456 7890',
  fullAddress: 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002',
  currency: 'INR (₹)',
  timeZone: 'India (IST)',
  logoUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120' width='120' height='120'><rect width='120' height='120' rx='28' fill='%230E848F'/><path d='M60 25 C34 25 20 52 20 60 C20 68 34 95 60 95 C86 95 100 68 100 60 C100 52 86 25 60 25 Z' fill='none' stroke='%23FFFFFF' stroke-width='7' stroke-linecap='round'/><circle cx='60' cy='60' r='20' fill='%2310B981'/><circle cx='60' cy='60' r='10' fill='%23FFFFFF'/><path d='M60 46 V74 M46 60 H74' stroke='%230E848F' stroke-width='5' stroke-linecap='round'/></svg>"
};

export const DEFAULT_FEE_MASTERS: FeeMasters = {
  standardAppointmentFee: 500,
  followUpFee: 300,
  emergencyFee: 1000
};

// Helper function to sync and get Hospital Settings
export async function fetchHospitalSettings(): Promise<HospitalSettings> {
  try {
    const { data, error } = await supabase.from('hospital_settings').select('*').limit(1).single();
    if (error || !data) {
      return getLocalSettings();
    }
    const settings: HospitalSettings = {
      id: data.id,
      logoUrl: data.logo_url || data.logoUrl,
      hospitalName: data.hospital_name || data.hospitalName || DEFAULT_HOSPITAL_SETTINGS.hospitalName,
      registrationId: data.registration_id || data.registrationId || DEFAULT_HOSPITAL_SETTINGS.registrationId,
      primaryEmail: data.primary_email || data.primaryEmail || DEFAULT_HOSPITAL_SETTINGS.primaryEmail,
      phoneNumbers: data.phone_numbers || data.phoneNumbers || DEFAULT_HOSPITAL_SETTINGS.phoneNumbers,
      fullAddress: data.full_address || data.fullAddress || DEFAULT_HOSPITAL_SETTINGS.fullAddress,
      currency: data.currency || DEFAULT_HOSPITAL_SETTINGS.currency,
      timeZone: data.time_zone || data.timeZone || DEFAULT_HOSPITAL_SETTINGS.timeZone,
    };
    saveLocalSettings(settings);
    return settings;
  } catch (err) {
    console.warn('Supabase offline or error, fallback to local settings', err);
    return getLocalSettings();
  }
}

export async function saveHospitalSettingsSupabase(settings: HospitalSettings) {
  saveLocalSettings(settings);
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
    if (settings.id) {
      await supabase.from('hospital_settings').update(payload).eq('id', settings.id);
    } else {
      const { data } = await supabase.from('hospital_settings').insert([payload]).select();
      if (data && data[0]) {
        settings.id = data[0].id;
        saveLocalSettings(settings);
      }
    }
  } catch (err) {
    console.warn('Error persisting settings to Supabase:', err);
  }
}

function getLocalSettings(): HospitalSettings {
  const saved = localStorage.getItem('hospital_settings');
  if (saved) return JSON.parse(saved);
  localStorage.setItem('hospital_settings', JSON.stringify(DEFAULT_HOSPITAL_SETTINGS));
  return DEFAULT_HOSPITAL_SETTINGS;
}

function saveLocalSettings(settings: HospitalSettings) {
  localStorage.setItem('hospital_settings', JSON.stringify(settings));
  window.dispatchEvent(new Event('storage'));
}

// SQL Schema Generator snippet for SQL Editor in Supabase UI
export const SUPABASE_SQL_SCHEMA = `
-- Execute this SQL script in Supabase SQL Editor to initialize tables with Row Level Security (RLS) enabled:

-- 1. Hospital Settings Table
CREATE TABLE IF NOT EXISTS public.hospital_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    hospital_name TEXT NOT NULL DEFAULT 'Anand Hospital and Eye Care Center',
    registration_id TEXT DEFAULT 'REG-70150-UP',
    primary_email TEXT DEFAULT 'info@anandhospital.com',
    phone_numbers TEXT DEFAULT '+91 7015022218, +91 22 2456 7890',
    full_address TEXT DEFAULT 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002',
    currency TEXT DEFAULT 'INR (₹)',
    time_zone TEXT DEFAULT 'India (IST)',
    logo_url TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.hospital_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select hospital_settings" ON public.hospital_settings FOR SELECT USING (true);
CREATE POLICY "Allow public insert hospital_settings" ON public.hospital_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update hospital_settings" ON public.hospital_settings FOR UPDATE USING (true);

-- 2. Staff Users Table
CREATE TABLE IF NOT EXISTS public.staff_users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    role TEXT NOT NULL,
    status TEXT DEFAULT 'Active',
    avatar_url TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.staff_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select staff_users" ON public.staff_users FOR SELECT USING (true);
CREATE POLICY "Allow public insert staff_users" ON public.staff_users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update staff_users" ON public.staff_users FOR UPDATE USING (true);
CREATE POLICY "Allow public delete staff_users" ON public.staff_users FOR DELETE USING (true);

-- 3. Doctor Directory Table
CREATE TABLE IF NOT EXISTS public.doctors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    spec TEXT NOT NULL,
    qualification TEXT,
    fee NUMERIC DEFAULT 500,
    status TEXT DEFAULT 'Online',
    phone TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select doctors" ON public.doctors FOR SELECT USING (true);
CREATE POLICY "Allow public insert doctors" ON public.doctors FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update doctors" ON public.doctors FOR UPDATE USING (true);
CREATE POLICY "Allow public delete doctors" ON public.doctors FOR DELETE USING (true);

-- 4. Patients Table
CREATE TABLE IF NOT EXISTS public.patients (
    id TEXT PRIMARY KEY,
    custom_id TEXT,
    name TEXT NOT NULL,
    gender TEXT,
    age TEXT,
    dob TEXT,
    relation TEXT,
    guardian_name TEXT,
    father_name TEXT,
    mobile TEXT,
    email TEXT,
    address TEXT,
    aadhar TEXT,
    blood_group TEXT,
    treatment TEXT,
    emergency_contact TEXT,
    emergency_phone TEXT,
    medical_history TEXT,
    registration_note TEXT,
    photo_url TEXT,
    status TEXT DEFAULT 'Admitted',
    date TEXT,
    raw_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select patients" ON public.patients FOR SELECT USING (true);
CREATE POLICY "Allow public insert patients" ON public.patients FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update patients" ON public.patients FOR UPDATE USING (true);
CREATE POLICY "Allow public delete patients" ON public.patients FOR DELETE USING (true);

-- 5. Appointments Table
CREATE TABLE IF NOT EXISTS public.appointments (
    id TEXT PRIMARY KEY,
    appointment_id TEXT,
    patient TEXT NOT NULL,
    patient_id TEXT,
    gender TEXT,
    age TEXT,
    mobile TEXT,
    doctor TEXT,
    department TEXT,
    date TEXT,
    time TEXT,
    fees NUMERIC DEFAULT 500,
    amount NUMERIC DEFAULT 500,
    payment_mode TEXT DEFAULT 'Cash',
    txn_ref TEXT,
    token TEXT,
    status TEXT DEFAULT 'Confirmed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select appointments" ON public.appointments FOR SELECT USING (true);
CREATE POLICY "Allow public insert appointments" ON public.appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update appointments" ON public.appointments FOR UPDATE USING (true);
CREATE POLICY "Allow public delete appointments" ON public.appointments FOR DELETE USING (true);

-- 6. Billing & Fees Table
CREATE TABLE IF NOT EXISTS public.bills (
    id TEXT PRIMARY KEY,
    patient TEXT NOT NULL,
    type TEXT DEFAULT 'OPD',
    doctor TEXT,
    date TEXT,
    items NUMERIC DEFAULT 1,
    amount NUMERIC DEFAULT 500,
    paid_amount NUMERIC DEFAULT 500,
    due_amount NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'Completed',
    payment TEXT DEFAULT 'Cash',
    bill_image_url TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select bills" ON public.bills FOR SELECT USING (true);
CREATE POLICY "Allow public insert bills" ON public.bills FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update bills" ON public.bills FOR UPDATE USING (true);
CREATE POLICY "Allow public delete bills" ON public.bills FOR DELETE USING (true);

-- 7. Pharmacy Sales Table
CREATE TABLE IF NOT EXISTS public.pharmacy_sales (
    id TEXT PRIMARY KEY,
    bill_no TEXT,
    patient_name TEXT,
    patient_id TEXT,
    doctor TEXT,
    prescription_id TEXT,
    sale_type TEXT DEFAULT 'Retail',
    date TEXT,
    time TEXT,
    items_count NUMERIC DEFAULT 0,
    subtotal NUMERIC DEFAULT 0,
    discount NUMERIC DEFAULT 0,
    total_amount NUMERIC DEFAULT 0,
    payment_mode TEXT DEFAULT 'Cash',
    status TEXT DEFAULT 'Completed',
    cart_items JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.pharmacy_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select pharmacy_sales" ON public.pharmacy_sales FOR SELECT USING (true);
CREATE POLICY "Allow public insert pharmacy_sales" ON public.pharmacy_sales FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update pharmacy_sales" ON public.pharmacy_sales FOR UPDATE USING (true);
CREATE POLICY "Allow public delete pharmacy_sales" ON public.pharmacy_sales FOR DELETE USING (true);

-- 8. Pharmacy Inventory Table
CREATE TABLE IF NOT EXISTS public.pharmacy_inventory (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    salt TEXT,
    batch TEXT,
    expiry TEXT,
    selling_unit TEXT DEFAULT 'Strip',
    loose_unit TEXT DEFAULT 'Tablet',
    packing_ratio NUMERIC DEFAULT 10,
    calculated_qty NUMERIC DEFAULT 0,
    price_per_strip NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.pharmacy_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select pharmacy_inventory" ON public.pharmacy_inventory FOR SELECT USING (true);
CREATE POLICY "Allow public insert pharmacy_inventory" ON public.pharmacy_inventory FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update pharmacy_inventory" ON public.pharmacy_inventory FOR UPDATE USING (true);
CREATE POLICY "Allow public delete pharmacy_inventory" ON public.pharmacy_inventory FOR DELETE USING (true);

-- 9. Optical Inventory & Glass Orders
CREATE TABLE IF NOT EXISTS public.optical_inventory (
    id TEXT PRIMARY KEY,
    category TEXT,
    name TEXT NOT NULL,
    code TEXT,
    qty NUMERIC DEFAULT 0,
    price NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.optical_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select optical_inventory" ON public.optical_inventory FOR SELECT USING (true);
CREATE POLICY "Allow public insert optical_inventory" ON public.optical_inventory FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.lab_glass_orders (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_id TEXT,
    prescription_note TEXT,
    status TEXT DEFAULT 'Pending Lab',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.lab_glass_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select lab_glass_orders" ON public.lab_glass_orders FOR SELECT USING (true);
CREATE POLICY "Allow public insert lab_glass_orders" ON public.lab_glass_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update lab_glass_orders" ON public.lab_glass_orders FOR UPDATE USING (true);
CREATE POLICY "Allow public delete lab_glass_orders" ON public.lab_glass_orders FOR DELETE USING (true);

-- 10. OT Bookings, Checklists & Surgical Records
CREATE TABLE IF NOT EXISTS public.ot_bookings (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_id TEXT,
    surgery_type TEXT,
    surgeon TEXT,
    anesthetist TEXT,
    scrub_nurse TEXT,
    ot_room TEXT,
    start_time TEXT,
    expected_duration TEXT,
    surgery_notes TEXT,
    status TEXT DEFAULT 'Scheduled',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.ot_bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select ot_bookings" ON public.ot_bookings FOR SELECT USING (true);
CREATE POLICY "Allow public insert ot_bookings" ON public.ot_bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update ot_bookings" ON public.ot_bookings FOR UPDATE USING (true);
CREATE POLICY "Allow public delete ot_bookings" ON public.ot_bookings FOR DELETE USING (true);

CREATE TABLE IF NOT EXISTS public.ot_checklists (
    id TEXT PRIMARY KEY,
    ot_booking_id TEXT,
    patient_id TEXT,
    patient_identity_verified BOOLEAN DEFAULT true,
    consent_form_signed BOOLEAN DEFAULT true,
    operative_site_marked BOOLEAN DEFAULT true,
    allergies_noted BOOLEAN DEFAULT true,
    blood_reports_verified BOOLEAN DEFAULT true,
    npo_status_confirmed BOOLEAN DEFAULT true,
    vital_signs_stable BOOLEAN DEFAULT true,
    pre_medication_given BOOLEAN DEFAULT true,
    status TEXT DEFAULT 'Ready for Surgery',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.ot_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select ot_checklists" ON public.ot_checklists FOR SELECT USING (true);
CREATE POLICY "Allow public insert ot_checklists" ON public.ot_checklists FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.surgical_records (
    id TEXT PRIMARY KEY,
    ot_booking_id TEXT,
    patient_id TEXT,
    eye_operated TEXT DEFAULT 'Right',
    lens_serial_no TEXT,
    iol_power TEXT,
    instruments_used TEXT,
    complications TEXT DEFAULT 'None',
    outcome TEXT DEFAULT 'Successful',
    detailed_surgery_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.surgical_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select surgical_records" ON public.surgical_records FOR SELECT USING (true);
CREATE POLICY "Allow public insert surgical_records" ON public.surgical_records FOR INSERT WITH CHECK (true);

-- 11. Discharge Summaries & OPD Diagnoses
CREATE TABLE IF NOT EXISTS public.discharge_summaries (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT,
    discharge_type TEXT DEFAULT 'Routine / Improved',
    follow_up_date TEXT,
    medication_on_discharge TEXT,
    financial_clearance_status TEXT DEFAULT 'Financial Clearance Done',
    status TEXT DEFAULT 'Discharged',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.discharge_summaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select discharge_summaries" ON public.discharge_summaries FOR SELECT USING (true);
CREATE POLICY "Allow public insert discharge_summaries" ON public.discharge_summaries FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.opd_diagnoses (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT,
    doctor TEXT,
    diagnosis_notes TEXT,
    icd10_codes TEXT,
    prescription JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'Finalized',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.opd_diagnoses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select opd_diagnoses" ON public.opd_diagnoses FOR SELECT USING (true);
CREATE POLICY "Allow public insert opd_diagnoses" ON public.opd_diagnoses FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.clinical_exams (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT,
    right_eye_distant TEXT DEFAULT '6/6',
    right_eye_near TEXT DEFAULT 'N6',
    left_eye_distant TEXT DEFAULT '6/6',
    left_eye_near TEXT DEFAULT 'N6',
    anterior_segment_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.clinical_exams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select clinical_exams" ON public.clinical_exams FOR SELECT USING (true);
CREATE POLICY "Allow public insert clinical_exams" ON public.clinical_exams FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.purchase_entries (
    id TEXT PRIMARY KEY,
    vendor TEXT,
    invoice_no TEXT,
    invoice_date TEXT,
    gst_type TEXT DEFAULT 'Local (SGST+CGST)',
    items JSONB DEFAULT '[]'::jsonb,
    taxable_amt NUMERIC DEFAULT 0,
    gst_amt NUMERIC DEFAULT 0,
    net_total NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.purchase_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select purchase_entries" ON public.purchase_entries FOR SELECT USING (true);
CREATE POLICY "Allow public insert purchase_entries" ON public.purchase_entries FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update purchase_entries" ON public.purchase_entries FOR UPDATE USING (true);

CREATE TABLE IF NOT EXISTS public.medicine_master (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT,
    hsn_code TEXT DEFAULT '3004',
    salt_name TEXT,
    box_size TEXT,
    unit TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.medicine_master ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select medicine_master" ON public.medicine_master FOR SELECT USING (true);
CREATE POLICY "Allow public insert medicine_master" ON public.medicine_master FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update medicine_master" ON public.medicine_master FOR UPDATE USING (true);

CREATE TABLE IF NOT EXISTS public.pharmacy_vendors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    gstin TEXT,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.pharmacy_vendors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select pharmacy_vendors" ON public.pharmacy_vendors FOR SELECT USING (true);
CREATE POLICY "Allow public insert pharmacy_vendors" ON public.pharmacy_vendors FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update pharmacy_vendors" ON public.pharmacy_vendors FOR UPDATE USING (true);
CREATE POLICY "Allow public delete pharmacy_vendors" ON public.pharmacy_vendors FOR DELETE USING (true);

CREATE TABLE IF NOT EXISTS public.medicine_units (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.medicine_units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select medicine_units" ON public.medicine_units FOR SELECT USING (true);
CREATE POLICY "Allow public insert medicine_units" ON public.medicine_units FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update medicine_units" ON public.medicine_units FOR UPDATE USING (true);
CREATE POLICY "Allow public delete medicine_units" ON public.medicine_units FOR DELETE USING (true);

CREATE TABLE IF NOT EXISTS public.eye_tests_master (
    id TEXT PRIMARY KEY,
    test_name TEXT NOT NULL,
    short_name TEXT,
    category TEXT,
    standard_charges NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.eye_tests_master ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select eye_tests_master" ON public.eye_tests_master FOR SELECT USING (true);
CREATE POLICY "Allow public insert eye_tests_master" ON public.eye_tests_master FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.opd_queue (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    doctor TEXT,
    token_no TEXT,
    queue_status TEXT DEFAULT 'Waiting',
    wait_time TEXT DEFAULT '~15 Mins',
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.opd_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select opd_queue" ON public.opd_queue FOR SELECT USING (true);
CREATE POLICY "Allow public insert opd_queue" ON public.opd_queue FOR INSERT WITH CHECK (true);
`;
