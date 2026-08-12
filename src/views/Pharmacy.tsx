import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ICONS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { getPharmacySales, savePharmacySale, getPharmacyInventory, addPharmacyStock, savePharmacyInventory, getPatients, getHospitalSettings } from '../lib/store';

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
          <p className="text-sm text-slate-500">Retail sales, inventory tracking, and purchase management</p>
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

function MedicineMaster() {
  const [medicines, setMedicines] = useState([
    { category: 'Tablet', product: 'Moxikind-CV 625', generic: 'Amoxicillin + Clavulanic Acid', hsn: '3004', boxSize: '10x10', unit: 'Strips' },
    { category: 'Drop', product: 'Refresh Tears', generic: 'Carboxymethylcellulose', hsn: '3004', boxSize: '1x1', unit: 'Bottle' },
    { category: 'Tablet', product: 'Predmet', generic: 'Prednisolone Acetate', hsn: '3004', boxSize: '10x10', unit: 'Strips' },
  ]);

  const [showAdd, setShowAdd] = useState(false);
  const [newMed, setNewMed] = useState({ category: '', product: '', generic: '', hsn: '', boxSize: '', unit: '' });

  const handleAdd = () => {
    if(!newMed.product) return;
    setMedicines([newMed, ...medicines]);
    setShowAdd(false);
    setNewMed({ category: '', product: '', generic: '', hsn: '', boxSize: '', unit: '' });
    alert('Medicine added to Master list successfully.');
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="font-bold text-slate-800">Medicine Master List</h3>
          <p className="text-xs text-slate-500">Manage your product catalog and HSN codes</p>
        </div>
        <button 
          onClick={() => setShowAdd(true)}
          className="px-6 py-2.5 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all"
        >
          + Add New Product
        </button>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Product Details</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Generic (Salt)</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Box/Unit</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">HSN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {medicines.map((med, i) => (
              <tr key={i} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <p className="text-sm font-bold text-slate-700 group-hover:text-brand-primary transition-colors">{med.product}</p>
                </td>
                <td className="px-4 py-4">
                  <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold text-slate-500 uppercase">{med.category}</span>
                </td>
                <td className="px-4 py-4 text-xs text-slate-500 italic">{med.generic}</td>
                <td className="px-4 py-4">
                  <p className="text-xs font-bold text-slate-600">{med.boxSize}</p>
                  <p className="text-[10px] text-slate-400">{med.unit}</p>
                </td>
                <td className="px-4 py-4 text-right font-mono text-xs text-slate-400">{med.hsn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Medicine Modal */}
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
                <h3 className="font-bold text-slate-800">Add New Medicine to Master</h3>
                <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>
              <div className="p-8 grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Product Name</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary/10 border-none outline-none transition-all" 
                    placeholder="e.g. Moxikind-CV 625"
                    value={newMed.product}
                    onChange={e => setNewMed({...newMed, product: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Category</label>
                  <select 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none"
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
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none" 
                    placeholder="3004"
                    value={newMed.hsn}
                    onChange={e => setNewMed({...newMed, hsn: e.target.value})}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Generic / Salt Name</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none italic" 
                    placeholder="e.g. Amoxicillin + Clavulanic Acid"
                    value={newMed.generic}
                    onChange={e => setNewMed({...newMed, generic: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Box Size</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none" 
                    placeholder="e.g. 10x10"
                    value={newMed.boxSize}
                    onChange={e => setNewMed({...newMed, boxSize: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Unit</label>
                  <input 
                    className="w-full bg-slate-50 rounded-xl p-3 text-sm border-none outline-none" 
                    placeholder="e.g. Strips / Bottle / Ml"
                    value={newMed.unit}
                    onChange={e => setNewMed({...newMed, unit: e.target.value})}
                  />
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 transition-all font-display"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAdd}
                  className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 transition-all font-display"
                >
                  Save Product to Master
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pharmacy Printable Receipt Modal */}
      <AnimatePresence>
        {saleReceiptForPrint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 my-8 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-none"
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
                    PHARMACY CASH MEMO
                  </span>
                  <p className="text-xs font-mono text-slate-300 mt-1 print:text-black font-bold">#{saleReceiptForPrint.billNo}</p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{saleReceiptForPrint.patient}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Prescribing Doctor</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.doctor || 'Dr. Anita Mehta'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.date} {saleReceiptForPrint.time || ''}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Method</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{saleReceiptForPrint.payment || 'Cash'}</p>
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
                    {saleReceiptForPrint.cartItems ? (
                      saleReceiptForPrint.cartItems.map((item: any, idx: number) => (
                        <tr key={idx} className="py-2">
                          <td className="py-2 text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2 font-bold text-slate-800">{item.name}</td>
                          <td className="py-2 text-center font-mono">{item.qty}</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-900">
                            ₹{(saleReceiptForPrint.total / (saleReceiptForPrint.items || 1)).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2 text-slate-400 font-bold">1</td>
                        <td className="py-2 font-bold text-slate-800">Pharmacy Medicines Bulk Order</td>
                        <td className="py-2 text-center font-mono">{saleReceiptForPrint.items}</td>
                        <td className="py-2 text-right font-mono font-bold text-slate-900">₹{saleReceiptForPrint.total?.toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Total Summary */}
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-right">
                  {saleReceiptForPrint.discount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount Concession:</span>
                      <span className="font-mono font-bold">- ₹{saleReceiptForPrint.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-800 font-black text-sm pt-2 border-t border-slate-200">
                    <span>Total Net Paid:</span>
                    <span className="font-mono text-emerald-600 text-lg">₹{saleReceiptForPrint.total?.toLocaleString()}.00</span>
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

      {/* Pharmacy Printable Receipt Modal */}
      <AnimatePresence>
        {saleReceiptForPrint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 my-8 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-none"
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
                    PHARMACY CASH MEMO
                  </span>
                  <p className="text-xs font-mono text-slate-300 mt-1 print:text-black font-bold">#{saleReceiptForPrint.billNo}</p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{saleReceiptForPrint.patient}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Prescribing Doctor</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.doctor || 'Dr. Anita Mehta'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.date} {saleReceiptForPrint.time || ''}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Method</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{saleReceiptForPrint.payment || 'Cash'}</p>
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
                    {saleReceiptForPrint.cartItems ? (
                      saleReceiptForPrint.cartItems.map((item: any, idx: number) => (
                        <tr key={idx} className="py-2">
                          <td className="py-2 text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2 font-bold text-slate-800">{item.name}</td>
                          <td className="py-2 text-center font-mono">{item.qty}</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-900">
                            ₹{(saleReceiptForPrint.total / (saleReceiptForPrint.items || 1)).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2 text-slate-400 font-bold">1</td>
                        <td className="py-2 font-bold text-slate-800">Pharmacy Medicines Bulk Order</td>
                        <td className="py-2 text-center font-mono">{saleReceiptForPrint.items}</td>
                        <td className="py-2 text-right font-mono font-bold text-slate-900">₹{saleReceiptForPrint.total?.toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Total Summary */}
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-right">
                  {saleReceiptForPrint.discount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount Concession:</span>
                      <span className="font-mono font-bold">- ₹{saleReceiptForPrint.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-800 font-black text-sm pt-2 border-t border-slate-200">
                    <span>Total Net Paid:</span>
                    <span className="font-mono text-emerald-600 text-lg">₹{saleReceiptForPrint.total?.toLocaleString()}.00</span>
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

  useEffect(() => {
    const handleStorage = () => setInventory(getPharmacyInventory());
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
                        <div className="text-sm font-black text-slate-705">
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
                             ? 'bg-red-100 text-red-650' 
                             : item.stock < 50 
                               ? 'bg-amber-100 text-amber-700 animate-pulse' 
                               : 'bg-green-100 text-green-605'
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
                           <input 
                             type="text" 
                             className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary"
                             value={editSellingUnit}
                             onChange={(e) => setEditSellingUnit(e.target.value)}
                           />
                        </div>
                        <div>
                           <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Loose Unit</label>
                           <input 
                             type="text" 
                             className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none focus:border-brand-primary"
                             value={editLooseUnit}
                             onChange={(e) => setEditLooseUnit(e.target.value)}
                           />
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
  const [purchaseItems, setPurchaseItems] = useState([
    { id: '1', name: 'Refresh Tears Drops', hsn: '3004', batch: 'B-112', expiry: '2026-11', qty: 50, purRate: 140, total: 7000 },
  ]);
  const [showMasterList, setShowMasterList] = useState(false);

  const MASTER_MEDICINES = [
    { name: 'Moxikind-CV 625', power: '625mg', salt: 'Amoxicillin + Clavulanic Acid', hsn: '3004' },
    { name: 'Refresh Tears', power: '0.5%', salt: 'Carboxymethylcellulose', hsn: '3004' },
    { name: 'Predmet', power: '1%', salt: 'Prednisolone Acetate', hsn: '3004' },
    { name: 'Atropine Eye Ointment', power: '1%', salt: 'Atropine Sulfate', hsn: '3004' },
    { name: 'Ciplox D', power: '5ml', salt: 'Ciprofloxacin + Dexamethasone', hsn: '3004' },
    { name: 'Toba Eye Drops', power: '5ml', salt: 'Tobramycin', hsn: '3004' },
  ];

  const addItemToPurchase = (item: typeof MASTER_MEDICINES[0]) => {
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: item.name,
      hsn: item.hsn,
      batch: 'NEW-BATCH',
      expiry: '2026-01',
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
    if (purchaseItems.length === 0) {
      alert('No purchase items to save.');
      return;
    }
    addPharmacyStock(purchaseItems);
    alert('Purchase entry saved successfully and inventory stock updated.');
    setPurchaseItems([]);
  };

  return (
    <div className="grid grid-cols-12 min-h-[600px] relative">
       <div className="col-span-12 lg:col-span-9 p-8 border-r border-slate-100 overflow-y-auto">
          <div className="flex items-center justify-between mb-8">
             <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">New Purchase Entry (GRN)</h3>
             <div className="flex gap-4">
                <select className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-600">
                   <option>Select Vendor / Distributor</option>
                   <option>Universal Medico Labs</option>
                   <option>Global Eye Care Supplies</option>
                </select>
             </div>
          </div>

          <div className="grid grid-cols-3 gap-6 mb-8">
             <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Invoice No</label>
                <input className="w-full bg-slate-50 rounded-xl p-3 text-sm font-mono border border-transparent focus:border-brand-primary/20" placeholder="PUR-XXXXX" />
             </div>
             <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Invoice Date</label>
                <input type="date" className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-transparent focus:border-brand-primary/20" />
             </div>
             <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">GST Type</label>
                <select className="w-full bg-slate-50 rounded-xl p-3 text-sm border border-transparent focus:border-brand-primary/20">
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
                         <span className="text-[10px] text-slate-400 uppercase font-bold">{med.salt} • {med.power}</span>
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
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientSearchInput, setPatientSearchInput] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  // Billing Category Segment
  const [billingMode, setBillingMode] = useState<'retail' | 'hospital'>('retail');
  const [prescriptionID, setPrescriptionID] = useState('');
  const [prescribingDoctor, setPrescribingDoctor] = useState('Dr. Anita Mehta');

  useEffect(() => {
    if (selectedMedForQty) {
      setModalQtyMode(selectedMedForQty.packingRatio > 1 ? 'full' : 'loose');
      setModalChosenQty(1);
    }
  }, [selectedMedForQty]);

  useEffect(() => {
    const handleStorage = () => {
      setInventory(getPharmacyInventory());
      setPatientsList(getPatients());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const getPatientTypeBadge = (p: any) => {
    if (!p) return 'OPD';
    const treat = (p.treatment || '').toLowerCase();
    const stat = (p.status || '').toLowerCase();
    if (treat.includes('surgery') || treat.includes('ipd') || treat.includes('cataract') || stat.includes('admitted')) {
      return 'IPD';
    }
    return 'OPD';
  };

  const addToCart = (med: any, qty: number = 1, saleType: 'full' | 'loose' = 'full') => {
    const existing = cart.find(c => c.name.toLowerCase() === med.name.toLowerCase() && c.saleType === saleType);

    const ratio = med.packingRatio || 1;
    const neededBaseQty = saleType === 'full' ? (qty * ratio) : qty;

    if (neededBaseQty > med.stock) {
      alert(`Oops! Cannot add more. Only ${med.stock} loose units of "${med.name}" are in stock.`);
      return;
    }

    if (existing) {
      const nextQty = existing.qty + qty;
      updateCartQty(existing.id, nextQty, saleType);
    } else {
      const unitRate = saleType === 'full' ? med.price : (med.price / ratio);
      setCart([...cart, {
        id: Math.random().toString(36).substr(2, 9),
        name: med.name,
        type: med.type || med.category || 'Medicine',
        qty: qty,
        saleType: saleType, // 'full' or 'loose'
        packingRatio: ratio,
        sellingUnit: med.sellingUnit || 'Strip',
        looseUnit: med.looseUnit || 'Tablet',
        price: med.price || 120, // Full price
        total: qty * unitRate,
        batch: med.batch || 'B-902',
        maxStock: med.stock
      }]);
    }
    setSelectedMedForQty(null);
    setShowItemModal(false);
  };

  const updateCartQty = (id: string, qty: number, explicitSaleType?: 'full' | 'loose') => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const activeSaleType = explicitSaleType || item.saleType || 'full';
        const newQty = Math.max(0, qty);
        
        const ratio = item.packingRatio || 1;
        const totalBaseQty = activeSaleType === 'full' ? (newQty * ratio) : newQty;
        
        if (totalBaseQty > item.maxStock) {
          alert(`Insufficient Stock! Requested equivalent of ${totalBaseQty} loose units, but only ${item.maxStock} are available in live inventory.`);
          const maxAllowedQty = activeSaleType === 'full' ? Math.floor(item.maxStock / ratio) : item.maxStock;
          const unitRate = activeSaleType === 'full' ? item.price : (item.price / ratio);
          return {
            ...item,
            saleType: activeSaleType,
            qty: maxAllowedQty,
            total: maxAllowedQty * unitRate
          };
        }
        
        const unitRate = activeSaleType === 'full' ? item.price : (item.price / ratio);
        return {
          ...item,
          saleType: activeSaleType,
          qty: newQty,
          total: newQty * unitRate
        };
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const handleCompleteSale = () => {
    if (!selectedPatient) {
      alert('⚠️ Billing Restricted: Please search and select a registered OPD or IPD patient to proceed. Walk-in / unregistered billing is not permitted.');
      return;
    }

    if (cart.length === 0) {
      alert('Cart is empty. Please select medicines first.');
      return;
    }

    // Verify all items have adequate stock
    for (const item of cart) {
      const stockItem = inventory.find((inv: any) => inv.name.toLowerCase() === item.name.toLowerCase());
      const neededBaseQty = item.saleType === 'full' ? (item.qty * (item.packingRatio || 1)) : item.qty;
      if (!stockItem || neededBaseQty > stockItem.stock) {
        alert(`Stock mismatch! Available stock for "${item.name}" is ${stockItem ? stockItem.stock : 0} units, but your cart has requested equivalent of ${neededBaseQty}.`);
        return;
      }
    }

    const pType = getPatientTypeBadge(selectedPatient);
    const saleTag = billingMode === 'retail' ? 'Phutkar Retail Sale' : 'Hospital OPD/IPD Sale';
    const patientLabel = `${selectedPatient.name} (#PAT-00${selectedPatient.id}) [${pType} Patient - ${saleTag}]`;

    const newSale = {
      billNo: `PH-${Date.now().toString().slice(-6)}`,
      patient: patientLabel,
      phone: selectedPatient.mobile || 'N/A',
      doctor: prescribingDoctor || selectedPatient.doctor || 'Dr. Anita Mehta',
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      items: cart.length,
      total: finalTotal,
      discount: discount,
      payment: 'Cash',
      status: 'Completed',
      cartItems: cart.map(i => ({
        name: i.name,
        qty: i.saleType === 'full' ? (i.qty * (i.packingRatio || 1)) : i.qty
      }))
    };

    savePharmacySale(newSale);
    setCart([]);
    setDiscount(0);
    setSelectedPatient(null);
    setPatientSearchInput('');
    setSaleReceiptForPrint(newSale);
  };

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const finalTotal = Math.max(0, Math.round(subtotal - discount));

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
               <p className="text-[10px] text-brand-primary font-bold mt-1.5">OPD & IPD Restricted Patient Billing Engine</p>
            </div>
            <span className="px-3 py-1 bg-amber-50 text-amber-700 text-[10px] font-black rounded-lg border border-amber-200 uppercase tracking-wider flex items-center gap-1">
               🔒 OPD/IPD Patient Billing Only
            </span>
         </div>

         {/* Retail vs Hospital Segment Selection */}
         <div className="bg-slate-100 p-1 rounded-2xl flex gap-1 mb-6 max-w-md shadow-inner">
           <button 
             onClick={() => setBillingMode('retail')}
             className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
               billingMode === 'retail' 
                 ? 'bg-white text-slate-800 shadow-md scale-102' 
                 : 'text-slate-500 hover:text-slate-700'
             }`}
           >
             🛍️ Phutkar Retail Sale
           </button>
           <button 
             onClick={() => setBillingMode('hospital')}
             className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
               billingMode === 'hospital' 
                 ? 'bg-white text-slate-800 shadow-md scale-102' 
                 : 'text-slate-500 hover:text-slate-700'
             }`}
           >
             🏥 Hospital OPD / IPD
           </button>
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
                  onClick={() => { setSelectedPatient(null); setPatientSearchInput(''); }}
                  className="px-4 py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-xl text-xs font-bold transition-all shrink-0"
                >
                  Change Patient
                </button>
              </div>
            ) : (
              <div className="relative">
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
                                ID: #PAT-00{p.id} • Phone: {p.mobile || 'N/A'} • Doctor: {p.doctor || 'Dr. Anita Mehta'}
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
                  value={prescribingDoctor}
                  onChange={(e) => setPrescribingDoctor(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-700 outline-none"
                  placeholder="e.g. Dr. Anita Mehta"
                />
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
                              <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider mb-1">Billing Unit</p>
                              <div className="bg-slate-250/20 p-0.5 border border-slate-200/50 rounded-lg flex shadow-inner">
                                 <button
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
                           <input 
                             type="number" 
                             value={item.qty} 
                             onChange={(e) => updateCartQty(item.id, Number(e.target.value))}
                             className="w-14 bg-white border border-slate-200 rounded px-1.5 py-1 text-center text-xs font-bold font-mono" 
                           />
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
                    value={discount} 
                    onChange={(e) => setDiscount(Number(e.target.value))}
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
                  <select className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold text-slate-600 outline-none">
                     <option>Cash Collection</option>
                     <option>Bank / Online UPI</option>
                     <option>Card Payment</option>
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
                <button onClick={() => setShowItemModal(false)} className="text-slate-400 hover:text-slate-600">
                  <ICONS.Plus className="rotate-45" size={20} />
                </button>
              </div>

              {/* Quick Search */}
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <input 
                  autoFocus
                  className="w-full bg-white border border-slate-250 py-2.5 px-4 text-xs rounded-xl shadow-inner font-medium outline-none text-slate-700"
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
                         <p className="text-xs font-black text-slate-705 mt-1">Batch: {selectedMedForQty.batch}</p>
                         <p className="text-[9px] text-slate-500 font-bold mt-1">Expiry: {selectedMedForQty.expiry}</p>
                      </div>
                   </div>

                   {/* Radio / Mode Selector */}
                   {selectedMedForQty.packingRatio && selectedMedForQty.packingRatio > 1 ? (
                      <div className="space-y-2">
                         <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Select Billing Unit</label>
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
                                  setModalChosenQty(3); // Default to 3 loose tablets as in user's exact example!
                               }}
                               className={`flex flex-col p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden ${
                                  modalQtyMode === 'loose'
                                     ? 'border-amber-500 bg-amber-500/5 ring-2 ring-amber-500/10'
                                     : 'border-slate-100 hover:bg-slate-50/50'
                               }`}
                            >
                               <span className="text-xs font-bold text-slate-700">Loose {selectedMedForQty.looseUnit || 'Tablet'}</span>
                               <span className="text-[10px] text-slate-500 font-mono mt-1">₹{(selectedMedForQty.price / selectedMedForQty.packingRatio).toFixed(2)} per Unit</span>
                               <span className="text-[9px] text-amber-600 font-black mt-1.5 uppercase tracking-wider">Perfect for custom loose Qty!</span>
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
                            Enter Billing Qty ({modalQtyMode === 'full' ? selectedMedForQty.sellingUnit : selectedMedForQty.looseUnit}s)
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
                            Deducts {modalQtyMode === 'full' ? (modalChosenQty * (selectedMedForQty.packingRatio || 1)) : modalChosenQty} loose units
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
                         Add {modalChosenQty} {modalQtyMode === 'full' ? selectedMedForQty.sellingUnit : selectedMedForQty.looseUnit} to Bill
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
                               ? 'bg-slate-55 border-slate-200 opacity-60 cursor-not-allowed' 
                               : 'border-slate-100 hover:border-brand-primary hover:bg-brand-primary/5'
                           }`}
                         >
                           <div className="flex-1">
                             <div className="flex items-center gap-1.5 flex-wrap">
                               <span className="text-sm font-bold text-slate-705 group-hover:text-brand-primary transition-colors">{med.name}</span>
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
                             <span className="block text-sm font-black text-slate-808 font-mono">₹{med.price ?? 120}</span>
                             <span className={`inline-block py-0.5 px-2 rounded-lg text-[9px] font-black uppercase tracking-wider mt-1.5 ${
                               isOutOfStock 
                                 ? 'bg-red-100 text-red-650' 
                                 : isLowStock 
                                   ? 'bg-amber-100 text-amber-700 animate-pulse'
                                   : 'bg-green-100 text-green-708'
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
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 my-8 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-none"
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
                    PHARMACY CASH MEMO
                  </span>
                  <p className="text-xs font-mono text-slate-300 mt-1 print:text-black font-bold">#{saleReceiptForPrint.billNo}</p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{saleReceiptForPrint.patient}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Prescribing Doctor</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.doctor || 'Dr. Anita Mehta'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.date} {saleReceiptForPrint.time || ''}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Method</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{saleReceiptForPrint.payment || 'Cash'}</p>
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
                    {saleReceiptForPrint.cartItems ? (
                      saleReceiptForPrint.cartItems.map((item: any, idx: number) => (
                        <tr key={idx} className="py-2">
                          <td className="py-2 text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2 font-bold text-slate-800">{item.name}</td>
                          <td className="py-2 text-center font-mono">{item.qty}</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-900">
                            ₹{(saleReceiptForPrint.total / (saleReceiptForPrint.items || 1)).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2 text-slate-400 font-bold">1</td>
                        <td className="py-2 font-bold text-slate-800">Pharmacy Medicines Bulk Order</td>
                        <td className="py-2 text-center font-mono">{saleReceiptForPrint.items}</td>
                        <td className="py-2 text-right font-mono font-bold text-slate-900">₹{saleReceiptForPrint.total?.toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Total Summary */}
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-right">
                  {saleReceiptForPrint.discount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount Concession:</span>
                      <span className="font-mono font-bold">- ₹{saleReceiptForPrint.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-800 font-black text-sm pt-2 border-t border-slate-200">
                    <span>Total Net Paid:</span>
                    <span className="font-mono text-emerald-600 text-lg">₹{saleReceiptForPrint.total?.toLocaleString()}.00</span>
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

function SalesRegister() {
  const settings = getHospitalSettings();
  const [saleReceiptForPrint, setSaleReceiptForPrint] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [allSales, setAllSales] = useState(() => getPharmacySales());

  useEffect(() => {
    const handleStorage = () => setAllSales(getPharmacySales());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const filteredSales = allSales.filter((s: any) => 
    s.patient.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.billNo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h3 className="font-bold text-slate-800">Pharmacy Sales Register</h3>
          <p className="text-xs text-slate-500">Track daily billing and revenue performance</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
             <input type="date" className="p-2 text-xs bg-transparent outline-none border-r border-slate-200" />
             <input type="date" className="p-2 text-xs bg-transparent outline-none" />
          </div>
          <div className="relative">
             <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
             <input 
               className="bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs w-64 outline-none focus:border-brand-primary/20" 
               placeholder="Search by Bill No or Patient..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
             />
          </div>
          <button className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold shadow-lg shadow-slate-900/10 flex items-center gap-2">
            <ICONS.Reports size={14} />
            Export GST Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
         <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Today's Sales</p>
            <p className="text-2xl font-black text-slate-800">₹ 2,694.80</p>
         </div>
         <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Bills</p>
            <p className="text-2xl font-black text-slate-800">32</p>
         </div>
         <div className="p-6 bg-brand-primary/5 rounded-3xl border border-brand-primary/10">
            <p className="text-[10px] font-black text-brand-primary uppercase tracking-widest mb-1">Cash Collection</p>
            <p className="text-2xl font-black text-brand-primary">₹ 1,450.80</p>
         </div>
         <div className="p-6 bg-green-50 rounded-3xl border border-green-100">
            <p className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-1">Digital (UPI/Card)</p>
            <p className="text-2xl font-black text-green-600">₹ 1,244.00</p>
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
            {filteredSales.map((sale) => (
              <tr key={sale.billNo} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <p className="font-bold text-slate-700">{sale.billNo}</p>
                  <p className="text-slate-400 mt-0.5">{sale.date} • {sale.time}</p>
                </td>
                <td className="px-4 py-4">
                  <p className="font-bold text-slate-700">{sale.patient}</p>
                  <p className="text-slate-400 flex items-center gap-1 uppercase text-[9px] font-bold tracking-wider">
                     <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                     {sale.status}
                  </p>
                </td>
                <td className="px-4 py-4 text-center">
                   <span className="px-2 py-1 bg-slate-100 rounded-lg font-bold text-slate-500">{sale.items} Items</span>
                </td>
                <td className="px-4 py-4">
                   <span className={`px-2 py-1 rounded text-[9px] font-bold uppercase ${
                      sale.payment === 'Cash' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                   }`}>{sale.payment}</span>
                </td>
                <td className="px-4 py-4 text-right">
                  <p className="font-black text-slate-800">₹ {sale.total.toFixed(2)}</p>
                  <p className="text-[9px] text-slate-400 italic">Disc: ₹{sale.discount}</p>
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setSaleReceiptForPrint(sale)} className="p-2 text-slate-400 hover:text-brand-primary bg-white rounded-lg border border-slate-100 shadow-sm transition-all" title="View Detail">
                      <ICONS.Dashboard size={14} />
                    </button>
                    <button onClick={() => setSaleReceiptForPrint(sale)} className="p-2 text-slate-400 hover:text-brand-primary bg-white rounded-lg border border-slate-100 shadow-sm transition-all" title="Print Duplicate Bill">
                      <ICONS.Billing size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pharmacy Printable Receipt Modal */}
      <AnimatePresence>
        {saleReceiptForPrint && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 my-8 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-none"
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
                    PHARMACY CASH MEMO
                  </span>
                  <p className="text-xs font-mono text-slate-300 mt-1 print:text-black font-bold">#{saleReceiptForPrint.billNo}</p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{saleReceiptForPrint.patient}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Prescribing Doctor</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.doctor || 'Dr. Anita Mehta'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5">{saleReceiptForPrint.date} {saleReceiptForPrint.time || ''}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Method</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{saleReceiptForPrint.payment || 'Cash'}</p>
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
                    {saleReceiptForPrint.cartItems ? (
                      saleReceiptForPrint.cartItems.map((item: any, idx: number) => (
                        <tr key={idx} className="py-2">
                          <td className="py-2 text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2 font-bold text-slate-800">{item.name}</td>
                          <td className="py-2 text-center font-mono">{item.qty}</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-900">
                            ₹{(saleReceiptForPrint.total / (saleReceiptForPrint.items || 1)).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2 text-slate-400 font-bold">1</td>
                        <td className="py-2 font-bold text-slate-800">Pharmacy Medicines Bulk Order</td>
                        <td className="py-2 text-center font-mono">{saleReceiptForPrint.items}</td>
                        <td className="py-2 text-right font-mono font-bold text-slate-900">₹{saleReceiptForPrint.total?.toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Total Summary */}
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-right">
                  {saleReceiptForPrint.discount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount Concession:</span>
                      <span className="font-mono font-bold">- ₹{saleReceiptForPrint.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-800 font-black text-sm pt-2 border-t border-slate-200">
                    <span>Total Net Paid:</span>
                    <span className="font-mono text-emerald-600 text-lg">₹{saleReceiptForPrint.total?.toLocaleString()}.00</span>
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
