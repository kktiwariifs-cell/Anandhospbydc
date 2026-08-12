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
`;
