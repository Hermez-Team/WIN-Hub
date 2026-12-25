import React from 'react';
import { SearchX } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-[#E5E7EB] bg-white">
      <div className="w-12 h-12 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center mb-4">
        {icon ?? <SearchX className="w-6 h-6" />}
      </div>
      <h4 className="text-base font-bold text-[#1A1E36] mb-1">{title}</h4>
      {description && <p className="text-sm text-[#64748B] max-w-sm mb-5">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 rounded-xl bg-[#202648] text-white text-sm font-bold hover:bg-[#171B36] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
