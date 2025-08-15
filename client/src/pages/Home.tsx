import { useQuery } from "@tanstack/react-query";
import { type BookReview } from "@shared/schema";
import BookCarousel from "@/components/BookCarousel";

export default function Home() {
  const { data: featuredBooks = [], isLoading } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/featured"],
  });

  return (
    <main className="pt-24 pb-12" data-testid="home-page">
      {/* Hero Section with Carousel */}
      <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-dark via-dark-elevated to-dark opacity-90"></div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 animate-fade-in">
            <h2 className="text-4xl md:text-6xl font-bold mb-6" data-testid="hero-title">
              Upptäck din nästa 
              <span className="text-accent-gold"> favorit</span>
            </h2>
            <p className="text-xl text-text-secondary max-w-2xl mx-auto" data-testid="hero-subtitle">
              Utforska boktips från våra elever och hitta din nästa spännande läsupplevelse
            </p>
          </div>

          {/* Carousel */}
          {isLoading ? (
            <div className="flex justify-center items-center py-20" data-testid="carousel-loading">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-gold"></div>
            </div>
          ) : (
            <BookCarousel books={featuredBooks} />
          )}
        </div>
      </section>
    </main>
  );
}
