import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import { ChevronLeft, ChevronRight, Maximize, Minimize } from "lucide-react";
import { cn } from "@/lib/utils";
import { type BookReview } from "@shared/schema";
import StarRating from "./StarRating";
import defaultBookCover from "@assets/af0189c9-432b-4432-ab33-5eb35259a83f_1758779596942.png";
import bakgrundImage from "@assets/bakgrund_svart_1755521874218.png";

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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [carouselRef, setCarouselRef] = useState<HTMLDivElement | null>(null);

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

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isFullscreen) {
        exitFullscreen();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  // Fullscreen functions
  const enterFullscreen = useCallback(async () => {
    if (carouselRef && carouselRef.requestFullscreen) {
      try {
        await carouselRef.requestFullscreen();
      } catch (error) {
        console.log('Fullscreen request failed:', error);
      }
    }
  }, [carouselRef]);

  const exitFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        console.log('Exit fullscreen failed:', error);
      }
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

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
    <div 
      ref={setCarouselRef}
      className={cn(
        "relative w-full overflow-hidden bg-transparent transition-all duration-500",
        isFullscreen 
          ? "h-screen w-screen fixed inset-0 z-[9999] bg-[#0a0a0f]" 
          : "h-[65vh] sm:h-[75vh] md:h-[70vh] lg:h-[75vh] xl:h-[80vh]"
      )} 
      data-testid="book-carousel"
    >
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Fullscreen Background Image */}
        {isFullscreen && (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 transition-opacity duration-500"
            style={{ backgroundImage: `url(${bakgrundImage})` }}
          />
        )}
        
        <div className="absolute inset-0 bg-transparent" />
        <div 
          className={cn(
            "absolute inset-0 opacity-30 mix-blend-screen transition-all duration-500",
            isFullscreen && "opacity-50"
          )}
          style={{
            background: isFullscreen ? `
              radial-gradient(800px 600px at 50% 50%, rgba(124,92,255,0.15), transparent 80%),
              radial-gradient(1600px 800px at 15% 10%, rgba(124,92,255,0.25), transparent 60%),
              radial-gradient(1400px 1000px at 85% 80%, rgba(92,124,255,0.22), transparent 60%)
            ` : `
              radial-gradient(600px 400px at 50% 50%, rgba(124,92,255,0.10), transparent 80%),
              radial-gradient(1200px 600px at 15% 10%, rgba(124,92,255,0.18), transparent 60%),
              radial-gradient(1000px 800px at 85% 80%, rgba(92,124,255,0.16), transparent 60%)
            `
          }}
        />
      </div>

      {/* Fullscreen Brand Text */}
      {isFullscreen && (
        <div className="absolute top-6 left-6 z-50 text-white/90 transition-all duration-500">
          <h1 className="text-xl md:text-2xl font-black leading-tight">
            TTC-boktips
          </h1>
          <p className="text-sm md:text-base text-white/70 font-medium -mt-1">
            Boktips som rullar
          </p>
        </div>
      )}

      {/* Fullscreen Toggle Button */}
      <button
        onClick={toggleFullscreen}
        className={cn(
          "absolute top-4 right-4 z-50 p-3 rounded-full backdrop-blur-lg border border-white/10 transition-all duration-300 hover:scale-110 hover:border-white/20",
          "bg-black/40 hover:bg-black/60 text-white/80 hover:text-white group",
          "focus:outline-none focus:ring-2 focus:ring-[#7c5cff]/50"
        )}
        data-testid="button-fullscreen"
        aria-label={isFullscreen ? "Avsluta helskärm" : "Visa i helskärm"}
      >
        {isFullscreen ? (
          <Minimize className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
        ) : (
          <Maximize className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
        )}
      </button>

      {/* Main Stage */}
      <div 
        className={cn(
          "relative w-full h-full flex items-center justify-center transition-all duration-500",
          isFullscreen 
            ? "px-8 py-8 pb-20" 
            : "px-1 py-1 pb-16 md:px-0 md:py-2 md:pb-0"
        )} 
        style={{ perspective: isFullscreen ? '2000px' : '1600px' }}
      >
        
        {/* Ghost Previews (Side Covers) - Hidden on Mobile */}
        {books.length > 1 && (
          <>
            <div 
              className={cn(
                "hidden md:block absolute top-1/2 -translate-y-1/2 z-10 rounded-lg overflow-hidden opacity-40 cursor-pointer transition-all duration-500 hover:opacity-60",
                isFullscreen 
                  ? "left-12 w-40 h-56" 
                  : "left-4 w-32 h-44"
              )}
              onClick={() => goToPrevious()}
              style={{
                filter: 'blur(0.6px) saturate(95%)',
                boxShadow: isFullscreen 
                  ? '0 24px 80px rgba(0,0,0,0.65)' 
                  : '0 18px 60px rgba(0,0,0,0.55)',
                border: '1px solid rgba(255,255,255,0.06)',
                transform: isFullscreen 
                  ? 'translateY(-50%) rotateY(14deg) scale(0.92)' 
                  : 'translateY(-50%) rotateY(16deg) scale(0.88)'
              }}
            >
              <img 
                src={prevBook.coverImagePath || defaultBookCover} 
                alt="Föregående bok"
                className="w-full h-full object-cover"
              />
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(90% 70% at 50% 40%, transparent 30%, rgba(0,0,0,0.45) 80%, rgba(0,0,0,0.78))'
                }}
              />
            </div>

            <div 
              className={cn(
                "hidden md:block absolute top-1/2 -translate-y-1/2 z-10 rounded-lg overflow-hidden opacity-40 cursor-pointer transition-all duration-500 hover:opacity-60",
                isFullscreen 
                  ? "right-12 w-40 h-56" 
                  : "right-4 w-32 h-44"
              )}
              onClick={() => goToNext()}
              style={{
                filter: 'blur(0.6px) saturate(95%)',
                boxShadow: isFullscreen 
                  ? '0 24px 80px rgba(0,0,0,0.65)' 
                  : '0 18px 60px rgba(0,0,0,0.55)',
                border: '1px solid rgba(255,255,255,0.06)',
                transform: isFullscreen 
                  ? 'translateY(-50%) rotateY(-14deg) scale(0.92)' 
                  : 'translateY(-50%) rotateY(-16deg) scale(0.88)'
              }}
            >
              <img 
                src={nextBook.coverImagePath || defaultBookCover} 
                alt="Nästa bok"
                className="w-full h-full object-cover"
              />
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
              "relative w-full bg-[#13131aee] backdrop-blur-lg border border-white/6 shadow-2xl transition-all duration-900 z-20",
              "grid grid-cols-1 md:grid-cols-5 transition-all duration-500",
              isFullscreen 
                ? "mx-8 my-8 max-w-7xl gap-4 md:gap-12 p-6 md:p-12 rounded-[18px] md:rounded-[28px]" 
                : "mx-1 md:mx-16 my-0 md:my-4 max-w-5xl gap-2 md:gap-7 p-3 md:p-7 rounded-[14px] md:rounded-[22px]",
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
                className={cn(
                  "relative overflow-hidden shadow-2xl aspect-[3/4.2] w-32 md:w-full transition-all duration-500",
                  isFullscreen 
                    ? "rounded-[12px] md:rounded-[18px] max-w-md" 
                    : "rounded-[10px] md:rounded-[14px] max-w-sm"
                )}
                style={{
                  boxShadow: isFullscreen 
                    ? '0 24px 70px rgba(0,0,0,0.7)' 
                    : '0 18px 50px rgba(0,0,0,0.6)',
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
                
                <img
                  src={currentBook.coverImagePath || defaultBookCover}
                  alt={`Omslag för ${currentBook.canonicalTitle}`}
                  className="w-full h-full object-cover transform-gpu"
                  style={{
                    animation: 'kenBurns 14s ease-in-out alternate infinite'
                  }}
                />
                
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
            <div 
              className={cn(
                "col-span-1 md:col-span-3 flex flex-col justify-center text-center md:text-left transition-all duration-500",
                isFullscreen 
                  ? "gap-2 md:gap-6" 
                  : "gap-1 md:gap-4"
              )} 
              style={{ transformStyle: 'preserve-3d' }}
            >
              
              {/* Badge */}
              <div 
                className={cn(
                  "inline-flex items-center rounded-full bg-gradient-to-r from-white/7 to-white/2 border border-white/8 w-fit shadow-lg mx-auto md:mx-0 transition-all duration-500",
                  isFullscreen 
                    ? "gap-2 md:gap-4 px-3 md:px-6 py-2 md:py-4" 
                    : "gap-1 md:gap-3 px-2 md:px-4 py-1 md:py-3"
                )}
              >
                <span className={cn(
                  "transition-all duration-500",
                  isFullscreen ? "text-lg md:text-2xl" : "text-sm md:text-xl"
                )}>📚</span>
                <span className={cn(
                  "text-white font-medium transition-all duration-500",
                  isFullscreen ? "text-sm md:text-xl" : "text-xs md:text-base"
                )}>Elevtips</span>
              </div>

              {/* Title */}
              <h2 className={cn(
                "font-black leading-tight text-white mb-0 transition-all duration-500",
                isFullscreen 
                  ? "text-lg md:text-4xl lg:text-5xl xl:text-6xl" 
                  : "text-base md:text-3xl lg:text-4xl xl:text-5xl"
              )}>
                {currentBook.canonicalTitle}
              </h2>

              {/* Author */}
              <p className={cn(
                "text-[#a7a7b0] -mt-1 transition-all duration-500",
                isFullscreen 
                  ? "text-base md:text-xl lg:text-2xl" 
                  : "text-sm md:text-lg lg:text-xl"
              )}>av {currentBook.canonicalAuthor}</p>

              {/* Rating & Review Count */}
              <div className={cn(
                "flex items-center justify-center md:justify-start transition-all duration-500",
                isFullscreen ? "gap-2 md:gap-4" : "gap-1 md:gap-3"
              )}>
                <StarRating 
                  rating={currentBook.averageRating} 
                  readonly 
                  size="sm"
                  className={cn(
                    "transition-all duration-500",
                    isFullscreen ? "scale-100 md:scale-125" : "scale-90 md:scale-110"
                  )}
                />
                <span className={cn(
                  "font-bold text-[#ffd166] transition-all duration-500",
                  isFullscreen ? "text-base md:text-xl" : "text-sm md:text-lg"
                )}>
                  {currentBook.averageRating}/5
                </span>
                {currentBook.totalReviews > 1 && (
                  <span className={cn(
                    "text-[#a7a7b0] transition-all duration-500",
                    isFullscreen ? "text-sm md:text-base" : "text-xs md:text-sm"
                  )}>
                    ({currentBook.totalReviews} recensioner)
                  </span>
                )}
              </div>

              {/* Reviews - Show max 2 review texts with enhanced separation */}
              {currentBook.reviews.length > 0 && (
                <div className={cn(
                  "transition-all duration-500",
                  isFullscreen 
                    ? "space-y-3 md:space-y-5" 
                    : "space-y-2 md:space-y-3",
                  currentBook.totalReviews > 1 && (isFullscreen ? "space-y-4 md:space-y-6" : "space-y-3 md:space-y-4")
                )}>
                  {currentBook.reviews.slice(0, isFullscreen ? 3 : 2).map((review, index) => (
                    <blockquote 
                      key={review.id}
                      className={cn(
                        "text-[#f2f2f6] leading-relaxed font-medium transition-all duration-500",
                        "rounded-lg bg-white/[0.02] border border-white/[0.06] backdrop-blur-sm hover:bg-white/[0.04] hover:border-white/[0.1]",
                        isFullscreen 
                          ? "text-base md:text-xl lg:text-2xl px-4 md:px-6 py-3 md:py-5" 
                          : "text-sm md:text-lg lg:text-xl px-3 md:px-4 py-2 md:py-3",
                        currentBook.totalReviews > 1 && index === 1 && "mt-1"
                      )}
                      style={{
                        display: '-webkit-box',
                        WebkitLineClamp: isFullscreen 
                          ? (currentBook.totalReviews === 1 ? 6 : 4) 
                          : (currentBook.totalReviews === 1 ? 4 : 3),
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.03)'
                      }}
                      data-testid={`book-review-${index}`}
                    >
                      "{review.reviewText}"
                    </blockquote>
                  ))}
                  {currentBook.totalReviews > (isFullscreen ? 3 : 2) && (
                    <p className={cn(
                      "text-[#a7a7b0] px-2 md:px-0 italic transition-all duration-500",
                      isFullscreen 
                        ? "text-sm md:text-base mt-3 md:mt-4" 
                        : "text-xs md:text-sm mt-2 md:mt-3"
                    )}>
                      ...och {currentBook.totalReviews - (isFullscreen ? 3 : 2)} fler recensioner
                    </p>
                  )}
                </div>
              )}


            </div>

            {/* Progress Bar */}
            <div 
              className={cn(
                "absolute overflow-hidden rounded-full border border-white/6 transition-all duration-500",
                isFullscreen 
                  ? "left-6 md:left-12 right-6 md:right-12 bottom-6 md:bottom-8 h-2 bg-white/10" 
                  : "left-2 md:left-6 right-2 md:right-6 bottom-2 md:bottom-5 h-1 bg-white/8"
              )}
              aria-hidden="true"
            >
              <div 
                className="h-full bg-gradient-to-r from-[#7c5cff] to-[#5c7cff] shadow-lg"
                style={{
                  width: '0%',
                  animation: `progressBar 7s linear forwards`,
                  boxShadow: isFullscreen 
                    ? '0 0 18px rgba(124,92,255,0.8)' 
                    : '0 0 14px rgba(124,92,255,0.6)'
                }}
              />
            </div>
          </div>
        )}
      </div>



      {/* Mobile Navigation Indicators */}
      <div className={cn(
        "md:hidden absolute left-1/2 -translate-x-1/2 flex gap-2 z-50 bg-black/60 backdrop-blur-sm rounded-full border border-white/10 transition-all duration-500",
        isFullscreen 
          ? "bottom-8 px-4 py-3" 
          : "bottom-4 px-3 py-2"
      )}>
        {books.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={cn(
              "rounded-full transition-all duration-300 touch-manipulation",
              isFullscreen ? "w-5 h-5" : "w-4 h-4",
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