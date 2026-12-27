# VYRO — Social Platform Starter

A modern, responsive social-platform starter built with Next.js, React, and Supabase.

## Deploy with Netlify (browser workflow)

1. Upload the contents of this folder to a GitHub repository.
2. In Netlify, choose **Add new project → Import an existing project**.
3. Connect GitHub and select `vyro-social-platform`.
4. Keep the build command as `npm run build`.
5. Add these environment variables in Netlify:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
6. Deploy the site.

## Supabase setup

1. Create or open a Supabase project.
2. Open **SQL Editor** and run `supabase/schema.sql` only in a new/empty project.
3. Copy the project URL and publishable/anon key into Netlify environment variables.
4. Redeploy after adding the variables.

**Important:** Never put a Supabase service-role key in a browser-exposed `NEXT_PUBLIC_` variable. Do not run the schema against a database containing data you need to keep without reviewing it first.

## Included

- Sign in and sign up
- Protected feed
- Create text posts
- Like posts
- Discover, Spaces, Messages, Notifications, and Settings starter pages
- Light, dark, and system theme selection

This is a starter, not a finished production social network. Real-time messaging, media upload, moderation, complete comments, and advanced Spaces functionality still need implementation and testing.
