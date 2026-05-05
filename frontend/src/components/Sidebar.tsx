'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth, getInitials } from '@/lib/auth';
import {
  LayoutDashboard, Users, DollarSign, CheckSquare, Calendar,
  Settings, Shield, Database, UserCircle, LogOut, Zap, Layers
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/clients', icon: UserCircle, label: 'Clients' },
  { href: '/finance', icon: DollarSign, label: 'Finance' },
  { href: '/employees', icon: Users, label: 'Employees' },
  { href: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { href: '/schedule', icon: Calendar, label: 'Schedule' },
];

const adminItems = [
  { href: '/admin', icon: Shield, label: 'Admin Panel' },
  { href: '/admin/groups', icon: Layers, label: 'Groups' },
  { href: '/admin/backup', icon: Database, label: 'Backup' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'superadmin' || user?.role === 'admin';

  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Zap size={20} color="white" />
        </div>
        <span className="sidebar-logo-text">NexusCRM</span>
      </Link>

      <nav className="sidebar-nav">
        <div className="sidebar-section-title">Main Menu</div>
        {navItems.map(({ href, icon: Icon, label }: any) => (
          <Link
            key={href}
            href={href}
            className={`sidebar-item ${pathname === href || pathname.startsWith(href + '/') ? 'active' : ''}`}
          >
            <Icon className="sidebar-icon" size={18} />
            {label}
          </Link>
        ))}

        {isAdmin && (
          <>
            <div className="sidebar-section-title" style={{ marginTop: '1rem' }}>Administration</div>
            {adminItems.map(({ href, icon: Icon, label }: any) => (
              <Link
                key={href}
                href={href}
                className={`sidebar-item ${pathname === href ? 'active' : ''}`}
              >
                <Icon className="sidebar-icon" size={18} />
                {label}
              </Link>
            ))}
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user" onClick={logout} title="Logout">
          <div className="avatar">
            {user ? getInitials(user.full_name) : 'U'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.full_name || 'Loading...'}</div>
            <div className="sidebar-user-role">{user?.role}</div>
          </div>
          <LogOut size={16} style={{ color: 'var(--text-muted)', marginLeft: 'auto', flexShrink: 0 }} />
        </div>
      </div>
    </aside>
  );
}
