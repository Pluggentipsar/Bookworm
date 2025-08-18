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

        {/* Books Display - Enhanced Layout */}
        <div className="flex items-center justify-center relative z-50" style={{ height: '600px', paddingTop: '40px', paddingBottom: '40px' }}>
          {getVisibleBooks().map(({ book, index, position }) => {
            const isActive = position === 0;
            const wasActive = index === previousIndex;
            const scale = isActive ? 1.3 : position === -1 || position === 1 ? 0.9 : 0.7;
            const opacity = isActive ? 1 : position === -1 || position === 1 ? 0.85 : 0.6;
            const zIndex = isActive ? 100 : 50 - Math.abs(position);
            const rotateY = isActive ? 0 : position * 15;
            const translateX = position * 200;
            const translateY = isActive ? -20 : Math.abs(position) * 10;
            const translateZ = isActive ? 50 : -Math.abs(position) * 60;
            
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
                  "absolute cursor-pointer carousel-book transform-gpu",
                  isActive && "active",
                  animationClass
                )}
                style={{
                  transform: `scale(${scale}) translateX(${translateX}px) translateY(${translateY}px) translateZ(${translateZ}px) rotateY(${rotateY}deg)`,
                  opacity,
                  zIndex,
                  left: '50%',
                  top: '50%',
                  marginLeft: '-100px',
                  marginTop: '-200px',
                  transition: animationClass ? 'none' : 'all 1.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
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
                        "object-cover rounded-2xl transition-all duration-700 shadow-2xl",
                        isActive ? "book-cover-shadow-active w-80 h-[480px]" : "book-cover-shadow w-48 h-72"
                      )}
                      style={{
                        borderRadius: isActive ? '16px' : '12px',
                        border: isActive ? '3px solid rgba(255, 215, 0, 0.7)' : '1px solid rgba(255, 255, 255, 0.1)',
                        objectPosition: 'center center'
                      }}
                    />
                  ) : (
                    <div className={cn(
                      "bg-gradient-to-br from-dark-surface to-dark-elevated rounded-2xl flex items-center justify-center transition-all duration-700 shadow-2xl",
                      isActive ? "book-cover-shadow-active w-80 h-[480px]" : "book-cover-shadow w-48 h-72"
                    )} style={{
                      border: isActive ? '3px solid rgba(255, 215, 0, 0.7)' : '1px solid rgba(255, 255, 255, 0.1)'
                    }}>
                      <div className="text-center p-6">
                        <div className="text-6xl mb-4 opacity-50">📚</div>
                        <h4 className={cn("font-bold mb-2", isActive ? "text-lg" : "text-sm")}>{book.title}</h4>
                        <p className={cn("text-text-secondary", isActive ? "text-base" : "text-xs")}>{book.author}</p>
                      </div>
                    </div>
                  )}
                  
                  {/* Enhanced glow effects for active book */}
                  {isActive && (
                    <>
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-accent-gold/40 via-transparent to-accent-gold/20 opacity-70 pointer-events-none animate-pulse-subtle" />
                      <div className="absolute -inset-4 rounded-2xl bg-gradient-to-r from-transparent via-accent-gold/30 to-transparent opacity-50 pointer-events-none blur-xl" style={{
                        animation: 'floatEffect 5s ease-in-out infinite'
                      }} />
                      <div className="absolute -inset-6 rounded-2xl bg-accent-gold/10 opacity-60 pointer-events-none blur-2xl animate-pulse-subtle" />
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

      {/* Enhanced Book Info Display for School Screen */}
      {currentBook && (
        <div 
          className={cn(
            "mt-16 text-center max-w-5xl mx-auto transition-all duration-1000",
            "transform px-8",
            isTransitioning ? "opacity-0 translate-y-8" : "opacity-100 translate-y-0"
          )} 
          data-testid="carousel-info"
          key={currentBook.id}
        >
          {/* Book Title - Large and Bold with Enhanced Effects */}
          <h3 className="text-6xl font-black mb-6 transition-all duration-700 leading-tight relative">
            <span 
              className="bg-gradient-to-r from-white via-accent-gold via-white via-accent-gold to-white bg-clip-text text-transparent bg-[length:200%_100%]"
              style={{
                animation: 'shimmerText 3s ease-in-out infinite, breatheGlow 4s ease-in-out infinite'
              }}
            >
              {currentBook.title}
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-white via-accent-gold to-white bg-clip-text text-transparent opacity-30 blur-sm -z-10">
              {currentBook.title}
            </div>
          </h3>
          
          {/* Author - Prominent with Glow */}
          <p 
            className="text-3xl text-accent-gold font-semibold mb-8 transition-all duration-700 tracking-wide relative"
            style={{
              textShadow: '0 0 20px rgba(255, 215, 0, 0.5), 0 0 40px rgba(255, 215, 0, 0.3)',
              animation: 'breatheGlow 5s ease-in-out infinite'
            }}
          >
            av {currentBook.author}
          </p>
          
          {/* Rating - Large and Glowing */}
          <div className="flex justify-center mb-12">
            <div className="bg-dark-surface/80 backdrop-blur-lg rounded-2xl p-6 border border-accent-gold/30">
              <StarRating 
                rating={currentBook.rating} 
                readonly 
                size="lg"
                className="scale-150 justify-center"
              />
              <p className="text-2xl font-bold text-accent-gold mt-4">
                {currentBook.rating}/5 stjärnor
              </p>
            </div>
          </div>
          
          {/* Review Text - Large and Readable */}
          {currentBook.reviewText && (
            <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-12 border border-white/10 mb-8 shadow-2xl">
              <blockquote className="text-2xl text-gray-100 leading-relaxed max-w-4xl mx-auto font-medium" data-testid="book-review">
                <span className="text-4xl text-accent-gold leading-none">"</span>
                {currentBook.reviewText}
                <span className="text-4xl text-accent-gold leading-none">"</span>
              </blockquote>
            </div>
          )}
          
          {/* Reviewer - Stylish Attribution */}
          <div className="inline-flex items-center bg-dark-elevated/60 backdrop-blur-lg rounded-full px-8 py-4 border border-accent-gold/20" data-testid="book-reviewer">
            <div className="w-3 h-3 bg-accent-gold rounded-full mr-4 animate-pulse"></div>
            <p className="text-xl text-gray-300 font-medium">
              Recenserad av <span className="text-accent-gold font-semibold">{currentBook.reviewerName}</span>
            </p>
          </div>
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
