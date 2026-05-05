'use client';
import React, { useEffect, useState } from 'react';
import TopBar from '@/components/TopBar';
import { useAuth } from '@/lib/auth';
import { paymentsApi, clientsApi, tasksApi } from '@/lib/api';
import {
  Users, DollarSign, CheckSquare, TrendingUp,
  ArrowUpRight, Clock, AlertCircle, CheckCircle2, Zap, Plus
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import Link from 'next/link';

interface FinanceSummary {
  total_revenue: number;
  pending_amount: number;
  overdue_amount: number;
  paid_count: number;
  pending_count: number;
  overdue_count: number;
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatCurrency(n: number) {
  if (n >= 1000) return `$${(n/1000).toFixed(1)}k`;
  return `$${n.toFixed(0)}`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [clientsTotal, setClientsTotal] = useState(0);
  const [tasksTotal, setTasksTotal] = useState(0);
  const [tasksByStatus, setTasksByStatus] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);

  useEffect(() => {
    paymentsApi.summary().then((r: any) => setSummary(r.data)).catch(() => {});
    clientsApi.list({ limit: 1 }).then((r: any) => setClientsTotal(r.data.total)).catch(() => {});
    tasksApi.list({ limit: 100 }).then((r: any) => {
      setTasksTotal(r.data.total);
      const tasks = r.data.tasks;
      const counts: Record<string, number> = { pending: 0, in_progress: 0, completed: 0, cancelled: 0 };
      tasks.forEach((t: any) => { counts[t.status] = (counts[t.status] || 0) + 1; });
      setTasksByStatus([
        { name: 'Pending', value: counts.pending, color: '#f59e0b' },
        { name: 'In Progress', value: counts.in_progress, color: '#3b82f6' },
        { name: 'Completed', value: counts.completed, color: '#10b981' },
        { name: 'Cancelled', value: counts.cancelled, color: '#ef4444' },
      ]);
    }).catch(() => {});
    paymentsApi.list({ limit: 5 }).then((r: any) => setRecentPayments(r.data.payments)).catch(() => {});
  }, []);

  // Simulated monthly revenue for chart
  const revenueData = MONTHS.slice(0, 6).map((m, i) => ({
    month: m,
    revenue: Math.floor(Math.random() * 15000 + 8000),
    pending: Math.floor(Math.random() * 5000 + 2000),
  }));

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatCurrency(summary?.total_revenue || 0),
      icon: DollarSign,
      colorClass: 'green',
      change: '+12.5%',
      up: true,
    },
    {
      label: 'Total Clients',
      value: clientsTotal,
      icon: Users,
      colorClass: 'purple',
      change: '+3 this month',
      up: true,
    },
    {
      label: 'Total Tasks',
      value: tasksTotal,
      icon: CheckSquare,
      colorClass: 'blue',
      change: 'Active tasks',
      up: true,
    },
    {
      label: 'Overdue Payments',
      value: formatCurrency(summary?.overdue_amount || 0),
      icon: AlertCircle,
      colorClass: 'red',
      change: `${summary?.overdue_count || 0} invoices`,
      up: false,
    },
  ];

  return (
    <>
      <TopBar title="Dashboard" />
      <div className="page-content">
        {/* Hero Banner */}
        <div className="hero-banner">
          <div className="hero-content">
            <h1 className="hero-title">Welcome back, {user?.full_name?.split(' ')[0]} 👋</h1>
            <p className="hero-subtitle">Here's what's happening with your business today.</p>
            <div className="hero-actions">
              <Link href="/clients" className="btn btn-secondary">
                <Plus size={16} /> Add Client
              </Link>
              <Link href="/tasks" className="btn btn-secondary">
                <CheckSquare size={16} /> New Task
              </Link>
            </div>
          </div>
        </div>

        <div className="grid-4 mb-6">
          {kpis.map((kpi: any) => (
            <div key={kpi.label} className="kpi-card">
              <div className={`kpi-icon ${kpi.colorClass}`}>
                <kpi.icon size={22} />
              </div>
              <div className="kpi-value">{kpi.value}</div>
              <div className="kpi-label">{kpi.label}</div>
              <div className={`kpi-change ${kpi.up ? 'up' : 'down'}`}>
                <ArrowUpRight size={11} style={{ transform: kpi.up ? 'none' : 'rotate(90deg)' }} />
                {kpi.change}
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid-2 mb-6">
          {/* Revenue Chart */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Revenue Overview</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Last 6 months</span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v: number) => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#8b5cf6" fill="url(#colorRevenue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Task Status Donut */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Task Status</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>All tasks</span>
            </div>
            {tasksByStatus.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={tasksByStatus} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" paddingAngle={3}>
                    {tasksByStatus.map((entry: any, i: number) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No tasks yet</p>
              </div>
            )}
            <div className="flex gap-3" style={{ flexWrap: 'wrap', marginTop: '0.5rem' }}>
              {tasksByStatus.map((s: any) => (
                <div key={s.name} className="flex items-center gap-1" style={{ fontSize: '0.75rem' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
                  <span style={{ color: 'var(--text-muted)' }}>{s.name}</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Finance Summary & Recent Payments */}
        <div className="grid-2 mb-6">
          {/* Finance Summary */}
          {summary && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">Payment Summary</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {[
                  { label: 'Total Revenue', value: summary.total_revenue, count: summary.paid_count, color: '#10b981' },
                  { label: 'Pending', value: summary.pending_amount, count: summary.pending_count, color: '#f59e0b' },
                  { label: 'Overdue', value: summary.overdue_amount, count: summary.overdue_count, color: '#ef4444' },
                ].map((item: any) => (
                  <div key={item.label}>
                    <div className="flex justify-between mb-1">
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{item.label} ({item.count})</span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700, color: item.color }}>${item.value.toLocaleString()}</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--bg-input)', borderRadius: 3 }}>
                      <div style={{
                        height: '100%',
                        borderRadius: 3,
                        background: item.color,
                        width: `${Math.min(100, (item.value / (summary.total_revenue || 1)) * 100)}%`,
                        transition: 'width 0.5s ease',
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Payments */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Recent Invoices</span>
              <Link href="/finance" className="btn btn-ghost btn-sm">View All</Link>
            </div>
            {recentPayments.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {recentPayments.map((p: any) => (
                  <div key={p.id} className="flex justify-between items-center" style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{p.invoice_number}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{p.currency}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>${Number(p.amount).toLocaleString()}</span>
                      <span className={`badge badge-${p.status}`}>{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No payments yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
