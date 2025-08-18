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
import { eq, ilike, or, desc } from "drizzle-orm";
import { randomUUID } from "crypto";
import type { IStorage } from "./storage";

export class DatabaseStorage implements IStorage {
  // Book Review operations
  async getBookReview(id: string): Promise<BookReview | undefined> {
    const [review] = await db.select().from(bookReviewsTable).where(eq(bookReviewsTable.id, id));
    return review;
  }

  async getAllBookReviews(): Promise<BookReview[]> {
    return await db.select().from(bookReviewsTable).orderBy(desc(bookReviewsTable.createdAt));
  }

  async getApprovedBookReviews(): Promise<BookReview[]> {
    return await db.select()
      .from(bookReviewsTable)
      .where(eq(bookReviewsTable.isApproved, true))
      .orderBy(desc(bookReviewsTable.createdAt));
  }

  async getPendingBookReviews(): Promise<BookReview[]> {
    return await db.select()
      .from(bookReviewsTable)
      .where(eq(bookReviewsTable.isApproved, false))
      .orderBy(desc(bookReviewsTable.createdAt));
  }

  async getFeaturedBookReviews(): Promise<BookReview[]> {
    return await db.select()
      .from(bookReviewsTable)
      .where(eq(bookReviewsTable.isFeatured, true))
      .orderBy(desc(bookReviewsTable.createdAt));
  }

  async createBookReview(review: InsertBookReview): Promise<BookReview> {
    const id = randomUUID();
    const [newReview] = await db.insert(bookReviewsTable)
      .values({ ...review, id })
      .returning();
    return newReview;
  }

  async updateBookReview(id: string, updates: UpdateBookReview): Promise<BookReview | undefined> {
    const [updatedReview] = await db.update(bookReviewsTable)
      .set(updates)
      .where(eq(bookReviewsTable.id, id))
      .returning();
    return updatedReview;
  }

  async deleteBookReview(id: string): Promise<boolean> {
    const result = await db.delete(bookReviewsTable)
      .where(eq(bookReviewsTable.id, id));
    return result.rowCount > 0;
  }

  async searchBookReviews(query: string): Promise<BookReview[]> {
    const searchPattern = `%${query}%`;
    return await db.select()
      .from(bookReviewsTable)
      .where(
        or(
          ilike(bookReviewsTable.title, searchPattern),
          ilike(bookReviewsTable.author, searchPattern),
          ilike(bookReviewsTable.reviewText, searchPattern)
        )
      )
      .orderBy(desc(bookReviewsTable.createdAt));
  }

  sortBookReviews(reviews: BookReview[], sortBy: string): BookReview[] {
    switch (sortBy) {
      case "newest":
        return [...reviews].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case "oldest":
        return [...reviews].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case "title":
        return [...reviews].sort((a, b) => a.title.localeCompare(b.title, 'sv'));
      case "author":
        return [...reviews].sort((a, b) => a.author.localeCompare(b.author, 'sv'));
      case "rating":
        return [...reviews].sort((a, b) => b.rating - a.rating);
      default:
        return reviews;
    }
  }

  // User operations for teacher authentication
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(userData: Omit<User, 'createdAt' | 'updatedAt'>): Promise<User> {
    const [user] = await db.insert(users)
      .values({
        ...userData,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return user;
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
}