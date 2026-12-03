import React, { useState, useEffect, useRef } from 'react';
import {
  MenuItem,
  MenuGroup,
  Category,
  Client,
  CateringEvent,
  UserRole,
  CompanySettings,
  CutleryItem,
  CutleryMasterItem
} from '../types';
import { api } from '../services/api';
import { FoodCard } from '../components/FoodCard';
import { CategoryTabs } from '../components/CategoryTabs';
import { QuotationReviewModal } from '../components/QuotationReviewModal';
import {
  Search,
  Plus,
  UserPlus,
  Check,
  X,
  Download,
  Sparkles,
  RotateCcw,
  Utensils,
  Trash2,
  PlusCircle,
  RefreshCw,
  Layers,
  FolderKanban,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  ShoppingBag
} from 'lucide-react';

export interface ProposalCutleryItem extends CutleryItem {
  is_selected: boolean;
  master_id?: number;
  calculation_type?: 'PER_GUEST' | 'FIXED';
  default_ratio?: number;
}

interface SelectedProposalItem {
  item: MenuItem;
  quantity: number;
  menuGroupName?: string | null;
}

interface NewQuotationProps {
  userRole: UserRole;
  editQuotationId?: number | null;
  onQuotationSaved?: (quotationId: number) => void;
  onResetEdit?: () => void;
}

export const NewQuotation: React.FC<NewQuotationProps> = ({
  editQuotationId,
  onQuotationSaved,
  onResetEdit
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuGroups, setMenuGroups] = useState<MenuGroup[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [events, setEvents] = useState<CateringEvent[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [cutleryMaster, setCutleryMaster] = useState<CutleryMasterItem[]>([]);

  // Proposal State
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [directClientName, setDirectClientName] = useState<string>('');
  const [directClientPhone, setDirectClientPhone] = useState<string>('');
  const [directClientAddress, setDirectClientAddress] = useState<string>('');
  const [editingEventId, setEditingEventId] = useState<number | null>(null);

  const [guestCount, setGuestCount] = useState<number>(300);
  const [selectedItems, setSelectedItems] = useState<{ [id: number]: SelectedProposalItem }>({});
  const [cutleryItems, setCutleryItems] = useState<ProposalCutleryItem[]>([]);
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [taxPercentage, setTaxPercentage] = useState<number>(5.0);

  // Builder Tab: 'GROUPS' | 'DISHES' | 'CUTLERY'
  const [builderTab, setBuilderTab] = useState<'GROUPS' | 'DISHES' | 'CUTLERY'>('DISHES');
  const [expandedGroupId, setExpandedGroupId] = useState<number | null>(null);
  const [groupDraftSelection, setGroupDraftSelection] = useState<Record<number, number[]>>({});
  const [groupSearch, setGroupSearch] = useState('');

  // Collapsible details card (open on desktop, collapsed by default on mobile)
  const [detailsOpen, setDetailsOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  // Mobile bottom-sheet summary
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // Filters
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [isAddCutleryModalOpen, setIsAddCutleryModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingQuotationId, setEditingQuotationId] = useState<number | null>(editQuotationId || null);
  const [createdQuotationId, setCreatedQuotationId] = useState<number | null>(null);
  const [createdQuotationNumber, setCreatedQuotationNumber] = useState<string>('QT-2026-000001');

  // Proposal Event & Client Setup
  const [proposalEventType, setProposalEventType] = useState<string>('');
  const [customEventType, setCustomEventType] = useState<string>('');
  const [proposalEventDate, setProposalEventDate] = useState<string>('');
  const [proposalEventVenue, setProposalEventVenue] = useState<string>('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  // New Client Modal Form
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');

  // New Cutlery Modal Form
  const [newCutleryName, setNewCutleryName] = useState('');
  const [newCutleryCat, setNewCutleryCat] = useState('Plates & Dinnerware');
  const [newCutleryQty, setNewCutleryQty] = useState<number>(300);
  const [newCutleryUnitCost, setNewCutleryUnitCost] = useState<number>(5.0);
  const [newCutleryIncluded, setNewCutleryIncluded] = useState<number>(1);

  const quotationLoadedIdRef = useRef<number | null>(null);

  const buildCutleryFromMaster = (masterList: CutleryMasterItem[], guests: number): ProposalCutleryItem[] => {
    return masterList.map((m) => {
      const qty =
        m.calculation_type === 'PER_GUEST'
          ? Math.ceil(guests * m.default_ratio)
          : Math.ceil(m.default_ratio);
      const unitCost = m.default_unit_cost || 0;
      return {
        master_id: m.id,
        cutlery_name: m.name,
        category: m.category || 'Tableware',
        calculation_type: m.calculation_type,
        default_ratio: m.default_ratio,
        quantity: qty,
        unit_cost: unitCost,
        total_cost: Math.round(qty * unitCost),
        is_included: 1,
        is_selected: false
      };
    });
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, items, cls, evts, sett, cutMaster, groups] = await Promise.all([
          api.getCategories(),
          api.getMenuItems({ active_only: true }),
          api.getClients(),
          api.getEvents(),
          api.getSettings(),
          api.getCutleryMaster(),
          api.getMenuGroups(true).catch(() => [] as MenuGroup[])
        ]);
        setCategories(cats);
        setMenuItems(items);
        setClients(cls);
        setEvents(evts);
        setSettings(sett);
        setCutleryMaster(cutMaster);
        setMenuGroups(groups);

        if (groups.length > 0 && !editQuotationId) {
          setBuilderTab('GROUPS');
        }

        if (!editQuotationId) {
          setSelectedClientId(null);
          setDirectClientName('');
          setDirectClientPhone('');
          setDirectClientAddress('');
          setEditingEventId(null);
          setSelectedItems({});
          setProposalEventType('');
          setCustomEventType('');
          setProposalEventDate('');
          setProposalEventVenue('');
          setCutleryItems(buildCutleryFromMaster(cutMaster, 300));
        }
      } catch (err) {
        console.error('Error fetching data', err);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (editQuotationId) {
      setEditingQuotationId(editQuotationId);
    } else {
      setEditingQuotationId(null);
      quotationLoadedIdRef.current = null;
    }
  }, [editQuotationId]);

  useEffect(() => {
    if (!editingQuotationId) return;
    if (quotationLoadedIdRef.current === editingQuotationId) return;

    const loadEditingQuotation = async () => {
      try {
        const q = await api.getQuotation(editingQuotationId);
        quotationLoadedIdRef.current = editingQuotationId;
        setCreatedQuotationId(q.id);
        setCreatedQuotationNumber(q.quotation_number);
        const gCount = q.guest_count || 100;
        setGuestCount(gCount);
        setSelectedClientId(q.client_id || null);
        setEditingEventId(q.event_id || null);

        setDirectClientName(q.client?.name || q.client_name || '');
        setDirectClientPhone(q.client?.phone || q.client_phone || '');
        setDirectClientAddress(q.client?.address || q.client_address || '');

        setProposalEventType(q.event?.event_type || q.event_type || '');
        setProposalEventDate(q.event?.event_date || q.event_date || '');
        setProposalEventVenue(q.event?.venue || q.venue || '');
        setDiscountType(q.discount_type || 'PERCENTAGE');
        setDiscountValue(q.discount_value || 0);
        setTaxPercentage(q.tax_percentage !== undefined ? q.tax_percentage : 5.0);

        const itemMap: { [id: number]: SelectedProposalItem } = {};
        if (q.items && q.items.length > 0) {
          q.items.forEach((qi) => {
            const found = menuItems.find(
              (m) =>
                m.id === qi.menu_item_id ||
                m.name.toLowerCase() === qi.item_name_snapshot.toLowerCase()
            );
            const menuItem: MenuItem = found
              ? { ...found, selling_price: qi.selling_price_snapshot }
              : {
                  id: qi.menu_item_id || Math.floor(Math.random() * 100000),
                  name: qi.item_name_snapshot,
                  category_name: qi.category_snapshot || 'Menu Selection',
                  service_type: (qi.service_type_snapshot as any) || 'STANDARD',
                  pricing_unit: (qi.pricing_unit_snapshot as any) || 'PER_PERSON',
                  selling_price: qi.selling_price_snapshot,
                  is_demo_price: 0,
                  is_seasonal: 0,
                  is_active: 1,
                  display_order: 0
                };
            itemMap[menuItem.id] = {
              item: menuItem,
              quantity: qi.quantity || 1,
              menuGroupName: qi.menu_group_name || null
            };
          });
        }
        setSelectedItems(itemMap);

        if (q.cutlery && q.cutlery.length > 0) {
          const savedMap = new Map<string, CutleryItem>(
            q.cutlery.map((c) => [c.cutlery_name.toLowerCase(), c])
          );
          const merged: ProposalCutleryItem[] = cutleryMaster.map((m) => {
            const saved = savedMap.get(m.name.toLowerCase());
            if (saved) {
              savedMap.delete(m.name.toLowerCase());
              return {
                ...saved,
                master_id: m.id,
                calculation_type: m.calculation_type,
                default_ratio: m.default_ratio,
                is_selected: true
              };
            } else {
              const qty =
                m.calculation_type === 'PER_GUEST'
                  ? Math.ceil(gCount * m.default_ratio)
                  : Math.ceil(m.default_ratio);
              return {
                master_id: m.id,
                cutlery_name: m.name,
                category: m.category,
                calculation_type: m.calculation_type,
                default_ratio: m.default_ratio,
                quantity: qty,
                unit_cost: m.default_unit_cost,
                total_cost: Math.round(qty * m.default_unit_cost),
                is_included: 1,
                is_selected: false
              };
            }
          });
          savedMap.forEach((saved) => {
            merged.push({ ...saved, is_selected: true });
          });
          setCutleryItems(merged);
        } else if (cutleryMaster.length > 0) {
          setCutleryItems(buildCutleryFromMaster(cutleryMaster, gCount));
        }
      } catch (err) {
        console.error('Failed to load quotation for editing', err);
      }
    };
    loadEditingQuotation();
  }, [editingQuotationId, cutleryMaster.length, menuItems.length]);

  const handleResyncCutlery = (newCount: number) => {
    setCutleryItems((prev) =>
      prev.map((item) => {
        const master = cutleryMaster.find(
          (m) => m.id === item.master_id || m.name.toLowerCase() === item.cutlery_name.toLowerCase()
        );
        const calcType = item.calculation_type || master?.calculation_type || 'PER_GUEST';
        const ratio = item.default_ratio || master?.default_ratio || 1.0;
        if (calcType === 'PER_GUEST') {
          const qty = Math.ceil(newCount * ratio);
          return { ...item, quantity: qty, total_cost: Math.round(qty * item.unit_cost) };
        }
        return item;
      })
    );
  };

  const handleStartFromScratch = () => {
    quotationLoadedIdRef.current = null;
    setSelectedClientId(null);
    setDirectClientName('');
    setDirectClientPhone('');
    setDirectClientAddress('');
    setEditingEventId(null);
    setProposalEventType('');
    setCustomEventType('');
    setProposalEventDate('');
    setProposalEventVenue('');
    setSelectedItems({});
    setGuestCount(100);
    setCutleryItems(buildCutleryFromMaster(cutleryMaster, 100));
    setDiscountValue(0);
    setCreatedQuotationId(null);
    setEditingQuotationId(null);
    if (onResetEdit) onResetEdit();
  };

  const activeClient = clients.find((c) => c.id === selectedClientId) || null;
  const activeEvent = events.find((e) => e.client_id === selectedClientId) || null;

  const effectiveEventType = proposalEventType === 'Custom' ? customEventType : proposalEventType;
  const effectiveEventDate = proposalEventDate;
  const effectiveVenue = proposalEventVenue;

  const handleToggleItem = (item: MenuItem) => {
    setSelectedItems((prev) => {
      const copy = { ...prev };
      if (copy[item.id]) {
        delete copy[item.id];
      } else {
        copy[item.id] = {
          item,
          quantity: item.pricing_unit === 'PER_KG' ? 10 : 1,
          menuGroupName: null
        };
      }
      return copy;
    });
  };

  const handleRemoveItem = (itemId: number) => {
    setSelectedItems((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
  };

  // Add a Menu Group (full or customized subset of dishes)
  const handleAddMenuGroup = (group: MenuGroup, subsetIds?: number[]) => {
    const targetDishes = subsetIds
      ? group.items.filter((it) => subsetIds.includes(it.id))
      : group.items;

    if (targetDishes.length === 0) return;

    // If FIXED_PRICE and full group selected, proportionally adjust dish prices so their sum matches fixed_price
    const useFixedPrice =
      group.pricing_mode === 'FIXED_PRICE' &&
      group.fixed_price != null &&
      group.fixed_price > 0 &&
      targetDishes.length === group.items.length;

    const rawSum = targetDishes.reduce((s, d) => s + (d.selling_price || 0), 0);

    setSelectedItems((prev) => {
      const next = { ...prev };
      let allocated = 0;
      targetDishes.forEach((dish, idx) => {
        let adjustedPrice = dish.selling_price || 0;
        if (useFixedPrice && group.fixed_price != null) {
          if (idx === targetDishes.length - 1) {
            adjustedPrice = Math.max(0, Math.round((group.fixed_price - allocated) * 100) / 100);
          } else {
            const share =
              rawSum > 0
                ? ((dish.selling_price || 0) / rawSum) * group.fixed_price
                : group.fixed_price / targetDishes.length;
            adjustedPrice = Math.round(share * 100) / 100;
            allocated += adjustedPrice;
          }
        }
        next[dish.id] = {
          item: { ...dish, selling_price: adjustedPrice },
          quantity: dish.pricing_unit === 'PER_KG' ? 10 : 1,
          menuGroupName: group.name
        };
      });
      return next;
    });

    if (expandedGroupId === group.id) {
      setExpandedGroupId(null);
    }
  };

  const handleRemoveMenuGroup = (group: MenuGroup) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      group.items.forEach((dish) => {
        delete next[dish.id];
      });
      return next;
    });
  };

  const toggleExpandCustomizeGroup = (group: MenuGroup) => {
    if (expandedGroupId === group.id) {
      setExpandedGroupId(null);
      return;
    }
    setGroupDraftSelection((prev) => ({
      ...prev,
      [group.id]: prev[group.id] || group.items.map((i) => i.id)
    }));
    setExpandedGroupId(group.id);
  };

  const toggleDraftDishInGroup = (groupId: number, dishId: number) => {
    setGroupDraftSelection((prev) => {
      const current = prev[groupId] || [];
      const updated = current.includes(dishId)
        ? current.filter((x) => x !== dishId)
        : [...current, dishId];
      return { ...prev, [groupId]: updated };
    });
  };

  // Cutlery Handlers
  const handleToggleCutlerySelected = (index: number) => {
    setCutleryItems((prev) => {
      const updated = [...prev];
      const row = { ...updated[index] };
      const nextSelected = !row.is_selected;
      row.is_selected = nextSelected;
      if (nextSelected && (!row.quantity || row.quantity === 0)) {
        const qty =
          row.calculation_type === 'PER_GUEST'
            ? Math.ceil(guestCount * (row.default_ratio || 1.0))
            : Math.ceil(row.default_ratio || 1.0);
        row.quantity = qty;
        row.total_cost = Math.round(qty * (row.unit_cost || 0));
      }
      updated[index] = row;
      return updated;
    });
  };

  const handleSelectAllCutlery = (selectAll: boolean) => {
    setCutleryItems((prev) => prev.map((c) => ({ ...c, is_selected: selectAll })));
  };

  const handleCutleryQtyChange = (index: number, qty: number) => {
    const updated = [...cutleryItems];
    const row = updated[index];
    const safeQty = Math.max(0, qty);
    updated[index] = {
      ...row,
      quantity: safeQty,
      total_cost: Math.round(safeQty * row.unit_cost)
    };
    setCutleryItems(updated);
  };

  const handleCutleryCostChange = (index: number, cost: number) => {
    const updated = [...cutleryItems];
    const row = updated[index];
    const safeCost = Math.max(0, cost);
    updated[index] = {
      ...row,
      unit_cost: safeCost,
      total_cost: Math.round(row.quantity * safeCost)
    };
    setCutleryItems(updated);
  };

  const handleToggleCutleryIncluded = (index: number) => {
    const updated = [...cutleryItems];
    updated[index] = {
      ...updated[index],
      is_included: updated[index].is_included === 1 ? 0 : 1
    };
    setCutleryItems(updated);
  };

  const handleRemoveCutleryItem = (index: number) => {
    setCutleryItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCustomCutlery = () => {
    if (!newCutleryName.trim()) return;
    const qty = Math.max(1, newCutleryQty || 1);
    const unitCost = Math.max(0, newCutleryUnitCost || 0);
    const newItem: ProposalCutleryItem = {
      cutlery_name: newCutleryName.trim(),
      category: newCutleryCat,
      calculation_type: 'FIXED',
      default_ratio: qty,
      quantity: qty,
      unit_cost: unitCost,
      total_cost: Math.round(qty * unitCost),
      is_included: newCutleryIncluded,
      is_selected: true
    };
    setCutleryItems((prev) => [newItem, ...prev]);
    setNewCutleryName('');
    setIsAddCutleryModalOpen(false);
  };

  const selectedItemsArray = Object.values(selectedItems);

  // Calculations
  let perPersonSum = 0;
  let bulkItemsSum = 0;
  selectedItemsArray.forEach(({ item, quantity }) => {
    const price = item.selling_price || 0;
    if (item.pricing_unit === 'PER_PERSON' || item.pricing_unit === 'PER_PLATE') {
      perPersonSum += price;
    } else {
      bulkItemsSum += price * quantity;
    }
  });
  perPersonSum = Math.round(perPersonSum * 100) / 100;

  let cutleryExtraCharge = 0;
  let cutleryTotalCost = 0;
  cutleryItems.forEach((c) => {
    if (c.is_selected) {
      const lineCost =
        c.total_cost && c.total_cost > 0 ? c.total_cost : c.unit_cost * c.quantity;
      cutleryTotalCost += lineCost;
      if (c.is_included === 0) {
        cutleryExtraCharge += lineCost;
      }
    }
  });

  const subtotal = Math.round(perPersonSum * guestCount + bulkItemsSum + cutleryExtraCharge);
  let discountAmount = 0;
  if (discountType === 'PERCENTAGE') {
    discountAmount = Math.round((subtotal * discountValue) / 100.0);
  } else {
    discountAmount = Math.min(subtotal, discountValue);
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round((taxableAmount * taxPercentage) / 100.0);
  const grandTotal = taxableAmount + taxAmount;

  const activeCategories = categories.filter((c) => menuItems.some((m) => m.category_id === c.id));

  const filteredItems = menuItems.filter((item) => {
    if (selectedCategoryId && item.category_id !== selectedCategoryId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return item.name.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredMenuGroups = menuGroups.filter((g) => {
    const q = groupSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      g.name.toLowerCase().includes(q) ||
      (g.description || '').toLowerCase().includes(q) ||
      g.items.some((i) => i.name.toLowerCase().includes(q))
    );
  });

  const buildPayload = (fallbackClientName: string) => {
    const itemsPayload = selectedItemsArray.map(({ item, quantity, menuGroupName }) => ({
      menu_item_id: item.id,
      item_name: item.name,
      category: item.category_name,
      menu_group_name: menuGroupName || null,
      service_type: item.service_type,
      pricing_unit: item.pricing_unit,
      selling_price: item.selling_price || 0,
      quantity
    }));

    const cutleryPayload = cutleryItems
      .filter((c) => c.is_selected)
      .map((c) => ({
        cutlery_name: c.cutlery_name,
        category: c.category,
        quantity: c.quantity,
        unit_cost: c.unit_cost,
        total_cost: c.total_cost,
        is_included: c.is_included,
        notes: c.notes || ''
      }));

    return {
      client_id: selectedClientId || undefined,
      client_name: activeClient?.name || directClientName.trim() || fallbackClientName,
      client_phone: activeClient?.phone || directClientPhone.trim() || '',
      client_address: activeClient?.address || directClientAddress.trim() || '',
      event_id: editingEventId || undefined,
      event_type: effectiveEventType || 'Catering Event',
      event_date: effectiveEventDate || new Date().toISOString().slice(0, 10),
      venue: effectiveVenue || 'Venue Pending',
      guest_count: guestCount,
      items: itemsPayload,
      addons: [],
      cutlery: cutleryPayload,
      discount_type: discountType,
      discount_value: discountValue,
      tax_percentage: taxPercentage,
      special_notes: 'Created via CaterNex Proposal Builder',
      created_by: 'Catering Representative'
    };
  };

  const handleSaveQuotation = async () => {
    if (selectedItemsArray.length === 0) {
      alert('Please select at least one dish or menu group first.');
      return;
    }
    setIsSaving(true);
    try {
      const payload = buildPayload('Walk-in Client');
      if (editingQuotationId) {
        const res = await api.updateQuotation(editingQuotationId, payload);
        setCreatedQuotationId(res.id);
        setCreatedQuotationNumber(res.quotation_number);
        setMobileSummaryOpen(false);
        alert(`Proposal ${res.quotation_number} updated!`);
        if (onQuotationSaved) onQuotationSaved(res.id);
      } else {
        const res = await api.createQuotation(payload);
        setCreatedQuotationId(res.id);
        setCreatedQuotationNumber(res.quotation_number);
        setMobileSummaryOpen(false);
        alert(`Proposal ${res.quotation_number} saved!`);
        if (onQuotationSaved) onQuotationSaved(res.id);
      }
    } catch (err: any) {
      alert(`Error saving quotation: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (editingQuotationId) {
      await api.downloadQuotationPdf(editingQuotationId, `Proposal-${editingQuotationId}.pdf`);
      return;
    }
    if (createdQuotationId) {
      await api.downloadQuotationPdf(createdQuotationId, `${createdQuotationNumber}.pdf`);
      return;
    }
    if (selectedItemsArray.length === 0) {
      alert('Select at least one dish before downloading a PDF.');
      return;
    }

    setIsGeneratingPdf(true);
    try {
      const res = await api.createQuotation(buildPayload('Esteemed Client'));
      setCreatedQuotationId(res.id);
      setCreatedQuotationNumber(res.quotation_number);
      await api.downloadQuotationPdf(res.id, `${res.quotation_number}.pdf`);
    } catch (err: any) {
      alert(`Failed to generate PDF: ${err.message}`);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Group selected items by menuGroupName for neat summary display
  const summaryBuckets = selectedItemsArray.reduce<Record<string, SelectedProposalItem[]>>(
    (acc, entry) => {
      const key = entry.menuGroupName || 'Individual Dishes';
      if (!acc[key]) acc[key] = [];
      acc[key].push(entry);
      return acc;
    },
    {}
  );

  const renderSummaryBody = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Quotation Summary
          </h3>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {activeClient?.name || directClientName || 'Walk-in Client'} • {guestCount} guests
          </div>
        </div>
        {selectedItemsArray.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedItems({})}
            style={{
              border: 'none',
              background: 'none',
              fontSize: '0.75rem',
              color: '#DC2626',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            Clear All
          </button>
        )}
      </div>

      {/* Selected Items */}
      <div style={{ maxHeight: '240px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {selectedItemsArray.length === 0 ? (
          <div style={{
            padding: '1.25rem 0.75rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
            fontSize: '0.8125rem',
            backgroundColor: '#F8FAFC',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-medium)'
          }}>
            Add a Menu Group or tap dishes to build your proposal.
          </div>
        ) : (
          Object.entries(summaryBuckets).map(([bucketName, entries]) => (
            <div key={bucketName} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {bucketName !== 'Individual Dishes' && (
                <div style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--brand-gold)',
                  paddingLeft: '0.2rem'
                }}>
                  {bucketName} ({entries.length})
                </div>
              )}
              {entries.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.45rem 0.65rem',
                    backgroundColor: '#F8FAFC',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.82rem',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.name}</span>
                    {item.pricing_unit !== 'PER_PERSON' && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '0.3rem' }}>
                        × {quantity} {item.pricing_unit.replace('PER_', '')}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-main)' }} className="tabular-nums">
                      ₹{item.selling_price}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      style={{
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-muted)',
                        display: 'flex',
                        padding: '0.15rem'
                      }}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Per Person Rate */}
      <div style={{
        backgroundColor: '#F8FAFC',
        padding: '0.65rem 0.85rem',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Per Person Rate
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
            {selectedItemsArray.filter((i) => i.item.pricing_unit === 'PER_PERSON' || i.item.pricing_unit === 'PER_PLATE').length} items
          </div>
        </div>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', fontWeight: 700 }} className="tabular-nums">
          ₹{perPersonSum.toLocaleString()}
        </div>
      </div>

      {/* Discount Controls */}
      <div style={{
        backgroundColor: '#F8FAFC',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
        padding: '0.65rem 0.75rem'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>Discount</span>
          {discountValue > 0 && (
            <button
              type="button"
              onClick={() => setDiscountValue(0)}
              style={{ border: 'none', background: 'none', color: '#DC2626', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Clear
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem', marginBottom: '0.45rem' }}>
          <button
            type="button"
            onClick={() => {
              setDiscountType('PERCENTAGE');
              if (discountType === 'FIXED' && discountValue > 100) setDiscountValue(5);
            }}
            style={{
              padding: '0.35rem',
              fontSize: '0.74rem',
              fontWeight: 600,
              borderRadius: '6px',
              border: '1px solid',
              cursor: 'pointer',
              backgroundColor: discountType === 'PERCENTAGE' ? '#0F172A' : '#FFFFFF',
              color: discountType === 'PERCENTAGE' ? '#FFFFFF' : '#475569',
              borderColor: discountType === 'PERCENTAGE' ? '#0F172A' : '#CBD5E1'
            }}
          >
            % Percent
          </button>
          <button
            type="button"
            onClick={() => setDiscountType('FIXED')}
            style={{
              padding: '0.35rem',
              fontSize: '0.74rem',
              fontWeight: 600,
              borderRadius: '6px',
              border: '1px solid',
              cursor: 'pointer',
              backgroundColor: discountType === 'FIXED' ? '#0F172A' : '#FFFFFF',
              color: discountType === 'FIXED' ? '#FFFFFF' : '#475569',
              borderColor: discountType === 'FIXED' ? '#0F172A' : '#CBD5E1'
            }}
          >
            ₹ Amount
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="number"
            min={0}
            max={discountType === 'PERCENTAGE' ? 100 : subtotal}
            value={discountValue || ''}
            placeholder={discountType === 'PERCENTAGE' ? 'e.g. 5' : 'e.g. 2000'}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || 0;
              setDiscountValue(
                discountType === 'PERCENTAGE'
                  ? Math.min(100, Math.max(0, val))
                  : Math.min(subtotal, Math.max(0, val))
              );
            }}
            className="form-control"
            style={{ minHeight: '36px', padding: '0.35rem 0.65rem' }}
          />
          {discountAmount > 0 && (
            <span style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              color: '#047857',
              backgroundColor: '#ECFDF5',
              padding: '0.3rem 0.5rem',
              borderRadius: '6px',
              whiteSpace: 'nowrap'
            }}>
              -₹{discountAmount.toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* Totals Breakdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Subtotal</span>
          <span style={{ fontWeight: 600, color: 'var(--text-main)' }} className="tabular-nums">
            ₹{subtotal.toLocaleString()}
          </span>
        </div>
        {cutleryExtraCharge > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Extra Cutlery</span>
            <span style={{ fontWeight: 600 }}>+₹{cutleryExtraCharge.toLocaleString()}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>GST ({taxPercentage}%)</span>
          <span style={{ fontWeight: 600 }} className="tabular-nums">
            ₹{taxAmount.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Grand Total */}
      <div style={{
        backgroundColor: '#0F172A',
        color: '#FFFFFF',
        padding: '0.85rem 1rem',
        borderRadius: 'var(--radius-md)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontSize: '0.68rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>
            Grand Total
          </div>
          <div style={{ fontSize: '0.72rem', color: '#CBD5E1' }}>All inclusive</div>
        </div>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', fontWeight: 700 }} className="tabular-nums">
          ₹{grandTotal.toLocaleString()}
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        <button
          type="button"
          onClick={handleSaveQuotation}
          disabled={isSaving || selectedItemsArray.length === 0}
          className="btn btn-primary"
          style={{ width: '100%' }}
        >
          <Check size={16} />
          <span>
            {isSaving
              ? editingQuotationId
                ? 'Updating...'
                : 'Saving...'
              : editingQuotationId
              ? 'Update Proposal'
              : 'Save Proposal'}
          </span>
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
          <button
            type="button"
            onClick={() => {
              setMobileSummaryOpen(false);
              setIsReviewOpen(true);
            }}
            className="btn btn-outline btn-sm"
            style={{ width: '100%' }}
          >
            <Sparkles size={14} />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={isGeneratingPdf || selectedItemsArray.length === 0}
            className="btn btn-outline btn-sm"
            style={{ width: '100%' }}
          >
            <Download size={14} />
            <span>{isGeneratingPdf ? 'PDF...' : 'PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="page-wrapper" style={{ paddingBottom: 'calc(var(--mobile-nav-height) + 5.5rem)' }}>
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h1 className="page-title">
              {editingQuotationId ? `Edit #${createdQuotationNumber}` : 'New Proposal'}
            </h1>
            {editingQuotationId && <span className="badge badge-gold">Editing</span>}
          </div>
          <p className="page-subtitle">
            Pick Menu Groups or individual dishes, set guests, and share a PDF quote.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleStartFromScratch}
            className="btn btn-outline btn-sm"
            title="Clear selections and start fresh"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setIsReviewOpen(true)}
            className="btn btn-primary btn-sm"
          >
            <Sparkles size={14} />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {/* Compact Guest Count & Collapsible Event/Client Card */}
      <div className="luxury-card" style={{ padding: '0.9rem 1rem', marginBottom: '1rem' }}>
        {/* Always-Visible Guest Count Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Guests
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <button
                type="button"
                onClick={() => {
                  const nc = Math.max(10, guestCount - 25);
                  setGuestCount(nc);
                  handleResyncCutlery(nc);
                }}
                className="btn btn-outline btn-sm"
                style={{ width: '34px', height: '34px', padding: 0, borderRadius: '50%' }}
              >
                −
              </button>
              <input
                type="number"
                min={1}
                value={guestCount}
                onChange={(e) => {
                  const nc = Math.max(1, parseInt(e.target.value) || 1);
                  setGuestCount(nc);
                  handleResyncCutlery(nc);
                }}
                className="form-control tabular-nums"
                style={{
                  width: '78px',
                  minHeight: '34px',
                  padding: '0.25rem 0.4rem',
                  textAlign: 'center',
                  fontWeight: 700
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const nc = guestCount + 25;
                  setGuestCount(nc);
                  handleResyncCutlery(nc);
                }}
                className="btn btn-outline btn-sm"
                style={{ width: '34px', height: '34px', padding: 0, borderRadius: '50%' }}
              >
                +
              </button>
            </div>
          </div>

          <div className="scroll-x-pills" style={{ maxWidth: '100%' }}>
            {[100, 250, 500, 700, 1000].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setGuestCount(c);
                  handleResyncCutlery(c);
                }}
                className={`cat-pill ${guestCount === c ? 'active' : ''}`}
                style={{ padding: '0.25rem 0.65rem', minHeight: '30px', fontSize: '0.75rem' }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Collapsible Client & Event Setup Toggle */}
        <div style={{ marginTop: '0.75rem', paddingTop: '0.7rem', borderTop: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => setDetailsOpen((o) => !o)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              padding: '0.15rem 0',
              textAlign: 'left'
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>Client & Event: </span>
              {activeClient?.name || directClientName || 'Walk-in Client'}
              {effectiveEventType ? ` • ${effectiveEventType}` : ''}
              {effectiveEventDate ? ` • ${effectiveEventDate}` : ''}
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', flexShrink: 0 }}>
              <span>{detailsOpen ? 'Hide' : 'Edit'}</span>
              {detailsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </span>
          </button>

          {detailsOpen && (
            <div className="responsive-grid-3" style={{ marginTop: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Client
                </label>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <select
                    className="form-control"
                    value={selectedClientId || ''}
                    onChange={(e) => setSelectedClientId(e.target.value ? parseInt(e.target.value) : null)}
                    style={{ flex: 1, minHeight: '38px', padding: '0.4rem 2rem 0.4rem 0.65rem' }}
                  >
                    <option value="">Walk-in / Direct</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setIsNewClientModalOpen(true)}
                    className="btn btn-outline btn-sm"
                    title="Add new client"
                    style={{ padding: '0 0.6rem', minHeight: '38px' }}
                  >
                    <UserPlus size={15} />
                  </button>
                </div>
              </div>

              {!selectedClientId && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Direct Client Name
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Client name (optional)"
                    value={directClientName}
                    onChange={(e) => setDirectClientName(e.target.value)}
                    style={{ minHeight: '38px', padding: '0.4rem 0.65rem' }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Occasion
                </label>
                <select
                  className="form-control"
                  value={proposalEventType}
                  onChange={(e) => setProposalEventType(e.target.value)}
                  style={{ minHeight: '38px', padding: '0.4rem 2rem 0.4rem 0.65rem' }}
                >
                  <option value="">Choose Occasion</option>
                  <option value="Wedding">Wedding Feast</option>
                  <option value="Engagement">Engagement</option>
                  <option value="Wedding Reception">Reception</option>
                  <option value="Birthday Celebration">Birthday</option>
                  <option value="Corporate Gala">Corporate Event</option>
                  <option value="Private Feast">Private Feast</option>
                  <option value="Custom">Custom...</option>
                </select>
              </div>

              {proposalEventType === 'Custom' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Custom Occasion
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter occasion name"
                    value={customEventType}
                    onChange={(e) => setCustomEventType(e.target.value)}
                    style={{ minHeight: '38px', padding: '0.4rem 0.65rem' }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Event Date
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={proposalEventDate}
                  onChange={(e) => setProposalEventDate(e.target.value)}
                  style={{ minHeight: '38px', padding: '0.4rem 0.65rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Venue / Hall
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Venue or convention hall"
                  value={proposalEventVenue}
                  onChange={(e) => setProposalEventVenue(e.target.value)}
                  style={{ minHeight: '38px', padding: '0.4rem 0.65rem' }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Responsive Builder Grid */}
      <div className="builder-layout">
        {/* LEFT: Menu Groups / Dishes / Cutlery */}
        <div style={{ minWidth: 0 }}>
          {/* Builder Tab Switcher */}
          <div className="scroll-x-pills" style={{ marginBottom: '0.9rem', paddingBottom: '0.35rem', borderBottom: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setBuilderTab('GROUPS')}
              className={`cat-pill ${builderTab === 'GROUPS' ? 'active' : ''}`}
            >
              <FolderKanban size={15} />
              <span>Menu Groups ({menuGroups.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setBuilderTab('DISHES')}
              className={`cat-pill ${builderTab === 'DISHES' ? 'active' : ''}`}
            >
              <Utensils size={15} />
              <span>All Dishes ({selectedItemsArray.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setBuilderTab('CUTLERY')}
              className={`cat-pill ${builderTab === 'CUTLERY' ? 'active' : ''}`}
            >
              <Layers size={15} />
              <span>Cutlery ({cutleryItems.filter((c) => c.is_selected).length})</span>
            </button>
          </div>

          {/* TAB 1: MENU GROUPS */}
          {builderTab === 'GROUPS' && (
            <div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--border-medium)',
                borderRadius: 'var(--radius-md)',
                padding: '0.45rem 0.8rem',
                marginBottom: '0.9rem'
              }}>
                <Search size={15} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search menu groups (e.g. Biriyani, Kerala Sadhya)..."
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.84rem', background: 'transparent' }}
                />
              </div>

              {filteredMenuGroups.length === 0 ? (
                <div className="luxury-card" style={{ padding: '2rem 1rem', textAlign: 'center' }}>
                  <FolderKanban size={28} color="#94A3B8" style={{ marginBottom: '0.5rem' }} />
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>
                    {menuGroups.length === 0 ? 'No Menu Groups Created Yet' : 'No Matching Menu Groups'}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                    Create groups like Kerala Sadhya, Biriyani, or North Indian under Menu → Menu Groups to add full combos here in one tap.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBuilderTab('DISHES')}
                    className="btn btn-outline btn-sm"
                  >
                    Browse Individual Dishes
                  </button>
                </div>
              ) : (
                <div className="cards-grid">
                  {filteredMenuGroups.map((group) => {
                    const selectedCountInGroup = group.items.filter((it) => !!selectedItems[it.id]).length;
                    const allSelected = group.items.length > 0 && selectedCountInGroup === group.items.length;
                    const isExpanded = expandedGroupId === group.id;
                    const draftIds = groupDraftSelection[group.id] || group.items.map((i) => i.id);

                    return (
                      <div
                        key={group.id}
                        className="luxury-card"
                        style={{
                          padding: '1rem',
                          borderColor: allSelected ? '#0F172A' : 'var(--border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.75rem'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{group.name}</h3>
                              {selectedCountInGroup > 0 && (
                                <span
                                  className="badge"
                                  style={{ backgroundColor: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}
                                >
                                  {selectedCountInGroup}/{group.items.length} added
                                </span>
                              )}
                            </div>
                            {group.description && (
                              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                                {group.description}
                              </p>
                            )}
                          </div>

                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '1rem' }} className="tabular-nums">
                              ₹{(group.effective_price || 0).toLocaleString()}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                              {group.pricing_mode === 'FIXED_PRICE' ? 'bundle / pax' : 'per pax'}
                            </div>
                          </div>
                        </div>

                        {/* Dish Pills Preview */}
                        {!isExpanded && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                            {group.items.map((dish) => {
                              const inQuote = !!selectedItems[dish.id];
                              return (
                                <span
                                  key={dish.id}
                                  style={{
                                    fontSize: '0.72rem',
                                    fontWeight: inQuote ? 600 : 500,
                                    padding: '0.18rem 0.5rem',
                                    borderRadius: 'var(--radius-full)',
                                    backgroundColor: inQuote ? '#0F172A' : '#F8FAFC',
                                    color: inQuote ? '#FFFFFF' : 'var(--text-secondary)',
                                    border: `1px solid ${inQuote ? '#0F172A' : 'var(--border-subtle)'}`
                                  }}
                                >
                                  {dish.name}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Inline Customize Checklist */}
                        {isExpanded && (
                          <div style={{
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: '#F8FAFC',
                            overflow: 'hidden'
                          }}>
                            {group.items.map((dish) => {
                              const checked = draftIds.includes(dish.id);
                              return (
                                <button
                                  key={dish.id}
                                  type="button"
                                  onClick={() => toggleDraftDishInGroup(group.id, dish.id)}
                                  style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '0.5rem 0.7rem',
                                    border: 'none',
                                    borderBottom: '1px solid var(--border-subtle)',
                                    backgroundColor: checked ? '#FFFFFF' : 'transparent',
                                    cursor: 'pointer',
                                    textAlign: 'left'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{
                                      width: '18px',
                                      height: '18px',
                                      borderRadius: '5px',
                                      border: `1.5px solid ${checked ? '#0F172A' : '#CBD5E1'}`,
                                      backgroundColor: checked ? '#0F172A' : '#FFFFFF',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center'
                                    }}>
                                      {checked && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                                    </div>
                                    <span style={{ fontSize: '0.82rem', fontWeight: checked ? 600 : 400 }}>
                                      {dish.name}
                                    </span>
                                  </div>
                                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }} className="tabular-nums">
                                    ₹{dish.selling_price || 0}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Group Actions */}
                        <div style={{ display: 'flex', gap: '0.45rem', marginTop: 'auto' }}>
                          {isExpanded ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setExpandedGroupId(null)}
                                className="btn btn-outline btn-sm"
                                style={{ flex: 1 }}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={draftIds.length === 0}
                                onClick={() => handleAddMenuGroup(group, draftIds)}
                                className="btn btn-primary btn-sm"
                                style={{ flex: 1.5 }}
                              >
                                <Check size={14} />
                                <span>Add Selected ({draftIds.length})</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleExpandCustomizeGroup(group)}
                                className="btn btn-outline btn-sm"
                                style={{ flex: 1 }}
                              >
                                <SlidersHorizontal size={13} />
                                <span>Customize</span>
                              </button>

                              {allSelected ? (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMenuGroup(group)}
                                  className="btn btn-danger-soft btn-sm"
                                  style={{ flex: 1.2 }}
                                >
                                  <X size={14} />
                                  <span>Remove</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleAddMenuGroup(group)}
                                  className="btn btn-primary btn-sm"
                                  style={{ flex: 1.2 }}
                                >
                                  <Plus size={14} />
                                  <span>Add Group</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ALL DISHES */}
          {builderTab === 'DISHES' && (
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '0.9rem' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--border-medium)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.45rem 0.8rem'
                }}>
                  <Search size={15} color="var(--text-muted)" />
                  <input
                    type="text"
                    placeholder="Search dishes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.84rem', width: '100%' }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <CategoryTabs
                  categories={activeCategories}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={setSelectedCategoryId}
                  totalItemsCount={menuItems.length}
                />
              </div>

              <div className="dishes-grid">
                {filteredItems.map((item) => {
                  const isSelected = !!selectedItems[item.id];
                  const currentQty =
                    selectedItems[item.id]?.quantity || (item.pricing_unit === 'PER_KG' ? 10 : 1);
                  return (
                    <FoodCard
                      key={item.id}
                      item={item}
                      isSelected={isSelected}
                      onToggle={handleToggleItem}
                      customQuantity={currentQty}
                      onQuantityChange={(qty) => {
                        setSelectedItems((prev) => ({
                          ...prev,
                          [item.id]: {
                            item,
                            quantity: qty,
                            menuGroupName: prev[item.id]?.menuGroupName || null
                          }
                        }));
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: CUTLERY & TABLEWARE */}
          {builderTab === 'CUTLERY' && (
            <div className="luxury-card" style={{ padding: '1rem' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.65rem',
                marginBottom: '0.9rem'
              }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Tableware & Cutlery</h3>
                  <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {cutleryItems.filter((c) => c.is_selected).length} selected • Scales for {guestCount} guests
                  </p>
                </div>

                <div className="scroll-x-pills">
                  <button type="button" onClick={() => handleSelectAllCutlery(true)} className="btn btn-outline btn-sm">
                    Select All
                  </button>
                  <button type="button" onClick={() => handleSelectAllCutlery(false)} className="btn btn-outline btn-sm">
                    Clear
                  </button>
                  <button type="button" onClick={() => handleResyncCutlery(guestCount)} className="btn btn-outline btn-sm">
                    <RefreshCw size={13} />
                    <span>Sync {guestCount}</span>
                  </button>
                  <button type="button" onClick={() => setIsAddCutleryModalOpen(true)} className="btn btn-primary btn-sm">
                    <PlusCircle size={14} />
                    <span>Custom</span>
                  </button>
                </div>
              </div>

              {cutleryItems.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  No cutlery items configured yet.
                </div>
              ) : (
                <>
                  {/* Mobile Cutlery Cards */}
                  <div className="mobile-only-cards">
                    {cutleryItems.map((cut, idx) => {
                      const isSelected = cut.is_selected;
                      const lineTotal =
                        cut.total_cost && cut.total_cost > 0
                          ? cut.total_cost
                          : Math.round(cut.unit_cost * cut.quantity);

                      return (
                        <div
                          key={idx}
                          style={{
                            border: `1px solid ${isSelected ? '#0F172A' : 'var(--border-subtle)'}`,
                            borderRadius: 'var(--radius-md)',
                            padding: '0.8rem',
                            backgroundColor: isSelected ? '#FFFFFF' : '#F8FAFC'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', flex: 1 }}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleCutlerySelected(idx)}
                                style={{ width: '18px', height: '18px', accentColor: '#0F172A' }}
                              />
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{cut.cutlery_name}</div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{cut.category}</div>
                              </div>
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRemoveCutleryItem(idx)}
                              style={{ border: 'none', background: 'none', color: '#DC2626', cursor: 'pointer', padding: '0.2rem' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          {isSelected && (
                            <div style={{ marginTop: '0.65rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                <div>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Quantity</div>
                                  <input
                                    type="number"
                                    min={0}
                                    value={cut.quantity}
                                    onChange={(e) => handleCutleryQtyChange(idx, parseInt(e.target.value) || 0)}
                                    className="form-control"
                                    style={{ minHeight: '36px', padding: '0.3rem 0.55rem' }}
                                  />
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Unit Cost (₹)</div>
                                  <input
                                    type="number"
                                    step="0.1"
                                    min={0}
                                    value={cut.unit_cost}
                                    onChange={(e) => handleCutleryCostChange(idx, parseFloat(e.target.value) || 0)}
                                    className="form-control"
                                    style={{ minHeight: '36px', padding: '0.3rem 0.55rem' }}
                                  />
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleToggleCutleryIncluded(idx)}
                                className={`btn btn-sm ${cut.is_included === 1 ? 'btn-outline' : 'btn-primary'}`}
                                style={{ width: '100%' }}
                              >
                                {cut.is_included === 1
                                  ? 'Included in Package Rate (Tap to charge extra)'
                                  : `+ ₹${lineTotal.toLocaleString()} Extra Rental Charge`}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Cutlery Table */}
                  <div className="desktop-only-table table-scroll-wrap" style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th style={{ width: '48px', textAlign: 'center' }}>Use</th>
                          <th>Item Name</th>
                          <th>Category</th>
                          <th>Unit (₹)</th>
                          <th>Qty</th>
                          <th>Status</th>
                          <th style={{ width: '44px' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {cutleryItems.map((cut, idx) => {
                          const isSelected = cut.is_selected;
                          const lineTotal =
                            cut.total_cost && cut.total_cost > 0
                              ? cut.total_cost
                              : Math.round(cut.unit_cost * cut.quantity);
                          return (
                            <tr key={idx} style={{ opacity: isSelected ? 1 : 0.6 }}>
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleCutlerySelected(idx)}
                                  style={{ width: '16px', height: '16px', accentColor: '#0F172A', cursor: 'pointer' }}
                                />
                              </td>
                              <td style={{ fontWeight: isSelected ? 600 : 400 }}>{cut.cutlery_name}</td>
                              <td><span className="badge badge-emerald">{cut.category}</span></td>
                              <td>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  disabled={!isSelected}
                                  value={cut.unit_cost}
                                  onChange={(e) => handleCutleryCostChange(idx, parseFloat(e.target.value) || 0)}
                                  className="form-control"
                                  style={{ width: '76px', minHeight: '32px', padding: '0.25rem 0.45rem' }}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  disabled={!isSelected}
                                  value={cut.quantity}
                                  onChange={(e) => handleCutleryQtyChange(idx, parseInt(e.target.value) || 0)}
                                  className="form-control"
                                  style={{ width: '80px', minHeight: '32px', padding: '0.25rem 0.45rem' }}
                                />
                              </td>
                              <td>
                                {isSelected ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCutleryIncluded(idx)}
                                    className={`badge ${cut.is_included === 1 ? 'badge-emerald' : 'badge-gold'}`}
                                    style={{ cursor: 'pointer' }}
                                  >
                                    {cut.is_included === 1 ? 'Included' : `+₹${lineTotal.toLocaleString()} Extra`}
                                  </button>
                                ) : (
                                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Excluded</span>
                                )}
                              </td>
                              <td>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCutleryItem(idx)}
                                  style={{ border: 'none', background: 'none', color: '#DC2626', cursor: 'pointer' }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Desktop Sticky Summary Panel */}
        <div
          className="luxury-card builder-summary-desktop"
          style={{ padding: '1.2rem', position: 'sticky', top: '74px' }}
        >
          {renderSummaryBody()}
        </div>
      </div>

      {/* MOBILE FLOATING QUOTE BAR */}
      <div className="mobile-floating-quote-bar">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8', fontWeight: 600 }}>
            {selectedItemsArray.length} {selectedItemsArray.length === 1 ? 'dish' : 'dishes'} • {guestCount} pax
          </div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', fontWeight: 700 }} className="tabular-nums">
            ₹{grandTotal.toLocaleString()}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileSummaryOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.55rem 0.95rem',
            borderRadius: '10px',
            border: 'none',
            backgroundColor: '#FFFFFF',
            color: '#0F172A',
            fontWeight: 700,
            fontSize: '0.84rem',
            cursor: 'pointer',
            flexShrink: 0
          }}
        >
          <ShoppingBag size={15} />
          <span>Summary & Save</span>
        </button>
      </div>

      {/* MOBILE SUMMARY BOTTOM SHEET */}
      {mobileSummaryOpen && (
        <div className="modal-backdrop" onClick={() => setMobileSummaryOpen(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '520px', padding: '1.15rem 1.15rem 1.5rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.25rem' }}>
              <button
                type="button"
                onClick={() => setMobileSummaryOpen(false)}
                style={{
                  border: 'none',
                  background: '#F1F5F9',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>
            {renderSummaryBody()}
          </div>
        </div>
      )}

      {/* PROPOSAL REVIEW MODAL */}
      <QuotationReviewModal
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        quotationNumber={createdQuotationNumber}
        client={activeClient || (directClientName ? { name: directClientName, phone: directClientPhone, address: directClientAddress } : null)}
        event={{
          id: activeEvent?.id,
          event_type: effectiveEventType,
          event_date: effectiveEventDate,
          venue: effectiveVenue,
          guest_count: guestCount
        }}
        guestCount={guestCount}
        selectedItems={selectedItemsArray}
        selectedAddons={[]}
        cutlery={cutleryItems.filter((c) => c.is_selected)}
        discountType={discountType}
        discountValue={discountValue}
        taxPercentage={taxPercentage}
        settings={settings}
        onDownloadPdf={handleDownloadPDF}
      />

      {/* NEW CLIENT MODAL */}
      {isNewClientModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsNewClientModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px', padding: '1.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem' }}>Add New Client</h3>
              <button type="button" onClick={() => setIsNewClientModalOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Client Name *"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
              <input
                type="text"
                className="form-control"
                placeholder="Phone Number *"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
              <input
                type="text"
                className="form-control"
                placeholder="Address / City"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem' }}>
                <button type="button" onClick={() => setIsNewClientModalOpen(false)} className="btn btn-outline" style={{ flex: 1 }}>
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!clientName || !clientPhone) return;
                    try {
                      const createdC = await api.createClient({
                        name: clientName,
                        phone: clientPhone,
                        address: clientAddress
                      });
                      setClients((prev) => [createdC, ...prev]);
                      setSelectedClientId(createdC.id);
                      setIsNewClientModalOpen(false);
                      setClientName('');
                      setClientPhone('');
                      setClientAddress('');
                    } catch (err: any) {
                      alert(`Error: ${err.message}`);
                    }
                  }}
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  Save & Select
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD CUSTOM CUTLERY MODAL */}
      {isAddCutleryModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsAddCutleryModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px', padding: '1.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem' }}>Add Custom Cutlery</h3>
              <button type="button" onClick={() => setIsAddCutleryModalOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Item Name (e.g. Copper Water Goblets) *"
                value={newCutleryName}
                onChange={(e) => setNewCutleryName(e.target.value)}
              />
              <div className="responsive-grid-2">
                <select className="form-control" value={newCutleryCat} onChange={(e) => setNewCutleryCat(e.target.value)}>
                  <option value="Plates & Dinnerware">Plates & Dinnerware</option>
                  <option value="Flatware & Cutlery">Flatware & Cutlery</option>
                  <option value="Glassware & Drinkware">Glassware & Drinkware</option>
                  <option value="Buffet & Warming Stations">Buffet Stations</option>
                  <option value="Linen & Napkins">Linen & Napkins</option>
                  <option value="Serving Tableware">Serving Tableware</option>
                </select>
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  value={newCutleryQty}
                  onChange={(e) => setNewCutleryQty(parseInt(e.target.value) || 1)}
                  placeholder="Quantity"
                />
              </div>
              <div className="responsive-grid-2">
                <input
                  type="number"
                  step="any"
                  className="form-control"
                  value={newCutleryUnitCost}
                  onChange={(e) => setNewCutleryUnitCost(parseFloat(e.target.value) || 0)}
                  placeholder="Unit Cost (₹)"
                />
                <select className="form-control" value={newCutleryIncluded} onChange={(e) => setNewCutleryIncluded(parseInt(e.target.value))}>
                  <option value={1}>Included in Rate</option>
                  <option value={0}>Extra Charge</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem' }}>
                <button type="button" onClick={() => setIsAddCutleryModalOpen(false)} className="btn btn-outline" style={{ flex: 1 }}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!newCutleryName.trim()}
                  onClick={handleAddCustomCutlery}
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  Add Item
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
