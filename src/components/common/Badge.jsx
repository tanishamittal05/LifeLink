import React from 'react';

export const Badge = ({ children, variant = 'default', size = 'md', className = '' }) => {
  const baseStyles = 'inline-flex items-center font-semibold rounded-full tracking-wide transition-colors';
  
  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5',
  };

  const variantStyles = {
    default: 'bg-slate-100 text-slate-700 border border-slate-200',
    primary: 'bg-primary-50 text-primary-700 border border-primary-200',
    teal: 'bg-teal-50 text-teal-700 border border-teal-200',
    emergency: 'bg-red-50 text-red-700 border border-red-200 font-bold animate-pulse',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    stale: 'bg-amber-100 text-amber-800 border border-amber-300 font-medium',
    synthetic: 'bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] uppercase font-bold tracking-wider',
  };

  return (
    <span className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant] || variantStyles.default} ${className}`}>
      {children}
    </span>
  );
};

export const SyntheticDataBadge = ({ className = '' }) => (
  <Badge variant="synthetic" size="sm" className={className}>
    Demo Prototype Data
  </Badge>
);

export const StaleDataBadge = ({ hours = 0, className = '' }) => (
  <Badge variant="stale" size="sm" className={`flex items-center gap-1 ${className}`}>
    <span>⚠️ Data age: {hours}h (Penalty Applied)</span>
  </Badge>
);
