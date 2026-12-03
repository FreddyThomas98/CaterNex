import React, { useState, useMemo } from 'react';
import { MenuGroup, MenuItem, Category } from '../types';
import { api } from '../services/api';
import {
  Plus, Search, Edit3, Trash2, Check, X, FolderKanban, UtensilsCrossed, AlertCircle
} from 'lucide-react';

interface MenuGroupsPanelProps {
  groups: MenuGroup[];
  menuItems: MenuItem[];
  categories: Category[];
  isReadOnly?: boolean;
  onRefresh: () => Promise<void>;
}

export const MenuGroupsPanel: React.FC<MenuGroupsPanelProps> = ({
  groups,
  menuItems,
  categories,
  isReadOnly = false,
  onRefresh
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<MenuGroup | null>(null);

  // Modal Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pricingMode, setPricingMode] = useState<'SUM_OF_DISHES' | 'FIXED_PRICE'>('SUM_OF_DISHES');
  const [fixedPrice, setFixedPrice] = useState<string>('');
  const [selectedDishIds, setSelectedDishIds] = useState<number[]>([]);
  const [dishSearch, setDishSearch] = useState('');
  const [dishCatFilter, setDishCatFilter] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete confirmation modal
  const [groupToDelete, setGroupToDelete] = useState<MenuGroup | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q) ||
        g.items.some((it) => it.name.toLowerCase().includes(q))
    );
  }, [groups, search]);

  const filteredDishesForPicker = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (dishCatFilter && item.category_id !== dishCatFilter) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, dishSearch, dishCatFilter]);

  const selectedDishes = useMemo(() => {
    const map = new Map(menuItems.map((m) => [m.id, m]));
    return selectedDishIds.map((id) => map.get(id)).filter(Boolean) as MenuItem[];
  }, [selectedDishIds, menuItems]);

  const sumOfSelectedDishes = useMemo(
    () => selectedDishes.reduce((sum, item) => sum + (item.selling_price || 0), 0),
    [selectedDishes]
  );

  const openCreateModal = () => {
    setEditingGroup(null);
    setName('');
    setDescription('');
    setPricingMode('SUM_OF_DISHES');
    setFixedPrice('');
    setSelectedDishIds([]);
    setDishSearch('');
    setDishCatFilter(null);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (group: MenuGroup) => {
    setEditingGroup(group);
    setName(group.name);
    setDescription(group.description || '');
    setPricingMode(group.pricing_mode || 'SUM_OF_DISHES');
    setFixedPrice(group.fixed_price != null ? String(group.fixed_price) : '');
    setSelectedDishIds(group.menu_item_ids || group.items.map((i) => i.id));
    setDishSearch('');
    setDishCatFilter(null);
    setFormError('');
    setIsModalOpen(true);
  };

  const toggleDish = (id: number) => {
    setSelectedDishIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter a menu group name (e.g. Biriyani, Kerala Sadhya).');
      return;
    }
    if (selectedDishIds.length === 0) {
      setFormError('Select at least one dish to include in this group.');
      return;
    }
    const parsedFixed = pricingMode === 'FIXED_PRICE' ? parseFloat(fixedPrice) : null;
    if (pricingMode === 'FIXED_PRICE' && (isNaN(parsedFixed as number) || (parsedFixed as number) <= 0)) {
      setFormError('Please enter a valid fixed price per person.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        pricing_mode: pricingMode,
        fixed_price: pricingMode === 'FIXED_PRICE' ? parsedFixed : null,
        pricing_unit: 'PER_PERSON',
        menu_item_ids: selectedDishIds
      };
      if (editingGroup) {
        await api.updateMenuGroup(editingGroup.id, payload);
      } else {
        await api.createMenuGroup(payload);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save menu group');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!groupToDelete) return;
    setDeleting(true);
    try {
      await api.deleteMenuGroup(groupToDelete.id);
      setGroupToDelete(null);
      await onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to delete menu group');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Menu Groups</h1>
          <p className="page-subtitle">
            Bundle dishes into customizable sets like Kerala Sadhya, Biriyani, or North Indian for one-tap quoting.
          </p>
        </div>

        {!isReadOnly && (
          <button type="button" onClick={openCreateModal} className="btn btn-primary btn-sm">
            <Plus size={16} />
            <span>New Menu Group</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        backgroundColor: '#FFFFFF',
        border: '1px solid var(--border-medium)',
        borderRadius: 'var(--radius-md)',
        padding: '0.5rem 0.85rem',
        marginBottom: '1rem',
        maxWidth: '420px'
      }}>
        <Search size={16} color="var(--text-muted)" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search groups or dishes..."
          style={{
            border: 'none',
            outline: 'none',
            background: 'transparent',
            width: '100%',
            fontSize: '0.875rem',
            color: 'var(--text-main)'
          }}
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Empty State */}
      {filteredGroups.length === 0 ? (
        <div
          className="luxury-card"
          style={{
            padding: '2.5rem 1.25rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.65rem'
          }}
        >
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            backgroundColor: '#F1F5F9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#475569'
          }}>
            <FolderKanban size={24} />
          </div>
          <h3 style={{ fontSize: '1.05rem', color: 'var(--text-main)' }}>
            {groups.length === 0 ? 'No Menu Groups Yet' : 'No Matching Groups'}
          </h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', maxWidth: '380px' }}>
            {groups.length === 0
              ? 'Create reusable groups like "Biriyani" (Dhum Biriyani, Pickle, Raita) or "Kerala Sadhya" to add complete menus to proposals in one tap.'
              : 'Try a different search term or create a new menu group.'}
          </p>
          {!isReadOnly && groups.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="btn btn-primary btn-sm"
              style={{ marginTop: '0.35rem' }}
            >
              <Plus size={15} />
              <span>Create First Group</span>
            </button>
          )}
        </div>
      ) : (
        <div className="cards-grid">
          {filteredGroups.map((group) => (
            <div
              key={group.id}
              className="luxury-card"
              style={{
                padding: '1.1rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.85rem'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {group.name}
                    </h3>
                    {group.description && (
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        {group.description}
                      </p>
                    )}
                  </div>
                  <span className="badge badge-emerald" style={{ flexShrink: 0 }}>
                    {group.item_count} {group.item_count === 1 ? 'dish' : 'dishes'}
                  </span>
                </div>

                {/* Dish Chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.75rem' }}>
                  {group.items.map((it) => (
                    <span
                      key={it.id}
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 500,
                        color: 'var(--text-secondary)',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid var(--border-subtle)',
                        padding: '0.2rem 0.55rem',
                        borderRadius: 'var(--radius-full)'
                      }}
                    >
                      {it.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer: Price & Actions */}
              <div style={{
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                    {group.pricing_mode === 'FIXED_PRICE' ? 'Fixed Bundle Rate' : 'Sum of Dishes'}
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }} className="tabular-nums">
                    ₹{(group.effective_price || 0).toLocaleString()}
                    <span style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-muted)' }}> / pax</span>
                  </div>
                </div>

                {!isReadOnly && (
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      onClick={() => openEditModal(group)}
                      className="btn btn-outline btn-sm"
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroupToDelete(group)}
                      className="btn btn-danger-soft btn-sm"
                      aria-label={`Delete ${group.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MENU GROUP MODAL */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '580px', padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FFFFFF',
              flexShrink: 0
            }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {editingGroup ? 'Edit Menu Group' : 'Create Menu Group'}
                </h3>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Group dishes together so they can be added to proposals in one tap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  border: 'none',
                  background: '#F1F5F9',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
              <div style={{ padding: '1.1rem 1.25rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {formError && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#B91C1C',
                    fontSize: '0.8125rem'
                  }}>
                    <AlertCircle size={15} />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                    Group Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Biriyani, Kerala Sadhya, North Indian"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                    Description (Optional)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Traditional Malabar Dum Biriyani combo with sides"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {/* Pricing Mode */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    Pricing Mode
                  </label>
                  <div className="responsive-grid-2">
                    <button
                      type="button"
                      onClick={() => setPricingMode('SUM_OF_DISHES')}
                      style={{
                        padding: '0.6rem 0.75rem',
                        borderRadius: 'var(--radius-md)',
                        border: `1.5px solid ${pricingMode === 'SUM_OF_DISHES' ? '#0F172A' : 'var(--border-subtle)'}`,
                        backgroundColor: pricingMode === 'SUM_OF_DISHES' ? '#F8FAFC' : '#FFFFFF',
                        textAlign: 'left',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        Auto-Sum of Dishes
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        ₹{sumOfSelectedDishes.toLocaleString()} / pax ({selectedDishes.length} dishes)
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPricingMode('FIXED_PRICE')}
                      style={{
                        padding: '0.6rem 0.75rem',
                        borderRadius: 'var(--radius-md)',
                        border: `1.5px solid ${pricingMode === 'FIXED_PRICE' ? '#0F172A' : 'var(--border-subtle)'}`,
                        backgroundColor: pricingMode === 'FIXED_PRICE' ? '#F8FAFC' : '#FFFFFF',
                        textAlign: 'left',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        Fixed Group Price
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Set a single flat ₹ / pax rate
                      </div>
                    </button>
                  </div>

                  {pricingMode === 'FIXED_PRICE' && (
                    <div style={{ marginTop: '0.6rem' }}>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        className="form-control"
                        placeholder="Enter fixed bundle rate per person (₹)"
                        value={fixedPrice}
                        onChange={(e) => setFixedPrice(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {/* Selected Dishes Preview Chips */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Dishes in Group ({selectedDishes.length} Selected)
                    </label>
                    {selectedDishes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDishIds([])}
                        style={{ border: 'none', background: 'none', fontSize: '0.74rem', color: '#DC2626', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {selectedDishes.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.65rem' }}>
                      {selectedDishes.map((d) => (
                        <span
                          key={d.id}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            backgroundColor: '#0F172A',
                            color: '#FFFFFF',
                            padding: '0.25rem 0.55rem',
                            borderRadius: 'var(--radius-full)'
                          }}
                        >
                          <span>{d.name}</span>
                          <button
                            type="button"
                            onClick={() => toggleDish(d.id)}
                            style={{ border: 'none', background: 'none', color: '#CBD5E1', cursor: 'pointer', display: 'flex', padding: 0 }}
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Dish Search + Category Filter */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.55rem' }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      border: '1px solid var(--border-medium)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.45rem 0.75rem',
                      backgroundColor: '#FFFFFF'
                    }}>
                      <Search size={15} color="var(--text-muted)" />
                      <input
                        type="text"
                        placeholder="Search dishes to add (e.g. Biriyani, Pickle, Raita)..."
                        value={dishSearch}
                        onChange={(e) => setDishSearch(e.target.value)}
                        style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.84rem' }}
                      />
                    </div>

                    <div className="scroll-x-pills">
                      <button
                        type="button"
                        onClick={() => setDishCatFilter(null)}
                        className={`cat-pill ${dishCatFilter === null ? 'active' : ''}`}
                        style={{ padding: '0.3rem 0.7rem', minHeight: '30px', fontSize: '0.75rem' }}
                      >
                        All
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setDishCatFilter(cat.id)}
                          className={`cat-pill ${dishCatFilter === cat.id ? 'active' : ''}`}
                          style={{ padding: '0.3rem 0.7rem', minHeight: '30px', fontSize: '0.75rem' }}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Selectable Dishes List */}
                  <div style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    backgroundColor: '#FFFFFF'
                  }}>
                    {filteredDishesForPicker.length === 0 ? (
                      <div style={{ padding: '1.25rem', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        No dishes found. Add dishes in the Dishes tab first.
                      </div>
                    ) : (
                      filteredDishesForPicker.map((dish) => {
                        const checked = selectedDishIds.includes(dish.id);
                        return (
                          <button
                            key={dish.id}
                            type="button"
                            onClick={() => toggleDish(dish.id)}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '0.65rem',
                              padding: '0.6rem 0.85rem',
                              border: 'none',
                              borderBottom: '1px solid var(--border-subtle)',
                              backgroundColor: checked ? '#F8FAFC' : '#FFFFFF',
                              cursor: 'pointer',
                              textAlign: 'left'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                              <div style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '6px',
                                border: `1.5px solid ${checked ? '#0F172A' : '#CBD5E1'}`,
                                backgroundColor: checked ? '#0F172A' : '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}>
                                {checked && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{
                                  fontSize: '0.84rem',
                                  fontWeight: checked ? 700 : 500,
                                  color: 'var(--text-main)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {dish.name}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                  {dish.category_name || 'Menu'}
                                </div>
                              </div>
                            </div>

                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', flexShrink: 0 }} className="tabular-nums">
                              ₹{(dish.selling_price || 0).toLocaleString()}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div style={{
                padding: '0.85rem 1.25rem',
                borderTop: '1px solid var(--border-subtle)',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                gap: '0.6rem',
                flexShrink: 0
              }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline" style={{ flex: 1 }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary" style={{ flex: 1.4 }}>
                  <UtensilsCrossed size={15} />
                  <span>{saving ? 'Saving...' : editingGroup ? 'Update Group' : 'Save Menu Group'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {groupToDelete && (
        <div className="modal-backdrop" onClick={() => setGroupToDelete(null)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '400px', padding: '1.5rem', textAlign: 'center' }}
          >
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.45rem' }}>Delete "{groupToDelete.name}"?</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              This removes the menu group only. Your individual dishes and recipes will remain untouched.
            </p>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="button" onClick={() => setGroupToDelete(null)} className="btn btn-outline" style={{ flex: 1 }}>
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="btn btn-danger-soft"
                style={{ flex: 1, fontWeight: 700 }}
              >
                {deleting ? 'Deleting...' : 'Delete Group'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
