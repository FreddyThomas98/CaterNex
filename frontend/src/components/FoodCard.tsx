import React, { useState } from 'react';
import { MenuItem } from '../types';
import { Check, Plus, Flame, AlertCircle, Utensils } from 'lucide-react';

interface FoodCardProps {
  item: MenuItem;
  isSelected: boolean;
  onToggle: (item: MenuItem) => void;
  customQuantity?: number;
  onQuantityChange?: (qty: number) => void;
}

export const FoodCard: React.FC<FoodCardProps> = ({
  item,
  isSelected,
  onToggle,
  customQuantity = 1,
  onQuantityChange
}) => {
  const [imgError, setImgError] = useState(false);
  const isPerPerson = item.pricing_unit === 'PER_PERSON' || item.pricing_unit === 'PER_PLATE';

  const formatUnit = (unit: string) => {
    switch (unit) {
      case 'PER_PERSON': return '/ pax';
      case 'PER_PLATE': return '/ plate';
      case 'PER_KG': return '/ kg';
      case 'PER_EVENT': return '/ event';
      default: return `/${unit.toLowerCase()}`;
    }
  };

  return (
    <div
      onClick={() => onToggle(item)}
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        border: isSelected ? '1.5px solid #0F172A' : '1px solid var(--border-subtle)',
        boxShadow: isSelected ? '0 4px 12px rgba(15, 23, 42, 0.08)' : 'var(--shadow-xs)',
        cursor: 'pointer',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Dish Image */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: '108px',
        backgroundColor: '#F1F5F9',
        overflow: 'hidden'
      }}>
        {item.image_url && !imgError ? (
          <img
            src={item.image_url}
            alt={item.name}
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#94A3B8'
          }}>
            <Utensils size={24} />
          </div>
        )}

        {/* Badges */}
        <div style={{
          position: 'absolute',
          top: '6px',
          left: '6px',
          display: 'flex',
          gap: '0.25rem'
        }}>
          {item.service_type === 'LIVE_COUNTER' && (
            <span className="badge badge-live" style={{ fontSize: '0.62rem', padding: '0.12rem 0.4rem' }}>
              <Flame size={10} />
              LIVE
            </span>
          )}
          {item.is_seasonal === 1 && (
            <span className="badge badge-seasonal" style={{ fontSize: '0.62rem', padding: '0.12rem 0.4rem' }}>
              <AlertCircle size={10} />
              SEASONAL
            </span>
          )}
        </div>

        {/* Select Check Indicator */}
        <div style={{
          position: 'absolute',
          top: '6px',
          right: '6px',
          width: '26px',
          height: '26px',
          borderRadius: '50%',
          backgroundColor: isSelected ? '#0F172A' : 'rgba(255, 255, 255, 0.92)',
          border: isSelected ? '1.5px solid #FFFFFF' : '1px solid #CBD5E1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: isSelected ? '#FFFFFF' : '#475569'
        }}>
          {isSelected ? <Check size={14} strokeWidth={3} /> : <Plus size={14} />}
        </div>
      </div>

      {/* Body */}
      <div style={{
        padding: '0.65rem 0.75rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        flex: 1,
        gap: '0.4rem'
      }}>
        <div>
          <h4 style={{
            fontSize: '0.88rem',
            fontWeight: 700,
            color: 'var(--text-main)',
            lineHeight: 1.25
          }}>
            {item.name}
          </h4>
          {item.category_name && (
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
              {item.category_name}
            </div>
          )}
        </div>

        <div style={{
          paddingTop: '0.45rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.35rem',
          flexWrap: 'wrap'
        }}>
          {item.selling_price !== null ? (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.18rem' }} className="tabular-nums">
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
                ₹{item.selling_price}
              </span>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                {formatUnit(item.pricing_unit)}
              </span>
            </div>
          ) : (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Set rate</span>
          )}

          {!isPerPerson && isSelected && onQuantityChange && (
            <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Qty</span>
              <input
                type="number"
                min={1}
                value={customQuantity}
                onChange={(e) => onQuantityChange(Math.max(1, parseFloat(e.target.value) || 1))}
                style={{
                  width: '48px',
                  padding: '0.15rem 0.3rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  border: '1px solid #0F172A',
                  borderRadius: '6px',
                  textAlign: 'center'
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
