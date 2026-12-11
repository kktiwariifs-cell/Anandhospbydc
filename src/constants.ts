import { 
  Users, 
  Bed, 
  Calendar, 
  DollarSign, 
  MessageSquare, 
  Search, 
  Bell, 
  Moon, 
  LayoutDashboard, 
  UserRound, 
  CalendarDays, 
  CreditCard, 
  BarChart3, 
  Settings, 
  LifeBuoy, 
  LogOut,
  MoreHorizontal,
  CheckCircle2,
  Clock,
  Plus,
  Hospital,
  User
} from 'lucide-react';

export const ICONS = {
  Users,
  Bed,
  Calendar,
  DollarSign,
  MessageSquare,
  Search,
  Bell,
  Moon,
  Hospital,
  User,
  Dashboard: LayoutDashboard,
  Patients: UserRound,
  Appointments: CalendarDays,
  Billing: CreditCard,
  Reports: BarChart3,
  Settings,
  Support: LifeBuoy,
  LogOut,
  More: MoreHorizontal,
  Check: CheckCircle2,
  Clock,
  Plus
};

export const NAVIGATION = [
  { 
    name: 'Dashboard', 
    icon: 'Dashboard', 
    path: '/',
    roles: ['Doctor', 'Pharmacist', 'Accountant', 'Admin', 'Receptionist']
  },
  { 
    name: 'Patient Management', 
    icon: 'Patients', 
    path: '/patients',
    roles: ['Doctor', 'Admin', 'Receptionist'],
    submenus: ['Register New Patient', 'Patient List', 'Patient History']
  },
  { 
    name: 'Appointments', 
    icon: 'Appointments', 
    path: '/appointments',
    roles: ['Doctor', 'Admin', 'Receptionist'],
    submenus: ['Book Appointment', 'Calendar', 'Doctor Schedule']
  },
  { 
    name: 'OPD', 
    icon: 'Clock', 
    path: '/opd',
    roles: ['Doctor', 'Admin', 'Receptionist'],
    submenus: ['Registration', 'Clinical Exam', 'Eye Tests', 'Diagnosis', 'Billing']
  },
  { 
    name: 'IPD', 
    icon: 'Bed', 
    path: '/ipd',
    roles: ['Doctor', 'Admin', 'Receptionist'],
    submenus: ['Registration', 'Bed Allotment', 'Surgery Details', 'Discharge']
  },
  { 
    name: 'Surgery / OT', 
    icon: 'Check', 
    path: '/surgery',
    roles: ['Doctor', 'Admin'],
    submenus: ['Schedule Surgery', 'OT Checklist', 'Surgical Record']
  },
  { 
    name: 'Pharmacy', 
    icon: 'More', 
    path: '/pharmacy',
    roles: ['Pharmacist', 'Admin', 'Receptionist'],
    submenus: ['Inventory', 'Sales Billing']
  },
  { 
    name: 'Optical Store', 
    icon: 'Search', 
    path: '/optical',
    roles: ['Pharmacist', 'Accountant', 'Admin', 'Receptionist'],
    submenus: ['Inventory', 'Billing']
  },
  { 
    name: 'Billing & Payments', 
    icon: 'Billing', 
    path: '/billing',
    roles: ['Accountant', 'Admin', 'Receptionist'],
    submenus: ['OPD Billing', 'IPD Billing', 'Pharmacy/Optical', 'Accounts', 'Payment History', 'Fee Receipt']
  },
  { 
    name: 'Reports', 
    icon: 'Reports', 
    path: '/reports',
    roles: ['Doctor', 'Pharmacist', 'Accountant', 'Admin', 'Receptionist']
  },
  { 
    name: 'Settings', 
    icon: 'Settings', 
    path: '/settings',
    roles: ['Admin']
  },
];

export const MOCK_USERS = [
  { id: '1', name: 'Dr. Anita Kumar', username: 'doctor', password: '123', role: 'Doctor', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Anita' },
  { id: '2', name: 'Pharmacist Rahul', username: 'pharmacist', password: '123', role: 'Pharmacist', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul' },
  { id: '3', name: 'Accountant Ajay', username: 'accountant', password: '123', role: 'Accountant', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ajay' },
  { id: '4', name: 'Super Admin', username: 'admin', password: '123', role: 'Admin', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin' },
  { id: '5', name: 'Receptionist Sneha', username: 'receptionist', password: '123', role: 'Receptionist', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sneha' },
];

export const MOCK_STATS = [
  { title: 'Total Staff', value: '5', icon: 'Users', color: 'bg-brand-secondary' },
  { title: 'IPD Patients', value: '0', icon: 'Bed', color: 'bg-[#F28C5E]' },
  { title: 'Appointments Today', value: '0', icon: 'Calendar', color: 'bg-brand-accent-blue' },
  { title: 'Revenue This Month', value: '₹0.00', icon: 'DollarSign', color: 'bg-brand-accent-green' },
  { title: 'Messages', value: '0', icon: 'MessageSquare', color: 'bg-white text-slate-900 border border-slate-200' },
];

export const MOCK_ADMISSIONS: any[] = [];

export const MOCK_TASKS: any[] = [];

export const MOCK_APPOINTMENTS: any[] = [];

export const CHART_DATA = [
  { name: 'Mon', value: 3.5 },
  { name: 'Tue', value: 4.8 },
  { name: 'Wed', value: 4.2 },
  { name: 'Thu', value: 5.6 },
  { name: 'Fri', value: 5.1 },
  { name: 'Sat', value: 4.9 },
  { name: 'Sun', value: 6.2 },
];

export const PIE_DATA = [
  { name: 'Occupied', value: 60, color: '#0E848F' },
  { name: 'Vacant', value: 25, color: '#3B82F6' },
  { name: 'Under Maintenance', value: 15, color: '#F59E0B' },
];
