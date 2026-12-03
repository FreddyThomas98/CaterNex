import React from 'react';
import { User, Tenant } from '../types';
import { LogOut, Menu, ShieldCheck, Eye } from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  activeTenant: Tenant | null;
  allTenants?: Tenant[];
  currentView?: string;
  onLogout: () => void;
  toggleSidebar?: () => void;
}

const VIEW_LABELS: Record<string, string> = {
  'new-quotation': 'New Proposal',
  quotations: 'Proposals',
  events: 'Events Calendar',
  clients: 'Clients',
  menu: 'Menu & Recipes',
  'menu-groups': 'Menu Groups',
  ingredients: 'Ingredients',
  cutlery: 'Cutlery & Tableware',
  costing: 'Costing & Margins'
};

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTenant,
  currentView,
  onLogout,
  toggleSidebar
}) => {
  const isAdmin = currentUser?.role === 'ADMIN';
  const pageLabel = (currentView && VIEW_LABELS[currentView]) || activeTenant?.name || 'CaterNex';

  return (
    <header className="top-navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={toggleSidebar}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div style={{ minWidth: 0 }}>
          <div style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.02rem',
            fontWeight: 700,
            color: 'var(--text-main)',
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {pageLabel}
          </div>
          <div style={{
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {activeTenant?.name || 'CaterNex'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
        <div
          className="hide-on-mobile"
          style={{
            alignItems: 'center',
            gap: '0.3rem',
            backgroundColor: isAdmin ? '#ECFDF5' : '#EFF6FF',
            color: isAdmin ? '#047857' : '#1D4ED8',
            border: `1px solid ${isAdmin ? '#A7F3D0' : '#BFDBFE'}`,
            padding: '0.22rem 0.6rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.72rem',
            fontWeight: 600
          }}
        >
          {isAdmin ? <ShieldCheck size={13} /> : <Eye size={13} />}
          <span>{isAdmin ? 'Admin' : 'Staff'}</span>
        </div>

        {currentUser && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span
              className="hide-on-mobile"
              style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}
            >
              {currentUser.full_name}
            </span>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="btn btn-outline btn-sm"
              style={{
                padding: '0.35rem 0.6rem',
                color: '#DC2626',
                borderColor: '#FECACA',
                backgroundColor: '#FEF2F2'
              }}
            >
              <LogOut size={14} />
              <span className="hide-on-mobile">Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
