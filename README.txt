KA FC SUPABASE WEBSITE

SETUP ORDER

1. Create a Supabase project.
2. Open SQL Editor and run supabase-setup.sql.
3. In Authentication settings, disable public user sign-ups.
4. Create these three Auth users manually:
   kaan@kafc.admin
   tyrique@kafc.admin
   dxrknight@kafc.admin

   Give them the passwords chosen by the club owners and mark each email confirmed.
   The website login box still uses the usernames Kaan, tyrique and DXRKN!GHT.

5. Open config.js and paste:
   - your Supabase Project URL
   - your publishable key (or legacy anon key)

   Never paste the service_role or secret key into website files.

6. Upload all website files to GitHub and redeploy on Vercel.

IMPORTANT SECURITY NOTE
The passwords are not stored in script.js. Supabase Auth stores and checks them.
The publishable/anon key is allowed in browser code because database access is protected by RLS.
