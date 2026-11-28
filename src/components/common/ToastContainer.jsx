import React from 'react';
import { useNotification } from '../../context/NotificationContext';
import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer = () => {
  const { notifications, removeNotification } = useNotification();

  if (!notifications.length) return null;

  const typeConfig = {
    emergency: {
      bg: 'bg-red-600 text-white border-red-700 shadow-emergency',
      icon: AlertCircle,
    },
    warning: {
      bg: 'bg-amber-500 text-white border-amber-600 shadow-lg',
      icon: AlertTriangle,
    },
    success: {
      bg: 'bg-emerald-600 text-white border-emerald-700 shadow-lg',
      icon: CheckCircle,
    },
    info: {
      bg: 'bg-slate-900 text-white border-slate-800 shadow-lg',
      icon: Info,
    },
  };

  return (
    <div className="fixed bottom-4 sm:bottom-5 right-4 sm:right-5 left-4 sm:left-auto z-50 flex flex-col gap-2 max-w-full sm:max-w-sm sm:w-full pointer-events-none">
      {notifications.map((notif) => {
        const config = typeConfig[notif.type] || typeConfig.info;
        const Icon = config.icon;

        return (
          <div
            key={notif.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border ${config.bg} shadow-lg transition-all animate-bounce-short`}
          >
            <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h5 className="font-bold text-sm tracking-wide">{notif.title}</h5>
              <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{notif.message}</p>
              <span className="text-[10px] opacity-75 mt-1 block">{notif.timestamp}</span>
            </div>
            <button
              onClick={() => removeNotification(notif.id)}
              className="opacity-70 hover:opacity-100 p-1 -mr-1 -mt-1 rounded-lg transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
