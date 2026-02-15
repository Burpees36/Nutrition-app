# 417 Nutrition Challenge - Coach Dashboard

## Overview
A CrossFit gym nutrition challenge tracking application with role-based authentication. Coaches (owners) can register participants, collect weekly check-ins, view trends/charts, message members, and identify members needing extra attention. Members see their own progress, submit check-ins, and message their coach.

## Architecture
- **Frontend**: React + Vite + TanStack Query + Wouter + Recharts + Shadcn UI
- **Backend**: Express.js with REST API
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: Replit Auth (OIDC) with role-based access (owner/member)
- **Styling**: Tailwind CSS with custom teal-green fitness theme

## Authentication & Roles
- Replit Auth provides OIDC-based login/logout
- Users table stores role (default "member", can be set to "owner")
- Participants linked to users by email
- All API routes protected by `isAuthenticated` middleware
- Role-based data filtering: owners see all, members see only their own data

## Key Pages
- `/` - Landing page (logged out) / Dashboard (logged in)
  - Coach: stats (participants, check-in rate, making progress %, attention needed), 6 charts, attention list
  - Member: personal stats, weekly trends, weight chart
- `/members` - Searchable/filterable member list (coach only)
- `/members/:id` - Individual member detail with trends, check-in history, baseline data
- `/register` - Participant registration form (coach only)
- `/checkin` - Weekly check-in form
- `/messages` - Member-coach messaging (member view)

## API Routes
- `GET /api/me` - Current user info (role, participantId)
- `GET /api/participants` - All (coach) or own (member)
- `GET /api/participants/:id` - Single participant (access-controlled)
- `POST /api/participants` - Create participant
- `GET /api/checkins` - All (coach) or own (member)
- `GET /api/participants/:id/checkins` - Check-ins for a participant
- `POST /api/checkins` - Create check-in
- `GET /api/attention-needed` - Members needing attention (coach only)
- `GET /api/progress` - Progress stats (coach only)
- `GET /api/messages/:participantId` - Messages for a participant
- `POST /api/messages` - Send a message
- `POST /api/messages/:participantId/read` - Mark messages read
- `POST /api/set-role` - Change user role (owner only)

## Database Tables
- `users` - Auth users with role field
- `sessions` - Auth sessions
- `participants` - Registration/intake data
- `weekly_checkins` - Weekly check-in data (FK to participants)
- `messages` - Coach-member messages (FK to participants)

## Theme
- Primary: Teal-green (162 hue) for fitness/health aesthetic
- Font: Inter
- Dark mode supported via ThemeProvider
- Floating background animations on landing page
