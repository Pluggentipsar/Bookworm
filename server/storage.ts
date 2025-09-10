import { type BookReview, type InsertBookReview, type UpdateBookReview, type User, type InsertUser, type BookMapping, type InsertBookMapping, type UpdateBookMapping, bookReviews, users, bookMappings } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc, and, ilike, or } from "drizzle-orm";

// Type for grouped book reviews
export interface GroupedBookReview {
  canonicalTitle: string;
  canonicalAuthor: string;
  reviews: BookReview[];
  averageRating: number;
  totalReviews: number;
  coverImagePath: string | null;
  isFeatured: boolean;
}

export interface IStorage {
  // Book Review operations
  getBookReview(id: string): Promise<BookReview | undefined>;
  getAllBookReviews(): Promise<BookReview[]>;
  getApprovedBookReviews(): Promise<BookReview[]>;
  getPendingBookReviews(): Promise<BookReview[]>;
  getFeaturedBookReviews(): Promise<BookReview[]>;
  getGroupedFeaturedBooks(genre?: string): Promise<GroupedBookReview[]>;
  createBookReview(review: InsertBookReview): Promise<BookReview>;
  updateBookReview(id: string, updates: UpdateBookReview): Promise<BookReview | undefined>;
  deleteBookReview(id: string): Promise<boolean>;
  searchBookReviews(query: string): Promise<BookReview[]>;
  sortBookReviews(reviews: BookReview[], sortBy: string): BookReview[];
  getAllGenres(): Promise<string[]>;
  
  // Book Mapping operations
  getAllBookMappings(): Promise<BookMapping[]>;
  createBookMapping(mapping: InsertBookMapping): Promise<BookMapping>;
  updateBookMapping(id: string, updates: UpdateBookMapping): Promise<BookMapping | undefined>;
  deleteBookMapping(id: string): Promise<boolean>;
  
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class MemStorage implements IStorage {
  private bookReviews: Map<string, BookReview>;
  private users: Map<string, User>;
  private bookMappings: Map<string, BookMapping>;

  constructor() {
    this.bookReviews = new Map();
    this.users = new Map();
    this.bookMappings = new Map();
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
        genre: null, // Explicitly set genre to null for seed data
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
      genre: insertReview.genre || null,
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

  async getAllGenres(): Promise<string[]> {
    const reviews = Array.from(this.bookReviews.values()).filter(review => review.isApproved);
    const genres = new Set<string>();
    
    reviews.forEach(review => {
      if (review.genre && review.genre.trim() !== '') {
        genres.add(review.genre);
      }
    });
    
    // Add common genres if not present
    const commonGenres = ['Fantasy', 'Deckare/Thriller', 'Science Fiction', 'Romantik', 'Drama', 'Ungdomsroman', 'Klassiker', 'Biografi', 'Historia', 'Vet ej'];
    commonGenres.forEach(genre => genres.add(genre));
    
    return Array.from(genres).sort();
  }

  async getGroupedFeaturedBooks(genre?: string): Promise<GroupedBookReview[]> {
    let featuredReviews = await this.getFeaturedBookReviews();
    
    // Filter by genre if provided
    if (genre && genre.toLowerCase() !== 'alla') {
      featuredReviews = featuredReviews.filter(review => 
        review.genre?.toLowerCase() === genre.toLowerCase()
      );
    }
    
    return this.groupReviewsByBook(featuredReviews);
  }

  private groupReviewsByBook(reviews: BookReview[]): GroupedBookReview[] {
    const groupMap = new Map<string, GroupedBookReview>();
    
    for (const review of reviews) {
      // Find canonical title/author for this review
      const canonical = this.getCanonicalBook(review.title, review.author);
      const key = `${canonical.canonicalTitle}|${canonical.canonicalAuthor}`;
      
      if (!groupMap.has(key)) {
        groupMap.set(key, {
          canonicalTitle: canonical.canonicalTitle,
          canonicalAuthor: canonical.canonicalAuthor,
          reviews: [],
          averageRating: 0,
          totalReviews: 0,
          coverImagePath: null,
          isFeatured: false,
        });
      }
      
      const group = groupMap.get(key)!;
      group.reviews.push(review);
      group.totalReviews++;
      group.isFeatured = group.isFeatured || review.isFeatured;
      
      // Use the first cover image found
      if (!group.coverImagePath && review.coverImagePath) {
        group.coverImagePath = review.coverImagePath;
      }
    }
    
    // Calculate average ratings
    for (const group of Array.from(groupMap.values())) {
      const totalRating = group.reviews.reduce((sum: number, r: BookReview) => sum + r.rating, 0);
      group.averageRating = Math.round((totalRating / group.reviews.length) * 10) / 10;
    }
    
    return Array.from(groupMap.values())
      .sort((a, b) => b.reviews[0].createdAt.getTime() - a.reviews[0].createdAt.getTime());
  }

  private getCanonicalBook(title: string, author: string): { canonicalTitle: string; canonicalAuthor: string } {
    // Check if this title/author has a mapping
    for (const mapping of Array.from(this.bookMappings.values())) {
      if (mapping.mappedTitle.toLowerCase() === title.toLowerCase() && 
          mapping.mappedAuthor.toLowerCase() === author.toLowerCase()) {
        return {
          canonicalTitle: mapping.canonicalTitle,
          canonicalAuthor: mapping.canonicalAuthor
        };
      }
    }
    
    // If no mapping found, use the original title/author
    return { canonicalTitle: title, canonicalAuthor: author };
  }

  // Book mapping methods
  async getAllBookMappings(): Promise<BookMapping[]> {
    return Array.from(this.bookMappings.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createBookMapping(mapping: InsertBookMapping): Promise<BookMapping> {
    const id = randomUUID();
    const newMapping: BookMapping = {
      ...mapping,
      id,
      createdAt: new Date(),
    };
    this.bookMappings.set(id, newMapping);
    return newMapping;
  }

  async updateBookMapping(id: string, updates: UpdateBookMapping): Promise<BookMapping | undefined> {
    const existing = this.bookMappings.get(id);
    if (!existing) return undefined;

    const updated: BookMapping = {
      ...existing,
      ...updates,
    };
    this.bookMappings.set(id, updated);
    return updated;
  }

  async deleteBookMapping(id: string): Promise<boolean> {
    return this.bookMappings.delete(id);
  }
}

// Database storage implementation
export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDatabase();
  }

  private async initializeDatabase() {
    // Seed initial data if tables are empty
    const existingReviews = await db.select().from(bookReviews).limit(1);
    const existingUsers = await db.select().from(users).limit(1);
    
    if (existingReviews.length === 0) {
      await this.seedData();
    }
    
    if (existingUsers.length === 0) {
      await this.seedUsers();
    }
  }

  private async seedData() {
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

    for (let i = 0; i < seedReviews.length; i++) {
      const review = seedReviews[i];
      await db.insert(bookReviews).values({
        ...review,
        isApproved: true,
        isFeatured: i < 3, // First 3 are featured
      });
    }
  }

  private async seedUsers() {
    // Create default admin user: admin / TTC2024!Admin
    const hashedPassword = "9738b66ee832cdbe09d3f9d34ca4608d6f8d17c9e1d4e16983090c17bead37b7b56d41d5c263045ff7cf74f24cbebc15bfd858e16a45c0c239eac974e48fd944.4239a589e7c80e53ebd537b48df8b345";
    
    await db.insert(users).values({
      username: "admin",
      password: hashedPassword,
    });
  }

  async getBookReview(id: string): Promise<BookReview | undefined> {
    const [review] = await db.select().from(bookReviews).where(eq(bookReviews.id, id));
    return review || undefined;
  }

  async getAllBookReviews(): Promise<BookReview[]> {
    return await db.select().from(bookReviews).orderBy(desc(bookReviews.createdAt));
  }

  async getApprovedBookReviews(): Promise<BookReview[]> {
    return await db.select().from(bookReviews)
      .where(eq(bookReviews.isApproved, true))
      .orderBy(desc(bookReviews.createdAt));
  }

  async getPendingBookReviews(): Promise<BookReview[]> {
    return await db.select().from(bookReviews)
      .where(eq(bookReviews.isApproved, false))
      .orderBy(desc(bookReviews.createdAt));
  }

  async getFeaturedBookReviews(): Promise<BookReview[]> {
    return await db.select().from(bookReviews)
      .where(and(eq(bookReviews.isFeatured, true), eq(bookReviews.isApproved, true)))
      .orderBy(desc(bookReviews.createdAt));
  }

  async createBookReview(review: InsertBookReview): Promise<BookReview> {
    const [newReview] = await db.insert(bookReviews).values({
      ...review,
      isApproved: false,
      isFeatured: false,
    }).returning();
    return newReview;
  }

  async updateBookReview(id: string, updates: UpdateBookReview): Promise<BookReview | undefined> {
    const [updated] = await db.update(bookReviews)
      .set(updates)
      .where(eq(bookReviews.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteBookReview(id: string): Promise<boolean> {
    const result = await db.delete(bookReviews).where(eq(bookReviews.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async searchBookReviews(query: string): Promise<BookReview[]> {
    return await db.select().from(bookReviews)
      .where(
        or(
          ilike(bookReviews.title, `%${query}%`),
          ilike(bookReviews.author, `%${query}%`),
          ilike(bookReviews.reviewerName, `%${query}%`),
          ilike(bookReviews.reviewText, `%${query}%`)
        )
      )
      .orderBy(desc(bookReviews.createdAt));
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

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getGroupedFeaturedBooks(genre?: string): Promise<GroupedBookReview[]> {
    let featuredReviews = await this.getFeaturedBookReviews();
    
    // Filter by genre if provided
    if (genre && genre.toLowerCase() !== 'alla') {
      featuredReviews = featuredReviews.filter(review => 
        review.genre?.toLowerCase() === genre.toLowerCase()
      );
    }
    
    return this.groupReviewsByBook(featuredReviews);
  }

  private async groupReviewsByBook(reviews: BookReview[]): Promise<GroupedBookReview[]> {
    const groupMap = new Map<string, GroupedBookReview>();
    
    for (const review of reviews) {
      // Find canonical title/author for this review
      const canonical = await this.getCanonicalBook(review.title, review.author);
      const key = `${canonical.canonicalTitle}|${canonical.canonicalAuthor}`;
      
      if (!groupMap.has(key)) {
        groupMap.set(key, {
          canonicalTitle: canonical.canonicalTitle,
          canonicalAuthor: canonical.canonicalAuthor,
          reviews: [],
          averageRating: 0,
          totalReviews: 0,
          coverImagePath: null,
          isFeatured: false,
        });
      }
      
      const group = groupMap.get(key)!;
      group.reviews.push(review);
      group.totalReviews++;
      group.isFeatured = group.isFeatured || review.isFeatured;
      
      // Use the first cover image found
      if (!group.coverImagePath && review.coverImagePath) {
        group.coverImagePath = review.coverImagePath;
      }
    }
    
    // Calculate average ratings
    for (const group of Array.from(groupMap.values())) {
      const totalRating = group.reviews.reduce((sum: number, r: BookReview) => sum + r.rating, 0);
      group.averageRating = Math.round((totalRating / group.reviews.length) * 10) / 10;
    }
    
    return Array.from(groupMap.values())
      .sort((a, b) => b.reviews[0].createdAt.getTime() - a.reviews[0].createdAt.getTime());
  }

  private async getCanonicalBook(title: string, author: string): Promise<{ canonicalTitle: string; canonicalAuthor: string }> {
    // Check if this title/author has a mapping
    const [mapping] = await db.select().from(bookMappings)
      .where(and(
        eq(bookMappings.mappedTitle, title),
        eq(bookMappings.mappedAuthor, author)
      ));
    
    if (mapping) {
      return {
        canonicalTitle: mapping.canonicalTitle,
        canonicalAuthor: mapping.canonicalAuthor
      };
    }
    
    // If no mapping found, use the original title/author
    return { canonicalTitle: title, canonicalAuthor: author };
  }

  // Book mapping methods
  async getAllBookMappings(): Promise<BookMapping[]> {
    return await db.select().from(bookMappings).orderBy(desc(bookMappings.createdAt));
  }

  async createBookMapping(mapping: InsertBookMapping): Promise<BookMapping> {
    const [newMapping] = await db.insert(bookMappings).values(mapping).returning();
    return newMapping;
  }

  async updateBookMapping(id: string, updates: UpdateBookMapping): Promise<BookMapping | undefined> {
    const [updated] = await db.update(bookMappings)
      .set(updates)
      .where(eq(bookMappings.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteBookMapping(id: string): Promise<boolean> {
    const result = await db.delete(bookMappings).where(eq(bookMappings.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async getAllGenres(): Promise<string[]> {
    const reviews = await this.getApprovedBookReviews();
    const genres = new Set<string>();
    
    reviews.forEach(review => {
      if (review.genre && review.genre.trim() !== '') {
        genres.add(review.genre);
      }
    });
    
    // Add common genres if not present
    const commonGenres = ['Fantasy', 'Deckare/Thriller', 'Science Fiction', 'Romantik', 'Drama', 'Ungdomsroman', 'Klassiker', 'Biografi', 'Historia', 'Vet ej'];
    commonGenres.forEach(genre => genres.add(genre));
    
    return Array.from(genres).sort();
  }
}

export const storage = new DatabaseStorage();
