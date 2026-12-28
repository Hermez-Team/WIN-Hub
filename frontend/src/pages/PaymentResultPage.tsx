import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, XCircle, ArrowRight, RefreshCw } from 'lucide-react';
import type { PaymentReceiptRecord } from '../types/models';
import { paymentService } from '../services/paymentService';
import { formatCurrency } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

const MAX_POLL_ATTEMPTS = 5;
const POLL_INTERVAL_MS = 2000;

export const PaymentResultPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();

  const paymentId = searchParams.get('paymentId');
  const [receipt, setReceipt] = useState<PaymentReceiptRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!paymentId || !/^\d+$/.test(paymentId)) {
      setError(
        isAr
          ? 'مرجع عملية الدفع غير موجود أو غير صالح.'
          : 'Missing or invalid payment reference.',
      );
      setLoading(false);
      return;
    }

    let cancelled = false;
    let attempts = 0;

    const pollStatus = async () => {
      try {
        // Always verify authoritative payment status from our backend (never trust query params alone)
        const data = await paymentService.getPaymentStatus(paymentId);
        if (cancelled) return;
        setReceipt(data);

        const normalized = data.status.toUpperCase();
        if (normalized === 'COMPLETED' || normalized === 'PAID') {
          await refreshUser();
          setLoading(false);
          return;
        }
        if (normalized === 'FAILED' || normalized === 'REFUNDED') {
          setLoading(false);
          return;
        }

        attempts += 1;
        if (attempts < MAX_POLL_ATTEMPTS) {
          window.setTimeout(pollStatus, POLL_INTERVAL_MS);
        } else {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            (err as { message?: string }).message ||
              (isAr ? 'تعذر التحقق من حالة الدفع.' : 'Unable to verify payment status.'),
          );
          setLoading(false);
        }
      }
    };

    pollStatus();
    return () => {
      cancelled = true;
    };
  }, [paymentId, isAr, refreshUser]);

  const status = receipt?.status?.toUpperCase() ?? (loading ? 'PENDING' : 'FAILED');
  const isSuccess = status === 'COMPLETED' || status === 'PAID';
  const isPending = status === 'PENDING';

  return (
    <div className="max-w-xl mx-auto py-12 px-4">
      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-8 card-shadow text-center space-y-6">
        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
            isSuccess
              ? 'bg-[#DCFCE7] text-[#15803D]'
              : isPending
                ? 'bg-[#FEF3C7] text-[#B45309]'
                : 'bg-[#FEE2E2] text-[#B91C1C]'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="w-9 h-9" />
          ) : isPending ? (
            <Clock className="w-9 h-9 animate-pulse" />
          ) : (
            <XCircle className="w-9 h-9" />
          )}
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-[#202648]">
            {loading
              ? isAr
                ? 'جارٍ تأكيد عملية الدفع...'
                : 'Confirming your payment...'
              : isSuccess
                ? isAr
                  ? 'تم الدفع بنجاح!'
                  : 'Payment Successful!'
                : isPending
                  ? isAr
                    ? 'عملية الدفع قيد المراجعة'
                    : 'Payment Pending Confirmation'
                  : isAr
                    ? 'لم تكتمل عملية الدفع'
                    : 'Payment Could Not Be Completed'}
          </h1>
          <p className="text-sm text-[#64748B]">
            {error
              ? error
              : isSuccess
                ? isAr
                  ? 'تم التحقق من الدفع عبر Paymob وتفعيل حجزك أو اشتراكك فوراً.'
                  : 'Your Paymob payment has been verified and your booking or subscription is now active.'
                : isPending
                  ? isAr
                    ? 'ننتظر إشعار التأكيد النهائي من Paymob. ستظهر حالتك المحدّثة في لوحة العضو خلال لحظات.'
                    : 'Waiting for final confirmation from Paymob. Your updated status will appear in your dashboard shortly.'
                  : isAr
                    ? 'يمكنك المحاولة مرة أخرى من لوحة العضو أو اختيار وسيلة دفع أخرى.'
                    : 'You can try again from your member dashboard or choose another payment method.'}
          </p>
        </div>

        {receipt && (
          <div className="bg-[#F8FAFC] rounded-2xl border border-[#E5E7EB] p-4 text-start space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#64748B]">{isAr ? 'رقم الإيصال' : 'Receipt Ref'}</span>
              <span className="font-num font-bold text-[#202648]">{receipt.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{isAr ? 'المبلغ' : 'Amount'}</span>
              <span className="font-num font-bold text-[#202648]">
                {formatCurrency(receipt.amount, isAr ? 'ar' : 'en')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{isAr ? 'الوسيلة' : 'Gateway'}</span>
              <span className="font-bold text-[#202648]">{receipt.method}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{isAr ? 'الحالة' : 'Status'}</span>
              <span className="font-bold text-[#202648]">{receipt.status}</span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/member"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#202648] text-white text-sm font-bold hover:bg-[#171B36]"
          >
            <span>{isAr ? 'الذهاب للوحة العضو' : 'Go to Member Dashboard'}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
          {!isSuccess && !loading && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#202648] hover:border-[#F49A38] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isAr ? 'تحديث الحالة' : 'Refresh Status'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
