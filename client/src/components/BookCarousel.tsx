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
    }, 5000);

    return () => clearInterval(interval);
  }, [books.length, isAutoPlaying]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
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

  return (
    <div className="relative max-w-6xl mx-auto" data-testid="book-carousel">
      {/* Carousel Container */}
      <div className="flex justify-center items-center py-8 space-x-4 md:space-x-8">
        {/* Navigation Button - Previous */}
        <button
          onClick={goToPrevious}
          className="absolute left-0 z-10 p-2 rounded-full bg-dark-surface/80 hover:bg-dark-surface transition-colors"
          data-testid="carousel-prev"
        >
          <ChevronLeft className="w-6 h-6 text-text-primary" />
        </button>

        {/* Books Display */}
        <div className="flex justify-center items-end space-x-4 md:space-x-6">
          {books.map((book, index) => {
            const position = getBookPosition(index);
            const isActive = index === currentIndex;
            
            return (
              <div
                key={book.id}
                className={cn(
                  "carousel-book transition-all duration-500 cursor-pointer",
                  position === 'center' && "active transform scale-110 z-10",
                  position === 'adjacent' && "transform scale-90",
                  position === 'far' && "transform scale-75 hidden md:block",
                  !isActive && "opacity-60"
                )}
                onClick={() => goToSlide(index)}
                data-testid={`carousel-book-${index}`}
              >
                <div className="relative">
                  {book.coverImagePath ? (
                    <img
                      src={book.coverImagePath}
                      alt={`Omslag för ${book.title}`}
                      className={cn(
                        "object-cover rounded-lg book-cover-shadow",
                        position === 'center' && "w-64 h-96",
                        position === 'adjacent' && "w-52 h-78",
                        position === 'far' && "w-48 h-72"
                      )}
                    />
                  ) : (
                    <div 
                      className={cn(
                        "bg-dark-surface rounded-lg book-cover-shadow flex items-center justify-center",
                        position === 'center' && "w-64 h-96",
                        position === 'adjacent' && "w-52 h-78", 
                        position === 'far' && "w-48 h-72"
                      )}
                    >
                      <div className="text-center p-4">
                        <h4 className="font-semibold text-sm mb-2">{book.title}</h4>
                        <p className="text-text-secondary text-xs">{book.author}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Button - Next */}
        <button
          onClick={goToNext}
          className="absolute right-0 z-10 p-2 rounded-full bg-dark-surface/80 hover:bg-dark-surface transition-colors"
          data-testid="carousel-next"
        >
          <ChevronRight className="w-6 h-6 text-text-primary" />
        </button>
      </div>

      {/* Book Info Overlay */}
      {currentBook && (
        <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2 glassmorphism rounded-lg p-6 w-80 animate-fade-in" data-testid="carousel-info">
          <h3 className="text-xl font-semibold mb-2" data-testid="book-title">{currentBook.title}</h3>
          <p className="text-text-secondary mb-3" data-testid="book-author">Av {currentBook.author}</p>
          
          <div className="mb-3">
            <StarRating rating={currentBook.rating} readonly size="md" />
          </div>
          
          {currentBook.reviewText && (
            <p className="text-sm text-text-secondary mb-2" data-testid="book-review">
              "{currentBook.reviewText.length > 80 
                ? `${currentBook.reviewText.substring(0, 80)}...` 
                : currentBook.reviewText}"
            </p>
          )}
          <p className="text-xs text-text-muted" data-testid="book-reviewer">- {currentBook.reviewerName}</p>
        </div>
      )}

      {/* Carousel Indicators */}
      <div className="flex justify-center mt-16 space-x-2" data-testid="carousel-indicators">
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
