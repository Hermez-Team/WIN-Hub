import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Plus,
  Minus,
  Search,
  Bell,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { InventoryStatusBadge } from '../components/common/StatusBadge';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import type { InventoryCategory, InventoryItem } from '../types/models';
import { inventoryService } from '../services/inventoryService';
import { getInventoryStatus } from '../utils/validation';
import { useToast } from '../context/ToastContext';

export const AdminInventoryPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [supplierOrdersCount, setSupplierOrdersCount] = useState(0);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'ALL' | InventoryCategory>('ALL');

  const loadInventory = async () => {
    try {
      const res = await inventoryService.getInventory();
      setItems(res.items);
      setSupplierOrdersCount(res.supplierOrdersCount);
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to load inventory', 'error');
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const lowOrOutItems = useMemo(
    () => items.filter((i) => getInventoryStatus(i.quantity, i.minThreshold) !== 'IN_STOCK'),
    [items],
  );

  const outOfStockCount = useMemo(
    () => items.filter((i) => i.quantity === 0).length,
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (catFilter !== 'ALL' && i.category !== catFilter) return false;
      if (!q) return true;
      return i.nameAr.toLowerCase().includes(q) || i.nameEn.toLowerCase().includes(q);
    });
  }, [items, search, catFilter]);

  const handleAdjust = async (itemId: string, delta: number) => {
    try {
      const updated = await inventoryService.adjustStock(itemId, delta);
      setItems((prev) => prev.map((i) => (i.itemId === itemId ? updated : i)));
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to adjust stock', 'error');
    }
  };

  const handleNotifySupplier = async (item: InventoryItem) => {
    try {
      const res = await inventoryService.notifySupplier(item.itemId);
      setItems((prev) => prev.map((i) => (i.itemId === item.itemId ? res.item : i)));
      setSupplierOrdersCount(res.supplierOrdersCount);
      showToast(
        isAr
          ? `تم تسجيل طلب توريد لصنف "${item.nameAr}"`
          : `Supplier alert logged for "${item.nameEn}"`,
        'success',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to notify supplier', 'error');
    }
  };

  const categoryLabel = (cat: InventoryCategory) => {
    if (cat === 'BEVERAGES') return isAr ? 'مشروبات' : 'Beverages';
    if (cat === 'FOOD') return isAr ? 'سناكس وضيافة' : 'Snacks & Food';
    return isAr ? 'أدوات مكتبية' : 'Stationery';
  };

  return (
    <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
              {t('admin.inventoryTitle')}
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">{t('admin.inventorySubtitle')}</p>
          </div>
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E5E7EB] text-xs font-bold text-[#202648] self-start">
            <Bell className="w-4 h-4 text-[#F49A38]" />
            <span>{t('admin.manualAlertNote')}</span>
          </span>
        </div>

        {/* Low Stock Alert Banner */}
        {lowOrOutItems.length > 0 ? (
          <div className="p-4 rounded-2xl bg-[#FDE5E2] border border-[#FECACA] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-[#B91C1C]">
              <span className="alert-dot-pulse shrink-0" aria-hidden="true" />
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p className="text-sm font-extrabold">
                {t('admin.lowStockAlertBanner', { count: lowOrOutItems.length })}
              </p>
            </div>
            <span className="text-xs font-bold text-[#B91C1C] font-num">
              {outOfStockCount} {t('admin.statusOut')}
            </span>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] flex items-center gap-3 text-[#15803D]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <p className="text-sm font-extrabold">{t('admin.allStockHealthy')}</p>
          </div>
        )}

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#64748B]">{isAr ? 'إجمالي الأصناف' : 'Total Items'}</p>
              <p className="font-num text-2xl font-extrabold text-[#202648] mt-1">
                <AnimatedCounter value={items.length} />
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#202648] flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow flex items-center justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-bold text-[#64748B]">
                {lowOrOutItems.length > 0 && (
                  <span className="alert-dot-pulse" aria-hidden="true" />
                )}
                <span>{t('admin.kpiInventoryAlerts')}</span>
              </p>
              <p className="font-num text-2xl font-extrabold text-[#B91C1C] mt-1">
                <AnimatedCounter value={lowOrOutItems.length} />
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FDE5E2] text-[#EC6856] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#64748B]">{t('admin.supplierOrders')}</p>
              <p className="font-num text-2xl font-extrabold text-[#F49A38] mt-1">
                <AnimatedCounter value={supplierOrdersCount} />
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search')}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white ps-10 pe-4 py-2.5 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'BEVERAGES', 'FOOD', 'STATIONERY'] as const).map((cat) => {
              const active = catFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`relative z-10 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'bg-white border border-[#E5E7EB] text-[#64748B] hover:text-[#1A1E36]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="inv-cat-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#202648] -z-10"
                    />
                  )}
                  {cat === 'ALL' ? t('common.all') : categoryLabel(cat)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inventory Table */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#FBFBFD] border-b border-[#E5E7EB] text-xs font-bold text-[#64748B]">
                <tr>
                  <th className="px-5 py-3.5 text-start">{t('admin.colItem')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colCategory')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colQty')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colMin')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colStatus')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colAdjust')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((item) => {
                  const status = getInventoryStatus(item.quantity, item.minThreshold);
                  const needsReorder = status !== 'IN_STOCK';
                  return (
                    <tr
                      key={item.itemId}
                      className={needsReorder ? 'bg-[#FEEDDA]/15' : 'hover:bg-[#FBFBFD]'}
                    >
                      <td className="px-5 py-3.5 font-bold text-[#1A1E36] whitespace-nowrap">
                        {isAr ? item.nameAr : item.nameEn}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-[#64748B] whitespace-nowrap">
                        {categoryLabel(item.category)}
                      </td>
                      <td className="px-5 py-3.5 font-num font-extrabold text-[#202648] whitespace-nowrap">
                        <motion.span
                          key={item.quantity}
                          initial={{ scale: 1.32, color: '#F49A38' }}
                          animate={{ scale: 1, color: '#202648' }}
                          transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                          className="inline-block tabular-nums"
                        >
                          {item.quantity}
                        </motion.span>{' '}
                        {isAr ? item.unitAr : item.unitEn}
                      </td>
                      <td className="px-5 py-3.5 font-num text-[#64748B] whitespace-nowrap">
                        {item.minThreshold}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <InventoryStatusBadge status={status} />
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Decrease stock"
                            onClick={() => handleAdjust(item.itemId, -1)}
                            disabled={item.quantity === 0}
                            className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FEE2E2] hover:border-[#FECACA] flex items-center justify-center text-[#1A1E36] disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Increase stock"
                            onClick={() => handleAdjust(item.itemId, 1)}
                            className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#DCFCE7] hover:border-[#BBF7D0] flex items-center justify-center text-[#1A1E36] cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleNotifySupplier(item)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            needsReorder
                              ? 'bg-[#EC6856] text-white hover:bg-[#DC5745]'
                              : 'bg-[#F4F5F9] text-[#64748B] hover:bg-[#202648] hover:text-white'
                          }`}
                        >
                          <Bell className="w-3.5 h-3.5" />
                          <span>{t('admin.sendReorder')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
  );
};
