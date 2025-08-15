import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X, Eye, Printer, Download } from "lucide-react";
import { type BookReview } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import StarRating from "@/components/StarRating";

export default function Admin() {
  const [printSettings, setPrintSettings] = useState({
    selection: "all",
    includeFields: {
      cover: true,
      rating: true,
      review: true,
      reviewer: false,
    },
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: pendingReviews = [], isLoading: isLoadingPending } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews/pending"],
  });

  const { data: allReviews = [] } = useQuery<BookReview[]>({
    queryKey: ["/api/reviews"],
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
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/reviews/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/pending"] });
    },
  });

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

    // Create print content
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>TTC:s Boktips - Utskrift</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .book { page-break-inside: avoid; margin-bottom: 30px; padding: 20px; border: 1px solid #ddd; }
            .book-title { font-size: 18px; font-weight: bold; margin-bottom: 5px; }
            .book-author { font-size: 14px; color: #666; margin-bottom: 10px; }
            .book-rating { margin-bottom: 10px; }
            .book-review { margin-bottom: 10px; font-style: italic; }
            .book-reviewer { font-size: 12px; color: #888; }
            .book-cover { float: right; margin-left: 15px; max-width: 100px; }
            .star { color: #FFD700; }
            @media print {
              body { margin: 0; }
              .book { border: 1px solid #000; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>TTC:s Boktips</h1>
            <p>Utskrivet ${new Date().toLocaleDateString('sv-SE')}</p>
            <p>Antal recensioner: ${reviewsToPrint.length}</p>
          </div>
          ${reviewsToPrint.map(review => `
            <div class="book">
              ${printSettings.includeFields.cover && review.coverImagePath ? 
                `<img src="${review.coverImagePath}" alt="Bokframsida" class="book-cover" />` : 
                ''
              }
              <div class="book-title">${review.title}</div>
              <div class="book-author">Av ${review.author}</div>
              ${printSettings.includeFields.rating ? 
                `<div class="book-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)} (${review.rating}/5)</div>` : 
                ''
              }
              ${printSettings.includeFields.review && review.reviewText ? 
                `<div class="book-review">"${review.reviewText}"</div>` : 
                ''
              }
              ${printSettings.includeFields.reviewer ? 
                `<div class="book-reviewer">- ${review.reviewerName}</div>` : 
                ''
              }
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
    <section className="py-20 bg-dark-elevated min-h-screen" data-testid="admin-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="admin-title">Admin Panel</h2>
          <p className="text-text-secondary text-lg">Hantera boktips och inställningar</p>
        </div>

        <Tabs defaultValue="reviews" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-dark-surface" data-testid="admin-tabs">
            <TabsTrigger value="reviews" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark">
              Hantera Recensioner
            </TabsTrigger>
            <TabsTrigger value="carousel" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark">
              Karusell Inställningar
            </TabsTrigger>
            <TabsTrigger value="print" className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark">
              Utskrifter
            </TabsTrigger>
          </TabsList>

          {/* Manage Reviews Tab */}
          <TabsContent value="reviews" className="mt-8">
            <div className="bg-dark-surface rounded-xl p-6" data-testid="reviews-tab">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold">Väntande Recensioner ({pendingReviews.length})</h3>
                {pendingReviews.length > 0 && (
                  <div className="flex space-x-3">
                    <Button
                      onClick={handleApproveAll}
                      className="bg-green-600 hover:bg-green-700 text-white"
                      data-testid="approve-all-btn"
                    >
                      <Check className="mr-2 h-4 w-4" />
                      Godkänn Alla
                    </Button>
                    <Button
                      onClick={handleRejectAll}
                      variant="destructive"
                      data-testid="reject-all-btn"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Avslå Alla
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
                              {review.coverImagePath ? (
                                <img
                                  src={review.coverImagePath}
                                  alt="Bokframsida"
                                  className="w-8 h-12 object-cover rounded"
                                />
                              ) : (
                                <div className="w-8 h-12 bg-dark rounded flex items-center justify-center text-xs">📚</div>
                              )}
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
                    
                    <Button
                      onClick={() => handleToggleFeatured(review.id, review.isFeatured || false)}
                      variant={review.isFeatured ? "default" : "outline"}
                      className={review.isFeatured ? "bg-accent-gold text-dark hover:bg-accent-gold/90" : ""}
                      data-testid={`toggle-featured-${review.id}`}
                    >
                      {review.isFeatured ? "Ta bort från karusell" : "Lägg till i karusell"}
                    </Button>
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
                    onValueChange={(value) => setPrintSettings(prev => ({ ...prev, selection: value }))}
                  >
                    <SelectTrigger className="bg-dark-elevated border-gray-600" data-testid="print-selection">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Alla godkända recensioner</SelectItem>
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
              
              <div className="flex space-x-4">
                <Button
                  onClick={handlePrint}
                  className="bg-accent-gold text-dark hover:bg-accent-gold/90"
                  data-testid="print-btn"
                >
                  <Printer className="mr-2 h-4 w-4" />
                  Förhandsgranska & Skriv ut
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
