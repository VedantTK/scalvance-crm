'use client';
import React, { useEffect, useState, useCallback } from 'react';
import TopBar from '@/components/TopBar';
import { tasksApi, clientsApi, usersApi, groupsApi } from '@/lib/api';
import { Plus, X, CheckSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/auth';

const COLUMNS = [
  { key: 'pending', label: 'Pending', color: '#f59e0b' },
  { key: 'in_progress', label: 'In Progress', color: '#3b82f6' },
  { key: 'completed', label: 'Completed', color: '#10b981' },
  { key: 'cancelled', label: 'Cancelled', color: '#ef4444' },
];

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ title:'', description:'', assignee_id:'', client_id:'', status:'pending', priority:'medium', due_date:'', notes:'', group_id: '' });
  const [viewMode, setViewMode] = useState<'kanban'|'list'>('kanban');
  const [groups, setGroups] = useState<any[]>([]);
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';

  const fetchAll = useCallback(async () => {
    // Desynchronized fetches to prevent one failure from blocking all data
    tasksApi.list({ limit: 100 }).then(res => setTasks(res.data.tasks)).catch(() => toast.error('Failed to load tasks'));
    clientsApi.list({ limit: 100 }).then(res => setClients(res.data.clients)).catch(() => {});
    usersApi.list({ limit: 100 }).then(res => setUsers(res.data.users)).catch(() => {});
    if (isAdmin) {
      groupsApi.list().then(res => setGroups(res.data)).catch(() => {});
    }
  }, [isAdmin]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await tasksApi.update(editing.id, { 
          ...form, 
          assignee_id: form.assignee_id || null, 
          client_id: form.client_id || null,
          group_id: form.group_id === '' ? null : form.group_id
        });
        toast.success('Task updated!');
      } else {
        await tasksApi.create({ 
          ...form, 
          assignee_id: form.assignee_id || null, 
          client_id: form.client_id || null,
          group_id: form.group_id === '' ? null : form.group_id
        });
        toast.success('Task created!');
      }
      setShowModal(false); setEditing(null);
      setForm({ title:'', description:'', assignee_id:'', client_id:'', status:'pending', priority:'medium', due_date:'', notes:'', group_id: '' });
      fetchAll();
    } catch (err: any) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const openEdit = (task: any) => {
    setEditing(task);
    setForm({ 
      title: task.title, 
      description: task.description||'', 
      assignee_id: task.assignee_id||'', 
      client_id: task.client_id||'', 
      status: task.status, 
      priority: task.priority, 
      due_date: task.due_date||'', 
      notes: task.notes||'',
      group_id: task.group_id || ''
    });
    setShowModal(true);
  };

  const handleStatusChange = async (id: string, status: string) => {
    await tasksApi.update(id, { status });
    fetchAll();
  };

  const tasksByStatus = (status: string) => tasks.filter(t => t.status === status);
  const getUser = (id: string) => users.find(u => u.id === id);
  const getClient = (id: string) => clients.find(c => c.id === id);

  return (
    <>
      <TopBar title="Tasks" />
      <div className="page-content">
        <div className="page-header">
          <div className="page-header-left">
            <h1>Task Management</h1>
            <p>{tasks.length} total tasks</p>
          </div>
          <div className="page-actions">
            <div className="filter-bar" style={{ margin: 0 }}>
              <button className={`filter-btn ${viewMode==='kanban'?'active':''}`} onClick={() => setViewMode('kanban')}>Kanban</button>
              <button className={`filter-btn ${viewMode==='list'?'active':''}`} onClick={() => setViewMode('list')}>List</button>
            </div>
            <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ title:'', description:'', assignee_id:'', client_id:'', status:'pending', priority:'medium', due_date:'', notes:'', group_id: currentUser?.group_id || '' }); setShowModal(true); }}>
              <Plus size={16} /> New Task
            </button>
          </div>
        </div>

        {viewMode === 'kanban' ? (
          <div className="kanban-board">
            {COLUMNS.map((col: any) => (
              <div key={col.key} className="kanban-column">
                <div className="kanban-header">
                  <span className="kanban-title" style={{ color: col.color }}>{col.label}</span>
                  <span className="kanban-count">{tasksByStatus(col.key).length}</span>
                </div>
                <div className="kanban-cards">
                  {tasksByStatus(col.key).map((task: any) => (
                    <div key={task.id} className={`kanban-card ${task.assignee_id === currentUser?.id ? 'my-task' : ''}`} onClick={() => openEdit(task)}>
                      <div className="kanban-card-title">
                        {task.title}
                        {task.assignee_id === currentUser?.id && <span className="my-task-tag">Mine</span>}
                      </div>
                      <div className="kanban-card-meta">
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                        {getUser(task.assignee_id) && (
                          <div className="avatar" title={getUser(task.assignee_id)?.full_name} style={{ width: 22, height: 22, fontSize: '0.6rem' }}>
                            {getUser(task.assignee_id)?.full_name?.charAt(0)}
                          </div>
                        )}
                      </div>
                      {task.due_date && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                          Due: {task.due_date}
                        </div>
                      )}
                    </div>
                  ))}
                  {tasksByStatus(col.key).length === 0 && (
                    <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', padding: '1rem 0' }}>No tasks</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Task</th><th>Assignee</th><th>Client</th><th>Priority</th><th>Status</th><th>Due</th><th></th></tr>
                </thead>
                <tbody>
                  {tasks.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty-state"><div className="empty-icon"><CheckSquare size={28}/></div><h3>No tasks</h3></div></td></tr>
                  ) : tasks.map((t: any) => (
                    <tr key={t.id}>
                      <td><div style={{ fontWeight: 600 }}>{t.title}</div></td>
                      <td>{getUser(t.assignee_id)?.full_name || '—'}</td>
                      <td>{getClient(t.client_id)?.name || '—'}</td>
                      <td><span className={`badge badge-${t.priority}`}>{t.priority}</span></td>
                      <td>
                        <select className="form-select" style={{ width: 'auto', padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}
                          value={t.status} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleStatusChange(t.id, e.target.value)}>
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{t.due_date || '—'}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(t)}>✎</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e: React.MouseEvent<HTMLDivElement>) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{editing ? 'Edit Task' : 'New Task'}</span>
              <button className="close-btn" onClick={() => setShowModal(false)}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title*</label>
                  <input className="form-input" value={form.title} disabled={!isAdmin} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, title: e.target.value}))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} disabled={!isAdmin} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((f: any) => ({...f, description: e.target.value}))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <select className="form-select" value={form.assignee_id} disabled={!isAdmin} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, assignee_id: e.target.value}))}>
                      <option value="">Unassigned</option>
                      {users.map((u: any) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Client</label>
                    <select className="form-select" value={form.client_id} disabled={!isAdmin} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, client_id: e.target.value}))}>
                      <option value="">None</option>
                      {clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, status: e.target.value}))}>
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={form.priority} disabled={!isAdmin} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm((f: any) => ({...f, priority: e.target.value}))}>
                      {PRIORITIES.map((p: string) => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="date" value={form.due_date} disabled={!isAdmin} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, due_date: e.target.value}))} />
                </div>
                {isAdmin && (
                  <div className="form-group">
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
                <div className="form-group" style={{ background: 'var(--bg-primary)', padding: '1rem', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--purple-500)' }}>
                  <label className="form-label" style={{ color: 'var(--purple-600)', display: 'flex', justifyContent: 'space-between' }}>
                    Notes / Proof of Work
                    {editing && editing.assignee_id === currentUser?.id && <span style={{ fontSize: '0.65rem' }}>(Your Update)</span>}
                  </label>
                  <textarea className="form-textarea" placeholder="Describe progress, add notes, or provide proof of completion..." value={form.notes} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((f: any) => ({...f, notes: e.target.value}))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Save Changes' : 'Create Task'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
