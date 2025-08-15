import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { type BookReview } from "@shared/schema";
import StarRating from "./StarRating";

interface BookCarouselProps {
  books: BookReview[];
}

export default function BookCarousel({ books }: BookCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying || books.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % books.length);
    }, 7000); // 7 seconds to read the text

    return () => clearInterval(interval);
  }, [books.length, isAutoPlaying]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 15000); // Longer pause when manually clicked
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + books.length) % books.length);
    setIsAutoPlaying(false);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % books.length);
    setIsAutoPlaying(false);
  };

  if (books.length === 0) {
    return (
      <div className="text-center py-20" data-testid="carousel-empty">
        <p className="text-text-secondary text-lg">Inga bokrecensioner att visa</p>
      </div>
    );
  }

  const getBookPosition = (index: number) => {
    const relativeIndex = (index - currentIndex + books.length) % books.length;
    
    if (relativeIndex === 0) return 'center';
    if (relativeIndex === 1 || relativeIndex === books.length - 1) return 'adjacent';
    return 'far';
  };

  const currentBook = books[currentIndex];

  // Calculate visible books with positions
  const getVisibleBooks = () => {
    const visibleBooks = [];
    const totalBooks = books.length;
    
    // Show 5 books at a time (2 left, 1 center, 2 right)
    for (let i = -2; i <= 2; i++) {
      const index = (currentIndex + i + totalBooks) % totalBooks;
      const position = i;
      visibleBooks.push({ book: books[index], index, position });
    }
    
    return visibleBooks;
  };

  return (
    <div className="relative max-w-7xl mx-auto px-4" data-testid="book-carousel">
      {/* Main Carousel */}
      <div className="flex items-center justify-center min-h-[500px] relative overflow-hidden">
        {/* Navigation Button - Previous */}
        <button
          onClick={goToPrevious}
          className="absolute left-4 z-20 p-3 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
          data-testid="carousel-prev"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>

        {/* Books Display */}
        <div className="flex items-center justify-center space-x-6">
          {getVisibleBooks().map(({ book, index, position }) => {
            const isActive = position === 0;
            const scale = isActive ? 1.1 : position === -1 || position === 1 ? 0.85 : 0.7;
            const opacity = isActive ? 1 : position === -1 || position === 1 ? 0.8 : 0.5;
            const zIndex = isActive ? 10 : 5 - Math.abs(position);
            
            return (
              <div
                key={`${book.id}-${position}`}
                className={cn(
                  "transition-all duration-700 cursor-pointer carousel-book",
                  isActive && "active"
                )}
                style={{
                  transform: `scale(${scale}) translateX(${position * 20}px)`,
                  opacity,
                  zIndex
                }}
                onClick={() => goToSlide(index)}
                data-testid={`carousel-book-${index}`}
              >
                {book.coverImagePath ? (
                  <img
                    src={book.coverImagePath}
                    alt={`Omslag för ${book.title}`}
                    className="w-64 h-96 object-cover rounded-lg book-cover-shadow"
                  />
                ) : (
                  <div className="w-64 h-96 bg-dark-surface rounded-lg book-cover-shadow flex items-center justify-center">
                    <div className="text-center p-4">
                      <h4 className="font-semibold text-sm mb-2">{book.title}</h4>
                      <p className="text-text-secondary text-xs">{book.author}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Navigation Button - Next */}
        <button
          onClick={goToNext}
          className="absolute right-4 z-20 p-3 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
          data-testid="carousel-next"
        >
          <ChevronRight className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* Active Book Info */}
      {currentBook && (
        <div className="mt-8 text-center max-w-2xl mx-auto" data-testid="carousel-info">
          <div className="mb-4">
            <StarRating rating={currentBook.rating} readonly size="lg" className="justify-center" />
          </div>
          
          {currentBook.reviewText && (
            <p className="text-lg text-text-secondary leading-relaxed mb-4" data-testid="book-review">
              "{currentBook.reviewText}"
            </p>
          )}
          
          <p className="text-text-muted" data-testid="book-reviewer">- {currentBook.reviewerName}</p>
        </div>
      )}

      {/* Carousel Indicators */}
      <div className="flex justify-center mt-8 space-x-2" data-testid="carousel-indicators">
        {books.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={cn(
              "w-3 h-3 rounded-full transition-all duration-300",
              index === currentIndex
                ? "bg-accent-gold opacity-100"
                : "bg-text-muted opacity-50 hover:opacity-80"
            )}
            data-testid={`carousel-indicator-${index}`}
          />
        ))}
      </div>
    </div>
  );
}
