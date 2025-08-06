# Overview

ChatHub is a real-time chat application built with React, Express.js, and PostgreSQL. The application provides direct messaging, group chats, friend management, and voice/video calling capabilities. It features a modern, responsive UI with dark/light theme support and implements Replit's authentication system for user management.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state management and caching
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Build Tool**: Vite for development and production builds

## Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Authentication**: Replit Auth with OpenID Connect (OIDC)
- **Session Management**: Express sessions with PostgreSQL storage
- **File Uploads**: Multer middleware for handling file uploads
- **API Design**: RESTful API with JSON responses

## Data Storage
- **Primary Database**: PostgreSQL with Neon serverless adapter
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Session Storage**: PostgreSQL table for session persistence
- **File Storage**: Local filesystem for uploaded files (profile pictures, attachments)

## Database Schema
- **Users**: Profile information, authentication data, and user status
- **Friendships**: Friend relationships with status tracking (pending, accepted, blocked)
- **Chats**: Support for both direct messages and group conversations
- **Chat Participants**: Many-to-many relationship between users and chats
- **Messages**: Chat messages with sender information and timestamps
- **Sessions**: Authentication session storage

## Authentication & Authorization
- **Provider**: Replit Auth with OIDC flow
- **Session Management**: Server-side sessions with PostgreSQL storage
- **Middleware**: Custom authentication middleware for protected routes
- **User Management**: Automatic user creation/update on authentication

## Real-time Features
- **Message Polling**: Client-side polling every 3 seconds for new messages
- **Live Updates**: Automatic refresh of chat lists and friend requests
- **Status Management**: User online/offline status tracking

# External Dependencies

## Core Technologies
- **Neon Database**: Serverless PostgreSQL database with connection pooling
- **Replit Auth**: Authentication service with OIDC integration
- **Radix UI**: Headless UI component primitives for accessibility
- **TanStack Query**: Server state management and data fetching
- **Drizzle ORM**: Type-safe database operations and migrations

## Development Tools
- **Vite**: Build tool with hot module replacement and development server
- **TypeScript**: Type safety across frontend and backend
- **Tailwind CSS**: Utility-first CSS framework
- **ESBuild**: Fast JavaScript bundler for production builds

## Runtime Dependencies
- **Express.js**: Web server framework
- **Passport.js**: Authentication middleware
- **WebSocket**: For Neon database connections
- **Multer**: File upload handling
- **Zod**: Runtime type validation for API schemas