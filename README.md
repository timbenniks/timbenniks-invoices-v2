# TinyInvoices - Minimal Invoice Dashboard

A minimal but secure invoice dashboard built with Next.js 16, Supabase, and Tailwind CSS.

## Features

- ✅ Email/password authentication with Supabase
- ✅ Protected dashboard route with server-side auth guard
- ✅ Secure invoice listing (server-side only, RLS-protected)
- ✅ Modern SaaS-style UI with Tailwind CSS
- ✅ Type-safe with TypeScript types generated from Supabase schema

## Tech Stack

- **Next.js 16** (App Router, React Server Components)
- **Supabase** (Auth + Postgres with RLS)
- **Tailwind CSS** (Styling)
- **TypeScript** (Type safety)

## Prerequisites

- Node.js 18+ installed
- A Supabase project with:
  - Email/password authentication enabled
  - `invoices` table with RLS policies
  - `customers` table with RLS policies

## Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

You can find these values in your Supabase project settings under "API".

## Installation

1. Install dependencies:

```bash
npm install
```

## Running Locally

1. Start the development server:

```bash
npm run dev
```

2. Open [http://localhost:3000](http://localhost:3000) in your browser.

3. You'll be redirected to `/login` if not authenticated, or `/dashboard` if already logged in.

## Project Structure

```
├── app/
│   ├── (auth)/
│   │   └── login/          # Login page
│   ├── (dashboard)/
│   │   ├── layout.tsx      # Dashboard layout with auth guard
│   │   └── dashboard/      # Dashboard page with invoices list
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Root page (redirects)
│   └── globals.css         # Global styles with Tailwind
├── components/
│   └── auth/
│       └── logout-button.tsx
├── lib/
│   ├── db/
│   │   └── invoices.ts    # Server-side invoice queries
│   ├── supabase/
│   │   ├── server.ts      # Server-side Supabase client
│   │   └── client.ts      # Client-side Supabase client
│   └── types/
│       └── database.ts    # TypeScript types from Supabase schema
```

## Supabase Setup

### Using Supabase MCP to Generate Types

The TypeScript types in `lib/types/database.ts` are generated from your actual Supabase schema using the Supabase MCP (Model Context Protocol) tools.

To regenerate types after schema changes:

1. Use the Supabase MCP `generate_typescript_types` tool
2. Update `lib/types/database.ts` with the generated types

### Database Schema

The application expects the following tables:

- **invoices** - Main invoice table with fields:
  - `id` (uuid)
  - `user_id` (uuid) - Links to auth.users
  - `customer_id` (uuid) - Links to customers
  - `invoice_number` (text)
  - `issue_date` (date)
  - `order_total` (numeric)
  - `currency` (text, default 'EUR')
  - `status` (text) - One of: 'draft', 'sent', 'paid', 'unpaid', 'overdue'
  - `year` (integer)
  - `created_at`, `updated_at` (timestamptz)

- **customers** - Customer table with fields:
  - `id` (uuid)
  - `user_id` (uuid) - Links to auth.users
  - `name` (text)
  - Address fields (billing_name, street1, street2, city, state, zipcode, country)

### Row Level Security (RLS)

**Important**: RLS must be enabled on all tables. The application relies on RLS to ensure users can only access their own data.

Example RLS policy for invoices:

```sql
-- Users can only see their own invoices
CREATE POLICY "Users can view own invoices"
ON invoices FOR SELECT
USING (auth.uid() = user_id);
```

## Security Architecture

### Server-Side Rendering (SSR)

- All invoice queries run on the server in Server Components
- No client-side Supabase calls for sensitive data
- Auth session is read from cookies on the server

### Authentication Flow

1. User logs in via `/login` (client component)
2. Supabase auth sets session cookies
3. Server-side client reads session from cookies
4. Dashboard layout checks auth and redirects if needed
5. Dashboard page fetches invoices server-side (RLS ensures user-only access)

### Auth Guard

The `(dashboard)/layout.tsx` file implements server-side auth guard:

- Checks for authenticated user using server-side Supabase client
- Redirects to `/login` if not authenticated
- No client-side auth checks (security by design)

## Development

### TypeScript

The project uses strict TypeScript. Types are generated from the Supabase schema to ensure type safety.

### Styling

Tailwind CSS is used for all styling. The design follows a minimal SaaS aesthetic with:
- Clean typography
- Subtle shadows and borders
- Color-coded status badges
- Responsive layout

## Next Steps

This is v0 of the application. Future enhancements could include:

- Invoice creation/editing
- PDF generation
- Filters and search
- Analytics dashboard
- Customer management

## License

Private project

