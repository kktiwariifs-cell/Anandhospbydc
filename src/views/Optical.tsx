import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ICONS } from '../constants';
import { getOpticalInventory, saveOpticalInventory, saveBill, getBills, getPatients, getHospitalSettings } from '../lib/store';
import { Trash2, Plus, Edit2, RotateCcw, Eye, FileText } from 'lucide-react';

export default function Optical() {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { name: 'Optical Billing', path: 'billing', icon: 'Billing' },
    { name: 'Glass Orders', path: 'glass-order', icon: 'Clock' },
    { name: 'Frames Inventory', path: 'inventory', icon: 'Dashboard' },
    { name: 'Sales Register', path: 'register', icon: 'Reports' },
  ];

  const currentTab = tabs.find(t => location.pathname.includes(t.path))?.path || 'billing';

  return (
    <div className="p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Optical Store</h1>
          <p className="text-sm text-slate-500">Manage eyewear sales, prescription glass orders and frame inventory</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-2xl border border-slate-200">
          {tabs.map((tab) => {
            const Icon = ICONS[tab.icon as keyof typeof ICONS] || ICONS.Dashboard;
            return (
              <button 
                key={tab.path}
                onClick={() => navigate(`/optical/${tab.path}`)}
                className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold transition-all ${currentTab === tab.path ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' : 'text-slate-500 hover:bg-slate-50'}`}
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
          <Route index element={<OpticalBilling />} />
          <Route path="billing" element={<OpticalBilling />} />
          <Route path="glass-order" element={<GlassOrders />} />
          <Route path="inventory" element={<OpticalInventory />} />
          <Route path="register" element={<SalesRegister />} />
        </Routes>
      </div>
    </div>
  );
}

function SalesRegister() {
  const settings = getHospitalSettings();
  const [selectedOpticalBillForPrint, setSelectedOpticalBillForPrint] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [allSales, setAllSales] = useState<any[]>([]);

  useEffect(() => {
    const loadSales = () => {
      const hospitalBills = getBills().filter((b: any) => b.type === 'Optical');
      const defaultOpt = [
        { id: 'OPT/2026/088', patient: 'Rahul Mehta', date: '02/05/2026', time: '11:20 AM', treatment: 'Spectacles', amount: 5600, status: 'Ready', payment: 'UPI', type: 'Optical' },
        { id: 'OPT/2026/089', patient: 'Sana Khan', date: '02/05/2026', time: '02:15 PM', treatment: 'Contact Lens', amount: 1200, status: 'Delivered', payment: 'Cash', type: 'Optical' },
        { id: 'OPT/2026/090', patient: 'Deepak V.', date: '02/05/2026', time: '04:40 PM', treatment: 'Frame Only', amount: 2800, status: 'In Progress', payment: 'Card', type: 'Optical' },
      ];
      // Make unique
      const merged = [...hospitalBills];
      defaultOpt.forEach(d => {
        if (!merged.some(m => m.id === d.id)) {
          merged.push(d);
        }
      });
      setAllSales(merged);
    };

    loadSales();
    window.addEventListener('storage', loadSales);
    return () => window.removeEventListener('storage', loadSales);
  }, []);

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,Bill No,Date,Patient,Eyewear Type,Amount,Payment,Status\n';
    allSales.forEach(s => {
      csvContent += `${s.id},${s.date},${s.patient},${s.treatment || 'Eyewear'},${s.amount},${s.payment},${s.status || 'Ready'}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'Optical_Sales_Register.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteBill = (id: string) => {
    if (confirm('Are you sure you want to delete/void this optical sales bill?')) {
      const currentBills = getBills().filter((b: any) => b.id !== id);
      localStorage.setItem('hospital_bills', JSON.stringify(currentBills));
      setAllSales(allSales.filter(s => s.id !== id));
      window.dispatchEvent(new Event('storage'));
    }
  };

  const filteredSales = allSales.filter(s => 
    s.patient.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h3 className="font-bold text-slate-800">Optical Sales Register</h3>
          <p className="text-xs text-slate-500">Daily eyewear sales and lab order revenue tracking</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
             <ICONS.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
             <input 
               className="bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs w-64 outline-none focus:border-brand-primary/20" 
               placeholder="Search Bill or Patient..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
             />
          </div>
          <button 
            onClick={handleExportCSV}
            className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="border border-slate-100 rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bill No</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date & Time</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Order Type</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Amount</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Payment</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Void</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-[11px]">
            {filteredSales.map((sale) => (
              <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-bold text-brand-primary">{sale.id}</td>
                <td className="px-4 py-4 text-slate-500">{sale.date} <span className="text-[10px] opacity-50 px-1">|</span> {sale.time || 'Today'}</td>
                <td className="px-4 py-4 font-bold text-slate-700">{sale.patient}</td>
                <td className="px-4 py-4">
                  <span className="px-2 py-1 bg-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase">{sale.treatment || 'Spectacles'}</span>
                </td>
                <td className="px-4 py-4 text-right font-black text-slate-800">₹ {(sale.amount || 0).toFixed(2)}</td>
                <td className="px-4 py-4">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    sale.payment === 'Cash' ? 'text-amber-600 bg-amber-50' : 'text-blue-600 bg-blue-50'
                  }`}>{sale.payment}</span>
                </td>
                <td className="px-4 py-4">
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                    sale.status === 'Delivered' ? 'bg-green-100 text-green-600' : 
                    sale.status === 'Ready' ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'
                  }`}>
                    {sale.status || 'Ready'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right flex items-center justify-end gap-1">
                  <button 
                    onClick={() => setSelectedOpticalBillForPrint(sale)}
                    className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-brand-primary rounded-lg transition-colors border border-slate-200"
                    title="Print Official Optical Invoice"
                  >
                    <FileText size={13} />
                  </button>
                  <button 
                    onClick={() => handleDeleteBill(sale.id)}
                    className="p-1.5 hover:bg-red-50 text-slate-300 hover:text-red-500 rounded-lg transition-colors"
                    title="Delete Bill"
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Optical Printable Receipt Modal */}
      <AnimatePresence>
        {selectedOpticalBillForPrint && (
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
                      OPT
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-lg tracking-tight font-display">{settings.hospitalName || 'ANAND HOSPITAL & EYE CARE CENTER'}</h3>
                    <p className="text-[10px] text-slate-300 print:text-slate-600">{settings.fullAddress || 'Near New Maruti showroom Bansi Road Bargadwa, Basti UP - 272002'}</p>
                    <p className="text-[10px] text-slate-300 print:text-slate-600">Reg No: {settings.registrationId || 'OPT-2024-889'} | Phone: {settings.phoneNumbers || '+91 7015022218'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 bg-brand-primary/20 text-brand-secondary border border-brand-primary/30 rounded-full text-[10px] font-bold uppercase tracking-wider print:border-slate-800 print:text-black">
                    OPTICAL CASH MEMO
                  </span>
                  <p className="text-xs font-mono text-slate-300 mt-1 print:text-black font-bold">#{selectedOpticalBillForPrint.id}</p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{selectedOpticalBillForPrint.patient}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Category / Type</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedOpticalBillForPrint.treatment || 'Spectacles & Frames'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date & Time</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedOpticalBillForPrint.date} {selectedOpticalBillForPrint.time || ''}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Mode</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{selectedOpticalBillForPrint.payment || 'Cash'}</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="p-6">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] text-left">
                      <th className="pb-2">#</th>
                      <th className="pb-2">Item Description</th>
                      <th className="pb-2 text-center">Qty</th>
                      <th className="pb-2 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {selectedOpticalBillForPrint.cartItems ? (
                      selectedOpticalBillForPrint.cartItems.map((item: any, idx: number) => (
                        <tr key={idx} className="py-2">
                          <td className="py-2 text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2 font-bold text-slate-800">{item.name} ({item.type})</td>
                          <td className="py-2 text-center font-mono">{item.qty}</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-900">₹{(item.total || item.price || 0).toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2 text-slate-400 font-bold">1</td>
                        <td className="py-2 font-bold text-slate-800">{selectedOpticalBillForPrint.treatment || 'Optical Eyewear Item'}</td>
                        <td className="py-2 text-center font-mono">{selectedOpticalBillForPrint.items || 1}</td>
                        <td className="py-2 text-right font-mono font-bold text-slate-900">₹{(selectedOpticalBillForPrint.amount || 0).toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Total Summary */}
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-right">
                  <div className="flex justify-between text-slate-800 font-black text-sm pt-2 border-t border-slate-200">
                    <span>Total Paid Amount:</span>
                    <span className="font-mono text-brand-primary text-lg">₹{(selectedOpticalBillForPrint.amount || 0).toLocaleString()}.00</span>
                  </div>
                </div>

                {/* Print Footer */}
                <div className="mt-8 pt-6 border-t border-dashed border-slate-200 flex items-end justify-between text-[11px] text-slate-400">
                  <div>
                    <p className="font-bold text-slate-600">Computer Generated Optical Receipt</p>
                    <p>Clear vision ahead! Thank you for choosing us.</p>
                  </div>
                  <div className="text-center border-t border-slate-300 pt-2 w-36">
                    <span className="font-bold text-slate-700 block">Optician Sign</span>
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
                  Print Optical Receipt
                </button>
                <button 
                  onClick={() => setSelectedOpticalBillForPrint(null)}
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

function OpticalBilling() {
  const settings = getHospitalSettings();
  const [selectedOpticalBillForPrint, setSelectedOpticalBillForPrint] = useState<any | null>(null);
  const [cart, setCart] = useState<{id: string, name: string, type: string, qty: number, price: number, total: number}[]>([]);
  const [discount, setDiscount] = useState(0);
  const [showProductSelector, setShowProductSelector] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientRef, setSelectedPatientRef] = useState<any>(null);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [prescriptionType, setPrescriptionType] = useState('No prescription linked');
  
  const [inventory, setInventory] = useState<any[]>(() => getOpticalInventory());
  const [patients, setPatients] = useState<any[]>(() => getPatients());

  useEffect(() => {
    const handleStorage = () => {
      setInventory(getOpticalInventory());
      setPatients(getPatients());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const finalTotal = Math.round(subtotal - discount);

  const handlePatientSelect = (p: any) => {
    setSelectedPatientRef(p);
    setPatientSearch(p.name);
    setPrescriptionType(`Linked Prescription Optom: ${p.vitals?.bp || 'DV: -2.00 DS'}`);
  };

  const handleCompleteSale = () => {
    if (!selectedPatientRef || !selectedPatientRef.id) {
      alert('⚠️ Billing Restricted: Please select a registered OPD or IPD patient from the list. Walk-in / unregistered billing is prohibited.');
      return;
    }

    if (cart.length === 0) {
      alert('Please add items to the cart');
      return;
    }
    
    const pType = (selectedPatientRef.treatment || '').toLowerCase().includes('surgery') || (selectedPatientRef.status || '').toLowerCase().includes('admitted') ? 'IPD' : 'OPD';
    const patientName = `${selectedPatientRef.name} (#PAT-00${selectedPatientRef.id}) [${pType} Patient]`;
    const billId = `OPT-${Date.now().toString().slice(-6)}`;
    
    // Save bill
    const billObj = {
      id: billId,
      patient: patientName,
      type: 'Optical',
      date: new Date().toLocaleDateString('en-IN'),
      time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
      items: cart.length,
      amount: finalTotal,
      status: 'Ready',
      payment: paymentMode,
      treatment: cart.map(c => c.type).join(', '),
      cartItems: cart.map(c => ({ name: c.name, type: c.type, qty: c.qty, price: c.price, total: c.total }))
    };
    saveBill(billObj);

    // Deduct stock
    const currentInventory = [...inventory];
    cart.forEach(cartItem => {
      const idx = currentInventory.findIndex(i => i.name === cartItem.name);
      if (idx >= 0) {
        currentInventory[idx].qty = Math.max(0, currentInventory[idx].qty - cartItem.qty);
      }
    });

    saveOpticalInventory(currentInventory);
    setInventory(currentInventory);

    setSelectedOpticalBillForPrint(billObj);
    setCart([]);
    setDiscount(0);
    setSelectedPatientRef(null);
    setPatientSearch('');
    setPrescriptionType('No prescription linked');
  };

  const handleAddPreset = (product: any) => {
    const existing = cart.find(c => c.name === product.name);
    if (existing) {
      setCart(cart.map(c => c.name === product.name ? { ...c, qty: c.qty + 1, total: (c.qty + 1) * c.price } : c));
    } else {
      setCart([...cart, {
        id: Math.random().toString(),
        name: product.name,
        type: product.category,
        qty: 1,
        price: product.price,
        total: product.price
      }]);
    }
    setShowProductSelector(false);
  };

  return (
    <div className="grid grid-cols-12 min-h-[600px] relative">
      <div className="col-span-12 lg:col-span-8 p-8 border-r border-slate-100">
        <div className="flex items-center justify-between mb-8">
           <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Optical Sales Terminal</h3>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
           <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 relative">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Registered OPD / IPD Patient *</label>
                <span className="text-[9px] font-bold text-rose-500">Walk-in Restricted</span>
              </div>
              <div className="flex gap-2">
                 <input 
                   className="flex-1 bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold outline-none focus:border-brand-primary" 
                   placeholder="Search Patient ID or Name..." 
                   value={patientSearch}
                   onChange={(e) => {
                     setPatientSearch(e.target.value);
                     if (selectedPatientRef) setSelectedPatientRef(null);
                   }}
                 />
              </div>
              {patientSearch && !selectedPatientRef && (
                <div className="absolute top-full left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">Matching Hospital Patients</p>
                  {patients.filter(p => p.name.toLowerCase().includes(patientSearch.toLowerCase()) || `pat-00${p.id}`.toLowerCase().includes(patientSearch.toLowerCase())).map(p => {
                    const isIPD = (p.treatment || '').toLowerCase().includes('surgery') || (p.status || '').toLowerCase().includes('admitted');
                    return (
                      <button 
                        key={p.id}
                        onClick={() => handlePatientSelect(p)}
                        className="w-full text-left p-2 rounded-lg text-xs hover:bg-brand-primary/10 hover:text-brand-primary flex items-center justify-between group"
                      >
                        <span className="font-bold text-slate-700 group-hover:text-brand-primary">{p.name} (#PAT-00{p.id})</span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${isIPD ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'}`}>
                          {isIPD ? 'IPD' : 'OPD'}
                        </span>
                      </button>
                    );
                  })}
                  {patients.filter(p => p.name.toLowerCase().includes(patientSearch.toLowerCase()) || `pat-00${p.id}`.toLowerCase().includes(patientSearch.toLowerCase())).length === 0 && (
                    <div className="p-3 text-center text-xs text-rose-500 font-bold italic">
                      No matching registered patient. Walk-in billing is disabled. Please register the patient first.
                    </div>
                  )}
                </div>
              )}
           </div>
           <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Prescription (Optional)</label>
              <select 
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm outline-none"
                value={prescriptionType}
                onChange={e => setPrescriptionType(e.target.value)}
              >
                 <option>No prescription linked</option>
                 <option>Linked Prescription Optom: DV: -2.00 DS</option>
                 <option>Dr. Alok Sharma (Today)</option>
              </select>
           </div>
        </div>

        <div className="space-y-4">
           {/* Add Item Trigger */}
           <button 
             onClick={() => setShowProductSelector(true)}
             className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-xs font-bold text-slate-400 hover:border-brand-primary hover:text-brand-primary transition-all flex items-center justify-center gap-2"
           >
              <Plus size={16} />
              + Add Frame / Lens / Accessory
           </button>

           {cart.map(item => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                 <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-100">
                       <ICONS.Check size={18} className="text-emerald-500" />
                    </div>
                    <div>
                       <p className="text-sm font-bold text-slate-700">{item.name}</p>
                       <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">{item.type} • Qty: {item.qty}</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-8">
                    <div className="flex items-center gap-2">
                       <button 
                         onClick={() => {
                           const nq = Math.max(1, item.qty - 1);
                           setCart(cart.map(c => c.id === item.id ? { ...c, qty: nq, total: nq * c.price } : c));
                         }} 
                         className="w-6 h-6 rounded-md bg-white border flex items-center justify-center text-xs text-slate-600 hover:bg-slate-50"
                       >-</button>
                       <span className="text-xs font-mono font-bold w-6 text-center">{item.qty}</span>
                       <button 
                         onClick={() => {
                           const nq = item.qty + 1;
                           setCart(cart.map(c => c.id === item.id ? { ...c, qty: nq, total: nq * c.price } : c));
                         }} 
                         className="w-6 h-6 rounded-md bg-white border flex items-center justify-center text-xs text-slate-600 hover:bg-slate-50"
                       >+</button>
                    </div>
                    <div className="text-right">
                       <p className="text-sm font-black text-slate-800">₹{item.total}</p>
                    </div>
                    <button onClick={() => setCart(cart.filter(c => c.id !== item.id))} className="text-slate-350 hover:text-red-500">
                       <ICONS.Plus size={16} className="rotate-45" />
                    </button>
                 </div>
              </div>
           ))}
        </div>
      </div>

      <div className="col-span-12 lg:col-span-4 bg-slate-50/30 p-8 flex flex-col justify-between">
         <div>
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Payment and Checkout</h3>
            <div className="space-y-4 mb-6">
               <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex justify-between text-sm mb-3 text-slate-600">
                     <span>Subtotal</span>
                     <span className="font-bold">₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-3">
                     <span className="text-slate-600">Discount (₹)</span>
                     <input 
                       type="number" 
                       value={discount || ''} 
                       onChange={(e) => setDiscount(Number(e.target.value))}
                       className="w-20 text-right bg-slate-50 border-none rounded p-1 text-xs font-bold text-brand-primary" 
                     />
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                     <span className="font-bold text-slate-800">Order Total</span>
                     <span className="text-xl font-black text-brand-primary">₹{finalTotal}</span>
                  </div>
               </div>
            </div>

            <div className="space-y-2 mb-6">
               <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Payment Mode</label>
               <div className="grid grid-cols-2 gap-2">
                  {['Cash', 'UPI/Card'].map((mod) => (
                    <button
                      key={mod}
                      onClick={() => setPaymentMode(mod)}
                      className={`text-xs py-2.5 rounded-xl border font-bold transition-all ${paymentMode === mod ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-200'}`}
                    >
                      {mod}
                    </button>
                  ))}
               </div>
            </div>
         </div>

         <button 
           onClick={handleCompleteSale}
           className="w-full py-4 bg-slate-800 text-white rounded-2xl font-bold shadow-xl hover:scale-[1.02] transition-all flex items-center justify-center gap-2 mt-8"
         >
            <ICONS.Billing size={18} />
            Place Order & Bill
         </button>
      </div>

      {/* Select Products Alert Modal */}
      <AnimatePresence>
        {showProductSelector && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-800 text-sm">Select Product from Optical Inventory</h3>
                <button onClick={() => setShowProductSelector(false)} className="p-1 text-slate-400 hover:bg-slate-50 rounded-full">
                  <ICONS.Plus className="rotate-45" size={18} />
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto p-1">
                {inventory.map(item => (
                  <button
                    key={item.code}
                    onClick={() => handleAddPreset(item)}
                    className="w-full p-4 border rounded-2xl text-left hover:border-brand-primary hover:bg-brand-primary/5 transition-all flex justify-between items-center"
                  >
                    <div>
                      <p className="font-bold text-xs text-slate-800">{item.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">CODE: {item.code} • Stock: {item.qty} pcs</p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-xs text-brand-primary">₹ {item.price}</p>
                      <span className="text-[9px] bg-slate-150 px-2 py-0.5 rounded text-slate-500 font-bold uppercase">{item.category}</span>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GlassOrders() {
  const [orders, setOrders] = useState<any[]>([
    { id: 'ORD-101', patient: 'Rajesh Kumar', prescription: 'DV: -2.50 Cyl: -0.75', status: 'In Production', date: 'Oct 12' },
    { id: 'ORD-102', patient: 'Anita Sharma', prescription: 'Progressive Lens', status: 'Ready', date: 'Oct 11' },
    { id: 'ORD-103', patient: 'Vihaan Singh', prescription: 'Anti-Glare coating', status: 'Pending Lab', date: 'Oct 12' },
  ]);

  const [showNewOrder, setShowNewOrder] = useState(false);
  const [newOrder, setNewOrder] = useState({ patient: '', prescription: '', status: 'Pending Lab' });

  const handleCreateOrder = () => {
    if (!newOrder.patient) {
      alert('Patient name is required');
      return;
    }
    const o = {
      id: `ORD-${Math.floor(Math.random() * 900) + 100}`,
      patient: newOrder.patient,
      prescription: newOrder.prescription || 'Standard Vision Correction',
      status: newOrder.status,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    };
    setOrders([o, ...orders]);
    setShowNewOrder(false);
    setNewOrder({ patient: '', prescription: '', status: 'Pending Lab' });
  };

  const handleUpdateStatus = (id: string, current: string) => {
    const nextStatus = current === 'Pending Lab' ? 'In Production' : current === 'In Production' ? 'Ready' : 'Pending Lab';
    setOrders(orders.map(o => o.id === id ? { ...o, status: nextStatus } : o));
  };

  const handleDeleteOrder = (id: string) => {
    if (confirm('Void this Lab Glass Order?')) {
      setOrders(orders.filter(o => o.id !== id));
    }
  };

  return (
    <div className="p-8">
       <div className="flex items-center justify-between mb-8">
          <h3 className="font-bold text-slate-800">Spectacle & Glass Orders</h3>
          <button 
            onClick={() => setShowNewOrder(true)}
            className="px-4 py-2 bg-brand-primary/10 text-brand-primary rounded-xl text-xs font-bold hover:bg-brand-primary/20 transition-all flex items-center gap-1"
          >
            <Plus size={14} /> New Lab Order
          </button>
       </div>

       <div className="space-y-3">
          {orders.map(o => (
             <div key={o.id} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl hover:border-brand-primary transition-all group">
                <div className="flex items-center gap-6">
                   <div className="text-center w-16">
                      <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">{o.date}</p>
                      <p className="text-xs font-black text-slate-800">{o.id}</p>
                   </div>
                   <div className="h-10 w-[1px] bg-slate-100"></div>
                   <div>
                      <p className="text-sm font-bold text-slate-800">{o.patient}</p>
                      <p className="text-xs text-slate-500 italic mt-0.5">{o.prescription}</p>
                   </div>
                </div>
                <div className="flex items-center gap-4">
                   <button 
                     onClick={() => handleUpdateStatus(o.id, o.status)}
                     className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all hover:opacity-80 active:scale-95 ${
                        o.status === 'Ready' ? 'bg-green-100 text-green-600' : 
                        o.status === 'In Production' ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'
                     }`}
                     title="Click to cycle status"
                   >
                      {o.status}
                   </button>
                   <button 
                     onClick={() => handleDeleteOrder(o.id)}
                     className="text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-2"
                   >
                      <Trash2 size={14} />
                   </button>
                </div>
             </div>
          ))}
       </div>

       <AnimatePresence>
         {showNewOrder && (
           <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
             <motion.div 
               initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
               className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl"
             >
               <h3 className="font-bold text-slate-800 text-sm mb-4">Create New Lab Glass Order</h3>
               <div className="space-y-4">
                 <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Patient Name</label>
                   <input 
                     value={newOrder.patient} 
                     onChange={e => setNewOrder({ ...newOrder, patient: e.target.value })}
                     className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary"
                     placeholder="e.g. Ramesh Singh"
                   />
                 </div>
                 <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Prescription Note</label>
                   <input 
                     value={newOrder.prescription} 
                     onChange={e => setNewOrder({ ...newOrder, prescription: e.target.value })}
                     className="w-full bg-slate-50 rounded-xl p-3 text-sm outline-none border focus:border-brand-primary"
                     placeholder="e.g. DV: -1.75 DS, Cyl: -0.50 Axis: 90"
                   />
                 </div>
               </div>
               <div className="flex gap-3 mt-6">
                 <button onClick={() => setShowNewOrder(false)} className="flex-1 py-2.5 bg-slate-50 hover:bg-slate-100 font-bold text-xs rounded-xl">Cancel</button>
                 <button onClick={handleCreateOrder} className="flex-1 py-2.5 bg-brand-primary text-white font-bold text-xs rounded-xl shadow-lg">Submit Order</button>
               </div>
             </motion.div>
           </div>
         )}
       </AnimatePresence>
    </div>
  );
}

function OpticalInventory() {
  const [stock, setStock] = useState<any[]>(() => getOpticalInventory());
  const [showAddModal, setShowAddModal] = useState<any>(null); // 'Frames' or 'Lenses'
  const [newProduct, setNewProduct] = useState({ name: '', code: '', qty: 10, price: 1500 });

  const categories = ['Frames', 'Lenses'];

  const handleAddProduct = () => {
    if (!newProduct.name || !newProduct.code) {
      alert('Product Name and Code are required');
      return;
    }
    const preset = {
      category: showAddModal,
      name: newProduct.name,
      code: newProduct.code,
      qty: Number(newProduct.qty) || 0,
      price: Number(newProduct.price) || 0
    };

    const updated = [...stock, preset];
    saveOpticalInventory(updated);
    setStock(updated);
    setShowAddModal(null);
    setNewProduct({ name: '', code: '', qty: 10, price: 1500 });
  };

  const handleAdjustQty = (code: string, delta: number) => {
    const updated = stock.map(item => {
      if (item.code === code) {
        return { ...item, qty: Math.max(0, item.qty + delta) };
      }
      return item;
    });
    saveOpticalInventory(updated);
    setStock(updated);
  };

  const handleDeleteItem = (code: string) => {
    if (confirm('Are you sure you want to remove this item from the catalog?')) {
      const updated = stock.filter(item => item.code !== code);
      saveOpticalInventory(updated);
      setStock(updated);
    }
  };

  return (
    <div className="p-8 space-y-10">
       {categories.map(cat => {
         const items = stock.filter(s => s.category === cat);
         return (
          <div key={cat}>
             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">{cat} Inventory</h4>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map(item => (
                   <div key={item.code} className="p-5 bg-slate-50 rounded-3xl border border-slate-100 group hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all cursor-pointer relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteItem(item.code);
                        }}
                        className="absolute top-4 right-4 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-150 transition-all z-20"
                      >
                        <Trash2 size={12} />
                      </button>

                      <div className="flex justify-between items-start mb-4">
                         <div>
                            <p className="text-sm font-bold text-slate-700">{item.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">CODE: {item.code}</p>
                         </div>
                         <div className="text-right">
                            <p className="text-lg font-black text-brand-primary">₹ {item.price}</p>
                         </div>
                      </div>
                      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                         <span className="text-xs text-slate-500 font-medium">In Stock</span>
                         <div className="flex items-center gap-2">
                           <button onClick={() => handleAdjustQty(item.code, -1)} className="w-5 h-5 bg-white border border-slate-200 hover:bg-slate-100 text-xs text-slate-500 rounded flex items-center justify-center font-bold">-</button>
                           <span className="text-sm font-black text-slate-800">{item.qty} pcs</span>
                           <button onClick={() => handleAdjustQty(item.code, 1)} className="w-5 h-5 bg-white border border-slate-200 hover:bg-slate-100 text-xs text-slate-500 rounded flex items-center justify-center font-bold">+</button>
                         </div>
                      </div>
                   </div>
                ))}
                <button 
                  onClick={() => setShowAddModal(cat)}
                  className="border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center gap-2 p-5 text-slate-400 hover:text-brand-primary hover:border-brand-primary transition-all min-h-[148px]"
                >
                   <Plus size={24} />
                   <span className="text-[10px] font-bold uppercase">Add {cat} Item</span>
                </button>
             </div>
          </div>
         );
       })}

       <AnimatePresence>
         {showAddModal && (
           <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
             <motion.div 
               initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
               className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl border"
             >
               <h3 className="font-bold text-slate-800 text-sm mb-4">Add product to {showAddModal} List</h3>
               <div className="space-y-4">
                 <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Product Name</label>
                   <input 
                     value={newProduct.name} 
                     onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                     className="w-full bg-slate-50 rounded-xl p-3 text-sm border focus:border-brand-primary outline-none"
                     placeholder="e.g. Aviator Sunglass Blue"
                   />
                 </div>
                 <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Unique Code</label>
                   <input 
                     value={newProduct.code} 
                     onChange={e => setNewProduct({ ...newProduct, code: e.target.value })}
                     className="w-full bg-slate-50 rounded-xl p-3 text-sm border focus:border-brand-primary outline-none"
                     placeholder="e.g. RB-OPT-902"
                   />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                   <div>
                     <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Quantity</label>
                     <input 
                       type="number"
                       value={newProduct.qty} 
                       onChange={e => setNewProduct({ ...newProduct, qty: Number(e.target.value) })}
                       className="w-full bg-slate-50 rounded-xl p-3 text-sm border focus:border-brand-primary outline-none"
                     />
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Price (₹)</label>
                     <input 
                       type="number"
                       value={newProduct.price} 
                       onChange={e => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                       className="w-full bg-slate-50 rounded-xl p-3 text-sm border focus:border-brand-primary outline-none"
                     />
                   </div>
                 </div>
               </div>
               <div className="flex gap-3 mt-6">
                 <button onClick={() => setShowAddModal(null)} className="flex-1 py-2.5 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 font-bold text-xs">Cancel</button>
                 <button onClick={handleAddProduct} className="flex-1 py-2.5 bg-brand-primary text-white rounded-xl font-bold text-xs shadow-lg shadow-brand-primary/20">Add Item</button>
               </div>
             </motion.div>
           </div>
         )}
       </AnimatePresence>
    </div>
  );
}

