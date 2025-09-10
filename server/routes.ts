import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookReviewSchema, updateBookReviewSchema, insertBookMappingSchema, updateBookMappingSchema } from "@shared/schema";
import { ObjectStorageService } from "./objectStorage";
import { setupAuth } from "./auth";

export async function registerRoutes(app: Express): Promise<Server> {
  const objectStorageService = new ObjectStorageService();

  // Setup authentication
  setupAuth(app);

  // Book Reviews API Routes
  
  // Get all approved book reviews
  app.get("/api/reviews", async (req, res) => {
    try {
      const reviews = await storage.getApprovedBookReviews();
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get featured reviews for carousel (legacy - individual reviews)
  app.get("/api/reviews/featured", async (req, res) => {
    try {
      const featuredReviews = await storage.getFeaturedBookReviews();
      res.json(featuredReviews);
    } catch (error) {
      console.error("Error fetching featured reviews:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get grouped featured books for carousel (multiple reviews per book)
  app.get("/api/books/featured", async (req, res) => {
    try {
      const { genre } = req.query;
      const groupedBooks = await storage.getGroupedFeaturedBooks(genre as string);
      res.json(groupedBooks);
    } catch (error) {
      console.error("Error fetching grouped featured books:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get pending reviews for admin
  app.get("/api/reviews/pending", async (req, res) => {
    try {
      const pendingReviews = await storage.getPendingBookReviews();
      res.json(pendingReviews);
    } catch (error) {
      console.error("Error fetching pending reviews:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Search reviews
  app.get("/api/reviews/search", async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }
      
      const results = await storage.searchBookReviews(q);
      const approvedResults = results.filter(review => review.isApproved);
      
      res.json(approvedResults);
    } catch (error) {
      console.error("Error searching reviews:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get all unique genres from approved reviews
  app.get("/api/genres", async (req, res) => {
    try {
      const genres = await storage.getAllGenres();
      res.json(genres);
    } catch (error) {
      console.error("Error fetching genres:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get book statistics (how many reviews per book)
  app.get("/api/reviews/stats", async (req, res) => {
    try {
      const reviews = await storage.getApprovedBookReviews();
      const stats = new Map();
      
      reviews.forEach(review => {
        const bookKey = `${review.title.toLowerCase()}|${review.author.toLowerCase()}`;
        if (!stats.has(bookKey)) {
          stats.set(bookKey, {
            title: review.title,
            author: review.author,
            reviewCount: 0,
            averageRating: 0,
            coverImagePath: review.coverImagePath,
            reviews: []
          });
        }
        
        const bookStat = stats.get(bookKey);
        bookStat.reviewCount++;
        bookStat.reviews.push(review);
        bookStat.averageRating = bookStat.reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / bookStat.reviews.length;
      });
      
      const bookStats = Array.from(stats.values()).sort((a, b) => b.reviewCount - a.reviewCount);
      res.json(bookStats);
    } catch (error) {
      console.error("Error getting book stats:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get all approved reviews
  app.get("/api/reviews/by-class", async (req, res) => {
    try {
      const reviews = await storage.getApprovedBookReviews();
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create new book review
  app.post("/api/reviews", async (req, res) => {
    try {
      const validatedData = insertBookReviewSchema.parse(req.body);
      const newReview = await storage.createBookReview(validatedData);
      res.status(201).json(newReview);
    } catch (error) {
      console.error("Error creating review:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ error: "Invalid review data", details: error.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  });

  // Update book review (admin only)
  app.put("/api/reviews/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateBookReviewSchema.parse(req.body);
      
      const updatedReview = await storage.updateBookReview(id, validatedData);
      if (!updatedReview) {
        return res.status(404).json({ error: "Review not found" });
      }
      
      res.json(updatedReview);
    } catch (error) {
      console.error("Error updating review:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ error: "Invalid review data", details: error.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  });

  // Delete book review (admin only)
  app.delete("/api/reviews/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteBookReview(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Review not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting review:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Book Mapping API Routes (admin only)
  
  // Get all book mappings
  app.get("/api/book-mappings", async (req, res) => {
    try {
      const mappings = await storage.getAllBookMappings();
      res.json(mappings);
    } catch (error) {
      console.error("Error fetching book mappings:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create new book mapping
  app.post("/api/book-mappings", async (req, res) => {
    try {
      const validatedData = insertBookMappingSchema.parse(req.body);
      const newMapping = await storage.createBookMapping(validatedData);
      res.status(201).json(newMapping);
    } catch (error) {
      console.error("Error creating book mapping:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ error: "Invalid mapping data", details: error.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  });

  // Update book mapping
  app.put("/api/book-mappings/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateBookMappingSchema.parse(req.body);
      
      const updatedMapping = await storage.updateBookMapping(id, validatedData);
      if (!updatedMapping) {
        return res.status(404).json({ error: "Book mapping not found" });
      }
      
      res.json(updatedMapping);
    } catch (error) {
      console.error("Error updating book mapping:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ error: "Invalid mapping data", details: error.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  });

  // Delete book mapping
  app.delete("/api/book-mappings/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteBookMapping(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Book mapping not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting book mapping:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Object Storage Routes for Book Cover Images
  
  // Serve private objects (book covers)
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      res.status(404).json({ error: "Object not found" });
    }
  });

  // Get upload URL for book cover
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Normalize uploaded object URL to backend path
  app.post("/api/objects/normalize", async (req, res) => {
    try {
      const { uploadURL } = req.body;
      if (!uploadURL) {
        return res.status(400).json({ error: "uploadURL is required" });
      }

      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
      res.json({ objectPath });
    } catch (error) {
      console.error("Error normalizing object URL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Set cover image for book review
  app.put("/api/reviews/:id/cover", async (req, res) => {
    try {
      const { id } = req.params;
      const { coverImageURL } = req.body;
      
      if (!coverImageURL) {
        return res.status(400).json({ error: "coverImageURL is required" });
      }

      const objectPath = objectStorageService.normalizeObjectEntityPath(coverImageURL);
      const updatedReview = await storage.updateBookReview(id, { 
        coverImagePath: objectPath 
      });
      
      if (!updatedReview) {
        return res.status(404).json({ error: "Review not found" });
      }
      
      res.json({ objectPath, review: updatedReview });
    } catch (error) {
      console.error("Error setting cover image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Google Books API integration (using free endpoint)
  app.get("/api/google-books/search", async (req, res) => {
    try {
      const { title, author } = req.query;
      if (!title) {
        return res.status(400).json({ error: "Title parameter is required" });
      }

      const query = author ? `${title} inauthor:${author}` : title;
      
      // Use free Google Books API endpoint (no key required for basic searches)
      const response = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query as string)}&maxResults=10&printType=books`
      );
      
      if (!response.ok) {
        throw new Error(`Google Books API request failed: ${response.status}`);
      }

      const data = await response.json();
      
      // Filter and enhance results
      const enhancedData = {
        ...data,
        items: data.items?.map((item: any) => ({
          ...item,
          volumeInfo: {
            ...item.volumeInfo,
            // Ensure we have a proper image URL
            imageLinks: item.volumeInfo.imageLinks ? {
              ...item.volumeInfo.imageLinks,
              thumbnail: item.volumeInfo.imageLinks.thumbnail?.replace('http:', 'https:'),
              small: item.volumeInfo.imageLinks.small?.replace('http:', 'https:'),
              medium: item.volumeInfo.imageLinks.medium?.replace('http:', 'https:')
            } : null
          }
        })) || []
      };
      
      res.json(enhancedData);
    } catch (error) {
      console.error("Error searching Google Books:", error);
      res.status(500).json({ error: "Failed to search Google Books" });
    }
  });

  // Image proxy endpoint for better print compatibility
  app.get("/api/proxy-image", async (req, res) => {
    try {
      const { url } = req.query;
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: "URL parameter is required" });
      }

      // Validate that it's a Google Books image URL
      if (!url.includes('books.google') && !url.includes('googleusercontent.com')) {
        return res.status(400).json({ error: "Invalid image source" });
      }

      const imageResponse = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });

      if (!imageResponse.ok) {
        throw new Error(`Failed to fetch image: ${imageResponse.status}`);
      }

      const contentType = imageResponse.headers.get('content-type') || 'image/jpeg';
      const buffer = await imageResponse.arrayBuffer();

      res.set({
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
        'Content-Length': buffer.byteLength.toString()
      });

      res.send(Buffer.from(buffer));
    } catch (error) {
      console.error("Error proxying image:", error);
      res.status(500).json({ error: "Failed to fetch image" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
