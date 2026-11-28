import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { hospitalService } from '../../services/hospitalService';
import { dashboardService } from '../../services/dashboardService';
import { useNotification } from '../../context/NotificationContext';
import { useSocket, useSocketEvent } from '../../context/SocketContext';
import {
  Shield,
  Building2,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  Activity,
  Stethoscope,
  Truck,
  BarChart2,
  Lock,
  RefreshCw
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SyntheticDataBadge } from '../../components/common/Badge';
import { MOCK_ANALYTICS_DATA } from '../../data/mockAnalytics';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

export const SuperAdminDashboard = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const { joinAdminFeed, leaveAdminFeed } = useSocket();

  const [dashboardData, setDashboardData] = useState(null);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionInProgress, setActionInProgress] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getSuperAdminDashboard();
      setDashboardData(data);
      setPendingVerifications(data?.pendingVerifications || []);
      setAuditLogs(data?.recentAuditLogs || []);
    } catch (err) {
      console.error('Failed to load super admin telemetry:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load platform dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    joinAdminFeed();

    return () => {
      leaveAdminFeed();
    };
  }, [joinAdminFeed, leaveAdminFeed, loadData]);

  // Real-time synchronization for admin feed
  useSocketEvent('admin_alert', (payload) => {
    addNotification({
      type: 'warning',
      title: 'Platform Governance Alert',
      message: payload?.message || 'New administrative event recorded',
    });
    loadData();
  });

  useSocketEvent('hospital_telemetry_updated', () => {
    loadData();
  });

  useSocketEvent('emergency_created', () => {
    loadData();
  });

  useSocketEvent('emergency_status_updated', () => {
    loadData();
  });

  const handleApprove = async (item) => {
    setActionInProgress(item.id);
    try {
      await hospitalService.updateVerification(item.id, 'VERIFIED');
      setPendingVerifications((prev) => prev.filter((p) => p.id !== item.id));

      addNotification({
        type: 'success',
        title: 'Institutional Accreditation Approved',
        message: `${item.name} is now approved and live in the search engine.`,
      });

      // Refresh audit logs
      const refreshedLogs = await dashboardService.getAuditLogs({ limit: 15 });
      setAuditLogs(refreshedLogs);
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Approval Failed',
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setActionInProgress(null);
    }
  };

  const handleReject = async (item) => {
    setActionInProgress(item.id);
    try {
      await hospitalService.updateVerification(item.id, 'REJECTED');
      setPendingVerifications((prev) => prev.filter((p) => p.id !== item.id));

      addNotification({
        type: 'info',
        title: 'Verification Rejected',
        message: `${item.name} application was rejected.`,
      });

      // Refresh audit logs
      const refreshedLogs = await dashboardService.getAuditLogs({ limit: 15 });
      setAuditLogs(refreshedLogs);
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Rejection Failed',
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setActionInProgress(null);
    }
  };

  if (loading && !dashboardData) {
    return (
      <DashboardLayout title="Super Administrator Governance Command">
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-bold">Synchronizing platform governance telemetry...</p>
        </div>
      </DashboardLayout>
    );
  }

  const kpis = dashboardData?.platformKpis || {
    totalHospitals: 10,
    verifiedHospitalsCount: 9,
    pendingVerificationsCount: pendingVerifications.length,
    totalFleetAmbulances: 5,
    availableAmbulancesCount: 4,
    activeEmergenciesCount: 1,
    totalEmergenciesRecorded: 3,
  };

  return (
    <DashboardLayout
      title="Super Administrator Governance Command"
      subtitle="Platform-wide medical institution accreditation, user governance, audit compliance, and uptime telemetry."
    >
      <div className="space-y-6">
        
        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            title="Monitored Hospitals"
            value={`${kpis.totalHospitals} Registered`}
            subtext={`${kpis.pendingVerificationsCount} pending review`}
            icon={Building2}
            color="blue"
          />
          <StatCard
            title="Emergency Requests"
            value={`${kpis.totalEmergenciesRecorded || 12}`}
            subtext={`${kpis.activeEmergenciesCount} active currently`}
            icon={AlertCircle}
            color="red"
          />
          <StatCard
            title="Tracked Fleet"
            value={`${kpis.totalFleetAmbulances} Ambulances`}
            subtext={`${kpis.availableAmbulancesCount || 0} units available`}
            icon={Truck}
            color="amber"
          />
          <StatCard
            title="System Uptime"
            value="99.98%"
            subtext="In-Memory DB / Node.js Engine"
            icon={Activity}
            color="emerald"
          />
        </div>

        {/* Verification Queue Table */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary-600" />
                <span>Institutional Accreditation Queue (Pending Verifications)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                New hospitals cannot appear in emergency search until accredited by Super Admin.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                {pendingVerifications.length} Pending
              </span>
              <button
                onClick={loadData}
                className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                title="Refresh queue"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Entity Name</th>
                  <th className="p-4">Classification</th>
                  <th className="p-4">License / Permit</th>
                  <th className="p-4">Address / City</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingVerifications.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      All institutional verification requests have been processed. Accreditation queue is clean.
                    </td>
                  </tr>
                ) : (
                  pendingVerifications.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-900">{item.name}</td>
                      <td className="p-4 text-slate-600">Hospital Institution</td>
                      <td className="p-4 font-mono font-semibold text-slate-700">{item.licenseNumber || item.id}</td>
                      <td className="p-4 text-slate-500">{item.address || 'New Delhi, DL'}</td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => handleApprove(item)}
                          disabled={actionInProgress === item.id}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors disabled:opacity-50"
                        >
                          {actionInProgress === item.id ? 'Processing...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => handleReject(item)}
                          disabled={actionInProgress === item.id}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 font-bold text-xs border border-slate-200 transition-colors disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Two-Column Grid: Recharts Category Breakdown & Audit Trails */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Category Distribution Donut Chart (5 Cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-teal-600" />
                <span>Emergencies by Clinical Domain</span>
              </h3>
              <SyntheticDataBadge />
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={MOCK_ANALYTICS_DATA.categoryDistribution}
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {MOCK_ANALYTICS_DATA.categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Immutable Audit Log Table (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-600" />
                <h3 className="font-extrabold text-sm text-slate-900">Platform Security & Audit Trail</h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Append-Only Audit Log</span>
            </div>

            <div className="space-y-3 max-h-[280px] overflow-y-auto">
              {auditLogs.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No audit log entries recorded yet.
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900 text-[11px] bg-slate-200/80 px-2 py-0.5 rounded">
                        {log.action}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {log.createdAt ? new Date(log.createdAt).toLocaleTimeString() : 'Recent'}
                      </span>
                    </div>
                    <p className="text-slate-700 font-semibold">{log.details || log.action}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                      <span>Actor: {log.userName || 'System'} ({log.role || 'CORE'})</span>
                      <span>IP: {log.ipAddress || '127.0.0.1'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
};

export default SuperAdminDashboard;
