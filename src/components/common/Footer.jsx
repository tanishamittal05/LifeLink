import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Phone, Shield, Heart, MapPin, ExternalLink } from 'lucide-react';
import { MOCK_HELPLINES } from '../../data/mockHelplines';

export const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Emergency Action Banner in Footer */}
        <div className="bg-gradient-to-r from-red-950 via-slate-900 to-red-950 rounded-2xl p-6 mb-12 border border-red-900/50 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center text-white flex-shrink-0 animate-pulse">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-white font-bold text-lg">In an Extreme Crisis? Call Direct Emergency Services</h4>
              <p className="text-slate-400 text-xs sm:text-sm">Instant telephonic dispatch is accessible round the clock without internet.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="tel:112"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm flex items-center gap-2 shadow-lg transition-colors"
            >
              <span>Dial 112 (National)</span>
            </a>
            <a
              href="tel:108"
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 flex items-center gap-2 transition-colors"
            >
              <span>Dial 108 (Ambulance)</span>
            </a>
            <Link
              to="/emergency"
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition-colors"
            >
              Start Web SOS
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800 text-sm">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center text-white shadow-md">
                <Activity className="w-5 h-5 stroke-[2.5]" />
              </div>
              <span className="text-xl font-black text-white tracking-tight">
                Life<span className="text-primary-500">Link</span>
              </span>
            </div>
            <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-sm">
              Smart Emergency Healthcare Assistance & Hospital Intelligence Platform. Evaluating verified hospitals by emergency department status, critical equipment, doctor availability, and real-time driving travel times.
            </p>
            <div className="flex items-center gap-2 text-xs text-primary-400 font-semibold">
              <Heart className="w-4 h-4 text-red-500 fill-red-500" />
              <span>When Every Second Matters.</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h5 className="text-white font-bold text-xs uppercase tracking-wider">Navigation</h5>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/" className="hover:text-white transition-colors">Home Landing</Link></li>
              <li><Link to="/emergency" className="text-red-400 hover:text-red-300 font-semibold transition-colors">1-Tap Emergency SOS</Link></li>
              <li><Link to="/hospitals" className="hover:text-white transition-colors">Smart Hospital Finder</Link></li>
              <li><Link to="/compare" className="hover:text-white transition-colors">Hospital Comparison</Link></li>
              <li><Link to="/ai-assistant" className="hover:text-white transition-colors">AI First-Aid Assistant</Link></li>
              <li><Link to="/helplines" className="hover:text-white transition-colors">Helpline Directory</Link></li>
            </ul>
          </div>

          {/* Role Dashboards */}
          <div className="space-y-3">
            <h5 className="text-white font-bold text-xs uppercase tracking-wider">Role Portals</h5>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/user/dashboard" className="hover:text-white transition-colors">Citizen User Dashboard</Link></li>
              <li><Link to="/hospital/dashboard" className="hover:text-white transition-colors">Hospital Admin Command</Link></li>
              <li><Link to="/doctor/dashboard" className="hover:text-white transition-colors">Doctor Clinical Portal</Link></li>
              <li><Link to="/ambulance/dashboard" className="hover:text-white transition-colors">Ambulance Fleet Console</Link></li>
              <li><Link to="/admin/dashboard" className="hover:text-white transition-colors">Super Admin Overview</Link></li>
              <li><Link to="/analytics" className="hover:text-white transition-colors">Predictive Analytics</Link></li>
            </ul>
          </div>

          {/* Academic & Compliance */}
          <div className="space-y-3">
            <h5 className="text-white font-bold text-xs uppercase tracking-wider">Governance</h5>
            <div className="text-xs text-slate-400 space-y-2">
              <p>B.Tech Major Capstone Final Year Project.</p>
              <p className="flex items-center gap-1.5 text-slate-300">
                <Shield className="w-3.5 h-3.5 text-teal-400" />
                <span>India DPDP Act 2023 Aligned</span>
              </p>
              <p className="text-[11px] text-slate-500 pt-1">
                OpenStreetMap & OSRM Cartography. Scikit-Learn Predictive Intelligence.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Disclaimers */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 LifeLink Platform. Academic Demonstration Prototype.</p>
          <p className="text-center sm:text-right text-[11px] max-w-lg">
            Disclaimer: All hospital resources, bed figures, and ambulance telemetry displayed during this demonstration phase are synthesized prototype records for research and evaluation.
          </p>
        </div>
      </div>
    </footer>
  );
};
