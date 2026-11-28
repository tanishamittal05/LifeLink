import React, { useState } from 'react';
import { Phone, Shield, Heart, AlertCircle, Copy, Check, Search, ExternalLink } from 'lucide-react';
import { MOCK_HELPLINES } from '../../data/mockHelplines';
import { SyntheticDataBadge } from '../../components/common/Badge';

export const HelplinesPage = () => {
  const [copiedId, setCopiedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const handleCopyNumber = (id, number) => {
    navigator.clipboard?.writeText(number);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const categories = ['ALL', 'All-in-One Emergency', 'Medical Transport', 'Maternity & Infant', 'Women Safety', 'Blood & Plasma', 'Disaster / Collapse', 'Mental Health'];

  const filteredHelplines = MOCK_HELPLINES.filter((hl) => {
    const matchesSearch =
      hl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hl.number.includes(searchQuery) ||
      hl.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'ALL' || hl.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Top Header Card */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-soft">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950 text-red-400 border border-red-800 text-xs font-bold mb-3">
              <Phone className="w-3.5 h-3.5" />
              <span>Direct-Dial Government Helplines (24/7/365)</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Emergency Numbers Directory
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Toll-free telephonic lifelines accessible directly across all telecom networks in India without mobile data or internet connectivity.
            </p>
          </div>

          {/* Search & Filter Tabs */}
          <div className="mt-6 pt-6 border-t border-slate-700/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search number or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-primary-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {categories.slice(0, 4).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Helplines Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredHelplines.map((hl) => (
            <div
              key={hl.id}
              className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-soft hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                    {hl.badge}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">{hl.availableHours}</span>
                </div>

                <h3 className="text-base font-extrabold text-slate-900 leading-snug">{hl.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{hl.description}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black text-slate-900 tracking-tight font-mono">
                    {hl.number}
                  </span>
                  <button
                    onClick={() => handleCopyNumber(hl.id, hl.number)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    title="Copy Number"
                  >
                    {copiedId === hl.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <a
                  href={`tel:${hl.number}`}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Now</span>
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Dispatcher Calling Guidelines Advice Box */}
        <div className="bg-primary-50 rounded-2xl p-6 border border-primary-200 text-xs text-primary-950 space-y-2">
          <h4 className="font-bold text-sm text-primary-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary-600" />
            <span>Essential Protocol When Calling Emergency Dispatchers (112 / 108):</span>
          </h4>
          <ul className="list-disc list-inside space-y-1 text-primary-900/90 pl-1">
            <li>State your exact landmark, street intersection, and city first before describing symptoms.</li>
            <li>Report patient consciousness (alert, drowsy, or unresponsive) and breathing status.</li>
            <li>Do not hang up until the operator acknowledges your address and confirms ambulance dispatch.</li>
            <li>Assign one bystander to stand on the nearest main road to flag down the incoming siren.</li>
          </ul>
        </div>

      </div>
    </div>
  );
};
