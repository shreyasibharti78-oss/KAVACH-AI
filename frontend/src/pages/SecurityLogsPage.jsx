import { useState, useEffect, useCallback } from 'react';
import { ScrollText } from 'lucide-react';
import api from '../services/api';

const FILTER_GROUPS = ['All', 'Authentication', 'Images', 'Permissions', 'Emergency'];

export default function SecurityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [category, setCategory] = useState('All');

  const loadLogs = useCallback(async () => {
    try {
      const { data } = await api.get('/activity', {
        params: category !== 'All' ? { category } : {},
      });
      setLogs(data.data.logs || []);
    } catch {
      // handled
    }
  }, [category]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const statusColor = (status) => {
    if (status === 'Alert' || status === 'Failed') return 'bg-[#FF4757]/15 text-[#FF4757]';
    if (status === 'Warning') return 'bg-[#FFB020]/15 text-[#FFB020]';
    if (status === 'Info') return 'bg-[#00B8FF]/15 text-[#00B8FF]';
    return 'bg-[#00E5A8]/15 text-[#00E5A8]';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ScrollText className="w-6 h-6 text-[#00E5A8]" />
          <span>Security Activity Logs</span>
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Immutable audit trail of logins, image scans, consent changes, and SOS events.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_GROUPS.map((g) => (
          <button
            key={g}
            onClick={() => setCategory(g)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              category === g
                ? 'bg-[#00E5A8]/15 border-[#00E5A8] text-[#00E5A8]'
                : 'bg-[#141F32] border-white/10 text-[#94A3B8] hover:text-white'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#94A3B8]">
            No activity logs recorded for this category.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#101827] text-[#94A3B8] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Activity Type</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-[#F8FAFC] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-5 py-3.5 text-[#CBD5E1]">{log.description}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusColor(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#64748B] whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
