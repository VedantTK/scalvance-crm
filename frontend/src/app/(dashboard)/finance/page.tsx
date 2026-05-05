'use client';
import React, { useEffect, useState, useCallback } from 'react';
import TopBar from '@/components/TopBar';
import { paymentsApi, clientsApi, groupsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Plus, DollarSign, Clock, AlertCircle, CheckCircle, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function FinancePage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    client_id: '', invoice_number: '', amount: '', status: 'pending',
    due_date: '', description: '', currency: 'USD', group_id: '',
  });
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const promises: Promise<any>[] = [
        paymentsApi.list({ status: statusFilter === 'all' ? undefined : statusFilter }),
        paymentsApi.summary(),
        clientsApi.list({ limit: 100 }),
      ];
      if (isAdmin) {
        promises.push(groupsApi.list());
      }
      
      const results = await Promise.all(promises);
      setPayments(results[0].data.payments);
      setSummary(results[1].data);
      setClients(results[2].data.clients);
      if (isAdmin && results[3]) {
        setGroups(results[3].data);
      }
    } catch { } finally { setLoading(false); }
  }, [statusFilter, isAdmin]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await paymentsApi.create({ 
        ...form, 
        amount: parseFloat(form.amount),
        group_id: form.group_id === '' ? null : form.group_id
      });
      toast.success('Invoice created!');
      setShowModal(false);
      setForm({ client_id:'', invoice_number:'', amount:'', status:'pending', due_date:'', description:'', currency:'USD', group_id: '' });
      fetchAll();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Error creating invoice');
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await paymentsApi.update(id, { status });
      toast.success('Status updated');
      fetchAll();
    } catch { toast.error('Failed to update'); }
  };

  const summaryCards = summary ? [
    { label: 'Total Revenue', value: summary.total_revenue, count: summary.paid_count, icon: CheckCircle, color: 'green' },
    { label: 'Pending', value: summary.pending_amount, count: summary.pending_count, icon: Clock, color: 'orange' },
    { label: 'Overdue', value: summary.overdue_amount, count: summary.overdue_count, icon: AlertCircle, color: 'red' },
  ] : [];

  return (
    <>
      <TopBar title="Finance" />
      <div className="page-content">
        <div className="page-header">
          <div className="page-header-left">
            <h1>Finance & Invoices</h1>
            <p>Track payments and revenue</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => {
              setForm({ client_id:'', invoice_number:'', amount:'', status:'pending', due_date:'', description:'', currency:'USD', group_id: currentUser?.group_id || '' });
              setShowModal(true);
            }}>
              <Plus size={16} /> New Invoice
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid-3 mb-6">
          {summaryCards.map((card: any) => (
            <div key={card.label} className="kpi-card">
              <div className={`kpi-icon ${card.color}`}>
                <card.icon size={22} />
              </div>
              <div className="kpi-value">${Number(card.value).toLocaleString()}</div>
              <div className="kpi-label">{card.label}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{card.count} invoices</div>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="filter-bar">
          {['all', 'paid', 'pending', 'overdue', 'cancelled'].map((s: string) => (
            <button key={s} className={`filter-btn ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        <div className="card" style={{ padding: 0 }}>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading...</td></tr>
                ) : payments.length === 0 ? (
                  <tr><td colSpan={6}>
                    <div className="empty-state">
                      <div className="empty-icon"><DollarSign size={28} /></div>
                      <h3>No payments found</h3>
                      <p>Create your first invoice</p>
                    </div>
                  </td></tr>
                ) : payments.map((p: any) => (
                  <tr key={p.id}>
                    <td><span style={{ fontWeight: 600, color: 'var(--purple-400)' }}>{p.invoice_number}</span></td>
                    <td>{clients.find((c: any) => c.id === p.client_id)?.name || p.client_id.slice(0, 8)}</td>
                    <td><span style={{ fontWeight: 700 }}>{p.currency} {Number(p.amount).toLocaleString()}</span></td>
                    <td>
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}
                        value={p.status}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleStatusChange(p.id, e.target.value)}
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="overdue">Overdue</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{p.due_date || '—'}</td>
                    <td>
                      <button className="btn btn-danger btn-sm btn-icon" title="Delete"
                        onClick={async () => {
                          if (!confirm('Delete invoice?')) return;
                          await paymentsApi.delete(p.id);
                          toast.success('Deleted');
                          fetchAll();
                        }}>
                        <X size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e: React.MouseEvent<HTMLDivElement>) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">New Invoice</span>
              <button className="close-btn" onClick={() => setShowModal(false)}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Client*</label>
                    <select className="form-select" value={form.client_id} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, client_id: e.target.value}))} required>
                      <option value="">Select client</option>
                      {clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Invoice Number*</label>
                    <input className="form-input" value={form.invoice_number} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, invoice_number: e.target.value}))} placeholder="INV-001" required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Amount*</label>
                    <input className="form-input" type="number" step="0.01" value={form.amount} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, amount: e.target.value}))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Currency</label>
                    <select className="form-select" value={form.currency} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, currency: e.target.value}))}>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="INR">INR</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, status: e.target.value}))}>
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input className="form-input" type="date" value={form.due_date} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, due_date: e.target.value}))} />
                  </div>
                </div>
                {isAdmin && (
                  <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label className="form-label">Department / Group</label>
                    <select 
                      className="form-select" 
                      value={form.group_id} 
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, group_id: e.target.value}))}
                    >
                      <option value="">Global (Visible to all admins)</option>
                      {groups.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((f: any) => ({...f, description: e.target.value}))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
