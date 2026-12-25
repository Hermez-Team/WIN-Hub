import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../common/Modal';
import type { BookingRecord } from '../../types/models';

interface RatingModalProps {
  booking: BookingRecord | null;
  onClose: () => void;
  onSubmit: (bookingId: string, rating: number, comment: string) => Promise<void>;
}

export const RatingModal: React.FC<RatingModalProps> = ({ booking, onClose, onSubmit }) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!booking) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(booking.bookingId, stars, comment);
      setComment('');
      setStars(5);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={!!booking} onClose={onClose} title={t('member.ratingTitle')} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="text-center">
          <p className="text-sm text-[#64748B] mb-1">
            {booking.unitLabel} · <span className="font-num">{booking.bookingRef}</span>
          </p>
          <div className="flex items-center justify-center gap-2 py-3">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`${value} star`}
                onClick={() => setStars(value)}
                className="p-1 transition-transform hover:scale-110 cursor-pointer"
              >
                <Star
                  className={`w-9 h-9 ${
                    value <= stars
                      ? 'fill-[#F49A38] text-[#F49A38]'
                      : 'text-[#CBD5E1]'
                  }`}
                />
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-[#F49A38] font-num">{stars} / 5</p>
        </div>

        <div>
          <label className="block text-sm font-bold text-[#1A1E36] mb-1.5">
            {t('member.ratingComment')}
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              isAr ? 'مثال: هدوء ممتاز وإنترنت سريع...' : 'e.g., Calm workspace and fast Wi-Fi...'
            }
            className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#64748B] hover:bg-[#F4F5F9] cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t('common.loading') : t('member.submitRating')}
          </button>
        </div>
      </form>
    </Modal>
  );
};
