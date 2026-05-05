'use client';
import React, { useEffect, useState, useCallback } from 'react';
import TopBar from '@/components/TopBar';
import { clientsApi, groupsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Plus, Search, Pencil, Trash2, UserCircle, X, Layers } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUSES = ['all', 'lead', 'active', 'inactive'];

export default function ClientsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'superadmin' || user?.role === 'admin';
  const [clients, setClients] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [form, setForm] = useState({ name:'', email:'', phone:'', company:'', status:'lead', notes:'', address:'', group_id: '' });

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clientsApi.list({
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: search || undefined,
      });
      setClients(res.data.clients);
      setTotal(res.data.total);
    } catch { } finally { setLoading(false); }
  }, [statusFilter, search]);

  useEffect(() => { 
    fetchClients(); 
    if (isAdmin) {
      groupsApi.list().then(res => setGroups(res.data)).catch(() => {});
    }
  }, [fetchClients, isAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await clientsApi.update(editing.id, {
          ...form,
          group_id: form.group_id === '' ? null : form.group_id
        });
        toast.success('Client updated!');
      } else {
        await clientsApi.create({
          ...form,
          group_id: form.group_id === '' ? null : form.group_id
        });
        toast.success('Client added!');
      }
      setShowModal(false);
      setEditing(null);
      setForm({ name:'', email:'', phone:'', company:'', status:'lead', notes:'', address:'', group_id: '' });
      fetchClients();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Error saving client');
    }
  };

  const handleEdit = (client: any) => {
    setEditing(client);
    setForm({ 
      name: client.name, 
      email: client.email||'', 
      phone: client.phone||'', 
      company: client.company||'', 
      status: client.status, 
      notes: client.notes||'', 
      address: client.address||'',
      group_id: client.group_id || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete client "${name}"?`)) return;
    try {
      await clientsApi.delete(id);
      toast.success('Client deleted');
      fetchClients();
    } catch { toast.error('Failed to delete'); }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ name:'', email:'', phone:'', company:'', status:'lead', notes:'', address:'', group_id: user?.group_id || '' });
    setShowModal(true);
  };

  return (
    <>
      <TopBar title="Clients" />
      <div className="page-content">
        <div className="page-header">
          <div className="page-header-left">
            <h1>Client Management</h1>
            <p>{total} total clients</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={openAdd}>
              <Plus size={16} /> Add Client
            </button>
          </div>
        </div>

        <div className="filter-bar">
          {STATUSES.map((s: string) => (
            <button key={s} className={`filter-btn ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
          <div className="search-input-wrap" style={{ marginLeft: 'auto' }}>
            <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              placeholder="Search clients..."
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            />
            {search && <button onClick={() => setSearch('')} style={{ background: 'none', color: 'var(--text-muted)', padding: 0 }}><X size={13}/></button>}
          </div>
        </div>

        <div className="card" style={{ padding: 0 }}>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Company</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading...</td></tr>
                ) : clients.length === 0 ? (
                  <tr><td colSpan={5}>
                    <div className="empty-state">
                      <div className="empty-icon"><UserCircle size={28} /></div>
                      <h3>No clients found</h3>
                      <p>Add your first client to get started</p>
                    </div>
                  </td></tr>
                ) : clients.map((c: any) => (
                  <tr key={c.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="avatar">{c.name?.charAt(0)}</div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{c.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{c.company || '—'}</td>
                    <td>{c.phone || '—'}</td>
                    <td><span className={`badge badge-${c.status}`}>{c.status}</span></td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleEdit(c)} title="Edit"><Pencil size={14} /></button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(c.id, c.name)} title="Delete"><Trash2 size={14} /></button>
                      </div>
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
              <span className="modal-title">{editing ? 'Edit Client' : 'Add New Client'}</span>
              <button className="close-btn" onClick={() => setShowModal(false)}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name*</label>
                    <input className="form-input" value={form.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, name: e.target.value}))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, email: e.target.value}))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, phone: e.target.value}))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company</label>
                    <input className="form-input" value={form.company} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, company: e.target.value}))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, status: e.target.value}))}>
                    <option value="lead">Lead</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                {isAdmin && (
                  <div className="form-group">
                    <label className="form-label">Assign to Group / Department</label>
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
                  <label className="form-label">Address</label>
                  <input className="form-input" value={form.address} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, address: e.target.value}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((f: any) => ({...f, notes: e.target.value}))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Add Client'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
