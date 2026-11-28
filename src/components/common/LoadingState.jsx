/**
 * LifeLink - LoadingState Component
 * Consistent loading indicator and skeleton states for API-driven views.
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingState = ({
  message = 'Loading data...',
  description = null,
  size = 'md',
  variant = 'card',
  className = '',
}) => {
  const spinnerSizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  const containerVariants = {
    inline: 'py-2 flex items-center gap-2 justify-center text-slate-500',
    card: 'py-12 px-6 flex flex-col items-center justify-center text-center bg-white rounded-xl border border-slate-200 shadow-sm',
    fullscreen: 'min-h-[50vh] flex flex-col items-center justify-center text-center p-8',
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${containerVariants[variant] || containerVariants.card} ${className}`}
    >
      <Loader2
        className={`${spinnerSizes[size] || spinnerSizes.md} text-primary-600 animate-spin`}
        aria-hidden="true"
      />
      {message && (
        <p className="mt-3 text-sm font-medium text-slate-700">
          {message}
        </p>
      )}
      {description && (
        <p className="mt-1 text-xs text-slate-500 max-w-sm">
          {description}
        </p>
      )}
      <span className="sr-only">{message}</span>
    </div>
  );
};

export default LoadingState;
