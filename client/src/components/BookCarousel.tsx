import { useState, useEffect, useCallback } from "react";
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
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [previousIndex, setPreviousIndex] = useState(-1);

  useEffect(() => {
    if (!isAutoPlaying || books.length <= 1 || isTransitioning) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => {
        const newIndex = (prev + 1) % books.length;
        setPreviousIndex(prev);
        setIsTransitioning(true);
        setTimeout(() => setIsTransitioning(false), 1200);
        return newIndex;
      });
    }, 7000); // 7 seconds to read the text

    return () => clearInterval(interval);
  }, [books.length, isAutoPlaying, isTransitioning]);

  const goToSlide = useCallback((index: number) => {
    if (index === currentIndex || isTransitioning) return;
    
    setIsTransitioning(true);
    setPreviousIndex(currentIndex);
    setCurrentIndex(index);
    setIsAutoPlaying(false);
    
    setTimeout(() => {
      setIsTransitioning(false);
      setIsAutoPlaying(true);
    }, 1200); // Match animation duration
  }, [currentIndex, isTransitioning]);

  const goToPrevious = useCallback(() => {
    if (isTransitioning) return;
    const newIndex = (currentIndex - 1 + books.length) % books.length;
    goToSlide(newIndex);
  }, [currentIndex, isTransitioning, books.length, goToSlide]);

  const goToNext = useCallback(() => {
    if (isTransitioning) return;
    const newIndex = (currentIndex + 1) % books.length;
    goToSlide(newIndex);
  }, [currentIndex, isTransitioning, books.length, goToSlide]);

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
      <div className="flex items-center justify-center min-h-[600px] relative">
        {/* Navigation Button - Previous */}
        <button
          onClick={goToPrevious}
          disabled={isTransitioning}
          className={cn(
            "absolute left-4 z-[60] p-3 rounded-full transition-all duration-300",
            "bg-black/60 hover:bg-black/80 backdrop-blur-sm",
            "hover:scale-110 active:scale-95",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
          data-testid="carousel-prev"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>

        {/* Books Display */}
        <div className="flex items-center justify-center space-x-6 perspective-1000 relative z-50" style={{ height: '550px', paddingTop: '50px', paddingBottom: '50px' }}>
          {getVisibleBooks().map(({ book, index, position }) => {
            const isActive = position === 0;
            const wasActive = index === previousIndex;
            const scale = isActive ? 1.2 : position === -1 || position === 1 ? 0.85 : 0.7;
            const opacity = isActive ? 1 : position === -1 || position === 1 ? 0.8 : 0.5;
            const zIndex = isActive ? 100 : 50 - Math.abs(position);
            const rotateY = isActive ? 0 : position * 12;
            const translateX = position * 30;
            const translateY = isActive ? -15 : Math.abs(position) * 8;
            const translateZ = isActive ? 0 : -Math.abs(position) * 40;
            
            // Determine animation class
            let animationClass = '';
            if (isTransitioning) {
              if (isActive && !wasActive) {
                animationClass = 'entering';
              } else if (wasActive && !isActive) {
                animationClass = 'exiting';
              }
            }
            
            return (
              <div
                key={`${book.id}-${position}`}
                className={cn(
                  "cursor-pointer carousel-book relative transform-gpu",
                  isActive && "active",
                  animationClass
                )}
                style={{
                  transform: `scale(${scale}) translateX(${translateX}px) translateY(${translateY}px) translateZ(${translateZ}px) rotateY(${rotateY}deg)`,
                  opacity,
                  zIndex,
                  filter: isActive ? 'none' : 'grayscale(100%) brightness(0.5) blur(2px)',
                  transition: animationClass ? 'none' : 'all 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                }}
                onClick={() => goToSlide(index)}
                data-testid={`carousel-book-${index}`}
              >
                <div className="relative group">
                  {book.coverImagePath ? (
                    <img
                      src={book.coverImagePath}
                      alt={`Omslag för ${book.title}`}
                      className={cn(
                        "w-64 h-96 object-cover rounded-xl transition-all duration-500 shadow-2xl",
                        isActive ? "book-cover-shadow-active" : "book-cover-shadow"
                      )}
                      style={{
                        borderRadius: '12px',
                        border: isActive ? '2px solid rgba(255, 215, 0, 0.5)' : 'none'
                      }}
                    />
                  ) : (
                    <div className={cn(
                      "w-64 h-96 bg-dark-surface rounded-xl flex items-center justify-center transition-all duration-500 shadow-2xl",
                      isActive ? "book-cover-shadow-active" : "book-cover-shadow"
                    )} style={{
                      border: isActive ? '2px solid rgba(255, 215, 0, 0.5)' : 'none'
                    }}>
                      <div className="text-center p-4">
                        <h4 className="font-semibold text-sm mb-2">{book.title}</h4>
                        <p className="text-text-secondary text-xs">{book.author}</p>
                      </div>
                    </div>
                  )}
                  
                  {/* Enhanced glow effects for active book */}
                  {isActive && (
                    <>
                      <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-accent-gold/30 via-transparent to-accent-gold/10 opacity-60 pointer-events-none animate-pulse-subtle" />
                      <div className="absolute -inset-2 rounded-xl bg-gradient-to-r from-transparent via-accent-gold/20 to-transparent opacity-40 pointer-events-none blur-sm" style={{
                        animation: 'floatEffect 4s ease-in-out infinite'
                      }} />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Button - Next */}
        <button
          onClick={goToNext}
          disabled={isTransitioning}
          className={cn(
            "absolute right-4 z-[60] p-3 rounded-full transition-all duration-300",
            "bg-black/60 hover:bg-black/80 backdrop-blur-sm",
            "hover:scale-110 active:scale-95",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
          data-testid="carousel-next"
        >
          <ChevronRight className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* Active Book Info */}
      {currentBook && (
        <div 
          className={cn(
            "mt-12 text-center max-w-2xl mx-auto transition-all duration-1000",
            "transform",
            isTransitioning ? "opacity-0 translate-y-4" : "opacity-100 translate-y-0"
          )} 
          data-testid="carousel-info"
          key={currentBook.id}
        >
          <h3 className="text-3xl font-bold text-white mb-3 transition-all duration-500">
            {currentBook.title}
          </h3>
          <p className="text-xl text-gray-300 mb-6 transition-all duration-500">
            av {currentBook.author}
          </p>
          
          <div className="mb-8 transform transition-all duration-700 delay-100">
            <StarRating rating={currentBook.rating} readonly size="lg" className="justify-center" />
          </div>
          
          {currentBook.reviewText && (
            <p className="text-lg text-gray-200 leading-relaxed mb-8 italic transition-all duration-500 delay-200" data-testid="book-review">
              "{currentBook.reviewText}"
            </p>
          )}
          
          <p className="text-gray-400 transition-all duration-500 delay-300" data-testid="book-reviewer">
            - {currentBook.reviewerName}
          </p>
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
