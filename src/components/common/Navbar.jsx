import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import {
  Activity,
  AlertCircle,
  Menu,
  X,
  User,
  Shield,
  Stethoscope,
  Truck,
  Building2,
  ChevronDown,
  Bell,
  PhoneCall,
  Compass,
  GitCompare,
  Bot,
  LogOut,
  Settings,
  LayoutDashboard
} from 'lucide-react';
import { isDemoMode } from '../../services/authService';

export const Navbar = () => {
  const { user, role, switchPersona, logout } = useAuth();
  const isDemo = isDemoMode();
  const { notifications, clearNotifications } = useNotification();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const roleDropdownRef = useRef(null);
  const notifDropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target)) {
        setRoleDropdownOpen(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setNotifDropdownOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close dropdowns and mobile menu on route change
  useEffect(() => {
    setRoleDropdownOpen(false);
    setNotifDropdownOpen(false);
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const closeAllDropdowns = () => {
    setRoleDropdownOpen(false);
    setNotifDropdownOpen(false);
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const handleNavClick = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    closeAllDropdowns();
  };

  const getDashboardPath = (userRole) => {
    switch (userRole) {
      case 'HOSPITAL_ADMIN':
        return '/hospital/dashboard';
      case 'DOCTOR':
        return '/doctor/dashboard';
      case 'AMBULANCE_OPERATOR':
        return '/ambulance/dashboard';
      case 'SUPER_ADMIN':
        return '/admin/dashboard';
      case 'USER':
      default:
        return '/user/dashboard';
    }
  };

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Find Hospitals', path: '/hospitals', icon: Compass },
    { label: 'Compare', path: '/compare', icon: GitCompare },
    { label: 'AI Assistant', path: '/ai-assistant', icon: Bot },
    { label: 'Helplines', path: '/helplines', icon: PhoneCall },
  ];

  const roleConfigs = {
    USER: { label: 'Citizen User', icon: User, color: 'text-primary-600 bg-primary-50' },
    HOSPITAL_ADMIN: { label: 'Hospital Admin', icon: Building2, color: 'text-teal-600 bg-teal-50' },
    DOCTOR: { label: 'Doctor', icon: Stethoscope, color: 'text-purple-600 bg-purple-50' },
    AMBULANCE_OPERATOR: { label: 'Ambulance Crew', icon: Truck, color: 'text-amber-600 bg-amber-50' },
    SUPER_ADMIN: { label: 'Super Admin', icon: Shield, color: 'text-rose-600 bg-rose-50' },
  };

  const currentRoleConfig = roleConfigs[role] || roleConfigs.USER;

  const handleRoleSwitch = async (targetRole) => {
    closeAllDropdowns();
    await switchPersona(targetRole);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    navigate(getDashboardPath(targetRole));
  };

  const handleLogout = async () => {
    closeAllDropdowns();
    await logout();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Link
              to="/"
              onClick={handleNavClick}
              className="flex items-center gap-2 sm:gap-2.5 group"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-primary-600 to-teal-500 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform flex-shrink-0">
                <Activity className="w-4 h-4 sm:w-6 sm:h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 group-hover:text-primary-600 transition-colors">
                  Life<span className="text-primary-600">Link</span>
                </span>
                <span className="hidden sm:block text-[10px] font-medium text-slate-400 -mt-1 tracking-wider uppercase">
                  Emergency Intelligence
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={handleNavClick}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-primary-50 text-primary-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {link.icon && <link.icon className="w-4 h-4 opacity-75" />}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Controls: Emergency SOS + Notification + Role Switcher + Profile Menu */}
          <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
            
            {/* 1-Tap Emergency SOS High-Contrast Action Button */}
            <Link
              to="/emergency"
              state={{ reset: true }}
              onClick={handleNavClick}
              className="flex items-center gap-1 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-emergency-600 hover:from-red-700 hover:to-emergency-700 text-white font-black text-xs sm:text-sm shadow-emergency hover:shadow-red-500/50 hover:scale-[1.02] active:scale-95 transition-all animate-pulse-fast cursor-pointer whitespace-nowrap"
            >
              <AlertCircle className="w-3.5 h-3.5 sm:w-5 sm:h-5 stroke-[2.5] flex-shrink-0" />
              <span className="hidden sm:inline">SOS EMERGENCY</span>
              <span className="sm:hidden text-[11px] font-black">SOS</span>
            </Link>

            {/* Notification Bell */}
            <div className="relative" ref={notifDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifDropdownOpen(!notifDropdownOpen);
                  setRoleDropdownOpen(false);
                  setProfileDropdownOpen(false);
                }}
                className="p-1.5 sm:p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors relative"
                aria-label="Notifications"
                aria-expanded={notifDropdownOpen}
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-red-600 ring-2 ring-white"></span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200 py-3 z-50 animate-fadeIn">
                  <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Live Alerts</h4>
                    <span className="text-[10px] text-slate-400 font-medium">Real-time Feed</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-center text-slate-400">No active alerts at this moment.</p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <div key={n.id} className="p-3 hover:bg-slate-50 transition-colors text-left">
                          <p className="text-xs font-bold text-slate-800">{n.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block font-mono">{n.timestamp}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Demo Role Switcher Dropdown - strictly gated to development / demo mode */}
            {isDemo && (
              <div className="relative" ref={roleDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setRoleDropdownOpen(!roleDropdownOpen);
                    setNotifDropdownOpen(false);
                    setProfileDropdownOpen(false);
                  }}
                  className={`flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl border border-slate-200 text-xs font-bold shadow-sm hover:border-slate-300 transition-all ${currentRoleConfig.color}`}
                  aria-expanded={roleDropdownOpen}
                >
                  <currentRoleConfig.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span className="hidden lg:inline">{currentRoleConfig.label}</span>
                  <ChevronDown className={`w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-60 transition-transform ${roleDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {roleDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 animate-fadeIn">
                    <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1 flex items-center justify-between">
                      <span>Demo Role Switcher</span>
                      <span className="text-[10px] text-emerald-600 font-bold">1-Click</span>
                    </div>
                    {Object.entries(roleConfigs).map(([rKey, rCfg]) => {
                      const RoleIcon = rCfg.icon;
                      const isSelected = role === rKey;
                      return (
                        <button
                          type="button"
                          key={rKey}
                          onClick={() => handleRoleSwitch(rKey)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'bg-primary-50 text-primary-700 font-bold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <RoleIcon className="w-4 h-4" />
                          <span>{rCfg.label}</span>
                          {isSelected && <span className="ml-auto text-[10px] bg-primary-200 text-primary-800 px-1.5 py-0.5 rounded font-bold">Active</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* User Profile / Dashboard Menu Dropdown */}
            {user ? (
              <div className="relative" ref={profileDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(!profileDropdownOpen);
                    setRoleDropdownOpen(false);
                    setNotifDropdownOpen(false);
                  }}
                  className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-colors"
                  aria-expanded={profileDropdownOpen}
                >
                  <img src={user.avatar} alt={user.fullName} className="w-5 h-5 rounded-full object-cover ring-1 ring-white/30" />
                  <span className="max-w-[90px] truncate">{user.fullName}</span>
                  <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${profileDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 animate-fadeIn">
                    <div className="p-3 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900">{user.fullName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.email || user.phone}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-primary-50 text-primary-700 uppercase">
                        {role.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="py-1">
                      <Link
                        to={getDashboardPath(role)}
                        onClick={handleNavClick}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                      >
                        <LayoutDashboard className="w-4 h-4 text-primary-600" />
                        <span>Go to Role Dashboard</span>
                      </Link>

                      <Link
                        to="/user/dashboard"
                        onClick={handleNavClick}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                      >
                        <User className="w-4 h-4 text-teal-600" />
                        <span>My Medical Profile</span>
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  onClick={handleNavClick}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={handleNavClick}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-colors"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 sm:p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-3 animate-fadeIn">
          <div className="grid grid-cols-2 gap-2 pt-2">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={handleNavClick}
                className="px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                {link.icon && <link.icon className="w-4 h-4 text-primary-600" />}
                {link.label}
              </Link>
            ))}
          </div>

          {/* Quick Role Switcher in Mobile Drawer */}
          <div className="pt-2 border-t border-slate-100">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Active Demo Persona</span>
              <span className="text-[10px] text-emerald-600 font-bold">1-Click Switch</span>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {Object.entries(roleConfigs).map(([rKey, rCfg]) => {
                const RoleIcon = rCfg.icon;
                const isSelected = role === rKey;
                return (
                  <button
                    type="button"
                    key={rKey}
                    onClick={() => {
                      handleRoleSwitch(rKey);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-primary-50 text-primary-700 font-bold border border-primary-200'
                        : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <RoleIcon className="w-4 h-4" />
                    <span>{rCfg.label}</span>
                    {isSelected && (
                      <span className="ml-auto text-[10px] bg-primary-200 text-primary-800 px-1.5 py-0.5 rounded font-bold">
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <Link
              to="/emergency"
              state={{ reset: true }}
              onClick={handleNavClick}
              className="w-full text-center py-2.5 rounded-xl bg-red-600 text-white font-black text-sm shadow-emergency flex items-center justify-center gap-2"
            >
              <AlertCircle className="w-4 h-4" />
              <span>START EMERGENCY SOS</span>
            </Link>

            <Link
              to={getDashboardPath(role)}
              onClick={handleNavClick}
              className="w-full text-center py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm shadow-sm"
            >
              Open {currentRoleConfig.label} Dashboard
            </Link>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-center py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl"
              >
                Sign Out ({user.fullName})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={handleNavClick}
                  className="w-full text-center py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={handleNavClick}
                  className="w-full text-center py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
