/**
 * LifeLink - ErrorState Component
 * Consistent error representation with retry mechanism for API-driven views.
 */

import React from 'react';
import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';

export const ErrorState = ({
  title = 'Unable to load data',
  message = 'An unexpected error occurred while communicating with the service.',
  onRetry = null,
  retryLabel = 'Try Again',
  isNetworkError = false,
  variant = 'card',
  className = '',
}) => {
  // If message is an Error object or normalized API error, extract message string
  const displayMessage =
    typeof message === 'object' && message !== null
      ? message.message || JSON.stringify(message)
      : String(message);

  const containerVariants = {
    inline: 'p-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between text-red-800 text-sm',
    banner: 'p-4 bg-red-50 border-l-4 border-red-600 rounded-r-lg text-slate-800 shadow-sm',
    card: 'py-10 px-6 bg-white rounded-xl border border-red-200 shadow-sm flex flex-col items-center justify-center text-center',
  };

  const IconComponent = isNetworkError ? WifiOff : AlertCircle;

  if (variant === 'inline') {
    return (
      <div role="alert" className={`${containerVariants.inline} ${className}`}>
        <div className="flex items-center gap-2">
          <IconComponent className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{displayMessage}</span>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="text-xs font-semibold text-red-700 hover:text-red-900 underline ml-3 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            {retryLabel}
          </button>
        )}
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div role="alert" className={`${containerVariants.banner} ${className}`}>
        <div className="flex items-start gap-3">
          <IconComponent className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-red-900">{title}</h4>
            <p className="mt-1 text-xs text-red-700">{displayMessage}</p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-800 rounded transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                {retryLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div role="alert" className={`${containerVariants.card} ${className}`}>
      <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3">
        <IconComponent className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-xs text-slate-600 max-w-md">{displayMessage}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {retryLabel}
        </button>
      )}
    </div>
  );
};

export default ErrorState;
