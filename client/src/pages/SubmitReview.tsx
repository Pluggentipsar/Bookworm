import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NotebookPen, Upload } from "lucide-react";
import { insertBookReviewSchema, type InsertBookReview } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import StarRating from "@/components/StarRating";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";
import bakgrundImage from "@assets/bakgrund_svart_1755521874218.png";

interface GoogleBook {
  id: string;
  volumeInfo: {
    title: string;
    authors?: string[];
    categories?: string[];
    imageLinks?: {
      thumbnail?: string;
      smallThumbnail?: string;
      small?: string;
      medium?: string;
      large?: string;
    };
  };
}

interface GoogleBooksResponse {
  items?: GoogleBook[];
}

export default function SubmitReview() {
  const [coverImagePath, setCoverImagePath] = useState<string>("");
  const [googleBookSuggestions, setGoogleBookSuggestions] = useState<GoogleBook[]>([]);
  const [isSearchingBooks, setIsSearchingBooks] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  
  // Common book genres for manual selection
  const commonGenres = [
    "Fantasy",
    "Deckare/Thriller",
    "Science Fiction",
    "Romantik",
    "Drama",
    "Ungdomsroman",
    "Klassiker",
    "Biografi",
    "Historia",
    "Deckare",
    "Thriller",
    "Humor",
    "Äventyr",
    "Skräck",
    "Komedi",
    "Familj",
    "Vänskap",
    "Vet ej"
  ];
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  const form = useForm<InsertBookReview>({
    resolver: zodResolver(insertBookReviewSchema),
    defaultValues: {
      title: "",
      author: "",
      reviewerName: "Anonym", // Set a default anonymous name
      rating: 0,
      reviewText: "",
      coverImagePath: "",
      genre: "",
    },
  });

  const createReviewMutation = useMutation({
    mutationFn: async (data: InsertBookReview) => {
      const response = await apiRequest("POST", "/api/reviews", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Recension skickad!",
        description: "Din bokrecension har skickats för granskning. Tack för ditt bidrag!",
      });
      form.reset({
        title: "",
        author: "",
        reviewerName: "Anonym",
        rating: 0,
        reviewText: "",
        coverImagePath: "",
        genre: "",
      });
      setCoverImagePath("");
      setGoogleBookSuggestions([]);
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Det gick inte att skicka din recension. Försök igen.",
        variant: "destructive",
      });
      console.error("Error creating review:", error);
    },
  });

  const searchGoogleBooks = async (title: string, author?: string) => {
    if (!title.trim()) {
      setGoogleBookSuggestions([]);
      return;
    }

    setIsSearchingBooks(true);
    try {
      const searchParams = new URLSearchParams({
        title: title.trim(),
        ...(author?.trim() && { author: author.trim() }),
      });

      const response = await fetch(`/api/google-books/search?${searchParams}`);
      if (response.ok) {
        const data: GoogleBooksResponse = await response.json();
        let books = data.items?.slice(0, 8) || [];
        
        // Sort books to prioritize those with covers and better matches
        books = books.sort((a, b) => {
          // Prioritize books with cover images
          const aCover = a.volumeInfo.imageLinks ? 1 : 0;
          const bCover = b.volumeInfo.imageLinks ? 1 : 0;
          if (aCover !== bCover) return bCover - aCover;
          
          // Prioritize exact title matches
          const titleLower = title.toLowerCase();
          const aExactMatch = a.volumeInfo.title.toLowerCase() === titleLower ? 1 : 0;
          const bExactMatch = b.volumeInfo.title.toLowerCase() === titleLower ? 1 : 0;
          if (aExactMatch !== bExactMatch) return bExactMatch - aExactMatch;
          
          // Prioritize books with authors (actual novels vs books ABOUT the topic)
          const aHasAuthor = a.volumeInfo.authors && a.volumeInfo.authors.length > 0 ? 1 : 0;
          const bHasAuthor = b.volumeInfo.authors && b.volumeInfo.authors.length > 0 ? 1 : 0;
          if (aHasAuthor !== bHasAuthor) return bHasAuthor - aHasAuthor;
          
          return 0;
        });
        
        setGoogleBookSuggestions(books);
        
        // Auto-select only if there's a very good match and no existing data
        if (books.length > 0 && !coverImagePath && !form.getValues("author")) {
          const bestBook = books[0];
          const titleLower = title.toLowerCase();
          const bookTitleLower = bestBook.volumeInfo.title.toLowerCase();
          
          // Only auto-select if it's an exact or very close match with authors and cover
          const isExactMatch = bookTitleLower === titleLower || 
                              bookTitleLower.includes(titleLower) || 
                              titleLower.includes(bookTitleLower);
          
          if (isExactMatch && 
              bestBook.volumeInfo.authors && 
              bestBook.volumeInfo.authors.length > 0 && 
              bestBook.volumeInfo.imageLinks) {
            selectGoogleBook(bestBook, true);
          }
        }
      }
    } catch (error) {
      console.error("Error searching Google Books:", error);
    } finally {
      setIsSearchingBooks(false);
    }
  };

  const selectGoogleBook = (book: GoogleBook, autoSelected = false) => {
    form.setValue("title", book.volumeInfo.title);
    if (book.volumeInfo.authors?.length) {
      form.setValue("author", book.volumeInfo.authors[0]);
    }
    
    // Set genre from Google Books categories
    if (book.volumeInfo.categories?.length) {
      // Use the first category and clean it up
      let genre = book.volumeInfo.categories[0];
      // Remove common prefixes that aren't useful as genres
      genre = genre.replace(/^(Juvenile )?Fiction\//, '')
                   .replace(/^(Juvenile )?Nonfiction\//, '')
                   .replace(/^Fiction\//, '')
                   .replace(/^Nonfiction\//, '')
                   .trim();
      
      // Map Google Books categories to our common genres
      const categoryMapping: { [key: string]: string } = {
        'Fantasy': 'Fantasy',
        'Science Fiction': 'Science Fiction',
        'Mystery & Detective': 'Deckare/Thriller',
        'Romance': 'Romantik',
        'Biography': 'Biografi',
        'History': 'Historia',
        'Young Adult': 'Ungdomsroman',
        'Horror': 'Skräck',
        'Adventure': 'Äventyr',
        'Humor': 'Humor',
        'Family': 'Familj',
        'Friendship': 'Vänskap'
      };
      
      // Try to find a matching genre, otherwise use the cleaned category
      const mappedGenre = categoryMapping[genre] || genre;
      
      // Only set if it exists in our common genres list, otherwise set "Vet ej"
      if (commonGenres.includes(mappedGenre)) {
        form.setValue("genre", mappedGenre);
      } else {
        form.setValue("genre", "Vet ej");
      }
      
      console.log("Google Books category:", book.volumeInfo.categories[0], "→ Mapped genre:", mappedGenre);
    } else {
      // No categories available, set to "Vet ej"
      form.setValue("genre", "Vet ej");
      console.log("No categories available for this book");
    }
    
    // Use highest quality Google Books cover image available
    if (book.volumeInfo.imageLinks) {
      const imageLinks = book.volumeInfo.imageLinks;
      // Prefer higher resolution images: large > medium > small > thumbnail
      let coverUrl = '';
      
      if (imageLinks.large) {
        coverUrl = imageLinks.large;
      } else if (imageLinks.medium) {
        coverUrl = imageLinks.medium;
      } else if (imageLinks.small) {
        coverUrl = imageLinks.small;
      } else if (imageLinks.thumbnail) {
        coverUrl = imageLinks.thumbnail;
      }
      
      if (coverUrl) {
        // Ensure HTTPS and get higher quality version
        coverUrl = coverUrl.replace('http:', 'https:');
        // Remove zoom parameter to get larger image
        coverUrl = coverUrl.replace('&zoom=1', '').replace('zoom=1&', '').replace('zoom=1', '');
        // Add quality parameters for better resolution
        if (coverUrl.includes('books.google.com')) {
          coverUrl += coverUrl.includes('?') ? '&zoom=0' : '?zoom=0';
        }
        
        setCoverImagePath(coverUrl);
        form.setValue("coverImagePath", coverUrl);
        
        if (!autoSelected) {
          toast({
            title: "Omslag hämtat!",
            description: "Bokomslagets bild har hämtats automatiskt från Google Books.",
          });
        }
      }
    }
    
    if (!autoSelected) {
      setGoogleBookSuggestions([]);
    }
  };

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload");
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      const uploadURL = uploadedFile.uploadURL;
      
      if (uploadURL) {
        try {
          // Normalize the upload URL to our backend path format
          const response = await apiRequest("POST", "/api/objects/normalize", {
            uploadURL: uploadURL
          });
          const data = await response.json();
          const normalizedPath = data.objectPath;
          
          setCoverImagePath(normalizedPath);
          form.setValue("coverImagePath", normalizedPath);
          toast({
            title: "Bild uppladdad!",
            description: "Bokframsidan har laddats upp framgångsrikt.",
          });
        } catch (error) {
          console.error("Error normalizing upload URL:", error);
          toast({
            title: "Fel vid uppladdning",
            description: "Något gick fel när bilden skulle sparas.",
            variant: "destructive",
          });
        }
      }
    }
  };

  const onSubmit = (data: InsertBookReview) => {
    createReviewMutation.mutate({
      ...data,
      coverImagePath: coverImagePath || null,
    });
  };

  // Debounced search for Google Books
  const handleTitleChange = (value: string) => {
    form.setValue("title", value);
    
    // Clear existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Set new timeout
    const timeoutId = setTimeout(() => {
      searchGoogleBooks(value, form.getValues("author"));
    }, 500);
    
    setSearchTimeout(timeoutId);
  };

  return (
    <section className="py-4 md:py-20 min-h-screen relative" data-testid="submit-review-page">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bakgrundImage})` }}
      />
      <div className="absolute inset-0 bg-black/70" />
      <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-6 md:mb-12">
          <h2 className="text-xl md:text-3xl lg:text-4xl font-bold mb-2 md:mb-4" data-testid="page-title">Lämna en Bokrecension</h2>
          <p className="text-text-secondary text-sm md:text-lg">Dela dina tankar om en bok och inspirera andra att läsa</p>
        </div>

        <Form {...form}>
          <form 
            onSubmit={form.handleSubmit(onSubmit)} 
            className="bg-dark-elevated rounded-xl p-3 md:p-8 book-cover-shadow"
            data-testid="review-form"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-8">
              {/* Left Column */}
              <div className="space-y-3 md:space-y-6">
                <FormField
                  control={form.control}
                  name="author"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Författare *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Författarens namn"
                          {...field}
                          className="bg-dark-surface border-gray-600 text-text-primary placeholder-text-muted focus:border-accent-gold"
                          data-testid="author-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bokens Titel *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ange bokens titel"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            handleTitleChange(e.target.value);
                          }}
                          className="bg-dark-surface border-gray-600 text-text-primary placeholder-text-muted focus:border-accent-gold"
                          data-testid="title-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="genre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Genre</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger className="bg-dark-surface border-gray-600 text-text-primary focus:border-accent-gold" data-testid="genre-select">
                            <SelectValue placeholder="Välj genre (fylls i automatiskt från Google Books)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-dark-surface border-gray-600">
                          {commonGenres.map((genre) => (
                            <SelectItem key={genre} value={genre} className="text-text-primary hover:bg-dark-elevated">
                              {genre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />



                <FormField
                  control={form.control}
                  name="rating"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Betyg *</FormLabel>
                      <FormControl>
                        <div>
                          <StarRating
                            rating={field.value}
                            onRatingChange={field.onChange}
                            size="lg"
                            data-testid="rating-input"
                          />
                          <p className="text-sm text-text-muted mt-1">Klicka på stjärnorna för att betygsätta</p>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Right Column */}
              <div className="space-y-3 md:space-y-6">
                <div>
                  <FormLabel>Bokframsida</FormLabel>
                  <div className="mt-2">
                    {coverImagePath ? (
                      <div className="text-center" data-testid="cover-preview">
                        <img 
                          src={coverImagePath} 
                          alt="Bokframsida förhandsvisning" 
                          className="mx-auto h-48 object-cover rounded-lg mb-4"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setCoverImagePath("");
                            form.setValue("coverImagePath", "");
                          }}
                          className="bg-dark-surface border-gray-600 hover:bg-red-600"
                          data-testid="remove-cover-btn"
                        >
                          Ta bort bild
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <ObjectUploader
                          maxNumberOfFiles={1}
                          maxFileSize={10485760} // 10MB
                          onGetUploadParameters={handleGetUploadParameters}
                          onComplete={handleUploadComplete}
                          buttonClassName="w-full"
                        >
                          <div className="border-2 border-dashed border-gray-600 rounded-lg p-4 md:p-8 text-center hover:border-accent-gold transition-colors">
                            <Upload className="mx-auto h-8 md:h-12 w-8 md:w-12 text-text-muted mb-3 md:mb-4" />
                            <p className="text-text-secondary mb-2 md:mb-2 text-sm md:text-base leading-relaxed">Ladda upp en bild på bokframsidan</p>
                            <p className="text-xs md:text-sm text-text-muted leading-relaxed">eller låt oss hämta den automatiskt via Google Books</p>
                          </div>
                        </ObjectUploader>
                      </div>
                    )}
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="reviewText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Recension (valfritt)</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={6}
                          placeholder="Skriv vad du tyckte om boken... Vad gjorde den speciell? Vem skulle du rekommendera den till?"
                          {...field}
                          value={field.value || ""}
                          className="bg-dark-surface border-gray-600 text-text-primary placeholder-text-muted focus:border-accent-gold resize-none"
                          data-testid="review-text-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Google Books Suggestions - Always show when searching or have suggestions */}
            {(googleBookSuggestions.length > 0 || isSearchingBooks) && (
              <div className="mt-4 md:mt-6 p-3 md:p-4 bg-dark-surface rounded-lg border border-gray-600" data-testid="google-books-suggestions">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium">Förslag från Google Books:</h4>
                  {googleBookSuggestions.length > 0 && (
                    <span className="text-xs text-text-muted">{googleBookSuggestions.length} förslag</span>
                  )}
                </div>
                
                {isSearchingBooks ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-accent-gold mr-2"></div>
                    <span className="text-sm text-text-muted">Söker efter böcker...</span>
                  </div>
                ) : (
                  <div className="max-h-60 md:max-h-80 overflow-y-auto space-y-1 md:space-y-2 pr-2 -mr-2">
                    {googleBookSuggestions.map((book) => (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => selectGoogleBook(book)}
                        className="w-full text-left p-2 md:p-3 bg-dark hover:bg-dark-elevated rounded-lg transition-colors border border-transparent hover:border-accent-gold/30"
                        data-testid={`google-book-${book.id}`}
                      >
                        <div className="flex items-center space-x-2 md:space-x-3">
                          {book.volumeInfo.imageLinks?.thumbnail ? (
                            <img 
                              src={book.volumeInfo.imageLinks.thumbnail} 
                              alt="Bokframsida"
                              className="w-10 md:w-12 h-14 md:h-16 object-cover rounded flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 md:w-12 h-14 md:h-16 bg-dark-elevated rounded flex items-center justify-center text-xs flex-shrink-0">📚</div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-xs md:text-sm truncate">{book.volumeInfo.title}</p>
                            {book.volumeInfo.authors && (
                              <p className="text-text-secondary text-xs truncate">Av {book.volumeInfo.authors.join(", ")}</p>
                            )}
                            {(book.volumeInfo as any).publishedDate && (
                              <p className="text-text-muted text-xs">{(book.volumeInfo as any).publishedDate}</p>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 md:mt-8 flex justify-center">
              <Button
                type="submit"
                disabled={createReviewMutation.isPending}
                className="bg-accent-gold text-dark px-6 md:px-8 py-3 md:py-4 rounded-lg font-semibold hover:bg-accent-gold/90 transition-all duration-300 hover:transform hover:scale-105 w-full md:w-auto min-h-12 md:min-h-auto text-base md:text-lg"
                data-testid="submit-btn"
              >
                {createReviewMutation.isPending ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-dark mr-2"></div>
                    Skickar...
                  </div>
                ) : (
                  <>
                    <NotebookPen className="mr-2 h-4 w-4" />
                    Skicka Recension
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </section>
  );
}
