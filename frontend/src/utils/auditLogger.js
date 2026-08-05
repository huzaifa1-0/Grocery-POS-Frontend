import { apiCreateAuditLog, apiGetAuditLogs } from '../services/api';

let auditLogs = [
  { ts: Date.now() - 3600000, action: 'SYSTEM_START', detail: 'Al-Fatah POS React system initialized', actor: 'System' }
];

export function logAudit(action, detail, actor = 'System') {
  const entry = {
    ts: Date.now(),
    action,
    detail,
    actor
  };
  auditLogs.unshift(entry);
  if (auditLogs.length > 500) {
    auditLogs.pop();
  }

  // Persist security audit log to backend SQLite database
  apiCreateAuditLog(action, detail, actor).catch((err) =>
    console.warn('Failed to transmit audit log to server:', err.message)
  );
}

export function getAuditLogs() {
  return [...auditLogs];
}

export async function fetchServerAuditLogs() {
  try {
    const serverLogs = await apiGetAuditLogs();
    if (Array.isArray(serverLogs) && serverLogs.length > 0) {
      auditLogs = serverLogs.map((l) => ({
        ts: typeof l.ts === 'number' ? l.ts : new Date(l.ts || l.timestamp || Date.now()).getTime(),
        action: l.action || 'SERVER_LOG',
        detail: l.message || l.detail || '',
        actor: l.employee || l.actor || 'System',
      }));
    }
  } catch (err) {
    console.warn('Could not retrieve historical server audit logs:', err.message);
  }
  return [...auditLogs];
}
