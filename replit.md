# Nutrition Challenge - Coach Dashboard

## Overview
A gym nutrition challenge tracking application with role-based authentication and access-code-based member enrollment. Coaches (owners) create a challenge with a duration and access code, which members use to join. Coaches can register participants, collect weekly check-ins, view trends/charts, message members, and identify members needing extra attention. Members see their own progress, submit check-ins, and message their coach. Supports multiple coaches per challenge.

## Architecture
- **Frontend**: React + Vite + TanStack Query + Wouter + Recharts + Shadcn UI
- **Backend**: Express.js with REST API
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: Email/password authentication with bcrypt hashing and express-session (session stored in PostgreSQL)
- **Styling**: Tailwind CSS with custom teal-green fitness theme

## User Flows
### Coach Flow
1. Log in with email/password → If no challenge exists, prompted to create one (set name + duration weeks)
2. Challenge created → receives unique 6-char access code to share with members
3. Access code shown in sidebar footer; can copy to clipboard
4. Dashboard shows stats, charts, attention-needed list for their challenge's participants
5. Settings page: change password, add other coaches to the challenge

### Member Flow
1. Log in with email/password → If no participant profile, shown "Join a Challenge" screen
2. Enter access code from coach → intake form auto-fills email from account
3. Complete intake form (baseline health data) → becomes a participant
4. Can now do weekly check-ins, view progress, message coach
5. Settings page: change password

## Authentication & Roles
- Email/password login with bcrypt password hashing
- Session-based auth stored in PostgreSQL sessions table
- Session regeneration on login to prevent session fixation
- Secure cookies in production (httpOnly, sameSite: lax)
- Users table stores role (default "member", can be set to "owner")
- Participants linked to users by email, and to challenges by challengeId
- All API routes protected by `isAuthenticated` middleware
- Role-based data filtering: owners see their challenge's data, members see only their own
- Default password for new users: "Password1" (should be changed on first login)

## Multi-Coach Support
- `challengeCoaches` table links additional coaches to challenges
- `getChallengeForCoach` checks both owner and challengeCoaches for access
- Coaches can add other coaches via email from Settings page
- New coach accounts auto-created with default password if email not found

## Key Pages
- `/` - Landing/login page (logged out) / Dashboard (logged in)
  - Coach: stats (participants, check-in rate, making progress %, attention needed), 6 charts, attention list
  - Member: personal stats, weekly trends, weight chart
- `/members` - Searchable/filterable member list (coach only)
- `/members/:id` - Individual member detail with trends, check-in history, baseline data
- `/register` - Participant registration form (coach only)
- `/checkin` - Weekly check-in form (week dropdown is dynamic based on challenge duration)
- `/messages` - Member-coach messaging (member view)
- `/settings` - Password change (all users), coach management (owners only)
- Create Challenge page (shown to owners without a challenge)
- Intake page (shown to members without a participant profile)

## API Routes
- `POST /api/login` - Email/password login
- `GET /api/logout` - Destroy session and redirect
- `POST /api/change-password` - Update password (requires current password)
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
- `GET /api/messages/threads` - All message threads (coach only)
- `GET /api/messages/:participantId` - Messages for a participant
- `POST /api/messages` - Send a message
- `POST /api/messages/:participantId/read` - Mark messages read
- `POST /api/set-role` - Change user role (owner only)
- `POST /api/coaches/add` - Add a coach to the challenge (owner only)
- `GET /api/coaches` - List coaches for the challenge (owner only)

## Database Tables
- `users` - Auth users with role and passwordHash fields
- `sessions` - PostgreSQL-backed session store
- `challenges` - Challenge config (ownerUserId, name, accessCode, durationWeeks)
- `challenge_coaches` - Links additional coaches to challenges (challengeId, userId)
- `participants` - Registration/intake data (FK to challenges via challengeId)
- `weekly_checkins` - Weekly check-in data (FK to participants)
- `messages` - Coach-member messages (FK to participants)

## Seed Data
- Coach: coach@417athletics.com / Password1
- Members: sarah@example.com, zach@example.com, kara@example.com, tyler@example.com (all Password1)
- Challenge: "417 Nutrition Challenge", access code "417FIT", 6 weeks

## Theme
- Primary: Teal-green (162 hue) for fitness/health aesthetic
- Font: Inter
- Dark mode supported via ThemeProvider
- Floating background animations on landing page
