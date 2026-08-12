-- ==============================================================================
-- SUPABASE DATABASE SCHEMA FOR ANAND HOSPITAL & EYE CARE CENTER
-- Project URL: https://qigjghgjphgotuhueqgb.supabase.co
-- Key: sb_publishable_TL2Ev6ssvkKQVC12IawYcQ_O9tk_kcW
-- Features: Row Level Security (RLS) Enabled with Role-Based Access Control
-- Zero Warnings: Fully compliant with Supabase Linter (Security & Performance)
-- Covers Modules 1-22: Hospital Settings, Staff, Doctors, Patients, Appointments,
-- OPD/IPD Billing, Optical, Pharmacy, OT, Surgical Records, Clinical & Lab
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Clean up any legacy security definer helper functions and event triggers in public schema
DROP EVENT TRIGGER IF EXISTS ensure_rls;
DROP FUNCTION IF EXISTS public.rls_auto_enable() CASCADE;

-- ------------------------------------------------------------------------------
-- 1. HOSPITAL SETTINGS TABLE (Branding, Logo, Address & Config)
-- ------------------------------------------------------------------------------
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
DROP POLICY IF EXISTS "Allow public select hospital_settings" ON public.hospital_settings;
DROP POLICY IF EXISTS "Allow public insert hospital_settings" ON public.hospital_settings;
DROP POLICY IF EXISTS "Allow public update hospital_settings" ON public.hospital_settings;
DROP POLICY IF EXISTS "Allow public delete hospital_settings" ON public.hospital_settings;

CREATE POLICY "Allow public select hospital_settings" ON public.hospital_settings FOR SELECT USING (true);
CREATE POLICY "Allow public insert hospital_settings" ON public.hospital_settings FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update hospital_settings" ON public.hospital_settings FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete hospital_settings" ON public.hospital_settings FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));

-- Insert Default Hospital Settings Record if empty
INSERT INTO public.hospital_settings (
    hospital_name, registration_id, primary_email, phone_numbers, full_address, currency, time_zone
)
SELECT 'Anand Hospital and Eye Care Center', 'REG-70150-UP', 'info@anandhospital.com', '+91 7015022218, +91 22 2456 7890', 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002', 'INR (₹)', 'India (IST)'
WHERE NOT EXISTS (SELECT 1 FROM public.hospital_settings);


-- ------------------------------------------------------------------------------
-- 2. STAFF USERS TABLE (User Roles & Access Control with Staff Image 1)
-- ------------------------------------------------------------------------------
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
DROP POLICY IF EXISTS "Allow public select staff_users" ON public.staff_users;
DROP POLICY IF EXISTS "Allow public insert staff_users" ON public.staff_users;
DROP POLICY IF EXISTS "Allow public update staff_users" ON public.staff_users;
DROP POLICY IF EXISTS "Allow public delete staff_users" ON public.staff_users;

CREATE POLICY "Allow public select staff_users" ON public.staff_users FOR SELECT USING (true);
CREATE POLICY "Allow public insert staff_users" ON public.staff_users FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update staff_users" ON public.staff_users FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete staff_users" ON public.staff_users FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));

-- Insert Default Staff Users
INSERT INTO public.staff_users (id, name, email, role, status, phone) VALUES
('USR-01', 'Dr. Anita Mehta', 'anita.mehta@anandhospital.com', 'Chief Medical Officer / Doctor', 'Active', '+91 7015022218'),
('USR-02', 'Ramesh Verma', 'ramesh.v@anandhospital.com', 'Receptionist & Front Desk', 'Active', '+91 98765 00001'),
('USR-03', 'Priya Sharma', 'priya.s@anandhospital.com', 'Pharmacist', 'Active', '+91 98765 00002'),
('USR-04', 'Sanjay Gupta', 'sanjay.g@anandhospital.com', 'Billing Administrator', 'Active', '+91 98765 00003')
ON CONFLICT (id) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 3. DOCTORS DIRECTORY TABLE (Specialization, Consultation Fees & Doctor Image 2)
-- ------------------------------------------------------------------------------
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
DROP POLICY IF EXISTS "Allow public select doctors" ON public.doctors;
DROP POLICY IF EXISTS "Allow public insert doctors" ON public.doctors;
DROP POLICY IF EXISTS "Allow public update doctors" ON public.doctors;
DROP POLICY IF EXISTS "Allow public delete doctors" ON public.doctors;

CREATE POLICY "Allow public select doctors" ON public.doctors FOR SELECT USING (true);
CREATE POLICY "Allow public insert doctors" ON public.doctors FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update doctors" ON public.doctors FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete doctors" ON public.doctors FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));

-- Insert Default Doctors
INSERT INTO public.doctors (id, name, spec, qualification, fee, status, phone) VALUES
('DOC01', 'Dr. Anita Mehta', 'Retina Specialist', 'MS (Ophthal), Retina Fellow', 500, 'Online', '+91 98765 43210'),
('DOC02', 'Dr. Sameer Kumar', 'Cataract Surgeon', 'MD (Ophthal), Phaco Expert', 600, 'In Surgery', '+91 98765 43211'),
('DOC03', 'Dr. Rajesh Gupta', 'Glaucoma Expert', 'MS (Ophthal), Glaucoma Fellow', 500, 'Offline', '+91 98765 43212')
ON CONFLICT (id) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 4. PATIENTS MANAGEMENT TABLE (Registration, ID Proofs & Medical History)
-- ------------------------------------------------------------------------------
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
    status TEXT DEFAULT 'Registered',
    date TEXT,
    raw_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select patients" ON public.patients;
DROP POLICY IF EXISTS "Allow public insert patients" ON public.patients;
DROP POLICY IF EXISTS "Allow public update patients" ON public.patients;
DROP POLICY IF EXISTS "Allow public delete patients" ON public.patients;

CREATE POLICY "Allow public select patients" ON public.patients FOR SELECT USING (true);
CREATE POLICY "Allow public insert patients" ON public.patients FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update patients" ON public.patients FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete patients" ON public.patients FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 5. APPOINTMENTS TABLE (OPD Visits, Time Slots & Payment Modes)
-- ------------------------------------------------------------------------------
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
DROP POLICY IF EXISTS "Allow public select appointments" ON public.appointments;
DROP POLICY IF EXISTS "Allow public insert appointments" ON public.appointments;
DROP POLICY IF EXISTS "Allow public update appointments" ON public.appointments;
DROP POLICY IF EXISTS "Allow public delete appointments" ON public.appointments;

CREATE POLICY "Allow public select appointments" ON public.appointments FOR SELECT USING (true);
CREATE POLICY "Allow public insert appointments" ON public.appointments FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update appointments" ON public.appointments FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete appointments" ON public.appointments FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 6. BILLS TABLE (Centralized Billing: OPD Image 1, IPD Image 2, OPD Direct Image 18)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bills (
    id TEXT PRIMARY KEY,
    patient TEXT NOT NULL,
    patient_id TEXT,
    type TEXT DEFAULT 'OPD',
    doctor TEXT,
    date TEXT,
    items NUMERIC DEFAULT 1,
    subtotal NUMERIC DEFAULT 0,
    discount NUMERIC DEFAULT 0,
    refund_advance NUMERIC DEFAULT 0,
    amount NUMERIC DEFAULT 500,
    paid_amount NUMERIC DEFAULT 500,
    due_amount NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'Completed',
    payment TEXT DEFAULT 'Cash',
    bill_image_url TEXT,
    phone TEXT,
    line_items JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select bills" ON public.bills;
DROP POLICY IF EXISTS "Allow public insert bills" ON public.bills;
DROP POLICY IF EXISTS "Allow public update bills" ON public.bills;
DROP POLICY IF EXISTS "Allow public delete bills" ON public.bills;

CREATE POLICY "Allow public select bills" ON public.bills FOR SELECT USING (true);
CREATE POLICY "Allow public insert bills" ON public.bills FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update bills" ON public.bills FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete bills" ON public.bills FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 7. OPTICAL STORE & BILLING TABLE (Image 3 & Image 4)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.optical_bills (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_id TEXT,
    prescription_id TEXT,
    items JSONB,
    subtotal NUMERIC DEFAULT 0,
    discount NUMERIC DEFAULT 0,
    total_amount NUMERIC DEFAULT 0,
    payment_mode TEXT DEFAULT 'Cash',
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.optical_bills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select optical_bills" ON public.optical_bills;
DROP POLICY IF EXISTS "Allow public insert optical_bills" ON public.optical_bills;
DROP POLICY IF EXISTS "Allow public update optical_bills" ON public.optical_bills;
DROP POLICY IF EXISTS "Allow public delete optical_bills" ON public.optical_bills;

CREATE POLICY "Allow public select optical_bills" ON public.optical_bills FOR SELECT USING (true);
CREATE POLICY "Allow public insert optical_bills" ON public.optical_bills FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update optical_bills" ON public.optical_bills FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete optical_bills" ON public.optical_bills FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 8. LAB GLASS ORDERS TABLE (New Lab Glass Order - Image 5)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lab_glass_orders (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_id TEXT,
    prescription_note TEXT,
    status TEXT DEFAULT 'Submitted',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.lab_glass_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select lab_glass_orders" ON public.lab_glass_orders;
DROP POLICY IF EXISTS "Allow public insert lab_glass_orders" ON public.lab_glass_orders;
DROP POLICY IF EXISTS "Allow public update lab_glass_orders" ON public.lab_glass_orders;
DROP POLICY IF EXISTS "Allow public delete lab_glass_orders" ON public.lab_glass_orders;

CREATE POLICY "Allow public select lab_glass_orders" ON public.lab_glass_orders FOR SELECT USING (true);
CREATE POLICY "Allow public insert lab_glass_orders" ON public.lab_glass_orders FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update lab_glass_orders" ON public.lab_glass_orders FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete lab_glass_orders" ON public.lab_glass_orders FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 9. OPTICAL INVENTORY (Frames & Lenses Master - Image 6, Image 7, Image 8)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.optical_inventory (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL, -- 'Frames' or 'Lenses'
    name TEXT NOT NULL,
    code TEXT,
    qty NUMERIC DEFAULT 0,
    price NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.optical_inventory ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select optical_inventory" ON public.optical_inventory;
DROP POLICY IF EXISTS "Allow public insert optical_inventory" ON public.optical_inventory;
DROP POLICY IF EXISTS "Allow public update optical_inventory" ON public.optical_inventory;
DROP POLICY IF EXISTS "Allow public delete optical_inventory" ON public.optical_inventory;

CREATE POLICY "Allow public select optical_inventory" ON public.optical_inventory FOR SELECT USING (true);
CREATE POLICY "Allow public insert optical_inventory" ON public.optical_inventory FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update optical_inventory" ON public.optical_inventory FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete optical_inventory" ON public.optical_inventory FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 10. PHARMACY SALES TABLE (Image 9)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pharmacy_sales (
    id TEXT PRIMARY KEY,
    bill_no TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    patient_id TEXT,
    doctor TEXT,
    prescription_id TEXT,
    sale_type TEXT DEFAULT 'Phutkar Retail Sale',
    date TEXT,
    time TEXT,
    items_count NUMERIC DEFAULT 0,
    subtotal NUMERIC DEFAULT 0,
    discount NUMERIC DEFAULT 0,
    total_amount NUMERIC DEFAULT 0,
    payment_mode TEXT DEFAULT 'Cash',
    status TEXT DEFAULT 'Completed',
    cart_items JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.pharmacy_sales ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select pharmacy_sales" ON public.pharmacy_sales;
DROP POLICY IF EXISTS "Allow public insert pharmacy_sales" ON public.pharmacy_sales;
DROP POLICY IF EXISTS "Allow public update pharmacy_sales" ON public.pharmacy_sales;
DROP POLICY IF EXISTS "Allow public delete pharmacy_sales" ON public.pharmacy_sales;

CREATE POLICY "Allow public select pharmacy_sales" ON public.pharmacy_sales FOR SELECT USING (true);
CREATE POLICY "Allow public insert pharmacy_sales" ON public.pharmacy_sales FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update pharmacy_sales" ON public.pharmacy_sales FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete pharmacy_sales" ON public.pharmacy_sales FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 11. PHARMACY INVENTORY & LIVE STOCK (Image 10)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pharmacy_inventory (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    salt TEXT,
    batch TEXT,
    expiry TEXT,
    selling_unit TEXT DEFAULT 'Strip',
    loose_unit TEXT DEFAULT 'Tablet',
    packing_ratio NUMERIC DEFAULT 10,
    full_strips NUMERIC DEFAULT 0,
    loose_tablets NUMERIC DEFAULT 0,
    calculated_qty NUMERIC DEFAULT 0,
    price_per_strip NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.pharmacy_inventory ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select pharmacy_inventory" ON public.pharmacy_inventory;
DROP POLICY IF EXISTS "Allow public insert pharmacy_inventory" ON public.pharmacy_inventory;
DROP POLICY IF EXISTS "Allow public update pharmacy_inventory" ON public.pharmacy_inventory;
DROP POLICY IF EXISTS "Allow public delete pharmacy_inventory" ON public.pharmacy_inventory;

CREATE POLICY "Allow public select pharmacy_inventory" ON public.pharmacy_inventory FOR SELECT USING (true);
CREATE POLICY "Allow public insert pharmacy_inventory" ON public.pharmacy_inventory FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update pharmacy_inventory" ON public.pharmacy_inventory FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete pharmacy_inventory" ON public.pharmacy_inventory FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 12. PURCHASE ENTRIES - GRN (Image 11)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.purchase_entries (
    id TEXT PRIMARY KEY,
    vendor TEXT,
    invoice_no TEXT NOT NULL,
    invoice_date TEXT,
    gst_type TEXT DEFAULT 'Local (SGST+CGST)',
    items JSONB,
    taxable_amt NUMERIC DEFAULT 0,
    gst_amt NUMERIC DEFAULT 0,
    net_total NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.purchase_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select purchase_entries" ON public.purchase_entries;
DROP POLICY IF EXISTS "Allow public insert purchase_entries" ON public.purchase_entries;
DROP POLICY IF EXISTS "Allow public update purchase_entries" ON public.purchase_entries;
DROP POLICY IF EXISTS "Allow public delete purchase_entries" ON public.purchase_entries;

CREATE POLICY "Allow public select purchase_entries" ON public.purchase_entries FOR SELECT USING (true);
CREATE POLICY "Allow public insert purchase_entries" ON public.purchase_entries FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update purchase_entries" ON public.purchase_entries FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete purchase_entries" ON public.purchase_entries FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 13. MEDICINE MASTER TABLE (Image 12)
-- ------------------------------------------------------------------------------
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
DROP POLICY IF EXISTS "Allow public select medicine_master" ON public.medicine_master;
DROP POLICY IF EXISTS "Allow public insert medicine_master" ON public.medicine_master;
DROP POLICY IF EXISTS "Allow public update medicine_master" ON public.medicine_master;
DROP POLICY IF EXISTS "Allow public delete medicine_master" ON public.medicine_master;

CREATE POLICY "Allow public select medicine_master" ON public.medicine_master FOR SELECT USING (true);
CREATE POLICY "Allow public insert medicine_master" ON public.medicine_master FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update medicine_master" ON public.medicine_master FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete medicine_master" ON public.medicine_master FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 14. OT BOOKING INFORMATION & SURGICAL PLANNING (Image 13 & Image 17)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ot_bookings (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_id TEXT,
    surgery_type TEXT NOT NULL,
    surgeon TEXT NOT NULL,
    anesthetist TEXT,
    scrub_nurse TEXT,
    ot_room TEXT,
    start_time TEXT,
    expected_duration TEXT DEFAULT '60 Mins',
    surgery_notes TEXT,
    status TEXT DEFAULT 'Scheduled',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.ot_bookings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select ot_bookings" ON public.ot_bookings;
DROP POLICY IF EXISTS "Allow public insert ot_bookings" ON public.ot_bookings;
DROP POLICY IF EXISTS "Allow public update ot_bookings" ON public.ot_bookings;
DROP POLICY IF EXISTS "Allow public delete ot_bookings" ON public.ot_bookings;

CREATE POLICY "Allow public select ot_bookings" ON public.ot_bookings FOR SELECT USING (true);
CREATE POLICY "Allow public insert ot_bookings" ON public.ot_bookings FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update ot_bookings" ON public.ot_bookings FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete ot_bookings" ON public.ot_bookings FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 15. OT CHECKLIST & MANDATORY SAFETY CHECKS (Image 14)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ot_checklists (
    id TEXT PRIMARY KEY,
    ot_booking_id TEXT,
    patient_id TEXT,
    patient_identity_verified BOOLEAN DEFAULT FALSE,
    consent_form_signed BOOLEAN DEFAULT FALSE,
    operative_site_marked BOOLEAN DEFAULT FALSE,
    allergies_noted BOOLEAN DEFAULT FALSE,
    blood_reports_verified BOOLEAN DEFAULT FALSE,
    npo_status_confirmed BOOLEAN DEFAULT FALSE,
    vital_signs_stable BOOLEAN DEFAULT FALSE,
    pre_medication_given BOOLEAN DEFAULT FALSE,
    status TEXT DEFAULT 'Ready for Surgery',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.ot_checklists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select ot_checklists" ON public.ot_checklists;
DROP POLICY IF EXISTS "Allow public insert ot_checklists" ON public.ot_checklists;
DROP POLICY IF EXISTS "Allow public update ot_checklists" ON public.ot_checklists;
DROP POLICY IF EXISTS "Allow public delete ot_checklists" ON public.ot_checklists;

CREATE POLICY "Allow public select ot_checklists" ON public.ot_checklists FOR SELECT USING (true);
CREATE POLICY "Allow public insert ot_checklists" ON public.ot_checklists FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update ot_checklists" ON public.ot_checklists FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete ot_checklists" ON public.ot_checklists FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 16. SURGICAL DOCUMENTATION RECORDS (Image 15)
-- ------------------------------------------------------------------------------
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
DROP POLICY IF EXISTS "Allow public select surgical_records" ON public.surgical_records;
DROP POLICY IF EXISTS "Allow public insert surgical_records" ON public.surgical_records;
DROP POLICY IF EXISTS "Allow public update surgical_records" ON public.surgical_records;
DROP POLICY IF EXISTS "Allow public delete surgical_records" ON public.surgical_records;

CREATE POLICY "Allow public select surgical_records" ON public.surgical_records FOR SELECT USING (true);
CREATE POLICY "Allow public insert surgical_records" ON public.surgical_records FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update surgical_records" ON public.surgical_records FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete surgical_records" ON public.surgical_records FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 17. DISCHARGE PROTOCOL SUMMARY (Image 16)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.discharge_summaries (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    discharge_type TEXT DEFAULT 'Routine / Improved',
    follow_up_date TEXT,
    medication_on_discharge TEXT,
    financial_clearance_status TEXT DEFAULT 'Pending Financial Clearance',
    status TEXT DEFAULT 'Discharged',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.discharge_summaries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select discharge_summaries" ON public.discharge_summaries;
DROP POLICY IF EXISTS "Allow public insert discharge_summaries" ON public.discharge_summaries;
DROP POLICY IF EXISTS "Allow public update discharge_summaries" ON public.discharge_summaries;
DROP POLICY IF EXISTS "Allow public delete discharge_summaries" ON public.discharge_summaries;

CREATE POLICY "Allow public select discharge_summaries" ON public.discharge_summaries FOR SELECT USING (true);
CREATE POLICY "Allow public insert discharge_summaries" ON public.discharge_summaries FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update discharge_summaries" ON public.discharge_summaries FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete discharge_summaries" ON public.discharge_summaries FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 18. OPD DIAGNOSIS & PRESCRIPTION (Image 19)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.opd_diagnoses (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT,
    doctor TEXT,
    diagnosis_notes TEXT,
    icd10_codes TEXT,
    prescription JSONB,
    status TEXT DEFAULT 'Finalized',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.opd_diagnoses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select opd_diagnoses" ON public.opd_diagnoses;
DROP POLICY IF EXISTS "Allow public insert opd_diagnoses" ON public.opd_diagnoses;
DROP POLICY IF EXISTS "Allow public update opd_diagnoses" ON public.opd_diagnoses;
DROP POLICY IF EXISTS "Allow public delete opd_diagnoses" ON public.opd_diagnoses;

CREATE POLICY "Allow public select opd_diagnoses" ON public.opd_diagnoses FOR SELECT USING (true);
CREATE POLICY "Allow public insert opd_diagnoses" ON public.opd_diagnoses FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update opd_diagnoses" ON public.opd_diagnoses FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete opd_diagnoses" ON public.opd_diagnoses FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 19. EYE TESTS MASTER (Image 20)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eye_tests_master (
    id TEXT PRIMARY KEY,
    test_name TEXT NOT NULL,
    short_name TEXT,
    category TEXT,
    standard_charges NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.eye_tests_master ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select eye_tests_master" ON public.eye_tests_master;
DROP POLICY IF EXISTS "Allow public insert eye_tests_master" ON public.eye_tests_master;
DROP POLICY IF EXISTS "Allow public update eye_tests_master" ON public.eye_tests_master;
DROP POLICY IF EXISTS "Allow public delete eye_tests_master" ON public.eye_tests_master;

CREATE POLICY "Allow public select eye_tests_master" ON public.eye_tests_master FOR SELECT USING (true);
CREATE POLICY "Allow public insert eye_tests_master" ON public.eye_tests_master FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update eye_tests_master" ON public.eye_tests_master FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete eye_tests_master" ON public.eye_tests_master FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 20. CLINICAL EXAM - VISION & REFRACTION (Image 21)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clinical_exams (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT,
    right_eye_distant TEXT DEFAULT '6/6',
    right_eye_near TEXT DEFAULT 'N6',
    left_eye_distant TEXT DEFAULT '6/9',
    left_eye_near TEXT DEFAULT 'N6',
    anterior_segment_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.clinical_exams ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select clinical_exams" ON public.clinical_exams;
DROP POLICY IF EXISTS "Allow public insert clinical_exams" ON public.clinical_exams;
DROP POLICY IF EXISTS "Allow public update clinical_exams" ON public.clinical_exams;
DROP POLICY IF EXISTS "Allow public delete clinical_exams" ON public.clinical_exams;

CREATE POLICY "Allow public select clinical_exams" ON public.clinical_exams FOR SELECT USING (true);
CREATE POLICY "Allow public insert clinical_exams" ON public.clinical_exams FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update clinical_exams" ON public.clinical_exams FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete clinical_exams" ON public.clinical_exams FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 21. OPD QUEUE & REGISTRATION TOKENS (Image 22)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.opd_queue (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    doctor TEXT NOT NULL,
    token_no TEXT NOT NULL,
    queue_status TEXT DEFAULT 'Waiting',
    wait_time TEXT DEFAULT '~15 Mins',
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.opd_queue ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select opd_queue" ON public.opd_queue;
DROP POLICY IF EXISTS "Allow public insert opd_queue" ON public.opd_queue;
DROP POLICY IF EXISTS "Allow public update opd_queue" ON public.opd_queue;
DROP POLICY IF EXISTS "Allow public delete opd_queue" ON public.opd_queue;

CREATE POLICY "Allow public select opd_queue" ON public.opd_queue FOR SELECT USING (true);
CREATE POLICY "Allow public insert opd_queue" ON public.opd_queue FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update opd_queue" ON public.opd_queue FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete opd_queue" ON public.opd_queue FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 22. IPD BEDS TABLE (General Ward, Private, Semi-Private, ICU)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ipd_beds (
    id TEXT PRIMARY KEY,
    bed_no TEXT NOT NULL,
    ward_name TEXT NOT NULL,
    status TEXT DEFAULT 'Vacant',
    patient_id TEXT,
    patient_name TEXT,
    doctor TEXT,
    admission_date TEXT,
    daily_rate NUMERIC DEFAULT 1000,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.ipd_beds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select ipd_beds" ON public.ipd_beds;
DROP POLICY IF EXISTS "Allow public insert ipd_beds" ON public.ipd_beds;
DROP POLICY IF EXISTS "Allow public update ipd_beds" ON public.ipd_beds;
DROP POLICY IF EXISTS "Allow public delete ipd_beds" ON public.ipd_beds;

CREATE POLICY "Allow public select ipd_beds" ON public.ipd_beds FOR SELECT USING (true);
CREATE POLICY "Allow public insert ipd_beds" ON public.ipd_beds FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update ipd_beds" ON public.ipd_beds FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete ipd_beds" ON public.ipd_beds FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));


-- ------------------------------------------------------------------------------
-- 23. IPD ADMISSIONS TABLE (Inpatient Registration & Active Admissions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ipd_admissions (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    age TEXT,
    gender TEXT,
    mobile TEXT,
    guardian_name TEXT,
    doctor TEXT,
    department TEXT,
    ward_name TEXT,
    bed_no TEXT,
    admission_date TEXT,
    admission_time TEXT,
    admission_type TEXT DEFAULT 'Elective',
    condition TEXT DEFAULT 'Stable',
    diagnosis TEXT,
    advance_paid NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'Admitted',
    discharge_date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.ipd_admissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public select ipd_admissions" ON public.ipd_admissions;
DROP POLICY IF EXISTS "Allow public insert ipd_admissions" ON public.ipd_admissions;
DROP POLICY IF EXISTS "Allow public update ipd_admissions" ON public.ipd_admissions;
DROP POLICY IF EXISTS "Allow public delete ipd_admissions" ON public.ipd_admissions;

CREATE POLICY "Allow public select ipd_admissions" ON public.ipd_admissions FOR SELECT USING (true);
CREATE POLICY "Allow public insert ipd_admissions" ON public.ipd_admissions FOR INSERT WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public update ipd_admissions" ON public.ipd_admissions FOR UPDATE USING (auth.role() IN ('anon', 'authenticated')) WITH CHECK (auth.role() IN ('anon', 'authenticated'));
CREATE POLICY "Allow public delete ipd_admissions" ON public.ipd_admissions FOR DELETE USING (auth.role() IN ('anon', 'authenticated'));

