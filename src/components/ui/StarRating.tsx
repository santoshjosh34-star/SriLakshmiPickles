import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (val: number) => void;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export function StarRating({ value, onChange, size = 'md', label = 'Star rating' }: StarRatingProps) {
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4.5 w-4.5';

  if (!onChange) {
    return (
      <div className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconClass} ${
              star <= Math.round(value)
                ? 'fill-[#c98a1a] text-[#c98a1a]'
                : 'text-[#d6c3a3]'
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          aria-label={`Rate ${star} out of 5`}
          aria-checked={value === star}
          role="radio"
          className="p-1 rounded hover:bg-[#f5ede0] transition-colors cursor-pointer"
        >
          <Star
            className={`${iconClass} ${
              star <= value ? 'fill-[#c98a1a] text-[#c98a1a]' : 'text-[#c4ad86]'
            }`}
          />
        </button>
      ))}
    </div>
  );
}
