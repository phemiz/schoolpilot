# SchoolPilot NG

Independent school management platform for Nigerian schools.

## Current status
The local Next.js foundation is connected to a dedicated Supabase project. Login/signup, school onboarding and a school-scoped authenticated workspace are implemented. The public home page remains a demo preview; its sample figures are not live data. End-to-end authentication and school registration still require a confirmed test account.

## Requirements
- Node.js 20.9+ (current machine has Node.js 24)
- npm

## Run locally
```powershell
npm install
npm run dev
```
Open http://localhost:3000.

## Environment setup
The local `.env.local` uses the dedicated SchoolPilot NG Supabase project URL and publishable key. Never add a service-role key to client-side code or commit local secrets.

## Project structure
- `src/app`: Next.js routes and global styles
- `src/lib/supabase`: Supabase client helpers
- `src/types`: shared TypeScript types
- `supabase/migrations`: reviewed SQL migrations
- `docs`: architecture, schema, roadmap and security notes

## Important
This is an original product. Do not copy proprietary code or brand assets from other school platforms. Keep existing projects, including CrestOak College, separate and untouched.
