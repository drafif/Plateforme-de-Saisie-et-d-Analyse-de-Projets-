/**
 * Coller ce script dans la console du navigateur (F12)
 * sur l’ancienne app (localStorage) AVANT bascule API.
 * Télécharge localStorage-export.json
 */
(function exportPlateformeLocalStorage() {
  const keys = [
    'p_users_list',
    'p_projets_list',
    'p_admin_settings',
    'p_audit_logs',
  ];

  function readJson(key) {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.warn('JSON invalide pour', key, e);
      return null;
    }
  }

  const users = readJson('p_users_list');
  const projects = readJson('p_projets_list');
  if (!Array.isArray(users) || !Array.isArray(projects)) {
    console.error(
      'Export impossible : p_users_list et p_projets_list doivent exister.'
    );
    return;
  }

  const adminSettings = readJson('p_admin_settings');
  const auditLogs = readJson('p_audit_logs') ?? [];

  const adminUser = users.find((u) => u.profile === 'admin');
  const payload = {
    users,
    projects,
    adminSettings,
    auditLogs: Array.isArray(auditLogs) ? auditLogs : [],
    meta: {
      defaultCreatedByUserId: adminUser?.id ?? users[0]?.id,
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `localStorage-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  console.log('Export téléchargé.', payload);
})();
