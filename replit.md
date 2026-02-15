# Nutrition Challenge - Coach Dashboard

## Overview
A gym nutrition challenge tracking application with role-based authentication and access-code-based member enrollment. Coaches (owners) create a challenge with a duration and access code, which members use to join. Coaches can register participants, collect weekly check-ins, view trends/charts, message members, and identify members needing extra attention. Members see their own progress, submit check-ins, and message their coach.

## Architecture
- **Frontend**: React + Vite + TanStack Query + Wouter + Recharts + Shadcn UI
- **Backend**: Express.js with REST API
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: Replit Auth (OIDC) with role-based access (owner/member)
- **Styling**: Tailwind CSS with custom teal-green fitness theme

## User Flows
### Coach Flow
1. Log in → If no challenge exists, prompted to create one (set name + duration weeks)
2. Challenge created → receives unique 6-char access code to share with members
3. Access code shown in sidebar footer; can copy to clipboard
4. Dashboard shows stats, charts, attention-needed list for their challenge's participants

### Member Flow
1. Log in → If no participant profile, shown "Join a Challenge" screen
2. Enter access code from coach → intake form auto-fills email from account
3. Complete intake form (baseline health data) → becomes a participant
4. Can now do weekly check-ins, view progress, message coach

## Authentication & Roles
- Replit Auth provides OIDC-based login/logout
- Users table stores role (default "member", can be set to "owner")
- Participants linked to users by email, and to challenges by challengeId
- All API routes protected by `isAuthenticated` middleware
- Role-based data filtering: owners see their challenge's data, members see only their own

## Key Pages
- `/` - Landing page (logged out) / Dashboard (logged in)
  - Coach: stats (participants, check-in rate, making progress %, attention needed), 6 charts, attention list
  - Member: personal stats, weekly trends, weight chart
- `/members` - Searchable/filterable member list (coach only)
- `/members/:id` - Individual member detail with trends, check-in history, baseline data
- `/register` - Participant registration form (coach only)
- `/checkin` - Weekly check-in form (week dropdown is dynamic based on challenge duration)
- `/messages` - Member-coach messaging (member view)
- Create Challenge page (shown to owners without a challenge)
- Intake page (shown to members without a participant profile)

## API Routes
- `GET /api/me` - Current user info (role, participantId, challengeId, durationWeeks, accessCode)
- `POST /api/challenges` - Create a challenge (owner only)
- `GET /api/challenges/mine` - Get owner's challenge
- `GET /api/challenges/lookup/:code` - Look up challenge by access code
- `GET /api/participants` - Challenge participants (coach) or own (member)
- `GET /api/participants/:id` - Single participant (access-controlled)
- `POST /api/participants` - Create participant (members must include challengeId via access code)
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
- `challenges` - Challenge config (ownerUserId, name, accessCode, durationWeeks)
- `participants` - Registration/intake data (FK to challenges via challengeId)
- `weekly_checkins` - Weekly check-in data (FK to participants)
- `messages` - Coach-member messages (FK to participants)

## Theme
- Primary: Teal-green (162 hue) for fitness/health aesthetic
- Font: Inter
- Dark mode supported via ThemeProvider
- Floating background animations on landing page
