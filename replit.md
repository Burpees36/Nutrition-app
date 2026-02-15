# 417 Nutrition Challenge - Coach Dashboard

## Overview
A CrossFit gym nutrition challenge tracking application. Coaches can register participants, collect weekly check-ins, view trends/charts, and identify members needing extra attention.

## Architecture
- **Frontend**: React + Vite + TanStack Query + Wouter + Recharts + Shadcn UI
- **Backend**: Express.js with REST API
- **Database**: PostgreSQL via Drizzle ORM
- **Styling**: Tailwind CSS with custom teal-green fitness theme

## Key Pages
- `/` - Dashboard with stats, charts (goals, age, trends, adherence, radar, weight), and attention-needed section
- `/members` - Searchable/filterable member list
- `/members/:id` - Individual member detail with trends, check-in history, baseline data
- `/register` - Participant registration form (mirrors Google Forms intake)
- `/checkin` - Weekly check-in form (mirrors Google Forms weekly check-in)

## API Routes
- `GET /api/participants` - All participants
- `GET /api/participants/:id` - Single participant
- `POST /api/participants` - Create participant
- `GET /api/checkins` - All check-ins
- `GET /api/participants/:id/checkins` - Check-ins for a participant
- `POST /api/checkins` - Create check-in
- `GET /api/attention-needed` - Members who missed check-ins or show declining metrics

## Database Tables
- `participants` - Registration/intake data
- `weekly_checkins` - Weekly check-in data (FK to participants)

## Theme
- Primary: Teal-green (162 hue) for fitness/health aesthetic
- Font: Inter
- Dark mode supported via ThemeProvider
