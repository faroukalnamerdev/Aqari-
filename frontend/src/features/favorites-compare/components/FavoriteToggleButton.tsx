import React from 'react';

export interface FavoriteToggleButtonProps {
  isFavorite: boolean;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
}

export function FavoriteToggleButton({
  isFavorite,
  disabled = false,
  onToggle,
  className = '',
}: FavoriteToggleButtonProps): React.ReactElement {
  return (
    <button
      type="button"
      className={`fc-fav-toggle ${isFavorite ? 'fc-fav-toggle--active' : ''} ${className}`.trim()}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
      disabled={disabled}
      onClick={onToggle}
    >
      <span aria-hidden="true">{isFavorite ? '♥' : '♡'}</span>
      <span>{isFavorite ? 'في المفضلة' : 'حفظ للمفضلة'}</span>
    </button>
  );
}
