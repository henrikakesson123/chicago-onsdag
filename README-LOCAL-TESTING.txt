LOCAL TEST MODE
===============
When the site runs on localhost, 127.0.0.1, or ::1, it automatically uses localStorage.
Players and games created there never reach Supabase.

The site shows a "Lokal testmiljö" banner and hides the login button.
Use "Återställ testdata" to delete all local test data.

On GitHub Pages or another real hostname, the same code automatically uses Supabase.
