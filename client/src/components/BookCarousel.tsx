import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { type BookReview } from "@shared/schema";
import StarRating from "./StarRating";

interface GroupedBookReview {
  canonicalTitle: string;
  canonicalAuthor: string;
  reviews: BookReview[];
  averageRating: number;
  totalReviews: number;
  coverImagePath: string | null;
  isFeatured: boolean;
}

interface BookCarouselProps {
  books: GroupedBookReview[];
}

interface BookCarouselRef {
  goToPrevious: () => void;
  goToNext: () => void;
  toggleAutoPlay: () => void;
}

const BookCarousel = forwardRef<BookCarouselRef, BookCarouselProps>(({ books }, ref) => {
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
        setTimeout(() => setIsTransitioning(false), 900);
        return newIndex;
      });
    }, 7000); // 7 seconds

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
    }, 900);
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

  const toggleAutoPlay = useCallback(() => {
    setIsAutoPlaying(!isAutoPlaying);
  }, [isAutoPlaying]);

  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    goToPrevious,
    goToNext,
    toggleAutoPlay,
  }), [goToPrevious, goToNext, toggleAutoPlay]);

  if (books.length === 0) {
    return (
      <div className="text-center py-20" data-testid="carousel-empty">
        <p className="text-text-secondary text-lg">Inga bokrecensioner att visa</p>
      </div>
    );
  }

  const currentBook = books[currentIndex];
  const prevBook = books[(currentIndex - 1 + books.length) % books.length];
  const nextBook = books[(currentIndex + 1) % books.length];

  return (
    <div className="relative w-full h-[65vh] sm:h-[75vh] md:h-[70vh] lg:h-[75vh] xl:h-[80vh] overflow-hidden bg-transparent" data-testid="book-carousel">
      {/* Minimal Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-transparent" />
        <div 
          className="absolute inset-0 opacity-30 mix-blend-screen"
          style={{
            background: `
              radial-gradient(600px 400px at 50% 50%, rgba(124,92,255,0.10), transparent 80%),
              radial-gradient(1200px 600px at 15% 10%, rgba(124,92,255,0.18), transparent 60%),
              radial-gradient(1000px 800px at 85% 80%, rgba(92,124,255,0.16), transparent 60%)
            `
          }}
        />
      </div>

      {/* Main Stage */}
      <div className="relative w-full h-full flex items-center justify-center px-1 py-1 pb-16 md:px-0 md:py-2 md:pb-0" style={{ perspective: '1600px' }}>
        
        {/* Ghost Previews (Side Covers) - Hidden on Mobile */}
        {books.length > 1 && (
          <>
            <div 
              className="hidden md:block absolute left-4 top-1/2 -translate-y-1/2 z-10 w-32 h-44 rounded-lg overflow-hidden opacity-40 cursor-pointer transition-all duration-300 hover:opacity-60"
              onClick={() => goToPrevious()}
              style={{
                filter: 'blur(0.6px) saturate(95%)',
                boxShadow: '0 18px 60px rgba(0,0,0,0.55)',
                border: '1px solid rgba(255,255,255,0.06)',
                transform: 'translateY(-50%) rotateY(16deg) scale(0.88)'
              }}
            >
              {prevBook.coverImagePath ? (
                <img 
                  src={prevBook.coverImagePath} 
                  alt="Föregående bok"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-dark-surface to-dark-elevated flex items-center justify-center">
                  <span className="text-2xl opacity-50">📚</span>
                </div>
              )}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(90% 70% at 50% 40%, transparent 30%, rgba(0,0,0,0.45) 80%, rgba(0,0,0,0.78))'
                }}
              />
            </div>

            <div 
              className="hidden md:block absolute right-4 top-1/2 -translate-y-1/2 z-10 w-32 h-44 rounded-lg overflow-hidden opacity-40 cursor-pointer transition-all duration-300 hover:opacity-60"
              onClick={() => goToNext()}
              style={{
                filter: 'blur(0.6px) saturate(95%)',
                boxShadow: '0 18px 60px rgba(0,0,0,0.55)',
                border: '1px solid rgba(255,255,255,0.06)',
                transform: 'translateY(-50%) rotateY(-16deg) scale(0.88)'
              }}
            >
              {nextBook.coverImagePath ? (
                <img 
                  src={nextBook.coverImagePath} 
                  alt="Nästa bok"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-dark-surface to-dark-elevated flex items-center justify-center">
                  <span className="text-2xl opacity-50">📚</span>
                </div>
              )}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(90% 70% at 50% 40%, transparent 30%, rgba(0,0,0,0.45) 80%, rgba(0,0,0,0.78))'
                }}
              />
            </div>
          </>
        )}

        {/* Main Slide */}
        {currentBook && (
          <div 
            className={cn(
              "relative mx-1 md:mx-16 my-0 md:my-4 max-w-5xl w-full bg-[#13131aee] backdrop-blur-lg rounded-[14px] md:rounded-[22px] border border-white/6 shadow-2xl transition-all duration-900 z-20",
              "grid grid-cols-1 md:grid-cols-5 gap-2 md:gap-7 p-3 md:p-7",
              isTransitioning ? "opacity-0 scale-[0.98] blur-sm" : "opacity-100 scale-100 blur-0"
            )}
            style={{
              boxShadow: '0 20px 60px rgba(0,0,0,0.55), 0 2px 20px rgba(124,92,255,0.15)',
              transformStyle: 'preserve-3d',
              animation: isTransitioning ? (previousIndex < currentIndex ? 'slideInRight 900ms cubic-bezier(0.2,0.7,0.2,1) both' : 'slideInLeft 900ms cubic-bezier(0.2,0.7,0.2,1) both') : undefined
            }}
            data-testid="carousel-info"
            key={`${currentBook.canonicalTitle}-${currentBook.canonicalAuthor}`}
          >
            
            {/* Book Cover */}
            <div className="col-span-1 md:col-span-2 relative mx-auto md:mx-0">
              <div 
                className="relative rounded-[10px] md:rounded-[14px] overflow-hidden shadow-2xl aspect-[3/4.2] w-32 md:w-full max-w-sm"
                style={{
                  boxShadow: '0 18px 50px rgba(0,0,0,0.6)',
                  transformStyle: 'preserve-3d'
                }}
              >
                {/* Shine Effect */}
                <div 
                  className={cn(
                    "absolute inset-0 pointer-events-none opacity-0 z-10",
                    !isTransitioning && "animate-shine"
                  )}
                  style={{
                    background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0) 100%)',
                    transform: 'translateX(-120%) skewX(-20deg)',
                    filter: 'blur(6px)'
                  }}
                />
                
                {currentBook.coverImagePath ? (
                  <img
                    src={currentBook.coverImagePath}
                    alt={`Omslag för ${currentBook.canonicalTitle}`}
                    className="w-full h-full object-cover transform-gpu"
                    style={{
                      animation: 'kenBurns 14s ease-in-out alternate infinite'
                    }}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-dark-surface to-dark-elevated flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-4xl md:text-6xl mb-2 md:mb-4 opacity-50">📚</div>
                      <h4 className="font-bold text-sm md:text-lg mb-1 md:mb-2 px-2">{currentBook.canonicalTitle}</h4>
                      <p className="text-text-secondary text-xs md:text-sm px-2">{currentBook.canonicalAuthor}</p>
                    </div>
                  </div>
                )}
                
                {/* Vignette Overlay */}
                <div 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'radial-gradient(60% 80% at 50% 40%, transparent 30%, rgba(0,0,0,0.35) 70%, rgba(0,0,0,0.72) 100%)'
                  }}
                />
              </div>
            </div>

            {/* Book Info */}
            <div className="col-span-1 md:col-span-3 flex flex-col justify-center gap-1 md:gap-4 text-center md:text-left" style={{ transformStyle: 'preserve-3d' }}>
              
              {/* Badge */}
              <div className="inline-flex items-center gap-1 md:gap-3 px-2 md:px-4 py-1 md:py-3 rounded-full bg-gradient-to-r from-white/7 to-white/2 border border-white/8 w-fit shadow-lg mx-auto md:mx-0">
                <span className="text-sm md:text-xl">📚</span>
                <span className="text-white font-medium text-xs md:text-base">Elevtips</span>
              </div>

              {/* Title */}
              <h2 className="text-base md:text-3xl lg:text-4xl xl:text-5xl font-black leading-tight text-white mb-0">
                {currentBook.canonicalTitle}
              </h2>

              {/* Author */}
              <p className="text-sm md:text-lg lg:text-xl text-[#a7a7b0] -mt-1">av {currentBook.canonicalAuthor}</p>

              {/* Rating & Review Count */}
              <div className="flex items-center gap-1 md:gap-3 justify-center md:justify-start">
                <StarRating 
                  rating={currentBook.averageRating} 
                  readonly 
                  size="sm"
                  className="scale-90 md:scale-110"
                />
                <span className="text-sm md:text-lg font-bold text-[#ffd166]">
                  {currentBook.averageRating}/5
                </span>
                {currentBook.totalReviews > 1 && (
                  <span className="text-xs md:text-sm text-[#a7a7b0]">
                    ({currentBook.totalReviews} recensioner)
                  </span>
                )}
              </div>

              {/* Reviews - Show latest or combine multiple */}
              {currentBook.reviews.length > 0 && (
                <div className="space-y-1 md:space-y-2">
                  {currentBook.reviews.slice(0, currentBook.totalReviews === 1 ? 1 : 2).map((review, index) => (
                    <blockquote 
                      key={review.id}
                      className={cn(
                        "text-sm md:text-lg lg:text-xl text-[#f2f2f6] leading-relaxed font-medium px-2 md:px-0",
                        currentBook.totalReviews > 1 && "text-xs md:text-base lg:text-lg"
                      )}
                      style={{
                        display: '-webkit-box',
                        WebkitLineClamp: currentBook.totalReviews === 1 ? 4 : 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                      data-testid={`book-review-${index}`}
                    >
                      {currentBook.totalReviews > 1 && (
                        <span className="inline-flex items-center gap-1 mr-2">
                          <StarRating rating={review.rating} readonly size="sm" />
                          <span className="text-[#ffd166] text-xs font-bold">{review.rating}/5</span>
                        </span>
                      )}
                      "{review.reviewText}"
                    </blockquote>
                  ))}
                  {currentBook.totalReviews > 2 && (
                    <p className="text-xs md:text-sm text-[#a7a7b0] px-2 md:px-0 italic">
                      ...och {currentBook.totalReviews - 2} fler recensioner
                    </p>
                  )}
                </div>
              )}


            </div>

            {/* Progress Bar */}
            <div 
              className="absolute left-2 md:left-6 right-2 md:right-6 bottom-2 md:bottom-5 h-1 bg-white/8 overflow-hidden rounded-full border border-white/6"
              aria-hidden="true"
            >
              <div 
                className="h-full bg-gradient-to-r from-[#7c5cff] to-[#5c7cff] shadow-lg"
                style={{
                  width: '0%',
                  animation: `progressBar 7s linear forwards`,
                  boxShadow: '0 0 14px rgba(124,92,255,0.6)'
                }}
              />
            </div>
          </div>
        )}
      </div>



      {/* Mobile Navigation Indicators */}
      <div className="md:hidden absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-50 bg-black/60 backdrop-blur-sm px-3 py-2 rounded-full border border-white/10">
        {books.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={cn(
              "w-4 h-4 rounded-full transition-all duration-300 touch-manipulation",
              index === currentIndex
                ? "bg-accent-gold opacity-100 scale-125"
                : "bg-white/40 opacity-60 hover:opacity-80 active:scale-110"
            )}
            data-testid={`carousel-indicator-${index}`}
          />
        ))}
      </div>
    </div>
  );
});

// Add the useImperativeHandle to expose methods
BookCarousel.displayName = "BookCarousel";

export default BookCarousel;