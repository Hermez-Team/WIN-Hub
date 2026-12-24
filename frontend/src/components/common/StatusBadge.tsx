import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Sparkles,
  LogIn,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BookingStatus } from '../../types/models';

export const BookingStatusBadge: React.FC<{ status: BookingStatus }> = ({ status }) => {
  const { t } = useTranslation();

  const styles: Record<BookingStatus, { cls: string; Icon: React.ElementType }> = {
    CONFIRMED: {
      cls: 'bg-[#EEF2FF] text-[#202648] border-[#C7D2FE]',
      Icon: CheckCircle2,
    },
    CHECKED_IN: {
      cls: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
      Icon: LogIn,
    },
    PENDING_PAYMENT: {
      cls: 'bg-[#FEEDDA] text-[#B45309] border-[#FCD9A8]',
      Icon: Clock,
    },
    COMPLETED: {
      cls: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
      Icon: Sparkles,
    },
    CANCELLED: {
      cls: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
      Icon: XCircle,
    },
  };

  const { cls, Icon } = styles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold whitespace-nowrap ${cls}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{t(`status.${status}`)}</span>
    </span>
  );
};

export const InventoryStatusBadge: React.FC<{
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}> = ({ status }) => {
  const { t } = useTranslation();

  if (status === 'OUT_OF_STOCK') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold whitespace-nowrap bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{t('admin.statusOut')}</span>
      </span>
    );
  }

  if (status === 'LOW_STOCK') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold whitespace-nowrap bg-[#FEEDDA] text-[#B45309] border-[#FCD9A8]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{t('admin.statusLow')}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold whitespace-nowrap bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>{t('admin.statusInStock')}</span>
    </span>
  );
};
