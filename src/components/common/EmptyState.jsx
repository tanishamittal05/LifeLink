/**
 * LifeLink - EmptyState Component
 * Consistent empty data representation with optional call-to-action for API-driven views.
 */

import React from 'react';
import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'There is no data to display at this time.',
  action = null,
  variant = 'card',
  className = '',
}) => {
  const containerVariants = {
    compact: 'py-6 px-4 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-center flex flex-col items-center justify-center',
    card: 'py-12 px-6 bg-white rounded-xl border border-slate-200 shadow-sm text-center flex flex-col items-center justify-center',
  };

  return (
    <div className={`${containerVariants[variant] || containerVariants.card} ${className}`}>
      <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
        <Icon className="w-6 h-6 text-slate-400" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-xs text-slate-500 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

export default EmptyState;
