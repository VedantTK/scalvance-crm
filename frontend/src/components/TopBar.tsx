'use client';
import React from 'react';
import { Bell, Search, Plus } from 'lucide-react';
import { useAuth, getInitials } from '@/lib/auth';

interface TopBarProps {
  title: string;
}

export default function TopBar({ title }: TopBarProps) {
  const { user } = useAuth();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1 className="topbar-title">{title}</h1>
      </div>
      <div className="topbar-right">
        <div className="topbar-search">
          <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input placeholder="Search..." />
        </div>
        <button className="icon-btn" title="Notifications">
          <Bell size={16} />
          <span className="notification-dot" />
        </button>
        <div className="avatar avatar-lg" title={user?.full_name}>
          {user ? getInitials(user.full_name) : 'U'}
        </div>
      </div>
    </header>
  );
}
