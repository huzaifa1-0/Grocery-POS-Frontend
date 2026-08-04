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
}

export function getAuditLogs() {
  return [...auditLogs];
}
