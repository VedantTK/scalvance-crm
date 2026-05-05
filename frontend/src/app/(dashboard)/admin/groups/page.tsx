'use client';
import React, { useEffect, useState, useCallback } from 'react';
import TopBar from '@/components/TopBar';
import { groupsApi } from '@/lib/api';
import { Plus, X, Users, Trash2, Edit2, Layers } from 'lucide-react';
import toast from 'react-hot-toast';

export default function GroupsPage() {
  const [groups, setGroups] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchGroups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await groupsApi.list();
      setGroups(res.data);
    } catch { 
      toast.error('Failed to fetch groups');
    } finally { 
      setLoading(false); 
    }
  }, []);

  useEffect(() => { fetchGroups(); }, [fetchGroups]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await groupsApi.update(editing.id, form);
        toast.success('Group updated!');
      } else {
        await groupsApi.create(form);
        toast.success('Group created!');
      }
      setShowModal(false); 
      setEditing(null);
      setForm({ name: '', description: '' });
      fetchGroups();
    } catch (err: any) { 
      toast.error(err.response?.data?.detail || 'Error saving group'); 
    }
  };

  const openEdit = (group: any) => {
    setEditing(group);
    setForm({ name: group.name, description: group.description || '' });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this group? This may affect users assigned to it.')) return;
    try {
      await groupsApi.delete(id);
      toast.success('Group deleted');
      fetchGroups();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Delete failed');
    }
  };

  return (
    <>
      <TopBar title="Groups" />
      <div className="page-content">
        <div className="page-header">
          <div className="page-header-left">
            <h1>Groups & Departments</h1>
            <p>Manage organizational segregation and data isolation</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', description: '' }); setShowModal(true); }}>
              <Plus size={16} /> Create Group
            </button>
          </div>
        </div>

        <div className="grid-auto">
          {loading ? (
            <div style={{ color: 'var(--text-muted)', padding: '2rem' }}>Loading...</div>
          ) : groups.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Layers size={28}/></div>
              <h3>No groups defined</h3>
              <p>Create your first department to start segregating data.</p>
            </div>
          ) : groups.map((g: any) => (
            <div key={g.id} className="card group-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="flex items-center gap-3">
                <div className="avatar avatar-purple">
                  <Layers size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{g.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>ID: {g.id.substring(0,8)}...</div>
                </div>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', minHeight: '2.5rem' }}>
                {g.description || 'No description provided.'}
              </p>
              
              <div className="flex items-center gap-2" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <Users size={14} />
                <span>{g.user_count || 0} Members</span>
              </div>

              <div className="flex gap-2 mt-4">
                <button className="btn btn-ghost btn-sm w-full" style={{ justifyContent: 'center' }} onClick={() => openEdit(g)}>
                  <Edit2 size={14} style={{ marginRight: '4px' }} /> Edit
                </button>
                <button className="btn btn-ghost btn-danger btn-sm" style={{ padding: '0.5rem' }} onClick={() => handleDelete(g.id)}>
                  <Trash2 size={14} />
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
              <span className="modal-title">{editing ? 'Edit Group' : 'Create New Group'}</span>
              <button className="close-btn" onClick={() => setShowModal(false)}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Group Name*</label>
                  <input 
                    className="form-input" 
                    placeholder="e.g. Sales, Engineering, HR"
                    value={form.name} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, name: e.target.value}))} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea 
                    className="form-input" 
                    rows={3}
                    placeholder="Briefly describe the purpose of this group..."
                    value={form.description} 
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((f: any) => ({...f, description: e.target.value}))} 
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Update Group' : 'Create Group'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
