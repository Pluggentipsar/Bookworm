import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating?: number;
  onRatingChange?: (rating: number) => void;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function StarRating({ 
  rating = 0, 
  onRatingChange, 
  readonly = false, 
  size = "md",
  className 
}: StarRatingProps) {
  const [hoveredRating, setHoveredRating] = useState(0);

  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6"
  };

  const handleStarClick = (newRating: number) => {
    if (!readonly && onRatingChange) {
      onRatingChange(newRating);
    }
  };

  const displayRating = hoveredRating || rating;

  return (
    <div 
      className={cn("flex items-center space-x-1", className)}
      data-testid="star-rating"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          className={cn(
            "transition-colors duration-200",
            !readonly && "hover:scale-110 cursor-pointer",
            readonly && "cursor-default"
          )}
          onClick={() => handleStarClick(star)}
          onMouseEnter={() => !readonly && setHoveredRating(star)}
          onMouseLeave={() => !readonly && setHoveredRating(0)}
          data-testid={`star-${star}`}
        >
          <Star
            className={cn(
              sizeClasses[size],
              star <= displayRating
                ? "fill-accent-gold text-accent-gold"
                : "fill-transparent text-gray-400"
            )}
          />
        </button>
      ))}
      {rating > 0 && (
        <span className="text-sm text-text-muted ml-2" data-testid="rating-value">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
}
