import { useQuery } from "@tanstack/react-query";
import { type BookReview } from "@shared/schema";
import BookCarousel from "@/components/BookCarousel";
import bakgrundImage from "@assets/bakgrund_svart_1755521874218.png";
import { useState, useRef } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface GroupedBookReview {
  canonicalTitle: string;
  canonicalAuthor: string;
  reviews: BookReview[];
  averageRating: number;
  totalReviews: number;
  coverImagePath: string | null;
  isFeatured: boolean;
}

export default function Home() {
  const [carouselRef, setCarouselRef] = useState<any>(null);
  const [selectedGenre, setSelectedGenre] = useState<string>("alla");
  
  const { data: genres = [] } = useQuery<string[]>({
    queryKey: ["/api/genres"],
  });
  
  const { data: featuredBooks = [], isLoading } = useQuery<GroupedBookReview[]>({
    queryKey: ["/api/books/featured", selectedGenre],
    queryFn: async () => {
      const params = selectedGenre !== "alla" ? `?genre=${encodeURIComponent(selectedGenre)}` : "";
      const response = await fetch(`/api/books/featured${params}`);
      if (!response.ok) throw new Error('Failed to fetch featured books');
      return response.json();
    },
  });

  return (
    <main className="pt-16 bg-black min-h-screen" data-testid="home-page">
      {/* Single unified section with header and carousel */}
      <section className="relative min-h-screen flex flex-col">
        {/* Background Image with Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${bakgrundImage})` }}
        />
        <div className="absolute inset-0 bg-black/70" />
        {/* Header content - always visible */}
        <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-4 text-center pt-2 sm:pt-4 md:pt-8 pb-1 flex-shrink-0">
          <div className="text-lg sm:text-2xl md:text-4xl lg:text-5xl font-black leading-tight text-white mb-1 sm:mb-3" data-testid="tagline">
            Boktips som <span className="text-accent-gold font-black">rullar</span>
          </div>
          <p className="text-xs sm:text-sm md:text-lg lg:text-xl text-[#a7a7b0] mb-2 sm:mb-4 max-w-2xl mx-auto px-2" data-testid="hero-subtitle">
            Utforska boktips från våra elever och hitta din nästa spännande läsupplevelse
          </p>
          
          {/* Genre Filter */}
          <div className="mb-3 md:mb-4">
            <Select value={selectedGenre} onValueChange={setSelectedGenre}>
              <SelectTrigger className="w-48 mx-auto bg-black/60 border-white/20 text-white backdrop-blur-sm" data-testid="genre-filter">
                <SelectValue placeholder="Filtrera efter genre" />
              </SelectTrigger>
              <SelectContent className="bg-dark-surface border-gray-600">
                <SelectItem value="alla" className="text-text-primary hover:bg-dark-elevated">Alla genrer</SelectItem>
                {genres.map((genre) => (
                  <SelectItem key={genre} value={genre} className="text-text-primary hover:bg-dark-elevated">
                    {genre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Navigation Controls - moved here */}
          <div className="flex flex-row gap-1 md:gap-3 justify-center">
            <button
              onClick={() => carouselRef?.goToPrevious()}
              className="px-3 md:px-4 py-2 md:py-2 rounded-lg text-white bg-black/60 border border-white/20 hover:bg-black/80 transition-all active:translate-y-0.5 text-sm md:text-base backdrop-blur-sm min-h-10 md:min-h-auto flex items-center justify-center"
              data-testid="header-carousel-prev"
            >
              <span className="hidden md:inline">⟵ Föregående</span>
              <span className="md:hidden text-base">⟵</span>
            </button>
            <button
              onClick={() => carouselRef?.toggleAutoPlay()}
              className="px-3 md:px-4 py-2 md:py-2 rounded-lg text-white bg-black/60 border border-white/20 hover:bg-black/80 transition-all active:translate-y-0.5 text-sm md:text-base backdrop-blur-sm min-h-10 md:min-h-auto flex items-center justify-center"
              data-testid="header-carousel-play-pause"
            >
              <span className="hidden md:inline">⏸︎ Pausa</span>
              <span className="md:hidden text-base">⏸︎</span>
            </button>
            <button
              onClick={() => carouselRef?.goToNext()}
              className="px-3 md:px-4 py-2 md:py-2 rounded-lg text-white bg-black/60 border border-white/20 hover:bg-black/80 transition-all active:translate-y-0.5 text-sm md:text-base backdrop-blur-sm min-h-10 md:min-h-auto flex items-center justify-center"
              data-testid="header-carousel-next"
            >
              <span className="hidden md:inline">Nästa ⟶</span>
              <span className="md:hidden text-base">⟶</span>
            </button>
          </div>
        </div>
        
        {/* Carousel content - flexible space */}
        <div className="relative z-10 flex-1 flex items-center justify-center min-h-0 pt-1">
          <div className="max-w-7xl mx-auto w-full px-3 sm:px-4">
            {isLoading ? (
              <div className="flex justify-center items-center py-20" data-testid="carousel-loading">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-gold"></div>
              </div>
            ) : featuredBooks.length > 0 ? (
              <BookCarousel books={featuredBooks} ref={setCarouselRef} />
            ) : (
              <div className="text-center py-20 text-gray-400" data-testid="no-books">
                <p>Inga bokrecensioner att visa</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
