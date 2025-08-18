import { useQuery } from "@tanstack/react-query";
import { type BookReview } from "@shared/schema";
import BookCarousel from "@/components/BookCarousel";

export default function Home() {
  const { data: featuredBooks = [], isLoading } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/featured"],
  });

  return (
    <main className="pt-16 bg-black min-h-screen overflow-hidden" data-testid="home-page">
      {/* Header Section - Fixed at top */}
      <section className="relative">
        <div className="max-w-7xl mx-auto px-4 text-center pt-8 pb-6">
          <h1 className="text-4xl md:text-5xl font-bold mb-2 text-white" data-testid="hero-title">
            TTC:s Boktips
            <span className="text-accent-gold"> ⭐</span>
          </h1>
          <div className="text-xl md:text-2xl font-medium mb-4 text-gray-300" data-testid="tagline">
            Boktips som <span className="text-accent-gold font-semibold">rullar</span>
          </div>
          <p className="text-lg text-gray-300 mb-6 max-w-2xl mx-auto" data-testid="hero-subtitle">
            Utforska boktips från våra elever och hitta din nästa spännande läsupplevelse
          </p>
        </div>
      </section>
      
      {/* Carousel Section - Flexible height */}
      <section className="relative flex-1">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="max-w-7xl mx-auto w-full">
            {isLoading ? (
              <div className="flex justify-center items-center py-20" data-testid="carousel-loading">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-gold"></div>
              </div>
            ) : (
              <BookCarousel books={featuredBooks} />
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
