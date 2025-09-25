import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X, Eye, Printer, Download, Edit, Trash2, BarChart3, Filter, Link2, Plus, Upload } from "lucide-react";
import { type BookReview, type BookMapping } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import StarRating from "@/components/StarRating";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";
import defaultBookCover from "@assets/af0189c9-432b-4432-ab33-5eb35259a83f_1758779596942.png";

interface BookStat {
  title: string;
  author: string;
  reviewCount: number;
  averageRating: number;
  coverImagePath: string | null;
  reviews: BookReview[];
}

export default function Admin() {
  const [printSettings, setPrintSettings] = useState({
    selection: "all",
    selectedBooks: [] as string[],
    includeFields: {
      cover: true,
      rating: true,
      review: true,
      reviewer: false,
    },
  });
  
  const [selectedBookStat, setSelectedBookStat] = useState<BookStat | null>(null);
  const [editingReview, setEditingReview] = useState<BookReview | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [editingMapping, setEditingMapping] = useState<BookMapping | null>(null);
  const [showMappingDialog, setShowMappingDialog] = useState(false);
  const [draggedBook, setDraggedBook] = useState<{title: string, author: string, coverImagePath: string | null} | null>(null);
  const [dropTargetBook, setDropTargetBook] = useState<{title: string, author: string, coverImagePath: string | null} | null>(null);
  const [showMappingConfirmDialog, setShowMappingConfirmDialog] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: pendingReviews = [], isLoading: isLoadingPending } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/pending"],
  });

  const { data: allReviews = [] } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews"],
  });

  const { data: bookStats = [] } = useQuery<BookStat[]>({
    queryKey: ["/api/reviews/stats"],
  });

  const { data: bookMappings = [] } = useQuery<BookMapping[]>({
    queryKey: ["/api/book-mappings"],
  });

  const updateReviewMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<BookReview> }) => {
      const response = await apiRequest("PUT", `/api/reviews/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/featured"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/books/featured"] });
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/reviews/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/featured"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/books/featured"] });
    },
  });

  const createMappingMutation = useMutation({
    mutationFn: async (mapping: Omit<BookMapping, "id" | "createdAt">) => {
      const response = await apiRequest("POST", "/api/book-mappings", mapping);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/book-mappings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/books/featured"] });
      setShowMappingDialog(false);
      setEditingMapping(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Fel vid skapande av mappning",
        description: error.message || "Något gick fel när mappningen skulle skapas.",
        variant: "destructive",
      });
    },
  });

  const updateMappingMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Omit<BookMapping, "id" | "createdAt">> }) => {
      const response = await apiRequest("PUT", `/api/book-mappings/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/book-mappings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/books/featured"] });
      setShowMappingDialog(false);
      setEditingMapping(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Fel vid uppdatering av mappning",
        description: error.message || "Något gick fel när mappningen skulle uppdateras.",
        variant: "destructive",
      });
    },
  });

  const deleteMappingMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/book-mappings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/book-mappings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/books/featured"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Fel vid borttagning av mappning",
        description: error.message || "Kunde inte ta bort mappningen.",
        variant: "destructive",
      });
    },
  });

  // Extract unique books from reviews that aren't already mapped
  const getUnmappedBooks = () => {
    const bookMap = new Map<string, {title: string, author: string, coverImagePath: string | null, reviewCount: number}>();
    
    // Get all book titles/authors that are already mapped
    const mappedBooks = new Set<string>();
    bookMappings.forEach(mapping => {
      mappedBooks.add(`${mapping.canonicalTitle}:::${mapping.canonicalAuthor}`);
      mappedBooks.add(`${mapping.mappedTitle}:::${mapping.mappedAuthor}`);
    });

    // Get unique books from reviews that aren't already mapped
    allReviews.forEach(review => {
      const key = `${review.title}:::${review.author}`;
      if (!mappedBooks.has(key)) {
        if (bookMap.has(key)) {
          const existing = bookMap.get(key)!;
          bookMap.set(key, { ...existing, reviewCount: existing.reviewCount + 1 });
        } else {
          bookMap.set(key, {
            title: review.title,
            author: review.author,
            coverImagePath: review.coverImagePath,
            reviewCount: 1
          });
        }
      }
    });

    return Array.from(bookMap.values());
  };

  const handleDragStart = (book: {title: string, author: string, coverImagePath: string | null}) => {
    setDraggedBook(book);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (targetBook: {title: string, author: string, coverImagePath: string | null}) => {
    if (draggedBook && draggedBook !== targetBook) {
      setDropTargetBook(targetBook);
      setShowMappingConfirmDialog(true);
    } else {
      // Only clear if we're not opening the dialog
      setDraggedBook(null);
    }
  };

  const handleApprove = (id: string) => {
    updateReviewMutation.mutate(
      { id, updates: { isApproved: true } },
      {
        onSuccess: () => {
          toast({
            title: "Recension godkänd",
            description: "Recensionen har godkänts och är nu synlig för alla.",
          });
        },
      }
    );
  };

  const handleReject = (id: string) => {
    deleteReviewMutation.mutate(id, {
      onSuccess: () => {
        toast({
          title: "Recension borttagen",
          description: "Recensionen har tagits bort.",
        });
      },
    });
  };

  const handleEdit = (review: BookReview) => {
    setEditingReview(review);
  };

  const handleDelete = (id: string) => {
    setShowDeleteConfirm(id);
  };

  const confirmDelete = () => {
    if (showDeleteConfirm) {
      deleteReviewMutation.mutate(showDeleteConfirm, {
        onSuccess: () => {
          toast({
            title: "Recension borttagen",
            description: "Recensionen har tagits bort.",
          });
          setShowDeleteConfirm(null);
        },
      });
    }
  };

  const handleToggleFeatured = (id: string, currentFeatured: boolean) => {
    updateReviewMutation.mutate(
      { id, updates: { isFeatured: !currentFeatured } },
      {
        onSuccess: () => {
          toast({
            title: currentFeatured ? "Borttagen från karusell" : "Tillagd i karusell",
            description: currentFeatured 
              ? "Recensionen visas inte längre i karusellen." 
              : "Recensionen visas nu i karusellen på startsidan.",
          });
        },
      }
    );
  };

  const handleApproveAll = () => {
    pendingReviews.forEach((review) => {
      updateReviewMutation.mutate({ id: review.id, updates: { isApproved: true } });
    });
    toast({
      title: "Alla recensioner godkända",
      description: `${pendingReviews.length} recensioner har godkänts.`,
    });
  };

  const handleRejectAll = () => {
    pendingReviews.forEach((review) => {
      deleteReviewMutation.mutate(review.id);
    });
    toast({
      title: "Alla recensioner borttagna",
      description: `${pendingReviews.length} recensioner har tagits bort.`,
    });
  };

  const handlePrint = () => {
    // Get reviews to print based on selection
    let reviewsToPrint: BookReview[] = [];
    
    switch (printSettings.selection) {
      case "all":
        reviewsToPrint = allReviews;
        break;
      case "selected":
        reviewsToPrint = allReviews.filter(review => printSettings.selectedBooks.includes(review.id));
        break;
      case "high-rated":
        reviewsToPrint = allReviews.filter(review => review.rating >= 4);
        break;
      case "recent":
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        reviewsToPrint = allReviews.filter(review => 
          new Date(review.createdAt || 0) >= thirtyDaysAgo
        );
        break;
      default:
        reviewsToPrint = allReviews;
    }

    // Group reviews in pairs for two per page
    const reviewPairs: (BookReview | null)[][] = [];
    for (let i = 0; i < reviewsToPrint.length; i += 2) {
      reviewPairs.push([reviewsToPrint[i], reviewsToPrint[i + 1] || null]);
    }

    // Create beautiful print content - two books per A4 page
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>TTC:s Boktips - Utskrift</title>
          <meta charset="utf-8">
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
            
            * { box-sizing: border-box; }
            
            body {
              font-family: 'Inter', Arial, sans-serif;
              margin: 0;
              padding: 0;
              line-height: 1.5;
              color: #2c3e50;
              background: white;
            }
            
            .page {
              width: 210mm;
              min-height: 297mm;
              padding: 15mm;
              margin: 0 auto;
              background: white;
              box-shadow: 0 0 10px rgba(0,0,0,0.1);
              page-break-after: always;
              position: relative;
              display: flex;
              flex-direction: column;
            }
            
            .page:last-child {
              page-break-after: avoid;
            }
            
            .header {
              text-align: center;
              margin-bottom: 20px;
              padding-bottom: 15px;
              border-bottom: 3px solid #f39c12;
            }
            
            .header h1 {
              font-size: 24px;
              font-weight: 700;
              color: #2c3e50;
              margin: 0 0 8px 0;
              letter-spacing: -0.5px;
            }
            
            .header .subtitle {
              font-size: 12px;
              color: #7f8c8d;
              margin: 3px 0;
            }
            
            .reviews-container {
              flex: 1;
              display: flex;
              flex-direction: column;
              gap: 25px;
            }
            
            .book-review-section {
              display: flex;
              gap: 20px;
              align-items: flex-start;
              min-height: 115mm;
              padding: 15px 0;
              border-bottom: 1px solid #ecf0f1;
            }
            
            .book-review-section:last-child {
              border-bottom: none;
            }
            
            .book-cover-section {
              flex: 0 0 140px;
              text-align: center;
            }
            
            .book-cover {
              width: 130px;
              height: 190px;
              object-fit: cover;
              border-radius: 10px;
              box-shadow: 0 6px 20px rgba(0,0,0,0.15);
              border: 1px solid #e1e8ed;
              -webkit-print-color-adjust: exact !important;
              color-adjust: exact !important;
              print-color-adjust: exact !important;
              opacity: 1 !important;
              visibility: visible !important;
              background: white !important;
            }
            
            .book-cover-placeholder {
              width: 130px;
              height: 190px;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              border-radius: 10px;
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-size: 14px;
              font-weight: 500;
              text-align: center;
              padding: 15px;
              box-shadow: 0 6px 20px rgba(0,0,0,0.15);
            }
            
            .book-info {
              flex: 1;
              padding-left: 15px;
            }
            
            .book-title {
              font-size: 22px;
              font-weight: 700;
              color: #2c3e50;
              margin: 0 0 8px 0;
              line-height: 1.2;
            }
            
            .book-author {
              font-size: 16px;
              color: #34495e;
              margin: 0 0 12px 0;
              font-weight: 500;
            }
            
            .book-rating {
              margin: 0 0 15px 0;
              display: flex;
              align-items: center;
              gap: 8px;
            }
            
            .stars {
              font-size: 18px;
              color: #f39c12;
              letter-spacing: 1px;
            }
            
            .rating-text {
              font-size: 13px;
              color: #7f8c8d;
              font-weight: 500;
            }
            
            .book-review {
              background: #f8f9fa;
              padding: 15px;
              border-radius: 8px;
              border-left: 3px solid #f39c12;
              margin: 12px 0;
              font-style: italic;
              font-size: 13px;
              line-height: 1.5;
              color: #2c3e50;
              position: relative;
            }
            
            .book-review::before {
              content: '"';
              font-size: 40px;
              color: #f39c12;
              position: absolute;
              top: -8px;
              left: 10px;
              font-family: Georgia, serif;
            }
            
            .book-review-text {
              margin-left: 20px;
            }
            
            .book-reviewer {
              text-align: right;
              font-size: 12px;
              color: #7f8c8d;
              margin-top: 10px;
              font-weight: 500;
            }
            
            .footer {
              margin-top: auto;
              padding-top: 15px;
              border-top: 1px solid #ecf0f1;
              text-align: center;
              color: #95a5a6;
              font-size: 11px;
            }
            
            @media print {
              body { -webkit-print-color-adjust: exact !important; }
              .page { 
                box-shadow: none; 
                margin: 0;
                min-height: 297mm;
              }
              
              /* Force image printing */
              * {
                -webkit-print-color-adjust: exact !important;
                color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              
              img {
                -webkit-print-color-adjust: exact !important;
                color-adjust: exact !important;
                print-color-adjust: exact !important;
                opacity: 1 !important;
                visibility: visible !important;
                max-width: 100% !important;
              }
              
              .book-cover {
                -webkit-print-color-adjust: exact !important;
                color-adjust: exact !important;
                print-color-adjust: exact !important;
                opacity: 1 !important;
                visibility: visible !important;
                background: white !important;
                border: 2px solid #ddd !important;
              }
            }
          </style>
        </head>
        <body>
          ${reviewPairs.map((pair, pageIndex) => `
            <div class="page">
              <div class="header">
                <h1>TTC:s Boktips</h1>
                <div class="subtitle">Utskrivet ${new Date().toLocaleDateString('sv-SE')}</div>
                <div class="subtitle">Sida ${pageIndex + 1} av ${reviewPairs.length}</div>
              </div>
              
              <div class="reviews-container">
                ${pair.map((review, reviewIndex) => {
                  if (!review) return '';
                  const globalIndex = pageIndex * 2 + reviewIndex + 1;
                  return `
                    <div class="book-review-section">
                      ${printSettings.includeFields.cover ? `
                        <div class="book-cover-section">
                          ${review.coverImagePath ? 
                            `<img src="${review.coverImagePath.includes('books.google') || review.coverImagePath.includes('googleusercontent.com') ? `/api/proxy-image?url=${encodeURIComponent(review.coverImagePath)}` : review.coverImagePath}" alt="Bokframsida" class="book-cover" crossorigin="anonymous" loading="eager" style="-webkit-print-color-adjust: exact !important; color-adjust: exact !important; print-color-adjust: exact !important;" />` : 
                            `<div class="book-cover-placeholder">
                              <div>
                                <div style="font-size: 16px; margin-bottom: 8px;">📚</div>
                                <div>${review.title}</div>
                              </div>
                            </div>`
                          }
                        </div>
                      ` : ''}
                      
                      <div class="book-info">
                        <h2 class="book-title">${review.title}</h2>
                        <div class="book-author">av ${review.author}</div>
                        
                        ${printSettings.includeFields.rating ? `
                          <div class="book-rating">
                            <div class="stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</div>
                            <div class="rating-text">${review.rating}/5 stjärnor</div>
                          </div>
                        ` : ''}
                        
                        ${printSettings.includeFields.review && review.reviewText ? `
                          <div class="book-review">
                            <div class="book-review-text">${review.reviewText}</div>
                          </div>
                        ` : ''}
                        
                        ${printSettings.includeFields.reviewer ? `
                          <div class="book-reviewer">Recenserad av ${review.reviewerName}</div>
                        ` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              
              <div class="footer">
                TTC:s Boktips • Upptäck, dela och inspireras av läsning tillsammans
              </div>
            </div>
          `).join('')}
        </body>
      </html>
    `;

    // Open print window
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <section className="py-6 md:py-20 bg-dark-elevated min-h-screen" data-testid="admin-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6 md:mb-12">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4" data-testid="admin-title">Admin Panel</h2>
          <p className="text-text-secondary text-sm md:text-lg">Hantera boktips och inställningar</p>
        </div>

        <Tabs defaultValue="reviews" className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-dark-surface text-xs md:text-sm" data-testid="admin-tabs">
            <TabsTrigger value="reviews" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark text-xs md:text-sm p-2 md:p-3">
              <span className="hidden sm:inline">Hantera Recensioner</span>
              <span className="sm:hidden">Recensioner</span>
            </TabsTrigger>
            <TabsTrigger value="mappings" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark text-xs md:text-sm p-2 md:p-3">
              <Link2 className="mr-1 h-3 w-3 md:h-4 md:w-4" />
              <span className="hidden sm:inline">Bokmappningar</span>
              <span className="sm:hidden">Mappingar</span>
            </TabsTrigger>
            <TabsTrigger value="stats" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark text-xs md:text-sm p-2 md:p-3">
              <BarChart3 className="mr-1 h-3 w-3 md:h-4 md:w-4" />
              <span className="hidden sm:inline">Redigera bokrecension</span>
              <span className="sm:hidden">Statistik</span>
            </TabsTrigger>
            <TabsTrigger value="carousel" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark text-xs md:text-sm p-2 md:p-3">
              <span className="hidden sm:inline">Karusell</span>
              <span className="sm:hidden">Karusell</span>
            </TabsTrigger>
            <TabsTrigger value="print" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark text-xs md:text-sm p-2 md:p-3">
              Utskrifter
            </TabsTrigger>
          </TabsList>

          {/* Manage Reviews Tab */}
          <TabsContent value="reviews" className="mt-4 md:mt-8">
            <div className="bg-dark-surface rounded-xl p-4 md:p-6" data-testid="reviews-tab">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 md:mb-6 gap-3">
                <h3 className="text-lg md:text-xl font-semibold">Väntande Recensioner ({pendingReviews.length})</h3>
                {pendingReviews.length > 0 && (
                  <div className="flex space-x-2 md:space-x-3">
                    <Button
                      onClick={handleApproveAll}
                      className="bg-green-600 hover:bg-green-700 text-white text-xs md:text-sm px-3 md:px-4 py-2"
                      data-testid="approve-all-btn"
                    >
                      <Check className="mr-1 md:mr-2 h-3 md:h-4 w-3 md:w-4" />
                      <span className="hidden sm:inline">Godkänn Alla</span>
                      <span className="sm:hidden">Godkänn</span>
                    </Button>
                    <Button
                      onClick={handleRejectAll}
                      variant="destructive"
                      className="text-xs md:text-sm px-3 md:px-4 py-2"
                      data-testid="reject-all-btn"
                    >
                      <X className="mr-1 md:mr-2 h-3 md:h-4 w-3 md:w-4" />
                      <span className="hidden sm:inline">Avslå Alla</span>
                      <span className="sm:hidden">Avslå</span>
                    </Button>
                  </div>
                )}
              </div>

              {isLoadingPending ? (
                <div className="flex justify-center py-8" data-testid="reviews-loading">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-gold"></div>
                </div>
              ) : pendingReviews.length === 0 ? (
                <div className="text-center py-8" data-testid="no-pending-reviews">
                  <p className="text-text-secondary">Inga väntande recensioner att granska.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table data-testid="pending-reviews-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Bok</TableHead>
                        <TableHead>Författare</TableHead>
                        <TableHead>Recensent</TableHead>
                        <TableHead>Betyg</TableHead>
                        <TableHead>Datum</TableHead>
                        <TableHead>Åtgärder</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingReviews.map((review) => (
                        <TableRow key={review.id} className="hover:bg-dark-elevated" data-testid={`review-row-${review.id}`}>
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              <img
                                src={review.coverImagePath || defaultBookCover}
                                alt="Bokframsida"
                                className="w-8 h-12 object-cover rounded"
                              />
                              <span className="font-medium">{review.title}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-text-secondary">{review.author}</TableCell>
                          <TableCell className="text-text-secondary">{review.reviewerName}</TableCell>
                          <TableCell>
                            <StarRating rating={review.rating} readonly size="sm" />
                          </TableCell>
                          <TableCell className="text-text-secondary">
                            {new Date(review.createdAt || 0).toLocaleDateString('sv-SE')}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                onClick={() => handleApprove(review.id)}
                                className="bg-green-600 hover:bg-green-700 text-white"
                                data-testid={`approve-btn-${review.id}`}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleReject(review.id)}
                                data-testid={`reject-btn-${review.id}`}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Book Statistics Tab */}
          <TabsContent value="stats" className="mt-4 md:mt-8">
            <div className="bg-dark-surface rounded-xl p-4 md:p-6" data-testid="stats-tab">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 md:mb-6 gap-3">
                <h3 className="text-lg md:text-xl font-semibold">Bokstatistik - Populäraste böckerna</h3>
              </div>

              <div className="grid gap-4">
                {bookStats
                  .map((bookStat, index) => {
                    const filteredReviews = bookStat.reviews;
                    
                    return (
                      <div
                        key={`${bookStat.title}-${bookStat.author}`}
                        className="bg-dark rounded-lg p-4 border border-gray-600 hover:border-accent-gold/50 transition-colors"
                        data-testid={`book-stat-${index}`}
                      >
                        <div className="flex items-start space-x-4">
                          <img
                            src={bookStat.coverImagePath || defaultBookCover}
                            alt="Bokframsida"
                            className="w-16 h-24 object-cover rounded flex-shrink-0"
                          />
                          
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-lg mb-1">{bookStat.title}</h4>
                            <p className="text-text-secondary mb-3">av {bookStat.author}</p>
                            
                            <div className="flex flex-wrap gap-4 mb-3">
                              <div className="flex items-center space-x-2">
                                <span className="text-2xl font-bold text-accent-gold">{filteredReviews.length}</span>
                                <span className="text-sm text-text-secondary">
                                  {filteredReviews.length === 1 ? 'elev har läst' : 'elever har läst'}
                                </span>
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <div className="flex items-center">
                                  {'★'.repeat(Math.round(bookStat.averageRating))}
                                  {'☆'.repeat(5 - Math.round(bookStat.averageRating))}
                                </div>
                                <span className="text-sm text-text-secondary">
                                  {bookStat.averageRating.toFixed(1)} i snitt
                                </span>
                              </div>
                            </div>
                            

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedBookStat(bookStat)}
                              className="text-xs"
                            >
                              <Eye className="mr-2 h-3 w-3" />
                              Visa alla recensioner ({filteredReviews.length})
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </TabsContent>

          {/* Book Mappings Tab */}
          <TabsContent value="mappings" className="mt-4 md:mt-8">
            <div className="bg-dark-surface rounded-xl p-4 md:p-6" data-testid="mappings-tab">
              <div className="mb-6">
                <h3 className="text-xl font-semibold mb-2">Bokmappningar</h3>
                <div className="text-text-secondary text-sm mb-4">
                  <p className="mb-2">🎯 <strong>Så fungerar det:</strong></p>
                  <p className="mb-1">• Dra en bok och släpp den på en annan bok för att mappa dem som samma bok</p>
                  <p className="mb-1">• Du kan sedan välja vilken version som ska vara huvudversionen</p>
                  <p>• Mappade böcker visas som en bok i karusellen med alla recensioner</p>
                </div>
              </div>

              {/* Existing mappings */}
              {bookMappings.length > 0 && (
                <div className="mb-8">
                  <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Link2 className="h-5 w-5" />
                    Befintliga Mappningar ({bookMappings.length})
                  </h4>
                  <div className="space-y-4">
                    {bookMappings.map((mapping) => (
                      <div
                        key={mapping.id}
                        className="bg-dark rounded-lg p-4 border border-dark-elevated"
                        data-testid={`mapping-${mapping.id}`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-semibold text-lg">{mapping.canonicalTitle}</h4>
                              <span className="text-sm text-text-secondary">av {mapping.canonicalAuthor}</span>
                            </div>
                            <div className="text-sm text-text-secondary">
                              <p>Mappas till: "{mapping.mappedTitle}" av {mapping.mappedAuthor}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingMapping(mapping);
                                setShowMappingDialog(true);
                              }}
                              data-testid={`edit-mapping-${mapping.id}`}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Redigera
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (confirm("Är du säker på att du vill ta bort denna mappning?")) {
                                  deleteMappingMutation.mutate(mapping.id, {
                                    onSuccess: () => {
                                      toast({
                                        title: "Mappning borttagen",
                                        description: "Bokmappningen har tagits bort.",
                                      });
                                    },
                                  });
                                }
                              }}
                              className="text-red-400 hover:text-red-300"
                              data-testid={`delete-mapping-${mapping.id}`}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Ta bort
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Unmapped books for drag-and-drop */}
              <div>
                <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  📚 Omappade Böcker ({getUnmappedBooks().length})
                  {getUnmappedBooks().length > 1 && (
                    <span className="text-sm font-normal text-text-secondary">
                      - Dra en bok på en annan för att mappa dem
                    </span>
                  )}
                </h4>
                
                {getUnmappedBooks().length === 0 ? (
                  <div className="text-center py-8 text-text-secondary">
                    <Link2 className="mx-auto h-12 w-12 mb-4 opacity-50" />
                    <h4 className="text-lg mb-2">Alla böcker är mappade! 🎉</h4>
                    <p className="text-sm">Du kan redigera befintliga mappningar ovan</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {getUnmappedBooks().map((book) => (
                      <div
                        key={`${book.title}:::${book.author}`}
                        draggable
                        onDragStart={() => handleDragStart(book)}
                        onDragOver={handleDragOver}
                        onDrop={() => handleDrop(book)}
                        className={`bg-dark rounded-lg p-3 border border-dark-elevated cursor-move hover:border-accent-gold/50 transition-all duration-200 ${
                          draggedBook === book ? 'opacity-50 scale-95' : 'hover:scale-105'
                        }`}
                        data-testid={`draggable-book-${book.title.replace(/\s+/g, '-')}`}
                      >
                        <div className="text-center">
                          <img
                            src={book.coverImagePath || defaultBookCover}
                            alt={`Omslag för ${book.title}`}
                            className="w-full h-32 object-cover rounded mb-3"
                            draggable={false}
                          />
                          <h5 className="font-semibold text-sm mb-1 line-clamp-2">{book.title}</h5>
                          <p className="text-text-secondary text-xs mb-2">av {book.author}</p>
                          {book.reviewCount > 1 && (
                            <div className="bg-accent-gold/20 text-accent-gold text-xs px-2 py-1 rounded">
                              {book.reviewCount} recensioner
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Manual mapping button as backup */}
              <div className="mt-8 pt-4 border-t border-dark-elevated">
                <Button
                  onClick={() => {
                    setEditingMapping(null);
                    setShowMappingDialog(true);
                  }}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  data-testid="manual-mapping-btn"
                >
                  <Plus className="mr-2 h-3 w-3" />
                  Skapa manuell mappning
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Carousel Settings Tab */}
          <TabsContent value="carousel" className="mt-8">
            <div className="bg-dark-surface rounded-xl p-6" data-testid="carousel-tab">
              <h3 className="text-xl font-semibold mb-6">Hantera Karusell på Startsidan</h3>
              
              <div className="space-y-4">
                {allReviews.map((review) => (
                  <div
                    key={review.id}
                    className="flex items-center justify-between p-4 bg-dark rounded-lg"
                    data-testid={`carousel-item-${review.id}`}
                  >
                    <div className="flex items-center space-x-4">
                      {review.coverImagePath ? (
                        <img
                          src={review.coverImagePath}
                          alt="Bokframsida"
                          className="w-12 h-16 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-16 bg-dark-elevated rounded flex items-center justify-center text-xs">📚</div>
                      )}
                      <div>
                        <h4 className="font-medium">{review.title}</h4>
                        <p className="text-text-secondary text-sm">Av {review.author}</p>
                        <StarRating rating={review.rating} readonly size="sm" />
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        onClick={() => handleEdit(review)}
                        variant="outline"
                        className="px-2 py-1"
                        data-testid={`edit-btn-${review.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleDelete(review.id)}
                        variant="destructive"
                        className="px-2 py-1"
                        data-testid={`delete-btn-${review.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <Button
                        onClick={() => handleToggleFeatured(review.id, review.isFeatured || false)}
                        variant={review.isFeatured ? "default" : "outline"}
                        className={review.isFeatured ? "bg-accent-gold text-dark hover:bg-accent-gold/90" : ""}
                        data-testid={`toggle-featured-${review.id}`}
                      >
                        {review.isFeatured ? "Ta bort från karusell" : "Lägg till i karusell"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Print Settings Tab */}
          <TabsContent value="print" className="mt-8">
            <div className="bg-dark-surface rounded-xl p-6" data-testid="print-tab">
              <h3 className="text-xl font-semibold mb-6">Utskriftsinställningar</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Välj recensioner att skriva ut</label>
                  <Select 
                    value={printSettings.selection} 
                    onValueChange={(value) => setPrintSettings(prev => ({ ...prev, selection: value, selectedBooks: [] }))}
                  >
                    <SelectTrigger className="bg-dark-elevated border-gray-600" data-testid="print-selection">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Alla godkända recensioner</SelectItem>
                      <SelectItem value="selected">Valda böcker</SelectItem>
                      <SelectItem value="high-rated">Endast högsta betyg (4-5 stjärnor)</SelectItem>
                      <SelectItem value="recent">Senaste 30 dagarna</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Inkludera fält</label>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="include-cover"
                        checked={printSettings.includeFields.cover}
                        onCheckedChange={(checked) => 
                          setPrintSettings(prev => ({
                            ...prev,
                            includeFields: { ...prev.includeFields, cover: !!checked }
                          }))
                        }
                        data-testid="include-cover-checkbox"
                      />
                      <label htmlFor="include-cover" className="text-sm">Bokframsida</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="include-rating"
                        checked={printSettings.includeFields.rating}
                        onCheckedChange={(checked) => 
                          setPrintSettings(prev => ({
                            ...prev,
                            includeFields: { ...prev.includeFields, rating: !!checked }
                          }))
                        }
                        data-testid="include-rating-checkbox"
                      />
                      <label htmlFor="include-rating" className="text-sm">Stjärnbetyg</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="include-review"
                        checked={printSettings.includeFields.review}
                        onCheckedChange={(checked) => 
                          setPrintSettings(prev => ({
                            ...prev,
                            includeFields: { ...prev.includeFields, review: !!checked }
                          }))
                        }
                        data-testid="include-review-checkbox"
                      />
                      <label htmlFor="include-review" className="text-sm">Recension text</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="include-reviewer"
                        checked={printSettings.includeFields.reviewer}
                        onCheckedChange={(checked) => 
                          setPrintSettings(prev => ({
                            ...prev,
                            includeFields: { ...prev.includeFields, reviewer: !!checked }
                          }))
                        }
                        data-testid="include-reviewer-checkbox"
                      />
                      <label htmlFor="include-reviewer" className="text-sm">Recensentens namn</label>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Book Selection */}
              {printSettings.selection === "selected" && (
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-4">Välj specifika böcker att skriva ut</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto p-4 bg-dark border border-gray-600 rounded-lg">
                    {allReviews.map((review) => (
                      <div
                        key={review.id}
                        className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                          printSettings.selectedBooks.includes(review.id)
                            ? "border-accent-gold bg-accent-gold/10"
                            : "border-gray-600 hover:border-gray-500"
                        }`}
                        onClick={() => {
                          setPrintSettings(prev => ({
                            ...prev,
                            selectedBooks: prev.selectedBooks.includes(review.id)
                              ? prev.selectedBooks.filter(id => id !== review.id)
                              : [...prev.selectedBooks, review.id]
                          }));
                        }}
                        data-testid={`select-book-${review.id}`}
                      >
                        <div className="flex items-start space-x-3">
                          {review.coverImagePath ? (
                            <img
                              src={review.coverImagePath}
                              alt="Bokframsida"
                              className="w-8 h-12 object-cover rounded flex-shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-12 bg-dark-elevated rounded flex items-center justify-center text-xs flex-shrink-0">📚</div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h4 className="font-medium text-sm truncate">{review.title}</h4>
                            <p className="text-text-secondary text-xs truncate">av {review.author}</p>
                            <div className="flex items-center mt-1">
                              <StarRating rating={review.rating} readonly size="sm" />
                            </div>
                          </div>
                          {printSettings.selectedBooks.includes(review.id) && (
                            <div className="text-accent-gold flex-shrink-0">
                              <Check className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-text-secondary mt-2">
                    {printSettings.selectedBooks.length} böcker valda
                  </p>
                </div>
              )}
              
              <div className="flex space-x-4">
                <Button
                  onClick={handlePrint}
                  disabled={printSettings.selection === "selected" && printSettings.selectedBooks.length === 0}
                  className="bg-accent-gold text-dark hover:bg-accent-gold/90 disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="print-btn"
                >
                  <Printer className="mr-2 h-4 w-4" />
                  Förhandsgranska & Skriv ut
                  {printSettings.selection === "selected" && printSettings.selectedBooks.length > 0 && (
                    <span className="ml-2 bg-dark text-accent-gold px-2 py-1 rounded text-xs">
                      {printSettings.selectedBooks.length}
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Review Modal */}
      <Dialog open={!!editingReview} onOpenChange={() => setEditingReview(null)}>
        <DialogContent className="bg-dark-surface border-gray-600">
          <DialogHeader>
            <DialogTitle>Redigera Recension</DialogTitle>
            <DialogDescription>
              Uppdatera recensionens information
            </DialogDescription>
          </DialogHeader>
          {editingReview && (
            <EditReviewForm 
              review={editingReview} 
              onSave={(updates) => {
                updateReviewMutation.mutate(
                  { id: editingReview.id, updates },
                  {
                    onSuccess: () => {
                      toast({
                        title: "Recension uppdaterad",
                        description: "Ändringarna har sparats.",
                      });
                      setEditingReview(null);
                    },
                  }
                );
              }}
              onCancel={() => setEditingReview(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!showDeleteConfirm} onOpenChange={() => setShowDeleteConfirm(null)}>
        <DialogContent className="bg-dark-surface border-gray-600">
          <DialogHeader>
            <DialogTitle>Bekräfta borttagning</DialogTitle>
            <DialogDescription>
              Denna åtgärd kan inte ångras
            </DialogDescription>
          </DialogHeader>
          <p className="text-text-secondary">
            Är du säker på att du vill ta bort denna recension? Denna åtgärd kan inte ångras.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(null)}>
              Avbryt
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Ta bort
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog for showing all reviews of a specific book */}
      <Dialog open={!!selectedBookStat} onOpenChange={() => setSelectedBookStat(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] bg-dark-surface text-text-primary">
          {selectedBookStat && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  Alla recensioner för "{selectedBookStat.title}"
                </DialogTitle>
                <p className="text-text-secondary">
                  av {selectedBookStat.author} • {selectedBookStat.reviewCount} recensioner
                </p>
              </DialogHeader>
              
              <div className="overflow-y-auto max-h-[60vh] pr-4">
                <div className="space-y-4">
                  {selectedBookStat.reviews.map((review, index) => (
                    <div key={review.id} className="bg-dark rounded-lg p-4 border border-gray-600">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-medium text-lg">{review.reviewerName}</h4>
                          <div className="flex items-center gap-3 text-sm text-text-secondary">
                            <span>{new Date(review.createdAt || 0).toLocaleDateString('sv-SE')}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <StarRating rating={review.rating} readonly size="sm" />
                          <div className="flex items-center gap-2 mt-2">
                            <Button
                              size="sm"
                              variant={review.isFeatured ? "default" : "outline"}
                              onClick={() => handleToggleFeatured(review.id, review.isFeatured)}
                              className="text-xs"
                            >
                              {review.isFeatured ? "I karusell" : "Lägg till i karusell"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(review)}
                              className="text-xs"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(review.id)}
                              className="text-xs"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      
                      {review.reviewText && (
                        <div className="bg-dark-elevated p-3 rounded border-l-4 border-accent-gold">
                          <p className="text-sm italic text-text-primary">{review.reviewText}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Book Mapping Dialog */}
      <Dialog open={showMappingDialog} onOpenChange={setShowMappingDialog}>
        <DialogContent className="bg-dark-surface border-dark-elevated text-text-primary max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingMapping ? "Redigera Bokmappning" : "Skapa Bokmappning"}
            </DialogTitle>
            <DialogDescription>
              Konfigurera hur böcker med liknande titlar ska grupperas tillsammans
            </DialogDescription>
          </DialogHeader>
          <BookMappingForm
            mapping={editingMapping}
            onSave={(mappingData) => {
              if (editingMapping) {
                updateMappingMutation.mutate(
                  { id: editingMapping.id, updates: mappingData },
                  {
                    onSuccess: () => {
                      toast({
                        title: "Mappning uppdaterad",
                        description: "Bokmappningen har uppdaterats.",
                      });
                    },
                  }
                );
              } else {
                createMappingMutation.mutate(mappingData, {
                  onSuccess: () => {
                    toast({
                      title: "Mappning skapad",
                      description: "Den nya bokmappningen har skapats.",
                    });
                  },
                });
              }
            }}
            onCancel={() => {
              setShowMappingDialog(false);
              setEditingMapping(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Mapping Confirmation Dialog */}
      <Dialog open={showMappingConfirmDialog} onOpenChange={(open) => {
        setShowMappingConfirmDialog(open);
        if (!open) {
          // Clear when dialog is closed
          setDraggedBook(null);
          setDropTargetBook(null);
        }
      }}>
        <DialogContent className="bg-dark-surface border-dark-elevated text-text-primary max-w-3xl">
          <DialogHeader>
            <DialogTitle>Mappa Böcker</DialogTitle>
            <DialogDescription>
              Välj vilken version som ska vara huvudversionen för dessa böcker
            </DialogDescription>
          </DialogHeader>
          {draggedBook && dropTargetBook ? (
            <div className="space-y-6">
              <p className="text-text-secondary">
                Du är på väg att mappa dessa böcker som samma bok. Välj vilken version som ska vara huvudversionen:
              </p>
              
              <div className="grid md:grid-cols-2 gap-6">
                {/* Dragged book option */}
                <div className="space-y-4">
                  <div className="bg-dark rounded-lg p-4 border border-dark-elevated">
                    <div className="text-center mb-4">
                      {draggedBook.coverImagePath ? (
                        <img
                          src={draggedBook.coverImagePath}
                          alt={`Omslag för ${draggedBook.title}`}
                          className="w-full h-48 object-cover rounded mx-auto"
                        />
                      ) : (
                        <div className="w-full h-48 bg-dark-elevated rounded flex items-center justify-center text-4xl">
                          📚
                        </div>
                      )}
                    </div>
                    <h4 className="font-semibold text-lg mb-1">{draggedBook.title}</h4>
                    <p className="text-text-secondary mb-4">av {draggedBook.author}</p>
                  </div>
                  <Button
                    onClick={() => {
                      createMappingMutation.mutate({
                        canonicalTitle: draggedBook.title,
                        canonicalAuthor: draggedBook.author,
                        mappedTitle: dropTargetBook.title,
                        mappedAuthor: dropTargetBook.author,
                      }, {
                        onSuccess: () => {
                          toast({
                            title: "Mappning skapad",
                            description: `"${draggedBook.title}" är nu huvudversionen.`,
                          });
                          setShowMappingConfirmDialog(false);
                          setDraggedBook(null);
                          setDropTargetBook(null);
                        },
                        onError: (error: Error) => {
                          toast({
                            title: "Fel vid mappning",
                            description: error.message || "Kunde inte skapa mappningen.",
                            variant: "destructive",
                          });
                        },
                      });
                    }}
                    className="w-full bg-accent-gold hover:bg-accent-gold/90 text-dark"
                    data-testid="choose-dragged-book"
                  >
                    Använd denna som huvudversion
                  </Button>
                </div>

                {/* Drop target book option */}
                <div className="space-y-4">
                  <div className="bg-dark rounded-lg p-4 border border-dark-elevated">
                    <div className="text-center mb-4">
                      {dropTargetBook.coverImagePath ? (
                        <img
                          src={dropTargetBook.coverImagePath}
                          alt={`Omslag för ${dropTargetBook.title}`}
                          className="w-full h-48 object-cover rounded mx-auto"
                        />
                      ) : (
                        <div className="w-full h-48 bg-dark-elevated rounded flex items-center justify-center text-4xl">
                          📚
                        </div>
                      )}
                    </div>
                    <h4 className="font-semibold text-lg mb-1">{dropTargetBook.title}</h4>
                    <p className="text-text-secondary mb-4">av {dropTargetBook.author}</p>
                  </div>
                  <Button
                    onClick={() => {
                      createMappingMutation.mutate({
                        canonicalTitle: dropTargetBook.title,
                        canonicalAuthor: dropTargetBook.author,
                        mappedTitle: draggedBook.title,
                        mappedAuthor: draggedBook.author,
                      }, {
                        onSuccess: () => {
                          toast({
                            title: "Mappning skapad",
                            description: `"${dropTargetBook.title}" är nu huvudversionen.`,
                          });
                          setShowMappingConfirmDialog(false);
                          setDraggedBook(null);
                          setDropTargetBook(null);
                        },
                        onError: (error: Error) => {
                          toast({
                            title: "Fel vid mappning",
                            description: error.message || "Kunde inte skapa mappningen.",
                            variant: "destructive",
                          });
                        },
                      });
                    }}
                    className="w-full bg-accent-gold hover:bg-accent-gold/90 text-dark"
                    data-testid="choose-target-book"
                  >
                    Använd denna som huvudversion
                  </Button>
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowMappingConfirmDialog(false);
                    setDraggedBook(null);
                    setDropTargetBook(null);
                  }}
                >
                  Avbryt
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-text-secondary">Laddar bokarna...</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

// Book Mapping Form Component
function BookMappingForm({
  mapping,
  onSave,
  onCancel
}: {
  mapping: BookMapping | null;
  onSave: (data: Omit<BookMapping, "id" | "createdAt">) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState({
    canonicalTitle: mapping?.canonicalTitle || '',
    canonicalAuthor: mapping?.canonicalAuthor || '',
    mappedTitle: mapping?.mappedTitle || '',
    mappedAuthor: mapping?.mappedAuthor || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.canonicalTitle.trim() || !formData.canonicalAuthor.trim() || 
        !formData.mappedTitle.trim() || !formData.mappedAuthor.trim()) {
      return;
    }
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <Label htmlFor="canonicalTitle">Kanonisk titel *</Label>
          <Input
            id="canonicalTitle"
            value={formData.canonicalTitle}
            onChange={(e) => setFormData(prev => ({ ...prev, canonicalTitle: e.target.value }))}
            className="bg-dark-elevated border-gray-600"
            placeholder="Huvudtitel som ska användas"
            required
          />
        </div>

        <div>
          <Label htmlFor="canonicalAuthor">Kanonisk författare *</Label>
          <Input
            id="canonicalAuthor"
            value={formData.canonicalAuthor}
            onChange={(e) => setFormData(prev => ({ ...prev, canonicalAuthor: e.target.value }))}
            className="bg-dark-elevated border-gray-600"
            placeholder="Författarnamn som ska användas"
            required
          />
        </div>

        <div>
          <Label htmlFor="mappedTitle">Alternativ titel *</Label>
          <Input
            id="mappedTitle"
            value={formData.mappedTitle}
            onChange={(e) => setFormData(prev => ({ ...prev, mappedTitle: e.target.value }))}
            className="bg-dark-elevated border-gray-600"
            placeholder="Titel som ska mappas till den kanoniska"
            required
          />
        </div>

        <div>
          <Label htmlFor="mappedAuthor">Alternativ författare *</Label>
          <Input
            id="mappedAuthor"
            value={formData.mappedAuthor}
            onChange={(e) => setFormData(prev => ({ ...prev, mappedAuthor: e.target.value }))}
            className="bg-dark-elevated border-gray-600"
            placeholder="Författare som ska mappas till den kanoniska"
            required
          />
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Avbryt
        </Button>
        <Button type="submit" className="bg-accent-gold text-dark hover:bg-accent-gold/90">
          {mapping ? "Uppdatera Mappning" : "Skapa Mappning"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// Edit Review Form Component
function EditReviewForm({ 
  review, 
  onSave, 
  onCancel 
}: { 
  review: BookReview; 
  onSave: (updates: Partial<BookReview>) => void; 
  onCancel: () => void; 
}) {
  const [formData, setFormData] = useState({
    title: review.title,
    author: review.author,
    reviewText: review.reviewText || '',
    rating: review.rating,
    reviewerName: review.reviewerName || '',
    genre: review.genre || '',
    coverImagePath: review.coverImagePath || '',
  });
  
  const { toast } = useToast();

  const { data: genres = [] } = useQuery<string[]>({
    queryKey: ["/api/genres"],
  });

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
          const response = await apiRequest("POST", "/api/objects/normalize", {
            uploadURL: uploadURL
          });
          const data = await response.json();
          const normalizedPath = data.objectPath;
          
          setFormData(prev => ({ ...prev, coverImagePath: normalizedPath }));
          toast({
            title: "Omslag uppdaterat!",
            description: "Det nya omslaget har laddats upp.",
          });
        } catch (error) {
          console.error("Error normalizing upload URL:", error);
          toast({
            title: "Fel vid uppladdning",
            description: "Något gick fel när omslaget skulle sparas.",
            variant: "destructive",
          });
        }
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="title">Titel</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
          className="bg-dark-elevated border-gray-600"
          required
        />
      </div>
      <div>
        <Label htmlFor="author">Författare</Label>
        <Input
          id="author"
          value={formData.author}
          onChange={(e) => setFormData(prev => ({ ...prev, author: e.target.value }))}
          className="bg-dark-elevated border-gray-600"
          required
        />
      </div>
      <div>
        <Label htmlFor="reviewerName">Recensent</Label>
        <Input
          id="reviewerName"
          value={formData.reviewerName}
          onChange={(e) => setFormData(prev => ({ ...prev, reviewerName: e.target.value }))}
          className="bg-dark-elevated border-gray-600"
          required
        />
      </div>
      <div>
        <Label htmlFor="genre">Genre</Label>
        <Select 
          value={formData.genre} 
          onValueChange={(value) => setFormData(prev => ({ ...prev, genre: value }))}
        >
          <SelectTrigger className="bg-dark-elevated border-gray-600">
            <SelectValue placeholder="Välj genre" />
          </SelectTrigger>
          <SelectContent>
            {genres.map((genre) => (
              <SelectItem key={genre} value={genre}>
                {genre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="rating">Betyg</Label>
        <Select 
          value={formData.rating.toString()} 
          onValueChange={(value) => setFormData(prev => ({ ...prev, rating: parseInt(value) }))}
        >
          <SelectTrigger className="bg-dark-elevated border-gray-600">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 stjärna</SelectItem>
            <SelectItem value="2">2 stjärnor</SelectItem>
            <SelectItem value="3">3 stjärnor</SelectItem>
            <SelectItem value="4">4 stjärnor</SelectItem>
            <SelectItem value="5">5 stjärnor</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Bokframsida</Label>
        <div className="mt-2">
          {formData.coverImagePath ? (
            <div className="flex items-center space-x-4">
              <img 
                src={formData.coverImagePath} 
                alt="Nuvarande bokframsida" 
                className="h-20 w-16 object-cover rounded border"
              />
              <div className="flex-1">
                <p className="text-sm text-text-secondary mb-2">Nuvarande omslag</p>
                <div className="flex space-x-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const uploadParams = await handleGetUploadParameters();
                          const response = await fetch(uploadParams.url, {
                            method: uploadParams.method,
                            body: file,
                            headers: {
                              'Content-Type': file.type,
                            },
                          });
                          
                          if (response.ok) {
                            const normalizeResponse = await apiRequest("POST", "/api/objects/normalize", {
                              uploadURL: uploadParams.url
                            });
                            const data = await normalizeResponse.json();
                            setFormData(prev => ({ ...prev, coverImagePath: data.objectPath }));
                            toast({
                              title: "Omslag uppdaterat!",
                              description: "Det nya omslaget har laddats upp.",
                            });
                          }
                        } catch (error) {
                          console.error("Error uploading file:", error);
                          toast({
                            title: "Fel vid uppladdning",
                            description: "Något gick fel när omslaget skulle sparas.",
                            variant: "destructive",
                          });
                        }
                      }
                    }}
                    className="hidden"
                    id="cover-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('cover-upload')?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Byt omslag
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFormData(prev => ({ ...prev, coverImagePath: '' }))}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Ta bort
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-text-secondary mb-2">Inget omslag valt</p>
              <Input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    try {
                      const uploadParams = await handleGetUploadParameters();
                      const response = await fetch(uploadParams.url, {
                        method: uploadParams.method,
                        body: file,
                        headers: {
                          'Content-Type': file.type,
                        },
                      });
                      
                      if (response.ok) {
                        const normalizeResponse = await apiRequest("POST", "/api/objects/normalize", {
                          uploadURL: uploadParams.url
                        });
                        const data = await normalizeResponse.json();
                        setFormData(prev => ({ ...prev, coverImagePath: data.objectPath }));
                        toast({
                          title: "Omslag uppdaterat!",
                          description: "Det nya omslaget har laddats upp.",
                        });
                      }
                    } catch (error) {
                      console.error("Error uploading file:", error);
                      toast({
                        title: "Fel vid uppladdning",
                        description: "Något gick fel när omslaget skulle sparas.",
                        variant: "destructive",
                      });
                    }
                  }
                }}
                className="hidden"
                id="cover-upload-new"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => document.getElementById('cover-upload-new')?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Ladda upp omslag
              </Button>
            </div>
          )}
        </div>
      </div>
      <div>
        <Label htmlFor="reviewText">Recension</Label>
        <Textarea
          id="reviewText"
          value={formData.reviewText}
          onChange={(e) => setFormData(prev => ({ ...prev, reviewText: e.target.value }))}
          className="bg-dark-elevated border-gray-600 min-h-[100px]"
          placeholder="Skriv recension..."
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Avbryt
        </Button>
        <Button type="submit" className="bg-accent-gold text-dark hover:bg-accent-gold/90">
          Spara ändringar
        </Button>
      </DialogFooter>
    </form>
  );
}
