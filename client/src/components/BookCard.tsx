import { type BookReview } from "@shared/schema";
import StarRating from "./StarRating";
import { cn } from "@/lib/utils";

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
      {book.coverImagePath ? (
        <img
          src={book.coverImagePath}
          alt={`Omslag för ${book.title}`}
          className="w-full h-64 object-cover rounded-lg mb-4"
          data-testid="book-cover-image"
        />
      ) : (
        <div className="w-full h-64 bg-dark rounded-lg mb-4 flex items-center justify-center" data-testid="book-cover-placeholder">
          <div className="text-center p-4">
            <h4 className="font-semibold text-sm mb-2">{book.title}</h4>
            <p className="text-text-secondary text-xs">{book.author}</p>
          </div>
        </div>
      )}
      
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
      <p className="text-text-muted text-xs" data-testid="book-reviewer">- {book.reviewerName}</p>
    </div>
  );
}
