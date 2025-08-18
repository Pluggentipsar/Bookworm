import { type BookReview, type InsertBookReview, type UpdateBookReview, type User, type InsertUser } from "@shared/schema";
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
  
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class MemStorage implements IStorage {
  private bookReviews: Map<string, BookReview>;
  private users: Map<string, User>;

  constructor() {
    this.bookReviews = new Map();
    this.users = new Map();
    this.seedData();
    this.seedUsers();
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
        reviewText: review.reviewText || null,
        coverImagePath: review.coverImagePath || null,
        googleBooksId: null,
      };
      this.bookReviews.set(bookReview.id, bookReview);
    });
  }

  private seedUsers() {
    // Create default admin user: admin / TTC2024!Admin
    // Pre-hashed password for "TTC2024!Admin" - mer säkert lösenord
    const hashedPassword = "9738b66ee832cdbe09d3f9d34ca4608d6f8d17c9e1d4e16983090c17bead37b7b56d41d5c263045ff7cf74f24cbebc15bfd858e16a45c0c239eac974e48fd944.4239a589e7c80e53ebd537b48df8b345";
    
    const adminUser: User = {
      id: randomUUID(),
      username: "admin",
      password: hashedPassword,
      createdAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);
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
      reviewText: insertReview.reviewText || null,
      coverImagePath: insertReview.coverImagePath || null,
      googleBooksId: insertReview.googleBooksId || null,
    };
    this.bookReviews.set(id, bookReview);
    return bookReview;
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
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
}

export const storage = new MemStorage();
