import { useQuery } from "@tanstack/react-query";
import { type BookReview } from "@shared/schema";
import BookCarousel from "@/components/BookCarousel";

export default function Home() {
  const { data: featuredBooks = [], isLoading } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/featured"],
  });

  return (
    <main className="pt-16 pb-12 bg-black min-h-screen" data-testid="home-page">
      {/* Hero Section */}
      <section className="relative py-12 z-10">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-4 text-white" data-testid="hero-title">
            Upptäck din nästa 
            <span className="text-accent-gold"> favorit</span>
          </h1>
          <p className="text-xl text-gray-300 mb-12 max-w-2xl mx-auto" data-testid="hero-subtitle">
            Utforska boktips från våra elever och hitta din nästa spännande läsupplevelse
          </p>
        </div>
      </section>
      
      {/* Carousel Section */}
      <section className="relative py-8 z-20">
        <div className="max-w-7xl mx-auto">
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
