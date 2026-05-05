'use client';
import React, { useEffect, useState, useCallback } from 'react';
import TopBar from '@/components/TopBar';
import { usersApi, groupsApi } from '@/lib/api';
import { Plus, X, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { getRoleBadge } from '@/lib/auth';

const ROLES = ['all', 'admin', 'manager', 'employee'];

export default function EmployeesPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [roleFilter, setRoleFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ full_name:'', email:'', password:'', role:'employee', phone:'', group_id: '' });
  const [editing, setEditing] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersApi.list({ role: roleFilter === 'all' ? undefined : roleFilter });
      setUsers(res.data.users);
      setTotal(res.data.total);
    } catch { } finally { setLoading(false); }
  }, [roleFilter]);

  useEffect(() => { 
    fetchUsers(); 
    groupsApi.list().then(res => setGroups(res.data)).catch(() => {});
  }, [fetchUsers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await usersApi.update(editing.id, { 
          full_name: form.full_name, 
          role: form.role, 
          phone: form.phone,
          group_id: form.group_id === '' ? null : form.group_id
        });
        toast.success('Employee updated!');
      } else {
        await usersApi.create({
          ...form,
          group_id: form.group_id === '' ? null : form.group_id
        });
        toast.success('Employee created!');
      }
      setShowModal(false); setEditing(null);
      setForm({ full_name:'', email:'', password:'', role:'employee', phone:'', group_id: '' });
      fetchUsers();
    } catch (err: any) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const openEdit = (user: any) => {
    setEditing(user);
    setForm({ 
      full_name: user.full_name, 
      email: user.email, 
      password: '', 
      role: user.role, 
      phone: user.phone||'',
      group_id: user.group_id || ''
    });
    setShowModal(true);
  };

  const toggleActive = async (user: any) => {
    await usersApi.update(user.id, { is_active: !user.is_active });
    toast.success(`User ${user.is_active ? 'deactivated' : 'activated'}`);
    fetchUsers();
  };

  return (
    <>
      <TopBar title="Employees" />
      <div className="page-content">
        <div className="page-header">
          <div className="page-header-left">
            <h1>Employee Management</h1>
            <p>{total} team members</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ full_name:'', email:'', password:'', role:'employee', phone:'', group_id: '' }); setShowModal(true); }}>
              <Plus size={16} /> Add Employee
            </button>
          </div>
        </div>

        <div className="filter-bar">
          {ROLES.map((r: string) => (
            <button key={r} className={`filter-btn ${roleFilter === r ? 'active' : ''}`} onClick={() => setRoleFilter(r)}>
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>

        <div className="grid-auto">
          {loading ? (
            <div style={{ color: 'var(--text-muted)', padding: '2rem' }}>Loading...</div>
          ) : users.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Users size={28}/></div>
              <h3>No employees</h3><p>Add your first team member</p>
            </div>
          ) : users.map((u: any) => (
            <div key={u.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="flex items-center gap-3">
                <div className="avatar avatar-lg">{u.full_name?.charAt(0)}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700 }}>{u.full_name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className={`badge ${getRoleBadge(u.role)}`}>{u.role}</span>
                <span className={`badge ${u.is_active ? 'badge-active' : 'badge-inactive'}`}>
                  {u.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              {u.phone && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.phone}</div>}
              <div className="flex gap-2 mt-auto">
                <button className="btn btn-ghost btn-sm w-full" style={{ justifyContent: 'center' }} onClick={() => openEdit(u)}>Edit</button>
                <button className={`btn btn-sm w-full ${u.is_active ? 'btn-danger' : 'btn-outline'}`} style={{ justifyContent: 'center' }} onClick={() => toggleActive(u)}>
                  {u.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e: React.MouseEvent<HTMLDivElement>) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{editing ? 'Edit Employee' : 'Add Employee'}</span>
              <button className="close-btn" onClick={() => setShowModal(false)}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name*</label>
                  <input className="form-input" value={form.full_name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, full_name: e.target.value}))} required />
                </div>
                {!editing && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Email*</label>
                      <input className="form-input" type="email" value={form.email} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, email: e.target.value}))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Password*</label>
                      <input className="form-input" type="password" value={form.password} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, password: e.target.value}))} required />
                    </div>
                  </>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select className="form-select" value={form.role} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, role: e.target.value}))}>
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, phone: e.target.value}))} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Department / Group</label>
                  <select 
                    className="form-select" 
                    value={form.group_id} 
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, group_id: e.target.value}))}
                  >
                    <option value="">Global / No Group</option>
                    {groups.map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Users in a group can only see data belonging to that group.
                  </p>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Add Employee'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
