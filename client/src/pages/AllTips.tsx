import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, X } from "lucide-react";
import { type BookReview } from "@shared/schema";
import BookCard from "@/components/BookCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import bakgrundImage from "@assets/bakgrund_svart_1755521874218.png";

export default function AllTips() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [currentPage, setCurrentPage] = useState(1);
  
  // Filter states
  const [showFilters, setShowFilters] = useState(false);
  const [ratingFilters, setRatingFilters] = useState<number[]>([]);
  const [genreFilters, setGenreFilters] = useState<string[]>([]);
  const [authorFilters, setAuthorFilters] = useState<string[]>([]);
  const [reviewerFilters, setReviewerFilters] = useState<string[]>([]);

  const { data: allBooks = [], isLoading } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews"],
  });

  const { data: searchResults = [] } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/search", { q: searchQuery }],
    enabled: searchQuery.length > 0,
  });

  // Use search results if searching, otherwise use all books
  const booksToDisplay = searchQuery.length > 0 ? searchResults : allBooks;

  // Extract unique values for filter options
  const uniqueGenres = useMemo(() => {
    const genres = allBooks
      .map(book => book.genre)
      .filter((genre): genre is string => genre !== null && genre !== undefined && genre.trim() !== "")
      .filter((genre, index, arr) => arr.indexOf(genre) === index)
      .sort();
    return genres;
  }, [allBooks]);

  const uniqueAuthors = useMemo(() => {
    const authors = allBooks
      .map(book => book.author)
      .filter((author, index, arr) => arr.indexOf(author) === index)
      .sort();
    return authors;
  }, [allBooks]);

  const uniqueReviewers = useMemo(() => {
    const reviewers = allBooks
      .map(book => book.reviewerName)
      .filter((reviewer, index, arr) => arr.indexOf(reviewer) === index)
      .sort();
    return reviewers;
  }, [allBooks]);

  // Apply filters
  const filteredBooks = useMemo(() => {
    let filtered = booksToDisplay;

    // Rating filter
    if (ratingFilters.length > 0) {
      filtered = filtered.filter(book => ratingFilters.includes(book.rating));
    }

    // Genre filter
    if (genreFilters.length > 0) {
      filtered = filtered.filter(book => book.genre && genreFilters.includes(book.genre));
    }

    // Author filter
    if (authorFilters.length > 0) {
      filtered = filtered.filter(book => authorFilters.includes(book.author));
    }

    // Reviewer filter
    if (reviewerFilters.length > 0) {
      filtered = filtered.filter(book => reviewerFilters.includes(book.reviewerName));
    }

    return filtered;
  }, [booksToDisplay, ratingFilters, genreFilters, authorFilters, reviewerFilters]);

  // Sort books
  const sortedBooks = [...filteredBooks].sort((a, b) => {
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

  // Filter handlers
  const handleRatingFilter = (rating: number, checked: boolean) => {
    if (checked) {
      setRatingFilters(prev => [...prev, rating]);
    } else {
      setRatingFilters(prev => prev.filter(r => r !== rating));
    }
    setCurrentPage(1);
  };

  const handleGenreFilter = (genre: string, checked: boolean) => {
    if (checked) {
      setGenreFilters(prev => [...prev, genre]);
    } else {
      setGenreFilters(prev => prev.filter(g => g !== genre));
    }
    setCurrentPage(1);
  };

  const handleAuthorFilter = (author: string, checked: boolean) => {
    if (checked) {
      setAuthorFilters(prev => [...prev, author]);
    } else {
      setAuthorFilters(prev => prev.filter(a => a !== author));
    }
    setCurrentPage(1);
  };

  const handleReviewerFilter = (reviewer: string, checked: boolean) => {
    if (checked) {
      setReviewerFilters(prev => [...prev, reviewer]);
    } else {
      setReviewerFilters(prev => prev.filter(r => r !== reviewer));
    }
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setRatingFilters([]);
    setGenreFilters([]);
    setAuthorFilters([]);
    setReviewerFilters([]);
    setCurrentPage(1);
  };

  const hasActiveFilters = ratingFilters.length > 0 || genreFilters.length > 0 || authorFilters.length > 0 || reviewerFilters.length > 0;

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
        <div className="mb-6 md:mb-8 space-y-4" data-testid="filters-section">
          {/* Top row - Sort, Items per page, Search, Filter toggle */}
          <div className="flex flex-wrap gap-4 justify-between items-center">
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

            <div className="flex gap-2 items-center">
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
              
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className={`bg-dark-surface border-gray-600 hover:bg-accent-gold hover:text-dark ${hasActiveFilters ? 'border-accent-gold text-accent-gold' : ''}`}
                data-testid="toggle-filters-btn"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filtrera
                {hasActiveFilters && (
                  <span className="ml-2 px-2 py-1 text-xs bg-accent-gold text-dark rounded-full">
                    {ratingFilters.length + genreFilters.length + authorFilters.length + reviewerFilters.length}
                  </span>
                )}
              </Button>
            </div>
          </div>

          {/* Expandable Filters Section */}
          <Collapsible open={showFilters} onOpenChange={setShowFilters}>
            <CollapsibleContent className="space-y-4">
              <div className="bg-dark-surface/50 backdrop-blur-sm border border-gray-600 rounded-lg p-4 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-text-primary">Avancerade filter</h3>
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearAllFilters}
                      className="text-text-muted hover:text-accent-gold"
                      data-testid="clear-filters-btn"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Rensa alla
                    </Button>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Rating Filter */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-text-primary">Betyg</h4>
                    <div className="space-y-2">
                      {[5, 4, 3, 2, 1].map((rating) => (
                        <div key={rating} className="flex items-center space-x-2">
                          <Checkbox
                            id={`rating-${rating}`}
                            checked={ratingFilters.includes(rating)}
                            onCheckedChange={(checked) => handleRatingFilter(rating, checked as boolean)}
                            data-testid={`rating-filter-${rating}`}
                          />
                          <label htmlFor={`rating-${rating}`} className="text-sm text-text-secondary cursor-pointer">
                            {'★'.repeat(rating)} ({rating})
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Genre Filter */}
                  {uniqueGenres.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-text-primary">Genre</h4>
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        {uniqueGenres.map((genre) => (
                          <div key={genre} className="flex items-center space-x-2">
                            <Checkbox
                              id={`genre-${genre}`}
                              checked={genreFilters.includes(genre)}
                              onCheckedChange={(checked) => handleGenreFilter(genre, checked as boolean)}
                              data-testid={`genre-filter-${genre}`}
                            />
                            <label htmlFor={`genre-${genre}`} className="text-sm text-text-secondary cursor-pointer">
                              {genre}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Author Filter */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-text-primary">Författare</h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {uniqueAuthors.slice(0, 10).map((author) => (
                        <div key={author} className="flex items-center space-x-2">
                          <Checkbox
                            id={`author-${author}`}
                            checked={authorFilters.includes(author)}
                            onCheckedChange={(checked) => handleAuthorFilter(author, checked as boolean)}
                            data-testid={`author-filter-${author}`}
                          />
                          <label htmlFor={`author-${author}`} className="text-sm text-text-secondary cursor-pointer truncate">
                            {author}
                          </label>
                        </div>
                      ))}
                      {uniqueAuthors.length > 10 && (
                        <p className="text-xs text-text-muted italic">...och {uniqueAuthors.length - 10} fler</p>
                      )}
                    </div>
                  </div>

                  {/* Reviewer Filter */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-text-primary">Recensent</h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {uniqueReviewers.slice(0, 10).map((reviewer) => (
                        <div key={reviewer} className="flex items-center space-x-2">
                          <Checkbox
                            id={`reviewer-${reviewer}`}
                            checked={reviewerFilters.includes(reviewer)}
                            onCheckedChange={(checked) => handleReviewerFilter(reviewer, checked as boolean)}
                            data-testid={`reviewer-filter-${reviewer}`}
                          />
                          <label htmlFor={`reviewer-${reviewer}`} className="text-sm text-text-secondary cursor-pointer truncate">
                            {reviewer}
                          </label>
                        </div>
                      ))}
                      {uniqueReviewers.length > 10 && (
                        <p className="text-xs text-text-muted italic">...och {uniqueReviewers.length - 10} fler</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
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
