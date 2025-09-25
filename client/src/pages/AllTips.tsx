import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { type BookReview } from "@shared/schema";
import BookCard from "@/components/BookCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import bakgrundImage from "@assets/bakgrund_svart_1755521874218.png";

export default function AllTips() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: allBooks = [], isLoading } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews"],
  });

  const { data: searchResults = [] } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/search", { q: searchQuery }],
    enabled: searchQuery.length > 0,
  });

  // Use search results if searching, otherwise use all books
  const booksToDisplay = searchQuery.length > 0 ? searchResults : allBooks;

  // Sort books
  const sortedBooks = [...booksToDisplay].sort((a, b) => {
    switch (sortBy) {
      case 'rating-high':
        return b.rating - a.rating;
      case 'rating-low':
        return a.rating - b.rating;
      case 'author':
        return a.author.localeCompare(b.author);
      case 'title':
        return a.title.localeCompare(b.title);
      case 'newest':
      default:
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    }
  });

  // Pagination
  const totalPages = Math.ceil(sortedBooks.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedBooks = sortedBooks.slice(startIndex, startIndex + itemsPerPage);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(parseInt(value));
    setCurrentPage(1);
  };

  return (
    <section className="py-8 md:py-20 min-h-screen relative" data-testid="all-tips-page">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bakgrundImage})` }}
      />
      <div className="absolute inset-0 bg-black/70" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4" data-testid="page-title">Alla Boktips</h2>
          <p className="text-text-secondary text-base md:text-lg">Bläddra igenom alla våra elevrecensioner</p>
        </div>

        {/* Filters and Sorting */}
        <div className="mb-6 md:mb-8 space-y-4 md:space-y-0 md:flex md:flex-wrap md:gap-4 md:justify-between md:items-center" data-testid="filters-section">
          <div className="flex gap-2 md:gap-4 flex-wrap">
            <Select value={sortBy} onValueChange={handleSortChange}>
              <SelectTrigger className="w-full sm:w-48 bg-dark-surface border-gray-600" data-testid="sort-select">
                <SelectValue placeholder="Sortera efter..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Senast tillagd</SelectItem>
                <SelectItem value="rating-high">Högst betyg</SelectItem>
                <SelectItem value="rating-low">Lägst betyg</SelectItem>
                <SelectItem value="author">Författare A-Ö</SelectItem>
                <SelectItem value="title">Titel A-Ö</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
              <SelectTrigger className="w-full sm:w-48 bg-dark-surface border-gray-600" data-testid="items-per-page-select">
                <SelectValue placeholder="Visa per sida" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="12">12 böcker</SelectItem>
                <SelectItem value="24">24 böcker</SelectItem>
                <SelectItem value="48">48 böcker</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted w-4 h-4" />
            <Input
              type="text"
              placeholder="Sök böcker..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10 w-full md:w-64 bg-dark-surface border-gray-600 text-text-primary placeholder-text-muted"
              data-testid="search-input"
            />
          </div>
        </div>

        {/* Books Grid */}
        {isLoading ? (
          <div className="flex justify-center items-center py-20" data-testid="loading-state">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-gold"></div>
          </div>
        ) : paginatedBooks.length === 0 ? (
          <div className="text-center py-20" data-testid="empty-state">
            <p className="text-text-secondary text-lg">
              {searchQuery ? "Inga böcker hittades för din sökning." : "Inga godkända bokrecensioner att visa."}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-8" data-testid="books-grid">
              {paginatedBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center mt-12" data-testid="pagination">
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="bg-dark-surface border-gray-600 hover:bg-accent-gold hover:text-dark"
                    data-testid="prev-page-btn"
                  >
                    ‹
                  </Button>
                  
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <Button
                      key={page}
                      variant={page === currentPage ? "default" : "outline"}
                      onClick={() => setCurrentPage(page)}
                      className={
                        page === currentPage
                          ? "bg-accent-gold text-dark hover:bg-accent-gold/90"
                          : "bg-dark-surface border-gray-600 hover:bg-accent-gold hover:text-dark"
                      }
                      data-testid={`page-${page}-btn`}
                    >
                      {page}
                    </Button>
                  ))}
                  
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="bg-dark-surface border-gray-600 hover:bg-accent-gold hover:text-dark"
                    data-testid="next-page-btn"
                  >
                    ›
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
