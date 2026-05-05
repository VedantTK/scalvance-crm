'use client';
import React, { useEffect, useState } from 'react';
import TopBar from '@/components/TopBar';
import { adminApi, backupApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Shield, Database, Download, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [backups, setBackups] = useState<any[]>([]);
  const [backupLoading, setBackupLoading] = useState(false);

  const isSuperAdmin = user?.role === 'superadmin';

  useEffect(() => {
    if (isSuperAdmin) {
      adminApi.stats().then((r: any) => setStats(r.data)).catch(() => {});
      adminApi.tenants().then((r: any) => setTenants(r.data)).catch(() => {});
      adminApi.logs().then((r: any) => setLogs(r.data)).catch(() => {});
      backupApi.list().then((r: any) => setBackups(r.data)).catch(() => {});
    }
  }, [isSuperAdmin]);

  const handleBackup = async () => {
    setBackupLoading(true);
    try {
      const res = await backupApi.create();
      toast.success(`Backup created: ${res.data.filename}`);
      const listRes = await backupApi.list();
      setBackups(listRes.data);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Backup failed');
    } finally { setBackupLoading(false); }
  };

  const handleRestore = async (filename: string) => {
    if (!confirm(`Restore backup "${filename}"? This will overwrite current data!`)) return;
    try {
      await backupApi.restore(filename);
      toast.success('Backup restored!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Restore failed');
    }
  };

  const toggleTenant = async (tenant: any) => {
    await adminApi.updateTenant(tenant.id, { is_active: !tenant.is_active });
    toast.success(`Tenant ${tenant.is_active ? 'deactivated' : 'activated'}`);
    const res = await adminApi.tenants();
    setTenants(res.data);
  };

  if (!isSuperAdmin) {
    return (
      <>
        <TopBar title="Admin Panel" />
        <div className="page-content">
          <div className="empty-state" style={{ marginTop: '4rem' }}>
            <div className="empty-icon"><Shield size={32}/></div>
            <h3>Access Restricted</h3>
            <p>Only Superadmins can access the admin panel.</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title="Admin Panel" />
      <div className="page-content">
        <div className="page-header">
          <div className="page-header-left">
            <h1>Admin Panel</h1>
            <p>System-wide management and monitoring</p>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid-4 mb-6">
            {[
              { label: 'Total Tenants', value: stats.total_tenants, color: '#8b5cf6' },
              { label: 'Active Tenants', value: stats.active_tenants, color: '#10b981' },
              { label: 'Total Users', value: stats.total_users, color: '#3b82f6' },
              { label: 'Active Users', value: stats.active_users, color: '#f59e0b' },
            ].map((s: any) => (
              <div key={s.label} className="kpi-card">
                <div className="kpi-value" style={{ color: s.color }}>{s.value}</div>
                <div className="kpi-label">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid-2 mb-6">
          {/* Tenant Management */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Tenants</span>
            </div>
            <div className="table-container">
              <table>
                <thead><tr><th>Name</th><th>Plan</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {tenants.map((t: any) => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t.domain}</div>
                      </td>
                      <td><span className="badge badge-info">{t.plan}</span></td>
                      <td><span className={`badge badge-${t.is_active ? 'active' : 'inactive'}`}>{t.is_active ? 'Active' : 'Inactive'}</span></td>
                      <td>
                        <button className={`btn btn-sm ${t.is_active ? 'btn-danger' : 'btn-outline'}`} onClick={() => toggleTenant(t)}>
                          {t.is_active ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Backup Management */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Database Backups</span>
              <button className="btn btn-primary btn-sm" onClick={handleBackup} disabled={backupLoading}>
                {backupLoading ? <span className="spinner" /> : <><Download size={14}/> Backup Now</>}
              </button>
            </div>
            {backups.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <div className="empty-icon"><Database size={24}/></div>
                <h3>No backups yet</h3>
                <p>Create your first backup</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {backups.map((b: any, i: number) => (
                  <div key={i} className="flex justify-between items-center" style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{b.filename}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {(b.size_bytes / 1024).toFixed(1)} KB • {new Date(b.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <button className="btn btn-outline btn-sm" onClick={() => handleRestore(b.filename)}>
                      <RotateCcw size={12}/> Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* System Logs */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">System Logs</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Last {logs.length} entries</span>
          </div>
          <div className="table-container">
            <table>
              <thead><tr><th>Action</th><th>Resource</th><th>Details</th><th>Time</th></tr></thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No logs yet</td></tr>
                ) : logs.map((l: any) => (
                  <tr key={l.id}>
                    <td><span style={{ fontWeight: 600, color: 'var(--purple-400)' }}>{l.action}</span></td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{l.resource_type || '—'}</td>
                    <td style={{ fontSize: '0.8rem', maxWidth: 200 }} className="truncate">{l.details || '—'}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{new Date(l.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
