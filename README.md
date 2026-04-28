# TaskFlow — Kanban Project Management Board

TaskFlow is a Trello-like Kanban project management web application built for small software teams. Users can create boards, add columns and cards, edit card details, and move cards between columns using drag-and-drop.

## Live Demo

Deployment URL will be added after Vercel deployment.

## GitHub Repository

Repository URL will be added after pushing the project to GitHub.

## Tech Stack

- Next.js 16
- TypeScript
- Tailwind CSS
- Supabase Auth
- Supabase Postgres
- Row Level Security
- dnd-kit
- Vercel

## Core Features

- User registration and login
- Auth-protected dashboard
- Board creation and listing
- Column creation and listing
- Card creation and listing
- Card title and description editing
- Card deletion with confirmation dialog
- Column deletion with confirmation dialog
- Automatic card cleanup when a column is deleted
- Drag-and-drop card sorting inside the same column
- Drag-and-drop card movement between columns
- Dropping cards into empty columns
- Persistent card ordering after page refresh
- Responsive horizontal Kanban layout
- Mobile-friendly drag handle

## Project Scope

The goal of this project is to deliver a focused and reliable MVP instead of building many incomplete features.

Implemented:

- Authentication
- Board, column and card management
- Card and column deletion with confirmation dialogs
- Drag-and-drop card movement
- Persistent ordering
- Card detail editing
- Responsive Kanban UI

Intentionally left out of the MVP:

- Board sharing
- Real-time collaboration
- Activity history
- Labels
- Due dates
- Assignees
- Comments
- Column drag-and-drop

These features are valuable, but the main evaluation criteria for this project are drag-and-drop behavior, ordering persistence, data model consistency, mobile usability and code quality.

## Data Model

The application uses a simple relational model:

```txt
auth.users
  └── boards
        └── columns
              └── cards
```

### boards

```txt
id uuid primary key
owner_id uuid references auth.users(id)
title text
created_at timestamptz
```

### columns

```txt
id uuid primary key
board_id uuid references boards(id)
title text
position integer
created_at timestamptz
```

### cards

```txt
id uuid primary key
board_id uuid references boards(id)
column_id uuid references columns(id)
title text
description text
position integer
created_at timestamptz
updated_at timestamptz
```

## Security Model

Supabase Row Level Security is enabled for all project tables.

Users can only access data that belongs to their own boards:

- A user can only select, create, update and delete their own boards.
- Columns are accessible only if their parent board belongs to the authenticated user.
- Cards are accessible only if their parent board belongs to the authenticated user.
- Card updates also validate that the target column belongs to the same board.

This prevents users from accessing or modifying another user’s board data.

## Drag-and-Drop Library Decision

This project uses `dnd-kit`.

### Why dnd-kit?

`dnd-kit` was selected because it is modern, TypeScript-friendly and flexible. It provides a sensor-based architecture, which makes it easier to support pointer and touch interactions compared to relying on the native HTML Drag and Drop API.

Used packages:

- `@dnd-kit/core`
- `@dnd-kit/sortable`
- `@dnd-kit/utilities`

### Alternatives Considered

#### @hello-pangea/dnd

Pros:

- Very convenient for list-based drag-and-drop
- Familiar API for developers who used react-beautiful-dnd

Cons:

- More opinionated
- Less flexible for custom interaction models

#### SortableJS

Pros:

- Mature
- Supports touch devices
- Works well for sortable lists

Cons:

- Requires more care when synchronizing with React state
- Less React-native compared to dnd-kit

#### Native HTML Drag and Drop

Pros:

- No extra dependency

Cons:

- Touch/mobile behavior is harder to implement consistently
- Custom Kanban interactions require more manual work
- Accessibility and cross-browser behavior need extra attention

## Sorting Strategy

Cards and columns use an integer `position` field.

Initial positions are assigned in increments of 1000:

```txt
1000
2000
3000
```

After a drag-and-drop operation, the affected card lists are normalized again:

```txt
1000
2000
3000
4000
```

The board page always loads cards using:

```txt
ORDER BY position ASC
```

This guarantees that card order is preserved after refreshing the page.

### Why this approach?

For an MVP, this strategy is simple, reliable and easy to reason about. It also avoids over-engineering.

For a larger collaborative system, a more advanced ordering strategy such as fractional indexing or LexoRank could be introduced later.

## Mobile Usability

The board uses a horizontally scrollable Kanban layout. Each column has a fixed width, so the layout remains usable on smaller screens.

Cards include a dedicated drag handle:

```txt
⋮⋮
```

This prevents accidental dragging when the user simply wants to interact with the card content.

Touch sensors are configured through dnd-kit, and the drag handle uses `touch-none` to reduce conflicts between scrolling and dragging on mobile devices.

## Persistence Flow

When a user moves a card:

1. The UI updates optimistically.
2. The card is moved inside local React state.
3. A normalized list of card positions is generated.
4. The new `column_id` and `position` values are sent to Supabase.
5. Supabase updates the `cards` table.
6. On page refresh, cards are loaded again with the stored order.

## Routes

```txt
/
Landing page

/auth/register
User registration

/auth/login
User login

/dashboard
Authenticated board dashboard

/boards/[boardId]
Kanban board detail page
```

## Local Setup

Clone the repository:

```bash
git clone <repository-url>
cd taskflow
```

Install dependencies:

```bash
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Run the development server:

```bash
npm run dev
```

Open:

```txt
http://localhost:3000
```

## Supabase Setup

Create the following tables in Supabase:

- `boards`
- `columns`
- `cards`

Enable Row Level Security for all tables and add owner-based policies.

Required environment variables:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
```

## Build

```bash
npm run build
```

## Deployment

The application is designed to be deployed on Vercel.

Deployment steps:

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Add the Supabase environment variables.
4. Deploy.
5. Test authentication, board creation and drag-and-drop on the production URL.

## Known Tradeoffs

- Column drag-and-drop is not implemented in the MVP.
- Board deletion is not implemented in the MVP.
- Real-time collaboration is not implemented.
- Card labels, due dates and assignees are not included.
- Ordering uses integer normalization instead of LexoRank or fractional indexing.
- Drag-and-drop persistence updates card positions after each drag operation.

These tradeoffs were intentional to keep the MVP focused, stable and deliverable within a short project timeline.

## Future Improvements

- Column reordering
- Board sharing
- Real-time collaborative editing
- Activity history
- Card labels
- Due dates
- Assignees
- Comments
- Search and filtering
- Optimized batch update endpoint for card reordering