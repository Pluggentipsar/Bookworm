# Overview

This is a Swedish book review platform called "TTC:s Boktips" that allows students to submit book reviews and browse recommendations from their peers. The application features a student-friendly interface with an interactive book carousel, comprehensive review management, and an admin panel for content moderation. Built as a full-stack web application, it provides both public browsing and administrative functionality for managing book reviews in a school environment.

# User Preferences

Preferred communication style: Simple, everyday language.

## Security Requirements
- Admin login credentials updated to stronger password: admin / TTC2024!Admin (replacing previous admin123)
- User requested more secure authentication for admin access

## Privacy Requirements
- Student names (reviewerName) should only be visible in the admin panel
- Public-facing carousel and book listings should not display student reviewer names
- This maintains student privacy while allowing admin oversight

# System Architecture

## Frontend Architecture
- **React with TypeScript**: Single-page application using React 18 with TypeScript for type safety
- **Wouter**: Lightweight client-side routing library for navigation between pages
- **Vite**: Modern build tool providing fast development server and optimized production builds
- **TanStack Query**: Server state management for API calls, caching, and data synchronization
- **Shadcn/ui + Radix UI**: Component library built on Radix primitives with Tailwind CSS styling
- **React Hook Form + Zod**: Form handling with schema validation for user inputs

## Styling and Design
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Dark Theme**: Custom color scheme with accent gold highlighting
- **Responsive Design**: Mobile-first approach with adaptive layouts optimized for all screen sizes
- **Custom Components**: Reusable UI components like BookCard, BookCarousel, and StarRating
- **Mobile Optimization**: Reduced padding, smaller text sizes, and compact layouts for mobile devices

## Backend Architecture
- **Express.js**: RESTful API server with TypeScript
- **Database Layer**: Drizzle ORM with PostgreSQL schema definitions
- **Storage Pattern**: Interface-based storage abstraction with memory storage implementation
- **Middleware**: Request logging, JSON parsing, and error handling

## Data Management
- **Database Schema**: PostgreSQL schema using Drizzle ORM with book reviews and users tables
- **Database Storage**: PostgreSQL-based storage implementation with persistent data
- **Data Validation**: Zod schemas for runtime type checking and validation
- **State Management**: Server state managed by TanStack Query with optimistic updates
- **Data Persistence**: All book reviews and user data now persists between server restarts

## File Upload System
- **Google Cloud Storage**: Cloud storage integration for book cover images
- **Uppy**: File upload library with dashboard interface and progress tracking
- **ACL System**: Custom access control layer for object permissions
- **Upload Flow**: Presigned URL generation for direct-to-cloud uploads

## API Design
- **RESTful Endpoints**: Standard HTTP methods for CRUD operations
- **Resource-based URLs**: Clear endpoint structure (e.g., `/api/reviews`, `/api/reviews/featured`)
- **Status Management**: Approval workflow for review moderation
- **Search Functionality**: Text-based search across book titles, authors, and review content

## Development Tools
- **TypeScript**: Full-stack type safety with shared schema definitions
- **ESBuild**: Fast bundling for production server builds
- **Path Aliases**: Clean import paths using TypeScript path mapping
- **Development Server**: Hot module replacement and error overlay integration

# External Dependencies

## Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, React Hook Form, React Router (Wouter)
- **TypeScript**: Full TypeScript support across frontend and backend
- **Vite**: Development server and build tool with React plugin
- **Express.js**: Backend web framework with TypeScript support

## Database and ORM
- **Drizzle ORM**: Type-safe database ORM with PostgreSQL dialect
- **@neondatabase/serverless**: Serverless PostgreSQL driver for Neon database
- **Database Migrations**: Drizzle Kit for schema management and migrations

## UI and Styling
- **Tailwind CSS**: Utility-first CSS framework with PostCSS processing
- **Radix UI**: Unstyled, accessible UI primitives for complex components
- **Shadcn/ui**: Pre-built component library based on Radix UI
- **Lucide React**: Modern icon library for consistent iconography

## File Upload and Storage
- **Google Cloud Storage**: Cloud storage service for file uploads
- **Uppy**: Modular file uploader with dashboard UI and AWS S3 support
- **File Processing**: Multiple Uppy plugins for different upload scenarios

## Data Management
- **TanStack Query**: Server state management with caching and synchronization
- **Zod**: Runtime type validation and schema definition
- **Class Variance Authority**: Utility for creating type-safe component variants

## Development and Build Tools
- **tsx**: TypeScript execution for development server
- **ESBuild**: Fast JavaScript bundler for production builds
- **Replit Plugins**: Development environment integration and error handling