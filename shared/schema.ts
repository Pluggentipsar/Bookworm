import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const bookReviews = pgTable("book_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  author: text("author").notNull(),
  reviewerName: text("reviewer_name").notNull(),
  rating: integer("rating").notNull(), // 1-5 stars
  reviewText: text("review_text"),
  coverImagePath: text("cover_image_path"),
  googleBooksId: text("google_books_id"),
  genre: text("genre"), // Book genre from Google Books API or manual selection
  isApproved: boolean("is_approved").default(false).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const insertBookReviewSchema = createInsertSchema(bookReviews).omit({
  id: true,
  createdAt: true,
  isApproved: true,
  isFeatured: true,
});

export const updateBookReviewSchema = createInsertSchema(bookReviews).omit({
  id: true,
  createdAt: true,
}).partial();

export type InsertBookReview = z.infer<typeof insertBookReviewSchema>;
export type UpdateBookReview = z.infer<typeof updateBookReviewSchema>;
export type BookReview = typeof bookReviews.$inferSelect;

// Users table for authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Book mappings for grouping different versions of the same book
export const bookMappings = pgTable("book_mappings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  canonicalTitle: text("canonical_title").notNull(), // The "main" title to display
  canonicalAuthor: text("canonical_author").notNull(), // The "main" author to display
  mappedTitle: text("mapped_title").notNull(), // A title that maps to the canonical one
  mappedAuthor: text("mapped_author").notNull(), // An author that maps to the canonical one
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const insertBookMappingSchema = createInsertSchema(bookMappings).omit({
  id: true,
  createdAt: true,
});

export const updateBookMappingSchema = createInsertSchema(bookMappings).omit({
  id: true,
  createdAt: true,
}).partial();

export type InsertBookMapping = z.infer<typeof insertBookMappingSchema>;
export type UpdateBookMapping = z.infer<typeof updateBookMappingSchema>;
export type BookMapping = typeof bookMappings.$inferSelect;
