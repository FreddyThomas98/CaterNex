import React from 'react';
import { UserRole } from '../types';
import {
  PlusCircle,
  FileText,
  UtensilsCrossed,
  Calendar,
  Menu,
  Users
} from 'lucide-react';

interface MobileBottomNavProps {
  currentView: string;
  userRole: UserRole;
  onNavigate: (view: string) => void;
  onOpenMore: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  userRole,
  onNavigate,
  onOpenMore
}) => {
  const isStaff = userRole === 'USER';

  const tabs = isStaff
    ? [
        { id: 'quotations', label: 'Proposals', icon: FileText },
        { id: 'events', label: 'Events', icon: Calendar },
        { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
        { id: 'clients', label: 'Clients', icon: Users },
        { id: '__more__', label: 'More', icon: Menu }
      ]
    : [
        { id: 'new-quotation', label: 'Quote', icon: PlusCircle },
        { id: 'quotations', label: 'Proposals', icon: FileText },
        { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
        { id: 'events', label: 'Events', icon: Calendar },
        { id: '__more__', label: 'More', icon: Menu }
      ];

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      {tabs.map(tab => {
        const Icon = tab.icon;
        const isActive =
          tab.id === currentView ||
          (tab.id === 'menu' && (currentView === 'menu-groups' || currentView === 'ingredients'));

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => (tab.id === '__more__' ? onOpenMore() : onNavigate(tab.id))}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.2rem',
              border: 'none',
              background: 'transparent',
              color: isActive ? '#0F172A' : '#64748B',
              fontSize: '0.68rem',
              fontWeight: isActive ? 700 : 500,
              cursor: 'pointer',
              padding: '0.35rem 0.25rem',
              position: 'relative'
            }}
          >
            {isActive && (
              <span
                style={{
                  position: 'absolute',
                  top: 0,
                  left: '26%',
                  right: '26%',
                  height: '2.5px',
                  borderRadius: '0 0 4px 4px',
                  backgroundColor: '#0F172A'
                }}
              />
            )}
            <Icon size={20} strokeWidth={isActive ? 2.25 : 1.8} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
