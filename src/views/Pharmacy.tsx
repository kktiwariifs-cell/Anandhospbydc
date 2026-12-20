import { useState, useEffect, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ICONS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { getPharmacySales, savePharmacySale, getPharmacyInventory, addPharmacyStock, savePharmacyInventory, getPatients, getHospitalSettings, getDoctors, getIPDAdmissions, getPharmacyVendors, savePharmacyVendor, getMedicineUnits, saveMedicineUnit, savePurchaseEntry, saveMedicineMaster } from '../lib/store';

export default function Pharmacy() {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { name: 'Sales Billing', path: 'sales-billing', icon: 'Billing' },
    { name: 'Inventory', path: 'inventory', icon: 'Dashboard' },
    { name: 'Purchase Entry', path: 'purchase', icon: 'Plus' },
    { name: 'Medicine Master', path: 'master', icon: 'Patients' },
    { name: 'Sales Register', path: 'register', icon: 'Reports' },
  ];

  const currentTab = tabs.find(t => location.pathname.includes(t.path))?.path || 'sales-billing';

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">Pharmacy Management</h1>
          <p className="text-sm text-slate-500">OPD & IPD pharmacy sales, inventory tracking, and purchase management</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-2xl border border-slate-200 shadow-sm">
          {tabs.map((tab) => {
            const Icon = ICONS[tab.icon as keyof typeof ICONS] || ICONS.Dashboard;
            return (
              <button
                key={tab.path}
                onClick={() => navigate(`/pharmacy/${tab.path}`)}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  currentTab === tab.path ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Icon size={14} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[600px]">
        <Routes>
          <Route index element={<PharmacyBilling />} />
          <Route path="sales-billing" element={<PharmacyBilling />} />
          <Route path="inventory" element={<StockInventory />} />
          <Route path="purchase" element={<PurchaseEntry />} />
          <Route path="master" element={<MedicineMaster />} />
          <Route path="register" element={<SalesRegister />} />
        </Routes>
      </div>
    </div>
  );
}

const DEFAULT_MASTER_MEDICINES = [
  { category: 'Tablet', product: 'Moxikind-CV 625', generic: 'Amoxicillin + Clavulanic Acid', hsn: '3004', boxSize: '10x10', unit: 'Strips' },
  { category: 'Drop', product: 'Refresh Tears', generic: 'Carboxymethylcellulose', hsn: '3004', boxSize: '1x1', unit: 'Bottle' },
  { category: 'Tablet', product: 'Predmet', generic: 'Prednisolone Acetate', hsn: '3004', boxSize: '10x10', unit: 'Strips' },
  { category: 'Drop', product: 'Moxicip Eye Drop', generic: 'Moxifloxacin 0.5%', hsn: '3004', boxSize: '1x1', unit: 'Bottle' },
  { category: 'Ointment', product: 'Tobrapact Eye Ointment', generic: 'Tobramycin 0.3%', hsn: '3004', boxSize: '1x1', unit: 'Tube' },
  { category: 'Tablet', product: 'Paracetamol 650mg', generic: 'Paracetamol', hsn: '3004', boxSize: '10x10', unit: 'Strips' },
];

const getStoredMasterMedicines = () => {
  try {
    const saved = localStorage.getItem('pharmacy_master_medicines');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore invalid localStorage data
  }
  localStorage.setItem('pharmacy_master_medicines', JSON.stringify(DEFAULT_MASTER_MEDICINES));
  return DEFAULT_MASTER_MEDICINES;
};

function MedicineMaster() {
  const [searchQuery, setSearchQuery] = useState('');
  const [medicines, setMedicines] = useState(() => getStoredMasterMedicines());
  const [unitsList, setUnitsList] = useState<string[]>(() => getMedicineUnits());

  const [showAdd, setShowAdd] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newMed, setNewMed] = useState({ category: 'Tablet', product: '', generic: '', hsn: '3004', boxSize: '10x10', unit: 'Strips' });

  // Add Unit modal & inline state
  const [showAddUnitModal, setShowAddUnitModal] = useState(false);
  const [showInlineUnitInput, setShowInlineUnitInput] = useState(false);
  const [customUnitInput, setCustomUnitInput] = useState('');

  useEffect(() => {
    const handleStorage = () => {
      setMedicines(getStoredMasterMedicines());
      setUnitsList(getMedicineUnits());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleSaveCustomUnit = (selectInForm = false) => {
    const clean = customUnitInput.trim();
    if (!clean) {
      alert('Please enter a unit name (e.g. Bottle, Vial, Strips, Drops).');
      return;
    }
    const updatedUnits = saveMedicineUnit(clean);
    setUnitsList(updatedUnits);
    if (selectInForm) {
      setNewMed(prev => ({ ...prev, unit: clean }));
    }
    setCustomUnitInput('');
    setShowInlineUnitInput(false);
    setShowAddUnitModal(false);
  };

  const handleOpenAddModal = () => {
    setEditingIndex(null);
    setNewMed({ category: 'Tablet', product: '', generic: '', hsn: '3004', boxSize: '10x10', unit: unitsList[0] || 'Strips' });
    setShowInlineUnitInput(false);
    setCustomUnitInput('');
    setShowAdd(true);
  };

  const handleOpenEditModal = (med: any, idx: number) => {
    setEditingIndex(idx);
    if (med.unit && !unitsList.some(u => u.toLowerCase() === String(med.unit).toLowerCase())) {
      setUnitsList(saveMedicineUnit(med.unit));
    }
    setNewMed({
      category: med.category || 'Tablet',
      product: med.product || '',
      generic: med.generic || '',
      hsn: med.hsn || '3004',
      boxSize: med.boxSize || '10x10',
      unit: med.unit || unitsList[0] || 'Strips'
    });
    setShowInlineUnitInput(false);
    setCustomUnitInput('');
    setShowAdd(true);
  };

  const handleSaveMed = () => {
    if (!newMed.product.trim()) {
      alert('Please enter Product Name.');
      return;
    }
    const existingMed = editingIndex !== null && editingIndex >= 0 && editingIndex < medicines.length ? medicines[editingIndex] : null;
    const medId = existingMed?.id || `MED-${newMed.product.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${Date.now().toString().slice(-4)}`;
    const formatted = { ...newMed, id: medId, product: newMed.product.trim(), unit: newMed.unit || 'Strips' };
    let updated: any[];
    if (editingIndex !== null && editingIndex >= 0 && editingIndex < medicines.length) {
      updated = medicines.map((m: any, idx: number) => (idx === editingIndex ? formatted : m));
    } else {
      updated = [formatted, ...medicines];
    }
    setMedicines(updated);
    localStorage.setItem('pharmacy_master_medicines', JSON.stringify(updated));
    saveMedicineMaster({
      id: medId,
      name: formatted.product,
      category: formatted.category,
      hsnCode: formatted.hsn,
      saltName: formatted.generic,
      boxSize: formatted.boxSize,
      unit: formatted.unit
    });
    window.dispatchEvent(new Event('storage'));
    setShowAdd(false);
    setEditingIndex(null);
    setNewMed({ category: 'Tablet', product: '', generic: '', hsn: '3004', boxSize: '10x10', unit: unitsList[0] || 'Strips' });
  };

  const filteredMedicines = medicines
    .map((med: any, originalIndex: number) => ({ med, originalIndex }))
    .filter(({ med }: any) =>
      med.product.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.generic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.hsn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (med.unit || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

  return (
    <div className="p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Medicine Master List</h3>
          <p className="text-xs text-slate-500">Manage your product catalog, units, generic compositions, and HSN codes</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input 
              type="text"
              placeholder="Search product, salt, unit or HSN..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs w-64 outline-none focus:border-brand-primary focus:bg-white transition-all"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setCustomUnitInput('');
              setShowAddUnitModal(true);
            }}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5"
          >
            <ICONS.Plus size={14} />
            Add Unit
          </button>
          <button 
            type="button"
            onClick={handleOpenAddModal}
            className="px-5 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all shrink-0 flex items-center gap-1.5"
          >
            <ICONS.Plus size={14} />
            Add New Product
          </button>
        </div>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Product Details</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Generic (Salt)</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Box / Unit</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">HSN</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredMedicines.map(({ med, originalIndex }: any) => (
              <tr key={originalIndex} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <p className="text-sm font-bold text-slate-700 group-hover:text-brand-primary transition-colors">{med.product}</p>
                </td>
                <td className="px-4 py-4">
                  <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-[10px] font-bold text-slate-600 uppercase tracking-wider">{med.category}</span>
                </td>
                <td className="px-4 py-4 text-xs text-slate-500 italic font-medium">{med.generic}</td>
                <td className="px-4 py-4">
                  <p className="text-xs font-bold text-slate-600">{med.boxSize}</p>
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">{med.unit || 'Strips'}</span>
                </td>
                <td className="px-4 py-4 text-right font-mono text-xs text-slate-500 font-bold">{med.hsn}</td>
                <td className="px-4 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(med, originalIndex)}
                    className="px-3 py-1 bg-slate-100 hover:bg-brand-primary hover:text-white text-slate-600 rounded-lg text-[11px] font-bold transition-all"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
            {filteredMedicines.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400 text-xs italic">
                  No medicine matching "{searchQuery}" found in Master catalog.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Medicine Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-8"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-800">
                  {editingIndex !== null ? 'Edit Medicine in Master' : 'Add New Medicine to Master'}
                </h3>
                <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>
              <div className="p-8 grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Product Name</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary/10 border border-slate-200 outline-none transition-all" 
                    placeholder="e.g. Moxikind-CV 625"
                    value={newMed.product}
                    onChange={e => setNewMed({...newMed, product: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Category</label>
                  <select 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-slate-200 outline-none"
                    value={newMed.category}
                    onChange={e => setNewMed({...newMed, category: e.target.value})}
                  >
                    <option value="">Select Category</option>
                    <option>Tablet</option>
                    <option>Capsule</option>
                    <option>Drop</option>
                    <option>Syrup</option>
                    <option>Injection</option>
                    <option>Ointment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">HSN Code</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-slate-200 outline-none" 
                    placeholder="3004"
                    value={newMed.hsn}
                    onChange={e => setNewMed({...newMed, hsn: e.target.value})}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Generic / Salt Name</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-slate-200 outline-none italic" 
                    placeholder="e.g. Amoxicillin + Clavulanic Acid"
                    value={newMed.generic}
                    onChange={e => setNewMed({...newMed, generic: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Box Size</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-slate-200 outline-none" 
                    placeholder="e.g. 10x10"
                    value={newMed.boxSize}
                    onChange={e => setNewMed({...newMed, boxSize: e.target.value})}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unit</label>
                    <button
                      type="button"
                      onClick={() => setShowInlineUnitInput(v => !v)}
                      className="text-[10px] font-bold text-brand-primary hover:underline"
                    >
                      {showInlineUnitInput ? 'Cancel' : '+ Add New Unit'}
                    </button>
                  </div>
                  <select
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-slate-200 outline-none font-medium text-slate-700"
                    value={newMed.unit}
                    onChange={e => setNewMed({ ...newMed, unit: e.target.value })}
                  >
                    <option value="">Select Unit</option>
                    {unitsList.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                  {showInlineUnitInput && (
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={customUnitInput}
                        onChange={(e) => setCustomUnitInput(e.target.value)}
                        placeholder="New unit (e.g. Spray)"
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium outline-none focus:border-brand-primary"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveCustomUnit(true)}
                        className="px-3 py-1.5 bg-brand-primary text-white rounded-lg text-[11px] font-bold hover:opacity-90"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 transition-all font-display"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={handleSaveMed}
                  className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all font-display"
                >
                  {editingIndex !== null ? 'Update Product in Master' : 'Save Product to Master'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Standalone Add Unit Modal */}
      <AnimatePresence>
        {showAddUnitModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[110] flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-800">Add Medicine Unit</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Added units immediately appear in all Unit dropdowns</p>
                </div>
                <button onClick={() => setShowAddUnitModal(false)} className="text-slate-400 hover:text-slate-600">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Unit Name</label>
                  <input
                    autoFocus
                    type="text"
                    value={customUnitInput}
                    onChange={(e) => setCustomUnitInput(e.target.value)}
                    placeholder="e.g. Bottle, Vial, Spray, Kit, Pouch"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Available Dropdown Units</p>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                    {unitsList.map((u) => (
                      <span key={u} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-bold">
                        {u}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-5 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddUnitModal(false)}
                  className="flex-1 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCustomUnit(false)}
                  className="flex-1 py-2.5 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20"
                >
                  Save Unit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StockInventory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [inventory, setInventory] = useState(() => getPharmacyInventory());

  // Stock edit state
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editBatch, setEditBatch] = useState('');
  const [editExpiry, setEditExpiry] = useState('');
  const [editPrice, setEditPrice] = useState(0);
  const [editPackingRatio, setEditPackingRatio] = useState(1);
  const [editStrips, setEditStrips] = useState(0);
  const [editLoose, setEditLoose] = useState(0);
  const [editSellingUnit, setEditSellingUnit] = useState('Strip');
  const [editLooseUnit, setEditLooseUnit] = useState('Tablet');
  const [unitsList, setUnitsList] = useState<string[]>(() => getMedicineUnits());

  useEffect(() => {
    const handleStorage = () => {
      setInventory(getPharmacyInventory());
      setUnitsList(getMedicineUnits());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleStartEdit = (item: any) => {
    setEditingItem(item);
    setEditBatch(item.batch || 'NEW');
    setEditExpiry(item.expiry || '2026-12');
    setEditPrice(item.price || 120);
    setEditPackingRatio(item.packingRatio || 1);
    setEditSellingUnit(item.sellingUnit || 'Strip');
    setEditLooseUnit(item.looseUnit || 'Tablet');
    
    if (item.packingRatio && item.packingRatio > 1) {
      setEditStrips(Math.floor(item.stock / item.packingRatio));
      setEditLoose(item.stock % item.packingRatio);
    } else {
      setEditStrips(0);
      setEditLoose(item.stock);
    }
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    const finalStock = (editPackingRatio > 1) 
      ? (Number(editStrips) * Number(editPackingRatio)) + Number(editLoose)
      : Number(editLoose);

    const updated = inventory.map((m: any) => {
      if (m.name.toLowerCase() === editingItem.name.toLowerCase()) {
        return {
          ...m,
          stock: Math.max(0, finalStock),
          batch: editBatch,
          expiry: editExpiry,
          price: Number(editPrice),
          packingRatio: Number(editPackingRatio),
          sellingUnit: editSellingUnit,
          looseUnit: editLooseUnit,
        };
      }
      return m;
    });

    setInventory(updated);
    savePharmacyInventory(updated);
    setEditingItem(null);
  };

  const filteredInventory = inventory.filter((item: any) => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (item.salt && item.salt.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
         <div>
            <h3 className="font-bold text-slate-800">Pharmacy Inventory</h3>
            <p className="text-xs text-slate-500">Live stock levels across all medication categories</p>
         </div>
         <div className="flex gap-3">
            <button className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600">Download Low Stock Report</button>
            <div className="relative">
               <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
               <input 
                 className="bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs w-64 outline-none focus:border-brand-primary/20" 
                 placeholder="Search salt or medicine..." 
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
               />
            </div>
         </div>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden">
         <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
               <tr>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Medicine Details</th>
                  <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Batch & Expiry</th>
                  <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Curr. Stock</th>
                  <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                  <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Action</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
               {filteredInventory.map((item, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                     <td className="px-6 py-4">
                        <p className="text-sm font-bold text-slate-700">{item.name} <span className="text-xs font-medium text-slate-400 ml-1">({item.power})</span></p>
                        <p className="text-[10px] text-slate-400 italic mt-0.5">{item.salt}</p>
                     </td>
                     <td className="px-4 py-4">
                        <p className="text-xs font-bold text-slate-600">{item.batch}</p>
                        <p className={`text-[10px] font-bold ${new Date(item.expiry) < new Date('2024-12') ? 'text-red-400' : 'text-slate-400'}`}>{item.expiry}</p>
                     </td>
                     <td className="px-4 py-4">
                        <div className="text-sm font-black text-slate-700">
                          {item.packingRatio && item.packingRatio > 1 ? (
                            <span>
                              {Math.floor(item.stock / item.packingRatio)} {item.sellingUnit || 'Strip'}(s)
                              {item.stock % item.packingRatio > 0 && ` & ${item.stock % item.packingRatio} ${item.looseUnit || 'Tablet'}(s)`}
                            </span>
                          ) : (
                            <span>{item.stock} {item.sellingUnit || 'Unit'}(s)</span>
                          )}
                        </div>
                        <p className="text-[10px] text-indigo-500 font-bold mt-0.5 font-sans">Total Loose Qty: {item.stock} {item.looseUnit || 'unit'}(s)</p>
                     </td>
                     <td className="px-4 py-4">
                        <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider ${
                           item.stock <= 0 
                             ? 'bg-red-100 text-red-600' 
                             : item.stock < 50 
                               ? 'bg-amber-100 text-amber-700 animate-pulse' 
                               : 'bg-green-100 text-emerald-600'
                        }`}>
                           {item.stock <= 0 ? 'Out of Stock' : item.stock < 50 ? 'Low Stock' : 'In Stock'}
                        </span>
                     </td>
                     <td className="px-4 py-4 text-right">
                        <button 
                          onClick={() => handleStartEdit(item)}
                          className="px-3.5 py-1.5 bg-brand-primary/10 hover:bg-brand-primary hover:text-white text-brand-primary text-xs font-black rounded-xl transition-all shadow-sm active:scale-95"
                        >
                          Update Stock
                        </button>
                     </td>
                  </tr>
               ))}
               {filteredInventory.length === 0 && (
                 <tr>
                    <td colSpan={5} className="px-6 py-20 text-center text-slate-400 italic">No medicine found matching your search</td>
                 </tr>
               )}
            </tbody>
         </table>
      </div>

      {/* Modern Pop-up Modal for Live Stock Update */}
      <AnimatePresence>
         {editingItem && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto"
            >
               <motion.div 
                 initial={{ scale: 0.95, opacity: 0, y: 15 }}
                 animate={{ scale: 1, opacity: 1, y: 0 }}
                 exit={{ scale: 0.95, opacity: 0, y: 15 }}
                 className="bg-white rounded-3xl w-full max-w-lg overflow-hidden border border-slate-100 shadow-2xl my-8"
               >
                  <div className="bg-slate-900 text-white p-6">
                     <p className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest mb-1">Live Stock Adjustments</p>
                     <h3 className="text-base font-black tracking-tight">{editingItem.name}</h3>
                     <p className="text-xs text-slate-400 mt-1 italic font-mono">{editingItem.salt}</p>
                  </div>

                  <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                     
                     <div className="grid grid-cols-2 gap-4">
                        <div>
                           <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Batch Code</label>
                           <input 
                             type="text" 
                             className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary font-mono"
                             value={editBatch}
                             onChange={(e) => setEditBatch(e.target.value)}
                           />
                        </div>
                        <div>
                           <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Expiry Date</label>
                           <input 
                             type="text" 
                             placeholder="e.g. 2026-11"
                             className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary font-mono"
                             value={editExpiry}
                             onChange={(e) => setEditExpiry(e.target.value)}
                           />
                        </div>
                     </div>

                     <div className="grid grid-cols-3 gap-3">
                        <div>
                           <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Selling Unit</label>
                           <select
                             className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary"
                             value={editSellingUnit}
                             onChange={(e) => setEditSellingUnit(e.target.value)}
                           >
                             {!unitsList.includes(editSellingUnit) && editSellingUnit && (
                               <option value={editSellingUnit}>{editSellingUnit}</option>
                             )}
                             {unitsList.map((u) => (
                               <option key={`sell-${u}`} value={u}>{u}</option>
                             ))}
                           </select>
                        </div>
                        <div>
                           <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Loose Unit</label>
                           <select
                             className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary"
                             value={editLooseUnit}
                             onChange={(e) => setEditLooseUnit(e.target.value)}
                           >
                             {!unitsList.includes(editLooseUnit) && editLooseUnit && (
                               <option value={editLooseUnit}>{editLooseUnit}</option>
                             )}
                             {unitsList.map((u) => (
                               <option key={`loose-${u}`} value={u}>{u}</option>
                             ))}
                           </select>
                        </div>
                        <div>
                           <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Packing Ratio</label>
                           <input 
                             type="number" 
                             min="1"
                             className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary font-mono"
                             value={editPackingRatio}
                             onChange={(e) => {
                               let val = Number(e.target.value);
                               if (val < 1) val = 1;
                               setEditPackingRatio(val);
                             }}
                           />
                        </div>
                     </div>

                     <div className="bg-amber-50/55 p-4 rounded-2xl border border-amber-100/50">
                        <label className="block text-[10px] font-black text-amber-800 uppercase tracking-widest mb-2.5">
                           Set Inventory Levels
                        </label>
                        
                        {editPackingRatio > 1 ? (
                           <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                 <div>
                                    <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                                       Full {editSellingUnit}s
                                    </label>
                                    <input 
                                      type="number" 
                                      min="0"
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold font-mono text-slate-700"
                                      value={editStrips}
                                      onChange={(e) => setEditStrips(Math.max(0, parseInt(e.target.value) || 0))}
                                    />
                                    <p className="text-[8px] text-slate-400 mt-1">(= {editStrips * editPackingRatio} {editLooseUnit}s)</p>
                                 </div>
                                 <div>
                                    <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                                       Loose {editLooseUnit}s
                                    </label>
                                    <input 
                                      type="number" 
                                      min="0"
                                      max={editPackingRatio - 1}
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold font-mono text-slate-700"
                                      value={editLoose}
                                      onChange={(e) => setEditLoose(Math.max(0, parseInt(e.target.value) || 0))}
                                    />
                                    <p className="text-[8px] text-slate-400 mt-1">(part of `{editSellingUnit}`)</p>
                                 </div>
                              </div>

                              <div className="bg-white border border-slate-100 p-2.5 rounded-xl flex justify-between items-center text-xs font-bold text-indigo-700 font-mono">
                                 <span>Calculated Raw Qty:</span>
                                 <span>{(Number(editStrips) * Number(editPackingRatio)) + Number(editLoose)} {editLooseUnit}(s)</span>
                              </div>
                           </div>
                        ) : (
                           <div className="space-y-2">
                              <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                                 Total Quantity ({editLooseUnit}s)
                              </label>
                              <input 
                                type="number" 
                                min="0"
                                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold font-mono text-slate-700"
                                value={editLoose}
                                onChange={(e) => setEditLoose(Math.max(0, parseInt(e.target.value) || 0))}
                              />
                           </div>
                        )}
                     </div>

                     <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                           Price of 1 Full {editSellingUnit} (₹)
                        </label>
                        <input 
                          type="number" 
                          min="0"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary font-mono"
                          value={editPrice}
                          onChange={(e) => setEditPrice(Math.max(0, Number(e.target.value) || 0))}
                        />
                        {editPackingRatio > 1 && (
                           <p className="text-[9px] text-indigo-500 font-black mt-1.5 uppercase font-mono">
                              LOOSE RATE CALCULATED: ₹{(editPrice / editPackingRatio).toFixed(2)} per {editLooseUnit}
                           </p>
                        )}
                     </div>

                  </div>

                  <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                     <button 
                       onClick={() => setEditingItem(null)}
                       className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 transition-all font-display"
                     >
                        Discard
                     </button>
                     <button 
                       onClick={handleSaveEdit}
                       className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all font-display"
                     >
                        Save Stock Changes
                     </button>
                  </div>
               </motion.div>
            </motion.div>
         )}
      </AnimatePresence>
    </div>
  );
}

function PurchaseEntry() {
  const [purchaseItems, setPurchaseItems] = useState<any[]>([]);
  const [showMasterList, setShowMasterList] = useState(false);

  // Vendors state
  const [vendorsList, setVendorsList] = useState<any[]>(() => getPharmacyVendors());
  const [selectedVendor, setSelectedVendor] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [gstType, setGstType] = useState('Local (SGST+CGST)');

  // Add Vendor modal state
  const [showAddVendorModal, setShowAddVendorModal] = useState(false);
  const [newVendor, setNewVendor] = useState({ name: '', phone: '', gstin: '', address: '' });

  // Master medicines synced
  const [masterMedicines, setMasterMedicines] = useState<any[]>(() => getStoredMasterMedicines());

  useEffect(() => {
    const handleStorage = () => {
      setVendorsList(getPharmacyVendors());
      setMasterMedicines(getStoredMasterMedicines());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const MASTER_MEDICINES = masterMedicines.map((m: any) => ({
    name: m.product,
    power: m.boxSize || 'Standard',
    salt: m.generic || 'Generic Compound',
    hsn: m.hsn || '3004',
    category: m.category || 'Tablet',
    unit: m.unit || 'Strips'
  }));

  const handleSaveNewVendor = () => {
    if (!newVendor.name.trim()) {
      alert('Please enter Vendor / Distributor Name.');
      return;
    }
    const updated = savePharmacyVendor(newVendor);
    setVendorsList(updated);
    setSelectedVendor(newVendor.name.trim());
    setNewVendor({ name: '', phone: '', gstin: '', address: '' });
    setShowAddVendorModal(false);
  };

  const addItemToPurchase = (item: { name: string; power: string; salt: string; hsn: string; category: string; unit: string }) => {
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: item.name,
      hsn: item.hsn,
      salt: item.salt,
      power: item.power,
      category: item.category,
      unit: item.unit,
      batch: 'NEW-BATCH',
      expiry: '2026-12',
      qty: 1,
      purRate: 0,
      total: 0
    };
    setPurchaseItems([...purchaseItems, newItem]);
    setShowMasterList(false);
  };

  const removeItem = (id: string) => {
    setPurchaseItems(purchaseItems.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: string, value: any) => {
    setPurchaseItems(purchaseItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'qty' || field === 'purRate') {
          updated.total = (updated.qty || 0) * (updated.purRate || 0);
        }
        return updated;
      }
      return item;
    }));
  };

  const subtotal = purchaseItems.reduce((sum, item) => sum + item.total, 0);
  const gst = subtotal * 0.12;
  const netTotal = subtotal + gst;

  const handleSavePurchase = () => {
    if (!selectedVendor) {
      alert('Please select or add a Vendor / Distributor before saving purchase entry.');
      return;
    }
    if (purchaseItems.length === 0) {
      alert('No purchase items to save.');
      return;
    }
    savePurchaseEntry({
      id: `PUR-${Date.now().toString().slice(-6)}`,
      vendor: selectedVendor,
      invoiceNo: invoiceNo.trim() || `PUR-${Date.now().toString().slice(-5)}`,
      invoiceDate,
      gstType,
      items: purchaseItems,
      taxableAmt: subtotal,
      gstAmt: gst,
      netTotal
    });
    addPharmacyStock(purchaseItems);
    alert(`Purchase entry saved for ${selectedVendor} and inventory stock updated.`);
    setPurchaseItems([]);
    setInvoiceNo('');
  };

  return (
    <div className="grid grid-cols-12 min-h-[600px] relative">
       <div className="col-span-12 lg:col-span-9 p-8 border-r border-slate-100 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
             <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">New Purchase Entry (GRN)</h3>
             <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedVendor}
                  onChange={(e) => setSelectedVendor(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary"
                >
                   <option value="">Select Vendor / Distributor</option>
                   {vendorsList.map((v: any) => (
                     <option key={v.id || v.name} value={v.name}>
                       {v.name}{v.phone ? ` (${v.phone})` : ''}
                     </option>
                   ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowAddVendorModal(true)}
                  className="px-3.5 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-md shadow-brand-primary/20 hover:opacity-95 transition-all flex items-center gap-1.5"
                >
                  <ICONS.Plus size={14} />
                  Add Vendor
                </button>
             </div>
          </div>

          <div className="grid grid-cols-3 gap-6 mb-8">
             <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Invoice No</label>
                <input
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  className="w-full bg-slate-50 rounded-xl p-3 text-sm font-mono border border-slate-200 outline-none focus:border-brand-primary/40"
                  placeholder="PUR-XXXXX"
                />
             </div>
             <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary/40"
                />
             </div>
             <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">GST Type</label>
                <select
                  value={gstType}
                  onChange={(e) => setGstType(e.target.value)}
                  className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-slate-200 outline-none focus:border-brand-primary/40"
                >
                   <option>Local (SGST+CGST)</option>
                   <option>Interstate (IGST)</option>
                </select>
             </div>
          </div>

          <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100">
             <div className="grid grid-cols-12 gap-2 mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <div className="col-span-4">Medicine Name</div>
                <div className="col-span-2">Batch/Exp</div>
                <div className="col-span-1 text-center">Qty</div>
                <div className="col-span-2 text-right">Pur. Rate</div>
                <div className="col-span-2 text-right">Total</div>
                <div className="col-span-1"></div>
             </div>

             <div className="space-y-2">
                {purchaseItems.map(item => (
                   <div key={item.id} className="grid grid-cols-12 gap-2 p-1 items-center">
                      <div className="col-span-4 italic">
                        <input 
                          className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold" 
                          value={item.name} 
                          onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                        />
                        {item.unit && (
                          <span className="text-[9px] not-italic font-bold text-indigo-600 ml-1">Unit: {item.unit}</span>
                        )}
                      </div>
                      <div className="col-span-2">
                        <div className="flex gap-1">
                          <input 
                            className="w-1/2 bg-white border border-slate-200 rounded-lg p-2 text-[10px] font-mono" 
                            value={item.batch} 
                            onChange={(e) => updateItem(item.id, 'batch', e.target.value)}
                          />
                          <input 
                            className="w-1/2 bg-white border border-slate-200 rounded-lg p-2 text-[10px] font-mono" 
                            value={item.expiry} 
                            onChange={(e) => updateItem(item.id, 'expiry', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="col-span-1">
                         <input 
                           type="number" 
                           className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-center font-bold" 
                           value={item.qty} 
                           onChange={(e) => updateItem(item.id, 'qty', Number(e.target.value))}
                         />
                      </div>
                      <div className="col-span-2">
                         <input 
                           type="number" 
                           className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-right font-bold" 
                           value={item.purRate} 
                           onChange={(e) => updateItem(item.id, 'purRate', Number(e.target.value))}
                         />
                      </div>
                      <div className="col-span-2 text-right">
                         <p className="text-xs font-black text-slate-700 p-2">₹ {item.total.toFixed(2)}</p>
                      </div>
                      <div className="col-span-1 flex justify-center">
                         <button 
                           onClick={() => removeItem(item.id)}
                           className="text-slate-300 hover:text-red-500"
                         >
                           <ICONS.Plus size={14} className="rotate-45" />
                         </button>
                      </div>
                   </div>
                ))}
                <button 
                  onClick={() => setShowMasterList(true)}
                  className="w-full py-3 mt-4 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black uppercase text-slate-400 hover:border-brand-primary hover:text-brand-primary transition-all"
                >
                   + Add Item from Master List
                </button>
             </div>
          </div>
       </div>

       <div className="col-span-12 lg:col-span-3 bg-slate-50/50 p-8 flex flex-col">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Purchase Summary</h3>
          <div className="space-y-4 flex-1">
             <div className="p-5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Breakup</div>
                <div className="space-y-3">
                   <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Taxable Amt</span>
                      <span className="font-bold text-slate-700">₹{subtotal.toFixed(2)}</span>
                   </div>
                   <div className="flex justify-between text-sm">
                      <span className="text-slate-500">GST (12%)</span>
                      <span className="font-bold text-slate-700">₹{gst.toFixed(2)}</span>
                   </div>
                   <div className="pt-3 border-t border-slate-100 flex justify-between">
                      <span className="font-bold text-slate-800">Net Total</span>
                      <span className="font-black text-brand-primary">₹{netTotal.toFixed(2)}</span>
                   </div>
                </div>
             </div>
          </div>

          <button 
            onClick={handleSavePurchase}
            className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold shadow-xl shadow-brand-primary/20 hover:scale-[1.02] active:scale-100 transition-all"
          >
             Save Purchase (Inward)
          </button>
          <p className="text-[9px] text-center text-slate-400 font-bold uppercase mt-4 tracking-widest">Inventory will be auto-updated</p>
       </div>

       {/* Add Vendor Modal */}
       <AnimatePresence>
         {showAddVendorModal && (
           <motion.div
             initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
             className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[110] flex items-center justify-center p-6"
           >
             <motion.div
               initial={{ scale: 0.95, y: 15 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 15 }}
               className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden"
             >
               <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                 <div>
                   <h3 className="font-bold text-slate-800">Add Pharmacy Vendor</h3>
                   <p className="text-xs text-slate-500 mt-0.5">Save distributor details for GRN & purchase entries</p>
                 </div>
                 <button onClick={() => setShowAddVendorModal(false)} className="text-slate-400 hover:text-slate-600">
                   <ICONS.Plus className="rotate-45" size={20} />
                 </button>
               </div>
               <div className="p-6 space-y-4">
                 <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Vendor / Distributor Name *</label>
                   <input
                     autoFocus
                     type="text"
                     value={newVendor.name}
                     onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })}
                     placeholder="e.g. Apex Pharma Distributors"
                     className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium outline-none focus:border-brand-primary"
                   />
                 </div>
                 <div className="grid grid-cols-2 gap-3">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Phone / Contact</label>
                     <input
                       type="text"
                       value={newVendor.phone}
                       onChange={(e) => setNewVendor({ ...newVendor, phone: e.target.value })}
                       placeholder="+91 98XXXXXXXX"
                       className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-brand-primary"
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">GSTIN</label>
                     <input
                       type="text"
                       value={newVendor.gstin}
                       onChange={(e) => setNewVendor({ ...newVendor, gstin: e.target.value })}
                       placeholder="09AAAAA0000A1Z5"
                       className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-mono uppercase outline-none focus:border-brand-primary"
                     />
                   </div>
                 </div>
                 <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Address</label>
                   <input
                     type="text"
                     value={newVendor.address}
                     onChange={(e) => setNewVendor({ ...newVendor, address: e.target.value })}
                     placeholder="Market / City / State"
                     className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-brand-primary"
                   />
                 </div>
               </div>
               <div className="p-5 bg-slate-50 border-t border-slate-100 flex gap-3">
                 <button
                   type="button"
                   onClick={() => setShowAddVendorModal(false)}
                   className="flex-1 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500"
                 >
                   Cancel
                 </button>
                 <button
                   type="button"
                   onClick={handleSaveNewVendor}
                   className="flex-1 py-2.5 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20"
                 >
                   Save Vendor
                 </button>
               </div>
             </motion.div>
           </motion.div>
         )}
       </AnimatePresence>

       {/* Master List Modal */}
       <AnimatePresence>
         {showMasterList && (
           <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
             className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-8"
           >
             <motion.div 
               initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
               className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
             >
               <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                 <div>
                   <h3 className="font-bold text-slate-800">Medicine Master List</h3>
                   <p className="text-xs text-slate-500">Select medicine to add to purchase invoice</p>
                 </div>
                 <button onClick={() => setShowMasterList(false)} className="text-slate-400 hover:text-slate-600">
                   <ICONS.Plus className="rotate-45" size={20} />
                 </button>
               </div>
               <div className="p-4 overflow-y-auto space-y-2">
                 {MASTER_MEDICINES.map((med, idx) => (
                   <button 
                     key={idx}
                     onClick={() => addItemToPurchase(med)}
                     className="w-full text-left p-4 rounded-2xl border border-slate-100 hover:border-brand-primary hover:bg-brand-primary/5 transition-all group"
                   >
                     <div className="flex justify-between items-center">
                       <div>
                         <span className="block text-sm font-bold text-slate-700 group-hover:text-brand-primary">{med.name}</span>
                         <span className="text-[10px] text-slate-400 uppercase font-bold">{med.salt} • {med.power} • Unit: {med.unit}</span>
                       </div>
                       <ICONS.Plus size={16} className="text-slate-200 group-hover:text-brand-primary" />
                     </div>
                   </button>
                 ))}
               </div>
             </motion.div>
           </motion.div>
         )}
       </AnimatePresence>
    </div>
  );
}

function PharmacyBilling() {
  const settings = getHospitalSettings();
  const [saleReceiptForPrint, setSaleReceiptForPrint] = useState<any | null>(null);
  const [inventory, setInventory] = useState(() => getPharmacyInventory());
  const [cart, setCart] = useState<any[]>([]);
  const [discount, setDiscount] = useState(0);
  const [showItemModal, setShowItemModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMedForQty, setSelectedMedForQty] = useState<any>(null);
  const [modalQtyMode, setModalQtyMode] = useState<'full' | 'loose'>('full');
  const [modalChosenQty, setModalChosenQty] = useState(1);

  // Restricted OPD / IPD Patients State
  const [patientsList, setPatientsList] = useState<any[]>(() => getPatients());
  const [ipdAdmissions, setIpdAdmissions] = useState<any[]>(() => getIPDAdmissions());
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientSearchInput, setPatientSearchInput] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const patientDropdownRef = useRef<HTMLDivElement>(null);

  // Unified OPD / IPD Billing State
  const [doctorsList, setDoctorsList] = useState<any[]>(() => getDoctors());
  const [paymentOption, setPaymentOption] = useState('Cash Collection');
  const [prescriptionID, setPrescriptionID] = useState('');
  const [prescribingDoctor, setPrescribingDoctor] = useState(() => getDoctors()[0]?.name || '');

  useEffect(() => {
    if (selectedMedForQty) {
      setModalQtyMode('full');
      setModalChosenQty(1);
    }
  }, [selectedMedForQty]);

  useEffect(() => {
    const handleStorage = () => {
      setInventory(getPharmacyInventory());
      setPatientsList(getPatients());
      setIpdAdmissions(getIPDAdmissions());
      const latestDoctors = getDoctors();
      setDoctorsList(latestDoctors);
      setPrescribingDoctor((prev: string) => prev || latestDoctors[0]?.name || '');
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (patientDropdownRef.current && !patientDropdownRef.current.contains(e.target as Node)) {
        setShowPatientDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getPatientTypeBadge = (p: any) => {
    if (!p) return 'OPD';
    const isAdmittedInIPD = ipdAdmissions.some(
      (adm: any) =>
        adm.status === 'Admitted' &&
        (String(adm.patientId) === String(p.id) ||
          (adm.patientName || '').trim().toLowerCase() === (p.name || '').trim().toLowerCase())
    );
    if (isAdmittedInIPD) return 'IPD';
    const treat = (p.treatment || '').toLowerCase();
    const stat = (p.status || '').toLowerCase();
    if (treat.includes('surgery') || treat.includes('ipd') || treat.includes('cataract') || stat.includes('admitted')) {
      return 'IPD';
    }
    return 'OPD';
  };

  const getLiveStock = (medName: string, fallback = 0) => {
    const found = inventory.find((inv: any) => inv.name.toLowerCase() === medName.toLowerCase());
    return found ? Number(found.stock || 0) : Number(fallback || 0);
  };

  const getOtherCartBaseQty = (medName: string, excludeCartItemId?: string) => {
    return cart
      .filter(c => c.id !== excludeCartItemId && c.name.toLowerCase() === medName.toLowerCase())
      .reduce((sum, c) => sum + (c.saleType === 'full' ? c.qty * (c.packingRatio || 1) : c.qty), 0);
  };

  const addToCart = (med: any, qty: number = 1, saleType: 'full' | 'loose' = 'full') => {
    const validQty = Math.max(1, Math.floor(Number(qty) || 1));
    const ratio = Number(med.packingRatio || 1);
    const effectiveSaleType: 'full' | 'loose' = ratio > 1 ? saleType : 'full';
    const existing = cart.find(c => c.name.toLowerCase() === med.name.toLowerCase() && c.saleType === effectiveSaleType);
    const liveStock = getLiveStock(med.name, med.stock);

    if (existing) {
      updateCartQty(existing.id, existing.qty + validQty, effectiveSaleType);
      setSelectedMedForQty(null);
      setShowItemModal(false);
      return;
    }

    const otherBaseQty = getOtherCartBaseQty(med.name);
    const neededBaseQty = effectiveSaleType === 'full' ? (validQty * ratio) : validQty;

    if (otherBaseQty + neededBaseQty > liveStock) {
      const remaining = Math.max(0, liveStock - otherBaseQty);
      alert(`Insufficient stock for "${med.name}". Available remaining stock: ${remaining} ${med.looseUnit || med.sellingUnit || 'unit'}(s).`);
      return;
    }

    const unitRate = effectiveSaleType === 'full' ? med.price : (med.price / ratio);
    setCart([...cart, {
      id: Math.random().toString(36).substr(2, 9),
      name: med.name,
      type: med.type || med.category || 'Medicine',
      qty: validQty,
      saleType: effectiveSaleType,
      packingRatio: ratio,
      sellingUnit: med.sellingUnit || 'Strip',
      looseUnit: med.looseUnit || 'Tablet',
      price: med.price || 120,
      total: validQty * unitRate,
      batch: med.batch || 'B-902',
      maxStock: liveStock
    }]);
    setSelectedMedForQty(null);
    setShowItemModal(false);
  };

  const updateCartQty = (id: string, qty: number, explicitSaleType?: 'full' | 'loose') => {
    setCart(prevCart => {
      const currentItem = prevCart.find(item => item.id === id);
      if (!currentItem) return prevCart;

      const ratio = Number(currentItem.packingRatio || 1);
      const requestedSaleType = explicitSaleType || currentItem.saleType || 'full';
      const activeSaleType: 'full' | 'loose' = ratio > 1 ? requestedSaleType : 'full';
      const newQty = Math.max(1, Math.floor(Number(qty) || 1));
      const liveStock = getLiveStock(currentItem.name, currentItem.maxStock);
      const otherBaseQty = prevCart
        .filter(c => c.id !== id && c.name.toLowerCase() === currentItem.name.toLowerCase())
        .reduce((sum, c) => sum + (c.saleType === 'full' ? c.qty * (c.packingRatio || 1) : c.qty), 0);
      const remainingStock = Math.max(0, liveStock - otherBaseQty);
      const totalBaseQty = activeSaleType === 'full' ? (newQty * ratio) : newQty;

      let finalQty = newQty;
      if (totalBaseQty > remainingStock) {
        alert(`Insufficient Stock! Remaining available stock for "${currentItem.name}" is ${remainingStock} ${currentItem.looseUnit || currentItem.sellingUnit || 'unit'}(s).`);
        if (remainingStock <= 0 || (activeSaleType === 'full' && Math.floor(remainingStock / ratio) < 1)) {
          return prevCart;
        }
        finalQty = Math.max(1, activeSaleType === 'full' ? Math.floor(remainingStock / ratio) : remainingStock);
      }

      const unitRate = activeSaleType === 'full' ? currentItem.price : (currentItem.price / ratio);
      const duplicateTarget = prevCart.find(
        c => c.id !== id && c.name.toLowerCase() === currentItem.name.toLowerCase() && c.saleType === activeSaleType
      );

      if (duplicateTarget) {
        const mergedQty = duplicateTarget.qty + finalQty;
        return prevCart
          .filter(c => c.id !== id)
          .map(c =>
            c.id === duplicateTarget.id
              ? { ...c, maxStock: liveStock, qty: mergedQty, total: mergedQty * unitRate }
              : c
          );
      }

      return prevCart.map(item =>
        item.id === id
          ? {
              ...item,
              maxStock: liveStock,
              saleType: activeSaleType,
              qty: finalQty,
              total: finalQty * unitRate
            }
          : item
      );
    });
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const effectiveDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const finalTotal = Math.max(0, Math.round(subtotal - effectiveDiscount));

  const handleCompleteSale = () => {
    if (!selectedPatient) {
      alert('⚠️ Billing Restricted: Please search and select a registered OPD or IPD patient to proceed. Walk-in / unregistered billing is not permitted.');
      return;
    }

    if (cart.length === 0) {
      alert('Cart is empty. Please select medicines first.');
      return;
    }

    // Verify combined stock per medicine across full + loose cart items
    const requestedByMedicine = new Map<string, number>();
    for (const item of cart) {
      const key = item.name.toLowerCase();
      const neededBaseQty = item.saleType === 'full' ? (item.qty * (item.packingRatio || 1)) : item.qty;
      requestedByMedicine.set(key, (requestedByMedicine.get(key) || 0) + neededBaseQty);
    }

    for (const [medKey, totalNeeded] of requestedByMedicine.entries()) {
      const stockItem = inventory.find((inv: any) => inv.name.toLowerCase() === medKey);
      if (!stockItem || totalNeeded > Number(stockItem.stock || 0)) {
        alert(`Stock mismatch! Available stock for "${stockItem?.name || medKey}" is ${stockItem ? stockItem.stock : 0} units, but your cart requests ${totalNeeded}.`);
        return;
      }
    }

    const pType = getPatientTypeBadge(selectedPatient);
    const patientLabel = `${selectedPatient.name} (#PAT-00${selectedPatient.id}) [${pType} Patient]`;
    const paymentMode =
      paymentOption === 'Cash Collection'
        ? 'Cash'
        : paymentOption === 'Bank / Online UPI'
          ? 'UPI / Online'
          : 'Card';
    const billNo = `PH-${Date.now().toString().slice(-6)}`;

    const newSale = {
      id: billNo,
      billNo,
      patientId: String(selectedPatient.id),
      patient: patientLabel,
      patientName: patientLabel,
      phone: selectedPatient.mobile || 'N/A',
      doctor: prescribingDoctor || selectedPatient.doctor || doctorsList[0]?.name || 'Duty Doctor',
      prescriptionId: prescriptionID || undefined,
      saleType: pType,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      items: cart.length,
      itemsCount: cart.length,
      subtotal,
      discount: Number(effectiveDiscount.toFixed(2)),
      total: finalTotal,
      totalAmount: finalTotal,
      payment: paymentMode,
      paymentMode,
      status: 'Completed',
      cartItems: cart.map(i => {
        const rate = i.saleType === 'full' ? i.price : (i.price / (i.packingRatio || 1));
        return {
          name: i.name,
          qty: i.saleType === 'full' ? (i.qty * (i.packingRatio || 1)) : i.qty,
          billedQty: i.qty,
          unitLabel: i.saleType === 'full' ? (i.sellingUnit || 'Strip') : (i.looseUnit || 'Tablet'),
          rate: Number(rate.toFixed(2)),
          total: Number(i.total.toFixed(2)),
        };
      })
    };

    savePharmacySale(newSale);
    setCart([]);
    setDiscount(0);
    setPrescriptionID('');
    setPaymentOption('Cash Collection');
    setSelectedPatient(null);
    setPatientSearchInput('');
    setSaleReceiptForPrint(newSale);
  };

  // Filtered patients for dropdown
  const filteredPatients = patientsList.filter(p => {
    if (!patientSearchInput.trim()) return true;
    const q = patientSearchInput.toLowerCase();
    const idStr = `pat-00${p.id}`.toLowerCase();
    const nameStr = (p.name || '').toLowerCase();
    const phoneStr = (p.mobile || '').toLowerCase();
    return nameStr.includes(q) || idStr.includes(q) || phoneStr.includes(q) || String(p.id).includes(q);
  });

  return (
    <div className="grid grid-cols-12 h-full min-h-[600px] relative">
      <div className="col-span-12 lg:col-span-8 p-8 border-r border-slate-100">
         <div className="flex items-center justify-between mb-6">
            <div>
               <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none">Pharmacy Sales Terminal</h3>
               <p className="text-[10px] text-brand-primary font-bold mt-1.5">
                 Unified OPD & IPD Patient Billing • Supports Full Strip & Loose Medicine
               </p>
            </div>
            <span className="px-3 py-1 bg-amber-50 text-amber-700 text-[10px] font-black rounded-lg border border-amber-200 uppercase tracking-wider flex items-center gap-1">
               🔒 OPD/IPD Patient Billing Only
            </span>
         </div>

         {/* OPD / IPD Patient Selection Box (Mandatory - No Walk-ins allowed) */}
         <div className="mb-8 p-6 bg-slate-50 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <ICONS.Patients size={16} className="text-brand-primary" />
                Select Registered OPD or IPD Patient <span className="text-rose-500">* Required</span>
              </label>

              <span className="text-[10px] font-bold text-slate-400">
                Walk-in billing disabled
              </span>
            </div>

            {selectedPatient ? (
              <div className="bg-white p-4 rounded-2xl border-2 border-emerald-500/30 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm text-white ${
                    getPatientTypeBadge(selectedPatient) === 'IPD' ? 'bg-indigo-600' : 'bg-sky-600'
                  }`}>
                    {getPatientTypeBadge(selectedPatient)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-800 text-sm">{selectedPatient.name}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        getPatientTypeBadge(selectedPatient) === 'IPD' 
                          ? 'bg-indigo-100 text-indigo-700' 
                          : 'bg-sky-100 text-sky-700'
                      }`}>
                        {getPatientTypeBadge(selectedPatient)} Patient
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      ID: <span className="font-mono font-bold text-slate-700">#PAT-00{selectedPatient.id}</span> • Phone: {selectedPatient.mobile || 'N/A'} • Dept: {selectedPatient.treatment || 'OPD'}
                    </p>
                  </div>
                </div>

                <button 
                  type="button"
                  onClick={() => { setSelectedPatient(null); setPatientSearchInput(''); }}
                  className="px-4 py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-xl text-xs font-bold transition-all shrink-0"
                >
                  Change Patient
                </button>
              </div>
            ) : (
              <div ref={patientDropdownRef} className="relative">
                <div className="relative">
                  <ICONS.Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="text"
                    value={patientSearchInput}
                    onChange={(e) => {
                      setPatientSearchInput(e.target.value);
                      setShowPatientDropdown(true);
                    }}
                    onFocus={() => setShowPatientDropdown(true)}
                    placeholder="Search OPD/IPD Patient by Name, #PAT-00x ID, or Mobile..."
                    className="w-full bg-white border border-slate-300 rounded-2xl py-3 pl-10 pr-4 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
                  />
                </div>

                {showPatientDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[120] max-h-56 overflow-y-auto p-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 py-1.5 border-b border-slate-100">
                      Registered OPD / IPD Hospital Patients
                    </p>
                    {filteredPatients.length > 0 ? (
                      filteredPatients.map((p) => {
                        const pType = getPatientTypeBadge(p);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedPatient(p);
                              setShowPatientDropdown(false);
                              if (p.doctor) setPrescribingDoctor(p.doctor);
                            }}
                            className="w-full text-left p-3 rounded-xl hover:bg-brand-primary/5 transition-colors flex items-center justify-between group"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-800 text-xs group-hover:text-brand-primary">{p.name}</span>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                  pType === 'IPD' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'
                                }`}>
                                  {pType}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 font-medium">
                                ID: #PAT-00{p.id} • Phone: {p.mobile || 'N/A'} • Doctor: {p.doctor || doctorsList[0]?.name || 'Duty Doctor'}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-brand-primary opacity-0 group-hover:opacity-100">Select</span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="p-4 text-center text-xs text-slate-400 italic">
                        No registered OPD or IPD patient matches "{patientSearchInput}".
                        <p className="text-[10px] text-rose-500 font-bold not-italic mt-1">Walk-in customers are not permitted for billing. Please register patient first.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Doctor & Rx details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Prescribing Doctor</label>
                <input 
                  type="text"
                  list="pharmacy-doctors-list"
                  value={prescribingDoctor}
                  onChange={(e) => setPrescribingDoctor(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-700 outline-none"
                  placeholder="Select or enter doctor name"
                />
                <datalist id="pharmacy-doctors-list">
                  {doctorsList.map((d: any) => (
                    <option key={d.id} value={d.name}>{d.spec}</option>
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Prescription ID (Rx) - Optional</label>
                <input 
                  type="text"
                  value={prescriptionID}
                  onChange={(e) => setPrescriptionID(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-700 outline-none"
                  placeholder="e.g. RX-2026-9901"
                />
              </div>
            </div>
         </div>

         <div className="mb-6">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 font-display">Add Medicine & Verify Stock</label>
            <div className="flex gap-2">
               <input 
                 className="flex-1 bg-slate-50 rounded-xl py-3 px-4 text-sm border border-slate-100 outline-none focus:bg-white" 
                 placeholder="Search medicine brand or salt to check Stock levels..." 
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
                 onFocus={() => setShowItemModal(true)}
               />
               <button 
                onClick={() => setShowItemModal(true)}
                className="px-6 py-3 bg-brand-primary text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all"
               >
                 Browse Live Stock
               </button>
            </div>
         </div>

         <div className="space-y-3">
            {cart.map(item => {
               const perUnitRate = item.saleType === 'full' ? item.price : (item.price / (item.packingRatio || 1));
               const stockDeducted = item.saleType === 'full' ? (item.qty * (item.packingRatio || 1)) : item.qty;
               const canSplit = item.packingRatio && item.packingRatio > 1;

               return (
                  <div key={item.id} className="flex flex-col md:flex-row md:items-center justify-between p-5 bg-slate-50 rounded-2xl group transition-all hover:bg-slate-100/50 border border-slate-100 gap-4">
                     <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-100 shadow-sm group-hover:bg-brand-primary group-hover:text-white transition-colors shrink-0">
                           <ICONS.Check size={18} />
                        </div>
                        <div>
                           <p className="text-sm font-bold text-slate-700">{item.name}</p>
                           <p className="text-[10px] text-slate-400 uppercase font-black flex flex-wrap items-center gap-1.5 mt-0.5">
                             <span>Batch: {item.batch}</span>
                             <span>•</span>
                             <span className="text-brand-primary">
                               Stock Aval: {item.maxStock} {item.looseUnit || 'Tablet'}(s)
                             </span>
                           </p>
                           {canSplit && (
                             <p className="text-[9px] text-indigo-600 font-bold mt-1 uppercase tracking-wider bg-indigo-50/50 px-1.5 py-0.5 rounded border border-indigo-100/30">
                               📦 Packing: 1 {item.sellingUnit} = {item.packingRatio} {item.looseUnit}s • Loose sale allowed!
                             </p>
                           )}
                        </div>
                     </div>

                     {/* Split/Loose Selector & Billing Qty controls */}
                     <div className="flex flex-wrap items-center gap-6 self-end md:self-center">
                        {canSplit && (
                           <div className="flex flex-col">
                              <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider mb-1">
                                Billing Unit
                              </p>
                              <div className="bg-slate-200/60 p-0.5 border border-slate-200/50 rounded-lg flex shadow-inner">
                                 <button
                                    type="button"
                                    onClick={() => updateCartQty(item.id, item.qty, 'full')}
                                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                                       item.saleType === 'full'
                                          ? 'bg-white text-slate-800 shadow-sm'
                                          : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                 >
                                    Full {item.sellingUnit}
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => updateCartQty(item.id, item.qty, 'loose')}
                                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                                       item.saleType === 'loose'
                                          ? 'bg-amber-500 text-white shadow-sm'
                                          : 'text-slate-500 hover:text-amber-600'
                                    }`}
                                 >
                                    Loose {item.looseUnit}
                                 </button>
                              </div>
                           </div>
                        )}

                        <div className="text-center">
                           <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider mb-1">Unit Rate</p>
                           <p className="text-xs font-mono font-bold text-slate-600">
                              ₹{perUnitRate.toFixed(2)}/{item.saleType === 'full' ? item.sellingUnit : item.looseUnit}
                           </p>
                        </div>

                        <div className="text-center">
                           <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider mb-1">
                              Qty ({item.saleType === 'full' ? item.sellingUnit : item.looseUnit}s)
                           </p>
                           <div className="inline-flex items-center gap-1">
                             <button
                               type="button"
                               onClick={() => updateCartQty(item.id, Math.max(1, item.qty - 1))}
                               className="w-6 h-7 bg-white border border-slate-200 rounded text-xs font-bold text-slate-600 hover:bg-slate-100"
                             >
                               -
                             </button>
                             <input 
                               type="number"
                               min="1"
                               value={item.qty} 
                               onChange={(e) => {
                                 const parsed = parseInt(e.target.value, 10);
                                 if (!isNaN(parsed) && parsed >= 1) {
                                   updateCartQty(item.id, parsed);
                                 }
                               }}
                               className="w-12 h-7 bg-white border border-slate-200 rounded px-1 text-center text-xs font-bold font-mono" 
                             />
                             <button
                               type="button"
                               onClick={() => updateCartQty(item.id, item.qty + 1)}
                               className="w-6 h-7 bg-white border border-slate-200 rounded text-xs font-bold text-slate-600 hover:bg-slate-100"
                             >
                               +
                             </button>
                           </div>
                           {canSplit && (
                             <p className="text-[8px] text-indigo-500 font-bold mt-1 uppercase tracking-tighter">
                                Deducts {stockDeducted} {item.looseUnit}s
                             </p>
                           )}
                        </div>

                        <div className="text-right w-24">
                           <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider mb-1">Total</p>
                           <p className="text-sm font-black text-slate-800 font-mono">₹{item.total.toFixed(2)}</p>
                        </div>

                        <button onClick={() => removeFromCart(item.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors shrink-0">
                           <ICONS.Plus size={16} className="rotate-45" />
                        </button>
                     </div>
                  </div>
               );
            })}
            {cart.length === 0 && (
               <div className="py-20 text-center text-slate-400 italic">
                 No items in cart. Use search box or "Browse Live Stock" above to add medicines.
               </div>
            )}
         </div>
      </div>

      <div className="col-span-12 lg:col-span-4 bg-slate-50/50 p-8">
         <div className="sticky top-0">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6">Pharmacy Billing Summary</h3>
            
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 mb-6 shadow-sm">
               <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Gross Subtotal</span>
                  <span className="font-bold text-slate-700">₹{subtotal.toFixed(2)}</span>
               </div>
               <div className="flex justify-between text-sm items-center">
                  <span className="text-slate-500">Discount (₹)</span>
                  <input 
                    type="number"
                    min="0"
                    value={discount} 
                    onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-20 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1 text-right text-xs font-bold text-slate-700 outline-none font-mono" 
                  />
               </div>
               <div className="pt-4 border-t border-slate-100 flex justify-between items-end">
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total (Round off)</p>
                    <p className="text-3xl font-black text-brand-primary tracking-tighter leading-none">₹ {finalTotal.toLocaleString('en-IN')}.00</p>
                  </div>
                  <span className="text-[9px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded">PAID</span>
               </div>
            </div>

            <div className="space-y-4">
               <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Payment Option</label>
                  <select
                    value={paymentOption}
                    onChange={(e) => setPaymentOption(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold text-slate-600 outline-none"
                  >
                     <option value="Cash Collection">Cash Collection</option>
                     <option value="Bank / Online UPI">Bank / Online UPI</option>
                     <option value="Card Payment">Card Payment</option>
                  </select>
               </div>
               <button 
                 onClick={handleCompleteSale}
                 className="w-full py-4 bg-slate-800 text-white rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:scale-[1.02] active:scale-100 transition-all flex items-center justify-center gap-2"
               >
                  <ICONS.Billing size={18} />
                  Complete Sale & Print
               </button>
               <p className="text-[9px] text-center text-slate-400 font-medium">Automatic sync enabled with Centralized Hospital Ledger</p>
            </div>
         </div>
      </div>

      {/* Item Selection Modal */}
      <AnimatePresence>
        {showItemModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-8"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-800">Select Medicine</h3>
                  <p className="text-xs text-slate-400 mt-1">Live Stock levels across overall database</p>
                </div>
                <button onClick={() => { setShowItemModal(false); setSelectedMedForQty(null); }} className="text-slate-400 hover:text-slate-600">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>

              {/* Quick Search */}
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <input 
                  autoFocus
                  className="w-full bg-white border border-slate-200 py-2.5 px-4 text-xs rounded-xl shadow-inner font-medium outline-none text-slate-700"
                  placeholder="Filter by name, category or salt compound..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>

              {selectedMedForQty ? (
                <div className="p-6 space-y-5">
                   <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                      <div>
                         <p className="text-[10px] text-brand-primary font-black uppercase tracking-wider mb-1">Billing Setup</p>
                         <h4 className="text-sm font-black text-slate-800">{selectedMedForQty.name}</h4>
                         <p className="text-[11px] text-slate-500 italic mt-0.5">{selectedMedForQty.salt}</p>
                      </div>
                      <button 
                         onClick={() => setSelectedMedForQty(null)}
                         className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-200 transition-all shrink-0"
                      >
                         ← Back
                      </button>
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                         <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Stock Available</p>
                         <p className="text-xs font-black text-slate-700 mt-1">
                            {selectedMedForQty.packingRatio && selectedMedForQty.packingRatio > 1 ? (
                               <span>
                                  {Math.floor(selectedMedForQty.stock / selectedMedForQty.packingRatio)} {selectedMedForQty.sellingUnit || 'Strip'}(s)
                                  {selectedMedForQty.stock % selectedMedForQty.packingRatio > 0 && ` & ${selectedMedForQty.stock % selectedMedForQty.packingRatio} ${selectedMedForQty.looseUnit || 'Tablet'}(s)`}
                               </span>
                            ) : (
                               <span>{selectedMedForQty.stock} {selectedMedForQty.sellingUnit || 'Unit'}(s)</span>
                            )}
                         </p>
                         <p className="text-[9px] text-indigo-600 font-bold mt-1">
                            Total Loose Units: {selectedMedForQty.stock} {selectedMedForQty.looseUnit || 'tablet'}(s)
                         </p>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                         <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Batch & Expiry</p>
                         <p className="text-xs font-black text-slate-700 mt-1">Batch: {selectedMedForQty.batch}</p>
                         <p className="text-[9px] text-slate-500 font-bold mt-1">Expiry: {selectedMedForQty.expiry}</p>
                      </div>
                   </div>

                   {/* Radio / Mode Selector */}
                   {selectedMedForQty.packingRatio && selectedMedForQty.packingRatio > 1 ? (
                      <div className="space-y-2">
                         <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">
                           Select Billing Unit (Full Strip or Loose)
                         </label>
                         <div className="grid grid-cols-2 gap-3">
                            <button
                               type="button"
                               onClick={() => {
                                  setModalQtyMode('full');
                                  setModalChosenQty(1);
                               }}
                               className={`flex flex-col p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden ${
                                  modalQtyMode === 'full'
                                     ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/10'
                                     : 'border-slate-100 hover:bg-slate-50/50'
                               }`}
                            >
                               <span className="text-xs font-bold text-slate-700">Full {selectedMedForQty.sellingUnit || 'Strip'}</span>
                               <span className="text-[10px] text-slate-500 font-mono mt-1">₹{selectedMedForQty.price.toFixed(2)} per Unit</span>
                               <span className="text-[9px] text-indigo-500 font-bold mt-1.5 uppercase">Contains {selectedMedForQty.packingRatio} {selectedMedForQty.looseUnit}s</span>
                               {modalQtyMode === 'full' && (
                                  <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-brand-primary text-white flex items-center justify-center text-[8px] font-black">✓</span>
                               )}
                            </button>

                            <button
                               type="button"
                               onClick={() => {
                                  setModalQtyMode('loose');
                                  setModalChosenQty(1);
                               }}
                               className={`flex flex-col p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden ${
                                  modalQtyMode === 'loose'
                                     ? 'border-amber-500 bg-amber-500/5 ring-2 ring-amber-500/10'
                                     : 'border-slate-100 hover:bg-slate-50/50'
                               }`}
                            >
                               <span className="text-xs font-bold text-slate-700">Loose {selectedMedForQty.looseUnit || 'Tablet'}</span>
                               <span className="text-[10px] text-slate-500 font-mono mt-1">₹{(selectedMedForQty.price / selectedMedForQty.packingRatio).toFixed(2)} per Unit</span>
                               <span className="text-[9px] text-amber-600 font-black mt-1.5 uppercase tracking-wider">No full strip required</span>
                               {modalQtyMode === 'loose' && (
                                  <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center text-[8px] font-black">✓</span>
                               )}
                            </button>
                         </div>
                      </div>
                   ) : null}

                   {/* Qty Input and Total Calculator */}
                   <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                      <div>
                         <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                            Enter Billing Qty ({modalQtyMode === 'full' ? (selectedMedForQty.sellingUnit || 'Unit') : (selectedMedForQty.looseUnit || selectedMedForQty.sellingUnit || 'Unit')}s)
                         </label>
                         <div className="flex items-center gap-2">
                            <button 
                               type="button"
                               onClick={() => setModalChosenQty(Math.max(1, modalChosenQty - 1))}
                               className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold font-mono text-slate-600 hover:bg-slate-100 active:scale-95 transition-all text-xs"
                            >
                               -
                            </button>
                            <input
                               type="number"
                               min="1"
                               value={modalChosenQty}
                               onChange={(e) => {
                                  let val = Number(e.target.value);
                                  if (isNaN(val) || val < 1) val = 1;
                                  setModalChosenQty(val);
                               }}
                               className="w-14 h-8 bg-white border border-slate-200 rounded-lg text-center text-xs font-black font-mono text-slate-700 focus:outline-none focus:border-brand-primary"
                            />
                            <button 
                               type="button"
                               onClick={() => setModalChosenQty(modalChosenQty + 1)}
                               className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold font-mono text-slate-600 hover:bg-slate-100 active:scale-95 transition-all text-xs"
                            >
                               +
                            </button>
                         </div>
                      </div>

                      <div className="text-right">
                         <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Estimated Cost</p>
                         <p className="text-xl font-black text-slate-800 mt-1 font-mono">
                            ₹{((modalQtyMode === 'full' ? selectedMedForQty.price : (selectedMedForQty.price / (selectedMedForQty.packingRatio || 1))) * modalChosenQty).toFixed(2)}
                         </p>
                         <p className="text-[8px] text-indigo-500 mt-1 font-bold uppercase tracking-tighter">
                            Deducts {modalQtyMode === 'full' ? (modalChosenQty * (selectedMedForQty.packingRatio || 1)) : modalChosenQty} {(selectedMedForQty.packingRatio || 1) > 1 ? (selectedMedForQty.looseUnit || 'loose unit') : (selectedMedForQty.sellingUnit || 'unit')}(s)
                         </p>
                      </div>
                   </div>

                   {/* Add to Bill Button */}
                   <div className="flex gap-3 pt-2">
                      <button
                         type="button"
                         onClick={() => setSelectedMedForQty(null)}
                         className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 transition-all font-display"
                      >
                         Cancel
                      </button>
                      <button
                         type="button"
                         onClick={() => {
                            addToCart(selectedMedForQty, modalChosenQty, modalQtyMode);
                         }}
                         className={`flex-1 py-3 text-white rounded-xl text-xs font-black shadow-lg transition-all font-display ${
                            modalQtyMode === 'loose'
                               ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20'
                               : 'bg-brand-primary hover:bg-brand-primary/90 shadow-brand-primary/20'
                         }`}
                      >
                         Add {modalChosenQty} {modalQtyMode === 'full' ? (selectedMedForQty.sellingUnit || 'Unit') : (selectedMedForQty.looseUnit || selectedMedForQty.sellingUnit || 'Unit')} to Bill
                      </button>
                   </div>
                </div>
              ) : (
                <div className="p-4 max-h-[380px] overflow-y-auto space-y-2">
                  {inventory
                     .filter((m: any) => 
                       m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                       (m.salt && m.salt.toLowerCase().includes(searchTerm.toLowerCase()))
                     )
                     .map((med: any, idx: number) => {
                       const isOutOfStock = med.stock <= 0;
                       const isLowStock = med.stock < 50 && med.stock > 0;
                       return (
                         <button 
                           key={idx}
                           disabled={isOutOfStock}
                           onClick={() => setSelectedMedForQty(med)}
                           className={`w-full text-left p-4 rounded-2xl border transition-all group flex justify-between items-center ${
                             isOutOfStock 
                               ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed' 
                               : 'border-slate-100 hover:border-brand-primary hover:bg-brand-primary/5'
                           }`}
                         >
                           <div className="flex-1">
                             <div className="flex items-center gap-1.5 flex-wrap">
                               <span className="text-sm font-bold text-slate-700 group-hover:text-brand-primary transition-colors">{med.name}</span>
                               {med.packingRatio && med.packingRatio > 1 && (
                                 <span className="bg-amber-100 text-amber-800 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border border-amber-200 animate-pulse">
                                   Can Sell Loose
                                 </span>
                               )}
                             </div>
                             <span className="text-[10px] text-slate-400 uppercase font-mono block mt-0.5">
                               {med.category || med.type || 'Medicine'} • Batch: {med.batch || 'B-NEW'}
                               {med.packingRatio && med.packingRatio > 1 && ` • Ratio: 1:${med.packingRatio}`}
                             </span>
                             {med.salt && (
                               <span className="block text-[10px] text-slate-500 italic mt-1 font-mono">{med.salt}</span>
                             )}
                           </div>
                           <div className="text-right whitespace-nowrap shrink-0">
                             <span className="block text-sm font-black text-slate-800 font-mono">₹{med.price ?? 120}</span>
                             <span className={`inline-block py-0.5 px-2 rounded-lg text-[9px] font-black uppercase tracking-wider mt-1.5 ${
                               isOutOfStock 
                                 ? 'bg-red-100 text-red-600' 
                                 : isLowStock 
                                   ? 'bg-amber-100 text-amber-700 animate-pulse' 
                                   : 'bg-green-100 text-emerald-700'
                             }`}>
                               {isOutOfStock ? 'No Stock' : (
                                 med.packingRatio && med.packingRatio > 1 ? (
                                   `Stock: ${Math.floor(med.stock / med.packingRatio)} ${med.sellingUnit || 'Strip'}(s)${med.stock % med.packingRatio > 0 ? ` & ${med.stock % med.packingRatio} ${med.looseUnit || 'Tablet'}(s)` : ''}`
                                 ) : (
                                   `Stock: ${med.stock} ${med.sellingUnit || 'Unit'}(s)`
                                 )
                               )}
                             </span>
                           </div>
                         </button>
                       );
                     })
                  }
                  {inventory.filter((m: any) => 
                    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (m.salt && m.salt.toLowerCase().includes(searchTerm.toLowerCase()))
                  ).length === 0 && (
                    <div className="py-8 text-center text-slate-400 italic text-xs">
                      No matching medicine found in current overall stock
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pharmacy Printable Receipt Modal */}
      <AnimatePresence>
        {saleReceiptForPrint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="print-modal-root fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
              className="print-content bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 my-8 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-none"
            >
              {/* Receipt Header */}
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between print:bg-white print:text-black print:border-b-2 print:border-black">
                <div className="flex items-center gap-3">
                  {settings.logoUrl ? (
                    <img src={settings.logoUrl} alt="Hospital Logo" className="w-12 h-12 object-contain bg-white rounded-xl p-1 border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-10 h-10 bg-brand-primary/20 rounded-2xl flex items-center justify-center text-brand-secondary font-black text-xl border border-brand-primary/30 print:hidden shrink-0">
                      PH
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-lg tracking-tight font-display">{settings.hospitalName || 'ANAND HOSPITAL & EYE CARE CENTER'}</h3>
                    <p className="text-[10px] text-slate-300 print:text-slate-600">{settings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
                    <p className="text-[10px] text-slate-300 print:text-slate-600">Reg No: {settings.registrationId || 'PH-2024-889'} | Phone: {settings.phoneNumbers || '+91 7015022218'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[10px] font-bold uppercase tracking-wider print:border-slate-800 print:text-black">
                    {saleReceiptForPrint.saleType === 'IPD'
                      ? 'IPD PHARMACY CASH MEMO'
                      : saleReceiptForPrint.saleType === 'OPD'
                        ? 'OPD PHARMACY CASH MEMO'
                        : 'OPD / IPD PHARMACY CASH MEMO'}
                  </span>
                  <p className="text-xs font-mono text-slate-300 mt-1 print:text-black font-bold">#{saleReceiptForPrint.billNo || saleReceiptForPrint.id}</p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{saleReceiptForPrint.patient || saleReceiptForPrint.patientName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Prescribing Doctor</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.doctor || doctorsList[0]?.name || 'Duty Doctor'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.date} {saleReceiptForPrint.time || ''}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Method</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{saleReceiptForPrint.payment || saleReceiptForPrint.paymentMode || 'Cash'}</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="p-6">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] text-left">
                      <th className="pb-2">#</th>
                      <th className="pb-2">Medicine / Product</th>
                      <th className="pb-2 text-center">Qty</th>
                      <th className="pb-2 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {saleReceiptForPrint.cartItems && saleReceiptForPrint.cartItems.length > 0 ? (
                      saleReceiptForPrint.cartItems.map((item: any, idx: number) => {
                        const netTotal = Number(saleReceiptForPrint.total ?? saleReceiptForPrint.totalAmount ?? 0);
                        const count = Number(saleReceiptForPrint.items ?? saleReceiptForPrint.itemsCount ?? saleReceiptForPrint.cartItems.length) || 1;
                        const lineAmount = Number(item.total ?? (netTotal / count));
                        return (
                          <tr key={idx} className="py-2">
                            <td className="py-2 text-slate-400 font-bold">{idx + 1}</td>
                            <td className="py-2 font-bold text-slate-800">{item.name}</td>
                            <td className="py-2 text-center font-mono">
                              {item.billedQty ?? item.qty}{item.unitLabel ? ` ${item.unitLabel}` : ''}
                            </td>
                            <td className="py-2 text-right font-mono font-bold text-slate-900">
                              ₹{lineAmount.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td className="py-2 text-slate-400 font-bold">1</td>
                        <td className="py-2 font-bold text-slate-800">Pharmacy Medicines Bulk Order</td>
                        <td className="py-2 text-center font-mono">{saleReceiptForPrint.items ?? saleReceiptForPrint.itemsCount ?? 1}</td>
                        <td className="py-2 text-right font-mono font-bold text-slate-900">₹{Number(saleReceiptForPrint.total ?? saleReceiptForPrint.totalAmount ?? 0).toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Total Summary */}
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-right">
                  {Number(saleReceiptForPrint.discount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount Concession:</span>
                      <span className="font-mono font-bold">- ₹{saleReceiptForPrint.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-800 font-black text-sm pt-2 border-t border-slate-200">
                    <span>Total Net Paid:</span>
                    <span className="font-mono text-emerald-600 text-lg">₹{Number(saleReceiptForPrint.total ?? saleReceiptForPrint.totalAmount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>

                {/* Print Footer */}
                <div className="mt-8 pt-6 border-t border-dashed border-slate-200 flex items-end justify-between text-[11px] text-slate-400">
                  <div>
                    <p className="font-bold text-slate-600">Computer Generated Pharmacy Bill</p>
                    <p>Get well soon! Thank you for visiting.</p>
                  </div>
                  <div className="text-center border-t border-slate-300 pt-2 w-36">
                    <span className="font-bold text-slate-700 block">Pharmacist Sign</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 print:hidden">
                <button 
                  onClick={() => {
                    window.focus();
                    window.print();
                  }}
                  className="px-5 py-2.5 bg-slate-800 text-white font-bold rounded-xl text-xs hover:bg-black transition-all flex items-center gap-2 shadow-md"
                >
                  <ICONS.Reports size={14} />
                  Print Pharmacy Receipt
                </button>
                <button 
                  onClick={() => setSaleReceiptForPrint(null)}
                  className="px-5 py-2.5 bg-brand-primary text-white font-bold rounded-xl text-xs hover:bg-brand-secondary transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function parseSaleDate(rawDate: any): Date | null {
  if (!rawDate) return null;
  const s = String(rawDate).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const d = new Date(s.slice(0, 10) + 'T00:00:00');
    return isNaN(d.getTime()) ? null : d;
  }
  const slashMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const d = new Date(Number(slashMatch[3]), Number(slashMatch[2]) - 1, Number(slashMatch[1]));
    return isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(s);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function SalesRegister() {
  const settings = getHospitalSettings();
  const [saleReceiptForPrint, setSaleReceiptForPrint] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [patientTypeFilter, setPatientTypeFilter] = useState<'All' | 'OPD' | 'IPD'>('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [allSales, setAllSales] = useState(() => getPharmacySales());

  useEffect(() => {
    const handleStorage = () => setAllSales(getPharmacySales());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const getSalePatientCategory = (s: any): 'OPD' | 'IPD' => {
    const patientStr = String(s.patient || s.patientName || '');
    if (s.saleType === 'IPD' || patientStr.includes('[IPD')) return 'IPD';
    return 'OPD';
  };

  const filteredSales = allSales.filter((s: any) => {
    const category = getSalePatientCategory(s);
    if (patientTypeFilter !== 'All' && category !== patientTypeFilter) return false;
    const matchesSearch =
      (s.patient || s.patientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.billNo || s.id || '').toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (!fromDate && !toDate) return true;
    const saleDate = parseSaleDate(s.date);
    if (!saleDate) return false;
    const saleDay = new Date(saleDate.getFullYear(), saleDate.getMonth(), saleDate.getDate()).getTime();
    if (fromDate) {
      const from = new Date(fromDate + 'T00:00:00').getTime();
      if (saleDay < from) return false;
    }
    if (toDate) {
      const to = new Date(toDate + 'T00:00:00').getTime();
      if (saleDay > to) return false;
    }
    return true;
  });

  const totalSalesAmount = filteredSales.reduce((sum: number, s: any) => sum + Number(s.total ?? s.totalAmount ?? 0), 0);
  const cashSalesAmount = filteredSales
    .filter((s: any) => (s.payment || s.paymentMode || 'Cash').toLowerCase().includes('cash'))
    .reduce((sum: number, s: any) => sum + Number(s.total ?? s.totalAmount ?? 0), 0);
  const digitalSalesAmount = Math.max(0, totalSalesAmount - cashSalesAmount);

  const handleExportPharmacyCSV = () => {
    const headers = ['Bill No', 'Patient Type', 'Date', 'Time', 'Patient', 'Doctor', 'Items', 'Discount', 'Total', 'Payment Mode', 'Status'];
    const rows = filteredSales.map((s: any) => [
      s.billNo || s.id,
      getSalePatientCategory(s) === 'IPD' ? 'IPD Patient' : 'OPD Patient',
      s.date || '',
      s.time || '',
      (s.patient || s.patientName || '').replace(/,/g, ' '),
      (s.doctor || '').replace(/,/g, ' '),
      s.items ?? s.itemsCount ?? 1,
      s.discount ?? 0,
      Number(s.total ?? s.totalAmount ?? 0).toFixed(2),
      s.payment || s.paymentMode || 'Cash',
      s.status || 'Completed'
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `pharmacy_sales_register_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h3 className="font-bold text-slate-800">Pharmacy Sales Register</h3>
          <p className="text-xs text-slate-500">Track daily billing and revenue performance</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <select
            value={patientTypeFilter}
            onChange={(e) => setPatientTypeFilter(e.target.value as 'All' | 'OPD' | 'IPD')}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="All">All Patients (OPD & IPD)</option>
            <option value="OPD">OPD Patients</option>
            <option value="IPD">IPD Patients</option>
          </select>
          <div className="flex bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
             <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="p-2 text-xs bg-transparent outline-none border-r border-slate-200" />
             <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="p-2 text-xs bg-transparent outline-none" />
          </div>
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => { setFromDate(''); setToDate(''); }}
              className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold"
            >
              Clear
            </button>
          )}
          <div className="relative">
             <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
             <input 
               className="bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs w-64 outline-none focus:border-brand-primary/20" 
               placeholder="Search by Bill No or Patient..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
             />
          </div>
          <button
            onClick={handleExportPharmacyCSV}
            className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold shadow-lg shadow-slate-900/10 flex items-center gap-2 hover:bg-black transition-all"
          >
            <ICONS.Reports size={14} />
            Export GST Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
         <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Pharmacy Sales</p>
            <p className="text-2xl font-black text-slate-800">₹ {totalSalesAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
         </div>
         <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Bills</p>
            <p className="text-2xl font-black text-slate-800">{filteredSales.length}</p>
         </div>
         <div className="p-6 bg-brand-primary/5 rounded-3xl border border-brand-primary/10">
            <p className="text-[10px] font-black text-brand-primary uppercase tracking-widest mb-1">Cash Collection</p>
            <p className="text-2xl font-black text-brand-primary">₹ {cashSalesAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
         </div>
         <div className="p-6 bg-green-50 rounded-3xl border border-green-100">
            <p className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-1">Digital (UPI/Card)</p>
            <p className="text-2xl font-black text-green-600">₹ {digitalSalesAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
         </div>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bill Info</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient Details</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Items</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Payment</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Total Amount</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-[11px]">
            {filteredSales.map((sale: any, idx: number) => {
              const saleBillNo = sale.billNo || sale.id || `PH-${idx}`;
              const salePatient = sale.patient || sale.patientName || 'Registered Patient';
              const salePayment = sale.payment || sale.paymentMode || 'Cash';
              const saleItemsCount = sale.items ?? sale.itemsCount ?? (sale.cartItems?.length || 1);
              const saleTotal = Number(sale.total ?? sale.totalAmount ?? 0);
              const isIPD = getSalePatientCategory(sale) === 'IPD';
              return (
              <tr key={saleBillNo + idx} onClick={() => setSaleReceiptForPrint(sale)} className="hover:bg-slate-50/50 transition-colors group cursor-pointer">
                <td className="px-6 py-4">
                  <p className="font-bold text-slate-700">{saleBillNo}</p>
                  <p className="text-slate-400 mt-0.5">{sale.date} • {sale.time}</p>
                </td>
                <td className="px-4 py-4">
                  <p className="font-bold text-slate-700">{salePatient}</p>
                  <p className="text-slate-400 flex items-center gap-1.5 uppercase text-[9px] font-bold tracking-wider mt-0.5">
                     <span className={`px-1.5 py-0.5 rounded ${isIPD ? 'bg-indigo-50 text-indigo-700' : 'bg-sky-50 text-sky-700'}`}>
                       {isIPD ? 'IPD Patient' : 'OPD Patient'}
                     </span>
                     <span>{sale.status || 'Completed'}</span>
                  </p>
                </td>
                <td className="px-4 py-4 text-center">
                   <span className="px-2 py-1 bg-slate-100 rounded-lg font-bold text-slate-500">{saleItemsCount} Items</span>
                </td>
                <td className="px-4 py-4">
                   <span className={`px-2 py-1 rounded text-[9px] font-bold uppercase ${
                      salePayment === 'Cash' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                   }`}>{salePayment}</span>
                </td>
                <td className="px-4 py-4 text-right">
                  <p className="font-black text-slate-800">₹ {saleTotal.toFixed(2)}</p>
                  <p className="text-[9px] text-slate-400 italic">Disc: ₹{sale.discount || 0}</p>
                </td>
                <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-center gap-2">
                    <button onClick={() => setSaleReceiptForPrint(sale)} className="p-2 text-slate-500 hover:text-brand-primary bg-white rounded-lg border border-slate-200 shadow-sm transition-all" title="View Detail">
                      <ICONS.Dashboard size={14} />
                    </button>
                    <button onClick={() => setSaleReceiptForPrint(sale)} className="px-3 py-1.5 text-brand-primary bg-brand-primary/5 hover:bg-brand-primary hover:text-white rounded-lg border border-brand-primary/20 shadow-sm transition-all flex items-center gap-1 font-bold text-[10px]" title="Print Duplicate Bill">
                      <ICONS.Billing size={13} /> Print
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
            {filteredSales.length === 0 && (
              <tr>
                <td colSpan={6} className="p-12 text-center text-slate-400 italic text-sm">
                  No pharmacy bills found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pharmacy Printable Receipt Modal */}
      <AnimatePresence>
        {saleReceiptForPrint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="print-modal-root fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
              className="print-content bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 my-8 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-none"
            >
              {/* Receipt Header */}
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between print:bg-white print:text-black print:border-b-2 print:border-black">
                <div className="flex items-center gap-3">
                  {settings.logoUrl ? (
                    <img src={settings.logoUrl} alt="Hospital Logo" className="w-12 h-12 object-contain bg-white rounded-xl p-1 border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-10 h-10 bg-brand-primary/20 rounded-2xl flex items-center justify-center text-brand-secondary font-black text-xl border border-brand-primary/30 print:hidden shrink-0">
                      PH
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-lg tracking-tight font-display">{settings.hospitalName || 'ANAND HOSPITAL & EYE CARE CENTER'}</h3>
                    <p className="text-[10px] text-slate-300 print:text-slate-600">{settings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
                    <p className="text-[10px] text-slate-300 print:text-slate-600">Reg No: {settings.registrationId || 'PH-2024-889'} | Phone: {settings.phoneNumbers || '+91 7015022218'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[10px] font-bold uppercase tracking-wider print:border-slate-800 print:text-black">
                    {saleReceiptForPrint.saleType === 'IPD'
                      ? 'IPD PHARMACY CASH MEMO'
                      : saleReceiptForPrint.saleType === 'OPD'
                        ? 'OPD PHARMACY CASH MEMO'
                        : 'OPD / IPD PHARMACY CASH MEMO'}
                  </span>
                  <p className="text-xs font-mono text-slate-300 mt-1 print:text-black font-bold">#{saleReceiptForPrint.billNo || saleReceiptForPrint.id}</p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{saleReceiptForPrint.patient || saleReceiptForPrint.patientName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Prescribing Doctor</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.doctor || getDoctors()[0]?.name || 'Duty Doctor'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.date} {saleReceiptForPrint.time || ''}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Method</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{saleReceiptForPrint.payment || saleReceiptForPrint.paymentMode || 'Cash'}</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="p-6">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] text-left">
                      <th className="pb-2">#</th>
                      <th className="pb-2">Medicine / Product</th>
                      <th className="pb-2 text-center">Qty</th>
                      <th className="pb-2 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {saleReceiptForPrint.cartItems && saleReceiptForPrint.cartItems.length > 0 ? (
                      saleReceiptForPrint.cartItems.map((item: any, idx: number) => {
                        const netTotal = Number(saleReceiptForPrint.total ?? saleReceiptForPrint.totalAmount ?? 0);
                        const count = Number(saleReceiptForPrint.items ?? saleReceiptForPrint.itemsCount ?? saleReceiptForPrint.cartItems.length) || 1;
                        const lineAmount = Number(item.total ?? (netTotal / count));
                        return (
                          <tr key={idx} className="py-2">
                            <td className="py-2 text-slate-400 font-bold">{idx + 1}</td>
                            <td className="py-2 font-bold text-slate-800">{item.name}</td>
                            <td className="py-2 text-center font-mono">
                              {item.billedQty ?? item.qty}{item.unitLabel ? ` ${item.unitLabel}` : ''}
                            </td>
                            <td className="py-2 text-right font-mono font-bold text-slate-900">
                              ₹{lineAmount.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td className="py-2 text-slate-400 font-bold">1</td>
                        <td className="py-2 font-bold text-slate-800">Pharmacy Medicines Bulk Order</td>
                        <td className="py-2 text-center font-mono">{saleReceiptForPrint.items ?? saleReceiptForPrint.itemsCount ?? 1}</td>
                        <td className="py-2 text-right font-mono font-bold text-slate-900">₹{Number(saleReceiptForPrint.total ?? saleReceiptForPrint.totalAmount ?? 0).toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Total Summary */}
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-right">
                  {Number(saleReceiptForPrint.discount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount Concession:</span>
                      <span className="font-mono font-bold">- ₹{saleReceiptForPrint.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-800 font-black text-sm pt-2 border-t border-slate-200">
                    <span>Total Net Paid:</span>
                    <span className="font-mono text-emerald-600 text-lg">₹{Number(saleReceiptForPrint.total ?? saleReceiptForPrint.totalAmount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>

                {/* Print Footer */}
                <div className="mt-8 pt-6 border-t border-dashed border-slate-200 flex items-end justify-between text-[11px] text-slate-400">
                  <div>
                    <p className="font-bold text-slate-600">Computer Generated Pharmacy Bill</p>
                    <p>Get well soon! Thank you for visiting.</p>
                  </div>
                  <div className="text-center border-t border-slate-300 pt-2 w-36">
                    <span className="font-bold text-slate-700 block">Pharmacist Sign</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 print:hidden">
                <button 
                  onClick={() => {
                    window.focus();
                    window.print();
                  }}
                  className="px-5 py-2.5 bg-slate-800 text-white font-bold rounded-xl text-xs hover:bg-black transition-all flex items-center gap-2 shadow-md"
                >
                  <ICONS.Reports size={14} />
                  Print Pharmacy Receipt
                </button>
                <button 
                  onClick={() => setSaleReceiptForPrint(null)}
                  className="px-5 py-2.5 bg-brand-primary text-white font-bold rounded-xl text-xs hover:bg-brand-secondary transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
