import React from 'react';
import { UserRole, Tenant } from '../types';
import {
  PlusCircle,
  FileText,
  Calendar,
  Users,
  UtensilsCrossed,
  FolderKanban,
  Carrot,
  Calculator,
  Layers,
  X,
  LogOut
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  userRole?: UserRole;
  activeTenant?: Tenant | null;
  isOpen?: boolean;
  onClose?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  userRole = 'ADMIN',
  activeTenant,
  isOpen = false,
  onClose,
  onLogout
}) => {
  const isStaffUser = userRole === 'USER';

  const navItems = [
    ...(!isStaffUser ? [{ id: 'new-quotation', label: 'New Proposal', icon: PlusCircle, primary: true }] : []),
    { id: 'quotations', label: 'Proposals', icon: FileText },
    { id: 'events', label: 'Events Calendar', icon: Calendar },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'menu', label: 'Menu & Recipes', icon: UtensilsCrossed },
    { id: 'menu-groups', label: 'Menu Groups', icon: FolderKanban },
    { id: 'ingredients', label: 'Ingredients', icon: Carrot },
    { id: 'cutlery', label: 'Cutlery & Tableware', icon: Layers },
    ...(!isStaffUser ? [{ id: 'costing', label: 'Costing & Margins', icon: Calculator }] : [])
  ];

  const logoSrc = activeTenant?.logo_path || '/caternex-icon.svg';
  const brandName = activeTenant?.name || 'CaterNex';
  const tagline = activeTenant?.tagline || 'Catering Platform';

  const handleSelect = (id: string) => {
    onNavigate(id);
    onClose?.();
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar-shell ${isOpen ? 'open' : ''}`}>
        {/* Brand Header */}
        <div style={{
          padding: '1rem 1rem',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <img
              src={logoSrc}
              alt={brandName}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                objectFit: 'cover',
                backgroundColor: '#F8FAFC',
                flexShrink: 0
              }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/caternex-icon.svg';
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '0.98rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {brandName}
              </div>
              <div style={{
                fontSize: '0.7rem',
                fontWeight: 500,
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {tagline}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav style={{
          padding: '0.85rem 0.65rem',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.2rem',
          overflowY: 'auto'
        }}>
          {navItems.map(item => {
            const isActive = currentView === item.id;
            const Icon = item.icon;

            if (item.primary) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.68rem 0.85rem',
                    minHeight: '42px',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid #0F172A',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    marginBottom: '0.6rem',
                    textAlign: 'left',
                    transition: 'opacity 0.15s ease'
                  }}
                >
                  <Icon size={17} color="#FFFFFF" />
                  <span style={{ flex: 1 }}>{item.label}</span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 0.85rem',
                  minHeight: '40px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.85rem',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  border: 'none',
                  backgroundColor: isActive ? '#F1F5F9' : 'transparent',
                  color: isActive ? '#0F172A' : '#475569',
                  textAlign: 'left',
                  transition: 'background-color 0.15s ease, color 0.15s ease'
                }}
              >
                <Icon size={17} color={isActive ? '#0F172A' : '#64748B'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div style={{
          padding: '0.75rem 0.85rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.72rem',
            color: 'var(--text-muted)'
          }}>
            <span style={{ fontWeight: 600, color: isStaffUser ? '#2563EB' : '#059669' }}>
              {isStaffUser ? 'Staff • View Only' : 'Admin Access'}
            </span>
            <span>CaterNex</span>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onLogout();
              }}
              className="btn btn-outline btn-sm"
              style={{
                width: '100%',
                justifyContent: 'center',
                color: '#DC2626',
                borderColor: '#FECACA',
                backgroundColor: '#FEF2F2'
              }}
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
