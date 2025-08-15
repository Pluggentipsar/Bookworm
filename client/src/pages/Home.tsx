import { useQuery } from "@tanstack/react-query";
import { type BookReview } from "@shared/schema";
import BookCarousel from "@/components/BookCarousel";

export default function Home() {
  const { data: featuredBooks = [], isLoading } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/featured"],
  });

  return (
    <main className="pt-16 pb-12 bg-black min-h-screen" data-testid="home-page">
      {/* Carousel Section */}
      <section className="relative py-16">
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
