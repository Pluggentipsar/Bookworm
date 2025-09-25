import { type BookReview } from "@shared/schema";
import StarRating from "./StarRating";
import { cn } from "@/lib/utils";
import defaultBookCover from "@assets/af0189c9-432b-4432-ab33-5eb35259a83f_1758779596942.png";

interface BookCardProps {
  book: BookReview;
  className?: string;
}

export default function BookCard({ book, className }: BookCardProps) {
  return (
    <div 
      className={cn(
        "bg-dark-surface rounded-xl p-6 hover:bg-opacity-80 transition-all duration-300 hover:transform hover:scale-105 book-cover-shadow",
        className
      )}
      data-testid={`book-card-${book.id}`}
    >
      <img
        src={book.coverImagePath || defaultBookCover}
        alt={`Omslag för ${book.title}`}
        className="w-full h-64 object-cover rounded-lg mb-4"
        data-testid="book-cover-image"
      />
      
      <h3 className="text-lg font-semibold mb-2" data-testid="book-title">{book.title}</h3>
      <p className="text-text-secondary text-sm mb-3" data-testid="book-author">Av {book.author}</p>
      
      <div className="mb-3">
        <StarRating rating={book.rating} readonly size="sm" />
      </div>
      
      {book.reviewText && (
        <p className="text-text-secondary text-sm mb-3" data-testid="book-excerpt">
          "{book.reviewText.length > 100 
            ? `${book.reviewText.substring(0, 100)}...` 
            : book.reviewText}"
        </p>
      )}

    </div>
  );
}
