import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Activity,
  AlertCircle,
  Home,
  Compass,
  Bed,
  Users,
  Stethoscope,
  Truck,
  Shield,
  FileText,
  BarChart2,
  Settings,
  LogOut,
  Menu,
  X,
  PhoneCall,
  GitCompare,
  Bot,
  UserCheck,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Badge, SyntheticDataBadge } from '../common/Badge';
import { isDemoMode } from '../../services/authService';

export const DashboardLayout = ({ children, title, subtitle }) => {
  const { user, role, switchPersona, logout } = useAuth();
  const isDemo = isDemoMode();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Navigation Links organized by current role
  const getSidebarLinks = () => {
    switch (role) {
      case 'HOSPITAL_ADMIN':
        return [
          { label: 'Admin Command', path: '/hospital/dashboard', icon: Home },
          { label: 'Bed & ICU Inventory', path: '/hospital/beds', icon: Bed },
          { label: 'Doctor Roster', path: '/hospital/doctors', icon: Stethoscope },
          { label: 'Inbound Emergency Queue', path: '/hospital/inbound', icon: AlertCircle },
          { label: 'Hospital Intelligence & ML', path: '/hospital/analytics', icon: BarChart2 },
          { label: 'Departments & Facilities', path: '/hospital/facilities', icon: Settings },
        ];
      case 'DOCTOR':
        return [
          { label: 'Clinical Dashboard', path: '/doctor/dashboard', icon: Home },
          { label: 'Assigned Emergency Cases', path: '/doctor/patients', icon: AlertCircle },
          { label: 'My Clinical Profile', path: '/doctor/profile', icon: Stethoscope },
        ];
      case 'AMBULANCE_OPERATOR':
        return [
          { label: 'Fleet Console', path: '/ambulance/dashboard', icon: Home },
          { label: 'Active Mission Map', path: '/ambulance/active-mission', icon: Truck },
          { label: 'Vehicle Configuration', path: '/ambulance/vehicle', icon: Settings },
        ];
      case 'SUPER_ADMIN':
        return [
          { label: 'Global Overview', path: '/admin/dashboard', icon: Home },
          { label: 'Verification Queue', path: '/admin/verifications', icon: UserCheck },
          { label: 'User & Staff Directory', path: '/admin/users', icon: Users },
          { label: 'System Audit Logs', path: '/admin/audit-logs', icon: FileText },
          { label: 'Platform Telemetry', path: '/admin/system-health', icon: Activity },
          { label: 'Predictive Demand ML', path: '/analytics', icon: BarChart2 },
        ];
      case 'USER':
      default:
        return [
          { label: 'My Health Dashboard', path: '/user/dashboard', icon: Home },
          { label: 'Find Nearby Hospitals', path: '/hospitals', icon: Compass },
          { label: 'Compare Hospitals', path: '/compare', icon: GitCompare },
          { label: 'AI First-Aid Assistant', path: '/ai-assistant', icon: Bot },
          { label: 'Emergency Contacts & Profile', path: '/user/profile', icon: Users },
          { label: 'Past Emergency History', path: '/user/history', icon: Clock },
        ];
    }
  };

  const sidebarLinks = getSidebarLinks();

  const roleTitles = {
    USER: 'Citizen Emergency Portal',
    HOSPITAL_ADMIN: 'Hospital Operations Command',
    DOCTOR: 'Physician Clinical Portal',
    AMBULANCE_OPERATOR: 'Ambulance First Responder',
    SUPER_ADMIN: 'State Emergency Administration',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-100"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-bold text-slate-900 text-sm">{roleTitles[role] || 'Dashboard'}</span>
        </div>
        <Link
          to="/emergency"
          className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-extrabold text-xs animate-pulse"
        >
          SOS
        </Link>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white transform transition-transform duration-200 ease-in-out md:translate-x-0 md:static md:inset-auto flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Brand */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="text-lg font-black tracking-tight text-white">
              Life<span className="text-primary-400">Link</span>
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Active Persona Widget */}
        <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
          <div className="flex items-center gap-3">
            <img
              src={user?.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"}
              alt="Avatar"
              className="w-9 h-9 rounded-full object-cover ring-2 ring-primary-500"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user?.fullName || 'Active User'}</p>
              <span className="text-[10px] font-semibold text-primary-400 block truncate">
                {role.replace(/_/g, ' ')}
              </span>
            </div>
          </div>
          {isDemo && (
            <div className="mt-2.5 pt-2 border-t border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Demo Persona:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Live
                </span>
              </div>
              <select
                value={role}
                onChange={async (e) => {
                  const target = e.target.value;
                  await switchPersona(target);
                  const pathMap = {
                    HOSPITAL_ADMIN: '/hospital/dashboard',
                    DOCTOR: '/doctor/dashboard',
                    AMBULANCE_OPERATOR: '/ambulance/dashboard',
                    SUPER_ADMIN: '/admin/dashboard',
                    USER: '/user/dashboard',
                  };
                  navigate(pathMap[target] || '/user/dashboard');
                }}
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary-500 font-medium cursor-pointer"
              >
                <option value="USER">Citizen User (Rohan Verma)</option>
                <option value="HOSPITAL_ADMIN">Hospital Admin (Dr. Sunita Kapoor)</option>
                <option value="DOCTOR">Doctor (Dr. Vikram Sethi)</option>
                <option value="AMBULANCE_OPERATOR">Ambulance Crew (Suraj Kumar)</option>
                <option value="SUPER_ADMIN">Super Admin (Praveen Nambiar, IAS)</option>
              </select>
            </div>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {sidebarLinks.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary-600 text-white font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Emergency SOS Quick Shortcut in Sidebar */}
        <div className="p-4 border-t border-slate-800">
          <Link
            to="/emergency"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 to-emergency-600 hover:from-red-700 hover:to-emergency-700 text-white font-extrabold text-xs shadow-emergency transition-all"
          >
            <AlertCircle className="w-4 h-4 stroke-[2.5]" />
            <span>1-TAP EMERGENCY SOS</span>
          </Link>
        </div>

        {/* Footer info in sidebar */}
        <div className="p-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <Link to="/" className="hover:text-white transition-colors">Public Portal</Link>
          <button
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="flex items-center gap-1 text-slate-400 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top Desktop Bar */}
        <div className="hidden md:flex items-center justify-between px-8 py-4 bg-white border-b border-slate-200/80 sticky top-0 z-20">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-3">
            <SyntheticDataBadge />
            <Link
              to="/emergency"
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-emergency flex items-center gap-1.5 transition-all animate-pulse"
            >
              <AlertCircle className="w-4 h-4" />
              <span>SOS WIZARD</span>
            </Link>
          </div>
        </div>

        {/* Page Content Body */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
