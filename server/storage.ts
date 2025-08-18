import { 
  type BookReview, 
  type InsertBookReview, 
  type UpdateBookReview,
  type User,
  type UpsertUser,
  users,
  bookReviews as bookReviewsTable
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Book Review operations
  getBookReview(id: string): Promise<BookReview | undefined>;
  getAllBookReviews(): Promise<BookReview[]>;
  getApprovedBookReviews(): Promise<BookReview[]>;
  getPendingBookReviews(): Promise<BookReview[]>;
  getFeaturedBookReviews(): Promise<BookReview[]>;
  createBookReview(review: InsertBookReview): Promise<BookReview>;
  updateBookReview(id: string, updates: UpdateBookReview): Promise<BookReview | undefined>;
  deleteBookReview(id: string): Promise<boolean>;
  searchBookReviews(query: string): Promise<BookReview[]>;
  sortBookReviews(reviews: BookReview[], sortBy: string): BookReview[];
  
  // User operations for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
}

export class MemStorage implements IStorage {
  private bookReviews: Map<string, BookReview>;

  constructor() {
    this.bookReviews = new Map();
    this.seedData();
  }

  private seedData() {
    // Add some initial featured reviews for the carousel
    const seedReviews: InsertBookReview[] = [
      {
        title: "Den Sista Sanningen",
        author: "Maria Andersson",
        reviewerName: "Emma, 9B",
        rating: 5,
        reviewText: "En otroligt gripande berättelse som fick mig att läsa hela natten. Rekommenderas varmt!",
        coverImagePath: null,
      },
      {
        title: "Mysteriet på Gotland",
        author: "Lars Kepler",
        reviewerName: "Alex, 8A", 
        rating: 4,
        reviewText: "Spännande från första sidan till sista. Perfekt för mysterieälskare!",
        coverImagePath: null,
      },
      {
        title: "Rymdens Mysterier",
        author: "Neil deGrasse Tyson",
        reviewerName: "Marcus, 7B",
        rating: 5,
        reviewText: "Lär dig om universum på ett enkelt och roligt sätt. Fascinerande läsning!",
        coverImagePath: null,
      },
      {
        title: "1920-talets Stockholm",
        author: "Karin Alvtegen",
        reviewerName: "Sofia, 9C",
        rating: 5,
        reviewText: "Fantastisk skildring av Stockholm på 20-talet. Historien kommer levande!",
        coverImagePath: null,
      }
    ];

    seedReviews.forEach((review, index) => {
      const bookReview: BookReview = {
        ...review,
        id: randomUUID(),
        isApproved: true,
        isFeatured: index < 3, // First 3 are featured
        createdAt: new Date(),
      };
      this.bookReviews.set(bookReview.id, bookReview);
    });
  }

  async getBookReview(id: string): Promise<BookReview | undefined> {
    return this.bookReviews.get(id);
  }

  async getAllBookReviews(): Promise<BookReview[]> {
    return Array.from(this.bookReviews.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getApprovedBookReviews(): Promise<BookReview[]> {
    return Array.from(this.bookReviews.values())
      .filter(review => review.isApproved)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getPendingBookReviews(): Promise<BookReview[]> {
    return Array.from(this.bookReviews.values())
      .filter(review => !review.isApproved)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getFeaturedBookReviews(): Promise<BookReview[]> {
    return Array.from(this.bookReviews.values())
      .filter(review => review.isFeatured && review.isApproved)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createBookReview(insertReview: InsertBookReview): Promise<BookReview> {
    const id = randomUUID();
    const bookReview: BookReview = {
      ...insertReview,
      id,
      isApproved: false,
      isFeatured: false,
      createdAt: new Date(),
    };
    this.bookReviews.set(id, bookReview);
    return bookReview;
  }

  async updateBookReview(id: string, updates: UpdateBookReview): Promise<BookReview | undefined> {
    const existing = this.bookReviews.get(id);
    if (!existing) return undefined;

    const updated: BookReview = {
      ...existing,
      ...updates,
    };
    this.bookReviews.set(id, updated);
    return updated;
  }

  async deleteBookReview(id: string): Promise<boolean> {
    return this.bookReviews.delete(id);
  }

  async searchBookReviews(query: string): Promise<BookReview[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.bookReviews.values())
      .filter(review => 
        review.title.toLowerCase().includes(lowerQuery) ||
        review.author.toLowerCase().includes(lowerQuery) ||
        review.reviewerName.toLowerCase().includes(lowerQuery) ||
        (review.reviewText && review.reviewText.toLowerCase().includes(lowerQuery))
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  sortBookReviews(reviews: BookReview[], sortBy: string): BookReview[] {
    const sorted = [...reviews];
    
    switch (sortBy) {
      case 'rating-high':
        return sorted.sort((a, b) => b.rating - a.rating);
      case 'rating-low':
        return sorted.sort((a, b) => a.rating - b.rating);
      case 'author':
        return sorted.sort((a, b) => a.author.localeCompare(b.author));
      case 'title':
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case 'newest':
      default:
        return sorted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
  }

  // User operations - not implemented in MemStorage
  async getUser(id: string): Promise<User | undefined> {
    throw new Error("User operations not supported in MemStorage");
  }

  async upsertUser(user: UpsertUser): Promise<User> {
    throw new Error("User operations not supported in MemStorage");
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  // User operations for Replit Auth
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Book Review operations - delegated to MemStorage for now
  private memStorage = new MemStorage();

  async getBookReview(id: string): Promise<BookReview | undefined> {
    return this.memStorage.getBookReview(id);
  }

  async getAllBookReviews(): Promise<BookReview[]> {
    return this.memStorage.getAllBookReviews();
  }

  async getApprovedBookReviews(): Promise<BookReview[]> {
    return this.memStorage.getApprovedBookReviews();
  }

  async getPendingBookReviews(): Promise<BookReview[]> {
    return this.memStorage.getPendingBookReviews();
  }

  async getFeaturedBookReviews(): Promise<BookReview[]> {
    return this.memStorage.getFeaturedBookReviews();
  }

  async createBookReview(review: InsertBookReview): Promise<BookReview> {
    return this.memStorage.createBookReview(review);
  }

  async updateBookReview(id: string, updates: UpdateBookReview): Promise<BookReview | undefined> {
    return this.memStorage.updateBookReview(id, updates);
  }

  async deleteBookReview(id: string): Promise<boolean> {
    return this.memStorage.deleteBookReview(id);
  }

  async searchBookReviews(query: string): Promise<BookReview[]> {
    return this.memStorage.searchBookReviews(query);
  }

  sortBookReviews(reviews: BookReview[], sortBy: string): BookReview[] {
    return this.memStorage.sortBookReviews(reviews, sortBy);
  }
}

export const storage = new DatabaseStorage();
