import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Clock,
  Compass,
  Shield,
  Heart,
  PhoneCall,
  Truck,
  Building2,
  Stethoscope,
  ChevronRight,
  CheckCircle2,
  Bot,
  BarChart2,
  MapPin,
  ArrowRight,
  HelpCircle,
  ChevronDown
} from 'lucide-react';
import { MOCK_HELPLINES, MOCK_FAQS } from '../../data/mockHelplines';
import { EMERGENCY_CATEGORIES } from '../../data/mockEmergencies';
import { MOCK_ANALYTICS_DATA } from '../../data/mockAnalytics';
import { SyntheticDataBadge } from '../../components/common/Badge';

export const LandingPage = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      
      {/* -------------------------------------------------------- */}
      {/* HERO SECTION                                             */}
      {/* -------------------------------------------------------- */}
      <section className="relative overflow-hidden w-full max-w-full isolate bg-gradient-to-b from-slate-900 via-slate-900 to-primary-950 text-white pt-12 pb-24 md:pt-20 md:pb-32">
        {/* Subtle decorative background circles */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] sm:w-[1000px] max-w-[100vw] h-[500px] bg-primary-600/15 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute -top-24 right-0 w-[280px] sm:w-[400px] max-w-[100vw] h-[400px] bg-red-600/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            
            {/* Tagline Badge */}
            <div className="inline-flex max-w-full items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/80 text-xs font-bold text-teal-400 mb-6 shadow-sm backdrop-blur text-center">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse flex-shrink-0"></span>
              <span className="truncate sm:whitespace-normal">When Every Second Matters • The Golden Hour Platform</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none text-white">
              Smart Emergency Healthcare <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-primary-400 via-teal-300 to-primary-200 bg-clip-text text-transparent">
                Assistance & Hospital Intelligence
              </span>
            </h1>

            {/* Sub-headline */}
            <p className="mt-6 text-sm sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Don’t gamble with generic maps that send you to clinics without ICU beds or on-duty doctors. LifeLink matches your exact medical emergency to suitable hospitals with equipped departments and travel-time routing.
            </p>

            {/* Critical Call to Action Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/emergency"
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-red-600 via-red-600 to-emergency-600 hover:from-red-700 hover:to-emergency-700 text-white font-black text-base shadow-emergency hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2.5 animate-pulse-fast"
              >
                <AlertCircle className="w-6 h-6 stroke-[2.5]" />
                <span>START EMERGENCY SOS</span>
              </Link>

              <Link
                to="/hospitals"
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-800 hover:bg-slate-700/80 text-white font-bold text-base border border-slate-700/80 shadow-soft hover:border-slate-600 transition-all flex items-center justify-center gap-2"
              >
                <Compass className="w-5 h-5 text-primary-400" />
                <span>Explore Nearby Hospitals</span>
              </Link>
            </div>

            {/* Zero Registration Reassurance */}
            <p className="mt-4 text-xs text-slate-400 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Zero mandatory registration required for immediate emergency assistance.</span>
            </p>
          </div>

          {/* Quick Emergency Category Launcher Cards */}
          <div className="mt-16 pt-10 border-t border-slate-800/80">
            <h3 className="text-center text-xs font-bold uppercase tracking-wider text-slate-400 mb-6">
              Instant Triage by Emergency Category
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {EMERGENCY_CATEGORIES.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/emergency?category=${cat.id}`}
                  className="p-3.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-primary-500/50 transition-all text-center group flex flex-col items-center justify-center"
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-700/60 group-hover:bg-primary-600 flex items-center justify-center text-white transition-colors mb-2">
                    <Activity className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-200 group-hover:text-white line-clamp-1">
                    {cat.shortName}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">Quick SOS &rarr;</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- */}
      {/* THE "GOLDEN HOUR" PROBLEM STATEMENT                       */}
      {/* -------------------------------------------------------- */}
      <section className="py-16 md:py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold border border-red-200 mb-4">
                <Clock className="w-3.5 h-3.5" />
                <span>The Golden Hour Problem</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                Traditional Maps Only Show Distance. <br />
                <span className="text-primary-600">LifeLink Verifies Readiness.</span>
              </h2>
              <p className="mt-4 text-slate-600 text-sm sm:text-base leading-relaxed">
                In acute medical emergencies like heart attacks, strokes, or trauma, arriving at a hospital with an overcrowded ER, no ICU beds, or no on-duty cardiologist forces inter-hospital transfers that exhaust the critical 60-minute window.
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-red-50/60 border border-red-100">
                  <div className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5">✕</div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Standard Maps Bottleneck</h4>
                    <p className="text-xs text-slate-600 mt-0.5">Directs patients to the nearest dispensary with no ICU, Cath Lab, or ventilator.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                  <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5">✓</div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">LifeLink Two-Stage Smart Ranking</h4>
                    <p className="text-xs text-slate-600 mt-0.5">First filters hospitals for open emergency status, then ranks by specialized capability, doctor roster, and real-time driving time.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Comparison Visual Diagram Card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-700 relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-700">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Suitability Formula (100% Weight)</span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">MCDA Algorithm</span>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <span className="font-semibold text-slate-300">Department / Facility Match</span>
                  <span className="font-extrabold text-teal-400 text-sm">25%</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <span className="font-semibold text-slate-300">Emergency Department Capability</span>
                  <span className="font-extrabold text-primary-400 text-sm">20%</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <span className="font-semibold text-slate-300">ICU & Emergency Bed Availability</span>
                  <span className="font-extrabold text-emerald-400 text-sm">15%</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <span className="font-semibold text-slate-300">On-Duty Specialist Doctors</span>
                  <span className="font-extrabold text-purple-400 text-sm">15%</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <span className="font-semibold text-slate-300">Real-World OSRM Driving Travel Time</span>
                  <span className="font-extrabold text-amber-400 text-sm">15%</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <span className="font-semibold text-slate-300">Ambulance Readiness</span>
                  <span className="font-extrabold text-rose-400 text-sm">10%</span>
                </div>
              </div>

              <div className="mt-5 p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-[11px] text-red-200">
                <strong>Stale Data Protection:</strong> Telemetry older than 2 hours is automatically penalized by 15% to 30% and marked with warning badges.
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- */}
      {/* 4 CORE PLATFORM PILLARS                                  */}
      {/* -------------------------------------------------------- */}
      <section className="py-16 md:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              An Integrated Emergency Ecosystem
            </h2>
            <p className="mt-3 text-slate-600 text-sm">
              Connecting callers, emergency room clinicians, ambulances, and hospital leaders through real-time intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Feature 1 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Smart Hospital Finder</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Interactive OpenStreetMap integration with real-time bed counts, specialized facilities (Cath Lab, CT, MRI), and driving durations.
              </p>
              <Link to="/hospitals" className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1">
                <span>Search Hospitals</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Feature 2 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Smart Ambulance Telemetry</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Dual-mode ALS/BLS fleet tracking supporting hardware GPS pings and simulated route playback for demonstration and monitoring.
              </p>
              <Link to="/ambulance/dashboard" className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1">
                <span>View Fleet Map</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Feature 3 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Safe AI First-Aid Assistant</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Strictly non-diagnostic symptom classification with instant red-flag escalation triggers and standard emergency cards.
              </p>
              <Link to="/ai-assistant" className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1">
                <span>Chat with AI</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Feature 4 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <BarChart2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Predictive Demand ML</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Scikit-Learn Random Forest and XGBoost regression pipelines forecasting 24-hour surge arrivals and ICU saturation.
              </p>
              <Link to="/analytics" className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1">
                <span>View Intelligence</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- */}
      {/* PLATFORM DEMONSTRATION METRICS                            */}
      {/* -------------------------------------------------------- */}
      <section className="py-12 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-6 border-b border-slate-100 mb-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Platform Demonstration Telemetry
            </h3>
            <SyntheticDataBadge />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-black text-slate-900">
                {MOCK_ANALYTICS_DATA.macroStats.goldenHourSurvivalImprovement}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-1">Faster Targeted Admission</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-black text-primary-600">
                {MOCK_ANALYTICS_DATA.macroStats.averageAmbulanceEtaMinutes}m
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-1">Average Dispatched ETA</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-black text-teal-600">
                {MOCK_ANALYTICS_DATA.macroStats.registeredVerifiedHospitals}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-1">Monitored Facilities</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-black text-emerald-600">
                {MOCK_ANALYTICS_DATA.macroStats.systemUptimePercentage}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-1">High-Availability Uptime</p>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- */}
      {/* FAQ SECTION                                              */}
      {/* -------------------------------------------------------- */}
      <section className="py-16 md:py-24 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-2">
              Everything you need to know about the LifeLink platform architecture.
            </p>
          </div>

          <div className="space-y-3">
            {MOCK_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-soft overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-slate-900 hover:text-primary-600 transition-colors"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180 text-primary-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

    </div>
  );
};
