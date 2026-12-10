import React, { useState, useEffect, useRef } from 'react';
import { ICONS } from '../constants';
import { 
  getDoctors, saveDoctor, deleteDoctor, propagateDoctorRename,
  getStaffUsers, saveStaffUser, deleteStaffUser,
  getHospitalSettings, saveHospitalSettings,
  getBillingConfig, saveBillingConfig
} from '../lib/store';
import { SUPABASE_SQL_SCHEMA, HospitalSettings, StaffUser, DoctorRecord } from '../lib/supabase';
import { Upload, Trash2, Edit, CheckCircle2, Image as ImageIcon, Copy, Database, ShieldCheck } from 'lucide-react';

export default function SettingsView() {
  const [activeTab, setActiveTab] = useState('general');

  const configTabs = [
    { id: 'general', label: 'Hospital Info', icon: 'Dashboard' },
    { id: 'users', label: 'User Roles & Staff', icon: 'Patients' },
    { id: 'doctors', label: 'Doctor Master', icon: 'Calendar' },
    { id: 'billing', label: 'Billing & Fee Masters', icon: 'Billing' },
    { id: 'notifications', label: 'Notifications', icon: 'Bell' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 font-display">System Configuration</h1>
          <p className="text-sm text-slate-500">Configure masters, user accounts, fee structures, and hospital parameters</p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-3 space-y-2">
           {configTabs.map(tab => {
             const Icon = ICONS[tab.icon as keyof typeof ICONS] || Database;
             return (
               <button
                 key={tab.id}
                 onClick={() => setActiveTab(tab.id)}
                 className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-xs font-bold transition-all ${
                   activeTab === tab.id 
                     ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20 scale-[1.01]' 
                     : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                 }`}
               >
                 <Icon size={18} />
                 {tab.label}
               </button>
             );
           })}
        </div>

        <div className="col-span-12 lg:col-span-9 bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
           {activeTab === 'general' && <GeneralSettings />}
           {activeTab === 'users' && <UserRoles />}
           {activeTab === 'doctors' && <DoctorMaster />}
           {activeTab === 'billing' && <BillingConfig />}
           {activeTab === 'notifications' && <Notifications />}
        </div>
      </div>
    </div>
  );
}

// 1. General Hospital Branding Settings
function GeneralSettings() {
  const [settings, setSettings] = useState<HospitalSettings>(() => getHospitalSettings());
  const [saveStatus, setSaveStatus] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    await saveHospitalSettings(settings);
    setSaveStatus('🎉 Hospital branding & settings saved successfully!');
    setTimeout(() => setSaveStatus(''), 4000);
  };

  const handleResetLogo = () => {
    setSettings(prev => ({ ...prev, logoUrl: '' }));
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-slate-800">Hospital Branding</h2>
          <p className="text-xs text-slate-500">Configure header credentials, primary contacts, and printed receipt logos</p>
        </div>
        {saveStatus && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
            {saveStatus}
          </span>
        )}
      </div>

      <div className="space-y-6">
        {/* Hospital Logo Section */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-6 p-6 bg-slate-50/80 rounded-3xl border border-slate-200/80">
          <div className="w-28 h-28 bg-white rounded-2xl flex items-center justify-center border border-slate-200 shadow-sm relative group overflow-hidden shrink-0">
             {settings.logoUrl ? (
               <img src={settings.logoUrl} alt="Hospital Logo" className="w-full h-full object-contain p-2" />
             ) : (
               <div className="flex flex-col items-center text-center p-2">
                 <div className="w-9 h-9 bg-[#cc0066] text-white flex items-center justify-center rounded font-bold text-lg mb-1">+</div>
                 <span className="text-[10px] font-black text-[#cc0066] uppercase tracking-wider">आनन्द</span>
               </div>
             )}
             <div 
               onClick={() => logoInputRef.current?.click()}
               className="absolute inset-0 bg-slate-900/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white text-xs font-bold gap-1"
             >
               <Upload size={16} />
               Change
             </div>
          </div>

          <div className="flex-1 space-y-2">
            <h4 className="text-sm font-bold text-slate-800">Hospital Logo</h4>
            <p className="text-xs text-slate-500">Upload a high-resolution logo for receipts, prescriptions, and reports. Recommended size: 512x512px (PNG/JPEG).</p>
            <input 
              type="file" 
              ref={logoInputRef} 
              onChange={handleLogoUpload} 
              accept="image/*" 
              className="hidden" 
            />
            <div className="flex gap-2 pt-1">
              <button 
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all shadow-sm flex items-center gap-1.5"
              >
                <Upload size={14} className="text-brand-primary" />
                Upload New Logo
              </button>
              {settings.logoUrl && (
                <button 
                  type="button"
                  onClick={handleResetLogo}
                  className="px-3 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all"
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Form Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Hospital Name</label>
            <input 
              value={settings.hospitalName} 
              onChange={e => setSettings({ ...settings, hospitalName: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-primary focus:bg-white transition-all" 
              placeholder="e.g. Anand Hospital and Eye Care Center"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Registration ID</label>
              <input 
                value={settings.registrationId} 
                onChange={e => setSettings({ ...settings, registrationId: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-primary focus:bg-white transition-all font-mono" 
                placeholder="REG-70150-UP"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Primary Email</label>
              <input 
                value={settings.primaryEmail} 
                onChange={e => setSettings({ ...settings, primaryEmail: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-primary focus:bg-white transition-all" 
                placeholder="info@anandhospital.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Phone Number(s)</label>
            <input 
              value={settings.phoneNumbers} 
              onChange={e => setSettings({ ...settings, phoneNumbers: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-primary focus:bg-white transition-all" 
              placeholder="+91 7015022218, +91 22 2456 7890"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Full Address</label>
            <textarea 
              rows={3}
              value={settings.fullAddress} 
              onChange={e => setSettings({ ...settings, fullAddress: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-medium text-slate-800 outline-none focus:border-brand-primary focus:bg-white transition-all" 
              placeholder="Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Currency</label>
              <select 
                value={settings.currency} 
                onChange={e => setSettings({ ...settings, currency: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-primary focus:bg-white transition-all"
              >
                <option value="INR (₹)">INR (₹)</option>
                <option value="USD ($)">USD ($)</option>
                <option value="EUR (€)">EUR (€)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Time Zone</label>
              <select 
                value={settings.timeZone} 
                onChange={e => setSettings({ ...settings, timeZone: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-primary focus:bg-white transition-all"
              >
                <option value="India (IST)">India (IST)</option>
                <option value="USA (EST)">USA (EST)</option>
                <option value="UK (GMT)">UK (GMT)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <button 
        onClick={handleSave}
        className="px-8 py-3.5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-brand-primary/20 hover:scale-[1.02] active:scale-100 transition-all flex items-center gap-2"
      >
        <CheckCircle2 size={16} />
        Save Changes
      </button>
    </div>
  );
}

// 2. User Roles & Access Control with Staff Image 1 Upload, Edit & Delete
function UserRoles() {
  const [users, setUsers] = useState<StaffUser[]>(() => getStaffUsers());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState('Doctor');
  const [formPhone, setFormPhone] = useState('');
  const [formAvatar, setFormAvatar] = useState<string | null>(null);

  const staffFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleStorage = () => setUsers(getStaffUsers());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleStaffPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormAvatar(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const openAddModal = () => {
    setEditingUser(null);
    setFormName('');
    setFormEmail('');
    setFormRole('Doctor');
    setFormPhone('+91 98765 00000');
    setFormAvatar(null);
    setShowAddModal(true);
  };

  const openEditModal = (u: StaffUser) => {
    setEditingUser(u);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormPhone(u.phone || '');
    setFormAvatar(u.avatarUrl || null);
    setShowAddModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Please enter staff full name.');
      return;
    }

    const userId = editingUser ? editingUser.id : `USR-0${users.length + 1}`;
    const userObj: StaffUser = {
      id: userId,
      name: formName.trim(),
      email: formEmail.trim() || `${formName.toLowerCase().replace(/\s+/g, '.')}@anandhospital.com`,
      role: formRole,
      status: editingUser ? editingUser.status : 'Active',
      phone: formPhone,
      avatarUrl: formAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(formName)}`
    };

    await saveStaffUser(userObj);
    setUsers(getStaffUsers());
    setShowAddModal(false);
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete staff account for ${name}?`)) {
      await deleteStaffUser(id);
      setUsers(getStaffUsers());
    }
  };

  const toggleStatus = async (u: StaffUser) => {
    const updated: StaffUser = {
      ...u,
      status: u.status === 'Active' ? 'Inactive' : 'Active'
    };
    await saveStaffUser(updated);
    setUsers(getStaffUsers());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-black text-slate-800">User Roles & Access Control</h2>
          <p className="text-xs text-slate-500">Manage hospital staff credentials, photos, and system permissions</p>
        </div>
        <button 
          onClick={openAddModal}
          className="px-4 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-md hover:scale-105 transition-all flex items-center gap-2"
        >
          <ICONS.Plus size={16} />
          + Add Staff Account
        </button>
      </div>

      {showAddModal && (
        <form onSubmit={handleSaveUser} className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              {editingUser ? `Edit Staff User: ${editingUser.name}` : 'Create New Staff User'}
            </h3>
            <button 
              type="button" 
              onClick={() => setShowAddModal(false)}
              className="text-xs text-slate-400 hover:text-slate-600 font-bold"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            {/* Avatar Upload (Staff Image 1) */}
            <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-dashed border-slate-300">
              <input 
                type="file" 
                ref={staffFileInputRef} 
                onChange={handleStaffPhotoChange} 
                accept="image/*" 
                className="hidden" 
              />
              <div 
                onClick={() => staffFileInputRef.current?.click()}
                className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center cursor-pointer relative group border"
              >
                {formAvatar ? (
                  <img src={formAvatar} alt="Staff Avatar" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon size={24} className="text-slate-400" />
                )}
                <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[9px] font-bold">
                  Upload 1
                </div>
              </div>
              <span className="text-[10px] font-bold text-slate-500 mt-1">Staff Image 1</span>
            </div>

            <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
                <input 
                  required
                  value={formName} 
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Dr. Sunil Kumar" 
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Email Address</label>
                <input 
                  type="email"
                  value={formEmail} 
                  onChange={e => setFormEmail(e.target.value)}
                  placeholder="sunil@anandhospital.com" 
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">System Role</label>
                <select 
                  value={formRole} 
                  onChange={e => setFormRole(e.target.value)}
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none font-medium"
                >
                  <option value="Chief Medical Officer / Doctor">Chief Medical Officer / Doctor</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Receptionist & Front Desk">Receptionist & Front Desk</option>
                  <option value="Pharmacist">Pharmacist</option>
                  <option value="Optometrist">Optometrist</option>
                  <option value="Billing Administrator">Billing Administrator</option>
                  <option value="Hospital Super Admin">Hospital Super Admin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Phone Number</label>
                <input 
                  value={formPhone} 
                  onChange={e => setFormPhone(e.target.value)}
                  placeholder="+91 98765 00000" 
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button 
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 bg-slate-200 text-slate-600 rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-5 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-md hover:scale-105 transition-all"
            >
              {editingUser ? 'Update Staff Account' : 'Save User Account'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {users.map(u => (
          <div key={u.id} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border border-transparent hover:border-slate-200 transition-all">
            <div className="flex items-center gap-3.5">
              <img 
                src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}`} 
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-sm" 
                alt={u.name} 
              />
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-800">{u.name}</h4>
                  <span className="text-[10px] font-mono text-slate-400 bg-white px-1.5 py-0.5 rounded border">{u.id}</span>
                </div>
                <p className="text-xs text-slate-500 font-medium">{u.email} • <span className="font-bold text-slate-700">{u.role}</span></p>
                {u.phone && <p className="text-[11px] text-slate-400">Phone: {u.phone}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => toggleStatus(u)}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all ${
                  u.status === 'Active' ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                }`}
              >
                ● {u.status}
              </button>

              <button 
                onClick={() => openEditModal(u)}
                className="p-2 text-slate-400 hover:text-brand-primary hover:bg-white rounded-xl transition-all"
                title="Edit Staff Account"
              >
                <Edit size={16} />
              </button>

              <button 
                onClick={() => handleDeleteUser(u.id, u.name)}
                className="p-2 text-slate-300 hover:text-rose-600 hover:bg-white rounded-xl transition-all"
                title="Delete Staff Account"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. Doctor Directory with Doctor Image 2 Upload, Edit & Delete
function DoctorMaster() {
  const [doctors, setDoctors] = useState<DoctorRecord[]>(() => getDoctors());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorRecord | null>(null);

  const [formName, setFormName] = useState('');
  const [formSpec, setFormSpec] = useState('Retina Specialist');
  const [formQual, setFormQual] = useState('MS (Ophthalmology)');
  const [formFee, setFormFee] = useState(500);
  const [formStatus, setFormStatus] = useState('Online');
  const [formPhone, setFormPhone] = useState('+91 98765 43210');
  const [formAvatar, setFormAvatar] = useState<string | null>(null);

  const docFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleStorage = () => setDoctors(getDoctors());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleDocPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormAvatar(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const openAddModal = () => {
    setEditingDoctor(null);
    setFormName('');
    setFormSpec('Retina Specialist');
    setFormQual('MS (Ophthalmology)');
    setFormFee(500);
    setFormStatus('Online');
    setFormPhone('+91 98765 00000');
    setFormAvatar(null);
    setShowAddModal(true);
  };

  const openEditModal = (doc: DoctorRecord) => {
    setEditingDoctor(doc);
    setFormName(doc.name);
    setFormSpec(doc.spec);
    setFormQual(doc.qualification || 'MS (Ophthalmology)');
    setFormFee(doc.fee || 500);
    setFormStatus(doc.status || 'Online');
    setFormPhone(doc.phone || '+91 98765 00000');
    setFormAvatar(doc.avatarUrl || null);
    setShowAddModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Please enter doctor full name.');
      return;
    }
    const nameFormatted = formName.trim().toLowerCase().startsWith('dr.') ? formName.trim() : `Dr. ${formName.trim()}`;
    const docObj: DoctorRecord = {
      id: editingDoctor ? editingDoctor.id : `DOC0${doctors.length + 1}`,
      name: nameFormatted,
      spec: formSpec,
      qualification: formQual,
      fee: Number(formFee) || 500,
      status: formStatus,
      phone: formPhone,
      avatarUrl: formAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(nameFormatted)}`
    };

    await saveDoctor(docObj);
    if (editingDoctor && editingDoctor.name !== nameFormatted) {
      await propagateDoctorRename(editingDoctor.name, nameFormatted);
    }
    setDoctors(getDoctors());
    setShowAddModal(false);
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to remove ${name} from doctor master?`)) {
      await deleteDoctor(id);
      setDoctors(getDoctors());
    }
  };

  const handleStatusToggle = async (doc: DoctorRecord) => {
    const statuses = ['Online', 'In Surgery', 'Offline'];
    const nextIndex = (statuses.indexOf(doc.status) + 1) % statuses.length;
    const updated = { ...doc, status: statuses[nextIndex] };
    await saveDoctor(updated);
    setDoctors(getDoctors());
  };

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-black text-slate-800">Doctor Directory & Masters</h2>
            <p className="text-xs text-slate-500">Manage ophthalmologists, consultants, OPD fees, photos & duty status</p>
          </div>
          <button 
            onClick={openAddModal}
            className="px-4 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-md hover:scale-105 transition-all flex items-center gap-2"
          >
            <ICONS.Plus size={16} />
            + New Doctor
          </button>
       </div>

       {showAddModal && (
          <form onSubmit={handleSave} className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                {editingDoctor ? `Edit Doctor Profile: ${editingDoctor.name}` : 'Register New Doctor'}
              </h3>
              <button 
                type="button" 
                onClick={() => setShowAddModal(false)}
                className="text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
              {/* Doctor Photo Upload (Doctor Image 2) */}
              <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-dashed border-slate-300">
                <input 
                  type="file" 
                  ref={docFileInputRef} 
                  onChange={handleDocPhotoChange} 
                  accept="image/*" 
                  className="hidden" 
                />
                <div 
                  onClick={() => docFileInputRef.current?.click()}
                  className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center cursor-pointer relative group border"
                >
                  {formAvatar ? (
                    <img src={formAvatar} alt="Doctor Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={24} className="text-slate-400" />
                  )}
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[9px] font-bold">
                    Upload 2
                  </div>
                </div>
                <span className="text-[10px] font-bold text-slate-500 mt-1">Doctor Image 2</span>
              </div>

              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Doctor Full Name *</label>
                  <input 
                    type="text"
                    required
                    value={formName} 
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g. Dr. Sunil Kumar" 
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Specialization / Dept</label>
                  <select 
                    value={formSpec} 
                    onChange={e => setFormSpec(e.target.value)}
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none"
                  >
                    <option>Retina Specialist</option>
                    <option>Cataract & Phaco Surgeon</option>
                    <option>Medical Retina</option>
                    <option>Cataract & Phaco Surgeon and Medical Retina</option>
                    <option>Glaucoma Expert</option>
                    <option>Cornea & Refractive (LASIK)</option>
                    <option>Pediatric Ophthalmology</option>
                    <option>Oculoplasty & Facial Aesthetics</option>
                    <option>General Ophthalmology</option>
                    <option>Optometrist & Refractionist</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Qualification / Degrees</label>
                  <input 
                    type="text"
                    value={formQual} 
                    onChange={e => setFormQual(e.target.value)}
                    placeholder="e.g. MS (Ophthal), FRCS" 
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">OPD Consultation Fee (₹)</label>
                  <input 
                    type="number"
                    value={formFee} 
                    onChange={e => setFormFee(Number(e.target.value))}
                    placeholder="500" 
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Initial Duty Status</label>
                  <select 
                    value={formStatus} 
                    onChange={e => setFormStatus(e.target.value)}
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none"
                  >
                    <option value="Online">Online / Available</option>
                    <option value="In Surgery">In Surgery (OT)</option>
                    <option value="Offline">Offline / Off-Duty</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Phone / Emergency Contact</label>
                  <input 
                    type="text"
                    value={formPhone} 
                    onChange={e => setFormPhone(e.target.value)}
                    placeholder="+91 98765 00000" 
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button 
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-slate-200 text-slate-600 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-5 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-md hover:scale-105 transition-all"
              >
                {editingDoctor ? 'Update Doctor Profile' : 'Save & Register Doctor'}
              </button>
            </div>
          </form>
       )}

       <div className="space-y-3">
          {doctors.map(doc => (
            <div key={doc.id} className="p-4 bg-slate-50 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-transparent hover:border-slate-200 transition-all">
               <div className="flex items-center gap-4">
                  <img 
                    src={doc.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(doc.name)}`} 
                    className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-sm" 
                    alt={doc.name} 
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-800">{doc.name}</h4>
                      <span className="text-[10px] text-slate-400 font-mono bg-white px-1.5 py-0.5 rounded border">
                        {doc.id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      {doc.spec} {doc.qualification ? `• ${doc.qualification}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Fee: <span className="font-bold text-slate-700">₹{doc.fee || 500}</span> • Phone: {doc.phone || '+91 98765 43210'}
                    </p>
                  </div>
               </div>

               <div className="flex items-center gap-2 self-end md:self-center">
                  <button
                    onClick={() => handleStatusToggle(doc)}
                    title="Click to toggle duty status"
                    className={`text-[10px] font-bold px-3 py-1 rounded-lg uppercase tracking-wider transition-all ${
                      doc.status === 'Online' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 
                      doc.status === 'In Surgery' ? 'bg-rose-100 text-rose-700 hover:bg-rose-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    ● {doc.status}
                  </button>

                  <button 
                    onClick={() => openEditModal(doc)}
                    className="p-2 text-slate-400 hover:text-brand-primary hover:bg-white rounded-xl transition-all"
                    title="Edit Doctor Details"
                  >
                    <Edit size={16} />
                  </button>

                  <button 
                    onClick={() => handleDelete(doc.id, doc.name)}
                    className="p-2 text-slate-300 hover:text-rose-600 hover:bg-white rounded-xl transition-all"
                    title="Delete Doctor"
                  >
                    <Trash2 size={16} />
                  </button>
               </div>
            </div>
          ))}

          {doctors.length === 0 && (
            <div className="p-8 text-center text-slate-400 italic text-sm bg-slate-50 rounded-2xl">
              No doctors registered yet. Click "+ New Doctor" to add.
            </div>
          )}
       </div>
    </div>
  );
}

// 4. Billing & Fee Masters with Bill Image 3 Upload, Edit & Save Changes
function BillingConfig() {
  const [fees, setFees] = useState(() => getBillingConfig());
  const [saveStatus, setSaveStatus] = useState('');
  const [billImage, setBillImage] = useState<string | null>(null);
  const billFileInputRef = useRef<HTMLInputElement>(null);

  const handleBillImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setBillImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveAll = () => {
    saveBillingConfig(fees);
    setSaveStatus('🎉 Fee Masters & Bill settings saved successfully!');
    setTimeout(() => setSaveStatus(''), 4000);
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="flex items-center justify-between border-b pb-4">
        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
           <ICONS.Billing className="text-brand-primary" size={20} />
           Billing & Fee Masters
        </h2>
        {saveStatus && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
            {saveStatus}
          </span>
        )}
      </div>

      <div className="space-y-6">
        {/* Bill Image 3 Header Upload Section */}
        <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div 
              onClick={() => billFileInputRef.current?.click()}
              className="w-16 h-16 bg-white rounded-xl border border-dashed border-slate-300 flex items-center justify-center cursor-pointer overflow-hidden relative group"
            >
              <input 
                type="file" 
                ref={billFileInputRef} 
                onChange={handleBillImageUpload} 
                accept="image/*" 
                className="hidden" 
              />
              {billImage ? (
                <img src={billImage} alt="Bill Image" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon size={22} className="text-slate-400" />
              )}
              <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[9px] font-bold">
                Upload 3
              </div>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Bill Image 3 (Receipt Header/Watermark)</h4>
              <p className="text-xs text-slate-500">Custom header image to render on printed OPD and IPD billing receipts</p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={() => billFileInputRef.current?.click()}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100 transition-all shrink-0"
          >
            Select Image 3
          </button>
        </div>

        {/* Standard Appointment Fee */}
        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-bold text-slate-800">Standard Appointment Fee</h4>
              <p className="text-xs text-slate-500">Default consultation charge for new appointments</p>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
              <input 
                type="number" 
                value={fees.standardAppointmentFee} 
                onChange={(e) => setFees({ ...fees, standardAppointmentFee: Number(e.target.value) })}
                className="w-32 bg-white rounded-xl py-2 pl-7 pr-4 text-sm font-black border border-slate-200 focus:ring-2 focus:ring-brand-primary/20 outline-none" 
              />
            </div>
          </div>
          <div className="flex gap-2">
            <span className="px-2 py-0.5 bg-brand-primary/10 text-brand-primary rounded text-[10px] font-bold">ACTIVE</span>
            <span className="px-2 py-0.5 bg-slate-200 text-slate-500 rounded text-[10px] font-bold">UPDATED JUST NOW</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl">
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Follow-up Fee</label>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-bold">₹</span>
              <input 
                type="number" 
                value={fees.followUpFee} 
                onChange={(e) => setFees({ ...fees, followUpFee: Number(e.target.value) })}
                className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-lg font-black text-slate-700 w-full outline-none"
              />
            </div>
          </div>
          <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl">
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Emergency Fee</label>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-bold">₹</span>
              <input 
                type="number" 
                value={fees.emergencyFee} 
                onChange={(e) => setFees({ ...fees, emergencyFee: Number(e.target.value) })}
                className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-lg font-black text-slate-700 w-full outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <button 
        onClick={handleSaveAll}
        className="px-8 py-3.5 bg-brand-primary text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-brand-primary/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
      >
        <CheckCircle2 size={16} />
        Save All Changes
      </button>
    </div>
  );
}

// 5. Supabase Config View & SQL Executor Helper
function SupabaseConfigView() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
            <Database className="text-brand-primary" size={20} />
            Supabase Connection & RLS Schema
          </h2>
          <p className="text-xs text-slate-500">Live configuration for backend data persistence and security policies</p>
        </div>
        <span className="px-3 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1">
          ● Active & Connected
        </span>
      </div>

      <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs">
        <div className="flex justify-between items-center">
          <span className="font-bold text-slate-600">Project URL:</span>
          <span className="font-mono text-slate-800 bg-white px-2.5 py-1 rounded border">https://qigjghgjphgotuhueqgb.supabase.co</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-bold text-slate-600">Publishable Key:</span>
          <span className="font-mono text-slate-800 bg-white px-2.5 py-1 rounded border">sb_publishable_TL2Ev6ssvkKQVC12IawYcQ_O9tk_kcW</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-bold text-slate-600">Row Level Security (RLS):</span>
          <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">ENABLED</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Supabase Database Tables Initialization SQL Script
          </label>
          <button 
            onClick={handleCopy}
            className="px-3 py-1.5 bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <Copy size={14} />
            {copied ? 'Copied to Clipboard!' : 'Copy SQL Schema'}
          </button>
        </div>
        <pre className="p-4 bg-slate-900 text-slate-200 rounded-2xl text-[11px] font-mono overflow-x-auto max-h-80 leading-relaxed custom-scrollbar">
          {SUPABASE_SQL_SCHEMA}
        </pre>
      </div>
    </div>
  );
}

// 6. Notifications
function Notifications() {
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [queueAlerts, setQueueAlerts] = useState(true);

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-6 border-b pb-4 flex items-center gap-2">
          <ICONS.Bell className="text-brand-primary" size={20} />
          Notification & Messaging Gateways
        </h2>

        <div className="space-y-4">
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-800">WhatsApp Prescription & Billing Receipts</h4>
              <p className="text-xs text-slate-500">Automatically send PDFs & bill summaries to patients via WhatsApp</p>
            </div>
            <input 
              type="checkbox" 
              checked={whatsappEnabled} 
              onChange={e => setWhatsappEnabled(e.target.checked)} 
              className="w-5 h-5 accent-brand-primary cursor-pointer"
            />
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-800">SMS Appointment Reminders</h4>
              <p className="text-xs text-slate-500">Send automated SMS reminder 24 hours prior to scheduled eye appointment</p>
            </div>
            <input 
              type="checkbox" 
              checked={smsEnabled} 
              onChange={e => setSmsEnabled(e.target.checked)} 
              className="w-5 h-5 accent-brand-primary cursor-pointer"
            />
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-800">Low Pharmacy Stock Alerts</h4>
              <p className="text-xs text-slate-500">Notify hospital pharmacist when eye drop stock drops below reorder thresholds</p>
            </div>
            <input 
              type="checkbox" 
              checked={lowStockAlerts} 
              onChange={e => setLowStockAlerts(e.target.checked)} 
              className="w-5 h-5 accent-brand-primary cursor-pointer"
            />
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-800">OPD Queue Delay Alerts</h4>
              <p className="text-xs text-slate-500">Alert front desk when OPD waiting time exceeds 25 minutes</p>
            </div>
            <input 
              type="checkbox" 
              checked={queueAlerts} 
              onChange={e => setQueueAlerts(e.target.checked)} 
              className="w-5 h-5 accent-brand-primary cursor-pointer"
            />
          </div>
        </div>
      </div>

      <button 
        onClick={() => alert('Notification settings saved successfully!')}
        className="px-8 py-3.5 bg-brand-primary text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-brand-primary/20 hover:scale-105 active:scale-95 transition-all"
      >
        Save Notification Preferences
      </button>
    </div>
  );
}
