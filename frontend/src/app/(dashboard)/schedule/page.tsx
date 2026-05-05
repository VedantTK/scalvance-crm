'use client';
import React, { useEffect, useState, useCallback } from 'react';
import TopBar from '@/components/TopBar';
import { schedulesApi, groupsApi } from '@/lib/api';
import { Plus, X, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';
import { useAuth } from '@/lib/auth';

const ReactCalendar = dynamic(() => import('react-calendar'), { ssr: false });

export default function SchedulePage() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ 
    title:'', description:'', start_time:'', end_time:'', reminder: false, location:'', group_id: '' 
  });
  const [groups, setGroups] = useState<any[]>([]);
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';

  const fetchSchedules = useCallback(async () => {
    try {
      const promises: Promise<any>[] = [schedulesApi.list({ limit: 200 })];
      if (isAdmin) {
        promises.push(groupsApi.list());
      }
      const results = await Promise.all(promises);
      setSchedules(results[0].data.schedules);
      if (isAdmin && results[1]) {
        setGroups(results[1].data);
      }
    } catch {}
  }, [isAdmin]);

  useEffect(() => { fetchSchedules(); }, [fetchSchedules]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await schedulesApi.create({
        ...form,
        group_id: form.group_id === '' ? null : form.group_id
      });
      toast.success('Event created!');
      setShowModal(false);
      setForm({ title:'', description:'', start_time:'', end_time:'', reminder: false, location:'', group_id: '' });
      fetchSchedules();
    } catch (err: any) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const eventsOnDate = schedules.filter((s: any) => {
    if (!s.start_time) return false;
    const d = new Date(s.start_time);
    return d.toDateString() === selectedDate.toDateString();
  });

  const hasEvent = (date: Date) => schedules.some((s: any) => {
    if (!s.start_time) return false;
    return new Date(s.start_time).toDateString() === date.toDateString();
  });

  const formatTime = (dt: string) => {
    if (!dt) return '';
    return new Date(dt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      <TopBar title="Schedule" />
      <div className="page-content">
        <div className="page-header">
          <div className="page-header-left">
            <h1>Schedule & Calendar</h1>
            <p>Manage events and deadlines</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => {
              setForm({ title:'', description:'', start_time:'', end_time:'', reminder: false, location:'', group_id: currentUser?.group_id || '' });
              setShowModal(true);
            }}>
              <Plus size={16} /> Add Event
            </button>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          {/* Calendar */}
          <div className="calendar-container card" style={{ padding: '1rem' }}>
            <ReactCalendar
              value={selectedDate}
              onChange={(v) => setSelectedDate(v as Date)}
              tileContent={({ date }) => hasEvent(date) ? (
                <div style={{ width: 6, height: 6, background: 'var(--purple-400)', borderRadius: '50%', margin: '0 auto' }} />
              ) : null}
            />
          </div>

          {/* Events for selected date */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">
                {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{eventsOnDate.length} events</span>
            </div>
            {eventsOnDate.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <div className="empty-icon"><Calendar size={24}/></div>
                <h3>No events</h3>
                <p>No events scheduled for this day</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {eventsOnDate.map((ev: any) => (
                  <div key={ev.id} style={{
                    padding: '0.9rem',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--border-radius)',
                    borderLeft: '3px solid var(--purple-500)',
                  }}>
                    <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{ev.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {formatTime(ev.start_time)} {ev.end_time ? `→ ${formatTime(ev.end_time)}` : ''}
                    </div>
                    {ev.location && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>📍 {ev.location}</div>}
                    {ev.description && <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>{ev.description}</div>}
                    {ev.reminder && <span className="badge badge-info" style={{ marginTop: '0.4rem' }}>Reminder set</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* All upcoming events */}
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <span className="card-title">Upcoming Events</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {schedules.slice(0, 10).map((ev: any) => (
              <div key={ev.id} className="flex justify-between items-center" style={{ padding: '0.65rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{ev.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(ev.start_time).toLocaleDateString()} {formatTime(ev.start_time)}
                  </div>
                </div>
                <button className="btn btn-danger btn-sm btn-icon" onClick={async () => {
                  if (!confirm('Delete event?')) return;
                  await schedulesApi.delete(ev.id);
                  toast.success('Deleted');
                  fetchSchedules();
                }}><X size={13}/></button>
              </div>
            ))}
            {schedules.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No upcoming events</p>}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e: React.MouseEvent<HTMLDivElement>) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">New Event</span>
              <button className="close-btn" onClick={() => setShowModal(false)}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title*</label>
                  <input className="form-input" value={form.title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, title: e.target.value}))} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Start Time*</label>
                    <input className="form-input" type="datetime-local" value={form.start_time} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, start_time: e.target.value}))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Time</label>
                    <input className="form-input" type="datetime-local" value={form.end_time} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, end_time: e.target.value}))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input className="form-input" value={form.location} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, location: e.target.value}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((f: any) => ({...f, description: e.target.value}))} />
                </div>
                <label className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.reminder} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((f: any) => ({...f, reminder: e.target.checked}))} />
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Set reminder</span>
                </label>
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
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Event</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
