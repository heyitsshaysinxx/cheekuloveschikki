# Cheeku Loves Chikki 💗

> A private romantic digital scrapbook web application built exclusively for two (`Cheeku 🥰` & `Chikki 🥰`).

**Cheeku Loves Chikki** combines nostalgic pixel-art accents with a cozy scrapbook aesthetic, featuring an immutable memory timeline (one memory per calendar date), customizable digital love letters, multi-style vertical photostrips with interactive pixel stickers and two-finger pinch zoom, an interactive love calendar, and high-resolution PNG photostrip exports.

---

## 🌸 Core Features

1. **Private Gmail Authentication for Two**
   - Secured by Supabase Auth (Email & Password) with persistent sessions and authenticated-only Row Level Security (RLS).
   - Closed ecosystem with no public signups or name editing:
     - `shay.sinxx24@gmail.com` → **Cheeku 🥰**
     - `dikshapanwar2010@gmail.com` → **Chikki 🥰**
   - Author identity on memories and reply letters is assigned automatically from the signed-in Gmail account.

2. **One Memory Per Calendar Date (Strict Immutability)**
   - Database `UNIQUE` constraint on `memory_date` preventing duplicate memories on the same day.
   - PostgreSQL `BEFORE UPDATE` trigger locking the original letter, styling, creator, and date after creation.
   - Append-only additional letters/replies for continuing conversations over time without altering history.
   - Full deletion cleans up the memory, replies, photostrip rows, and uploaded files from Supabase Storage.

3. **Customizable Digital Love Letter**
   - Paper styles: Lined Notebook, Grid Paper, Vintage Parchment, Blush Pink, and Warm Cream.
   - Border styles: Stamp Edge, Spiral Notebook, Lace Border, Scalloped, Pink Border, and Dotted.
   - Font styles: Handwritten Script (`Caveat`), Cute & Clean (`Quicksand`), and Retro Pixel (`Silkscreen`).
   - Interactive pixel stickers with drag-to-move, PowerPoint-style knob rotation, and two-finger pinch / Ctrl+Wheel zoom.

4. **Vertical Photostrip Editor & High-Resolution Canvas PNG Export**
   - Multi-photo upload (`JPEG`, `PNG`, `WebP` up to 10 MB) to the Supabase `photos` bucket.
   - Full uncropped framing (`object-contain` with ambient blurred backdrop), drag-to-pan, zoom, reorder, and 90° rotation.
   - 6 photostrip frame styles: **Classic**, **Heart**, **Dotted**, **Floral**, **Pixel**, and **Polaroid**.
   - 18+ original SVG pixel-art stickers with interactive placement, rotation, layering, duplication, and pinch zoom.
   - High-resolution HTML5 Canvas PNG export (`1200px+` wide) pre-loading `Caveat` & `Quicksand` web fonts and drawing matching boundary frames, stickers, photos, and footer caption.

5. **Chronological Timeline, Love Calendar & Our Album**
   - Dashboard timeline showing all saved memories, creator badges, reply counts, and attached photostrips.
   - Monthly calendar popup marking memory dates with pixel hearts for one-click navigation.
   - Dedicated **Our Album** gallery displaying both standalone and memory-attached photostrips.

---

## 📁 Repository Structure

```
cheeku-loves-chikki/
├── public/
│   └── favicon.png                         # Transparent pixel-art heart icon
├── src/
│   ├── components/
│   │   ├── calendar/
│   │   │   └── CalendarModal.tsx           # Monthly calendar popup with heart markers
│   │   ├── layout/
│   │   │   ├── Navbar.tsx                  # Sticky header with nav tabs & fixed partner badge
│   │   │   └── ProtectedRoute.tsx          # Auth guard redirecting unauthenticated visits
│   │   ├── letter/
│   │   │   ├── LetterBox.tsx               # Read-only love letter renderer
│   │   │   └── LetterEditor.tsx            # Interactive paper, border, font & sticker editor
│   │   ├── photostrip/
│   │   │   ├── PhotostripEditor.tsx        # Vertical photostrip builder with pinch zoom & drag
│   │   │   └── PhotostripViewer.tsx        # Read-only photostrip viewer & PNG export trigger
│   │   └── stickers/
│   │       ├── InteractiveSticker.tsx      # Draggable & rotatable sticker wrapper
│   │       └── pixelStickers.ts            # Original 16x16/24x24 SVG pixel-art sticker pack
│   ├── features/
│   │   └── auth/
│   │       └── AuthContext.tsx             # Supabase session & fixed Gmail identity context
│   ├── hooks/
│   │   └── usePinchGesture.ts              # Touch pinch & trackpad Ctrl+Wheel zoom hook
│   ├── lib/
│   │   ├── coupleIdentity.ts               # Fixed Gmail -> Cheeku/Chikki display name mapping
│   │   ├── supabase.ts                     # Supabase client singleton
│   │   └── utils.ts                        # Class merging, UUID validation & date formatting
│   ├── pages/
│   │   ├── AlbumPage.tsx                   # Gallery of standalone & memory photostrips
│   │   ├── CreateMemoryPage.tsx            # 4-step memory creation flow (details, letter, strip, review)
│   │   ├── CreatePhotostripPage.tsx        # Standalone photostrip creation page
│   │   ├── HomePage.tsx                    # Chronological timeline & calendar trigger
│   │   ├── LoginPage.tsx                   # Private email/password sign-in screen
│   │   └── MemoryViewerPage.tsx            # Locked letter, append-only replies & attached photostrip
│   ├── services/
│   │   ├── memoryService.ts                # Memories CRUD, date check & storage cleanup
│   │   ├── photostripService.ts            # Album photostrip queries, creation & storage cleanup
│   │   └── storageService.ts               # Image upload & public URL resolution
│   ├── types/
│   │   └── database.ts                     # TypeScript domain models
│   ├── utils/
│   │   └── exportPhotostrip.ts             # High-res Canvas PNG renderer with web font preloading
│   ├── App.tsx                             # Router & AuthProvider root
│   ├── index.css                           # Tailwind setup, paper/frame CSS & animations
│   ├── main.tsx                            # React DOM entry point
│   └── vite-env.d.ts                       # Vite environment typings
├── supabase/
│   ├── migrations/                         # Incremental migrations for the existing database
│   │   ├── 01_initial_schema.sql
│   │   ├── 02_storage_setup.sql
│   │   ├── 03_fix_all_rls_and_storage.sql
│   │   ├── 04_fix_delete_and_profiles.sql
│   │   ├── 05_security_and_profile_fixes.sql
│   │   └── 06_gmail_identity_and_fixes.sql # Latest migration for current database
│   └── schema_fresh_setup.sql              # Single-file setup script for a fresh new database
├── .env.example                            # Environment variable template
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vercel.json                             # Vercel SPA routing rewrites
└── README.md
```

---

## 🚀 Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY inside .env

# 3. Run dev server (http://localhost:5173)
npm run dev

# 4. Type-check & production build
npm run lint
npm run build
```

---

## 🗄️ Supabase Database Setup

### Option A: Updating Your Current Database (for testing)
1. Open your existing Supabase project → **SQL Editor**.
2. Run [`supabase/migrations/06_gmail_identity_and_fixes.sql`](supabase/migrations/06_gmail_identity_and_fixes.sql).
   - Binds `shay.sinxx24@gmail.com` → `Cheeku 🥰` and `dikshapanwar2010@gmail.com` → `Chikki 🥰`.
   - Enforces the 1-to-1 `memory_id` unique constraint on `photostrips`.
   - Tightens all table and storage policies to `authenticated` users only.

### Option B: Creating a Fresh New Supabase Database (for final production)
1. Create a brand-new project on [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the entire contents of [`supabase/schema_fresh_setup.sql`](supabase/schema_fresh_setup.sql), and click **Run**.
3. Go to **Authentication → Providers → Email** and disable public signups ("Allow new users to sign up" → OFF).
4. Go to **Authentication → Users → Add User → Create New User** and create both accounts (with **Auto Confirm User** enabled):
   - `shay.sinxx24@gmail.com`
   - `dikshapanwar2010@gmail.com`
5. Go to **Project Settings → API** and copy your **Project URL** (`VITE_SUPABASE_URL`) and **anon public key** (`VITE_SUPABASE_ANON_KEY`).

---

## 🌐 Deploying to Vercel

1. Push this repository to GitHub / GitLab / Bitbucket (`.env` is gitignored and never committed).
2. Import the repository in [vercel.com](https://vercel.com) → **Add New → Project**.
3. Build settings (auto-detected from `package.json` & `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add Environment Variables under **Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **Deploy**. Client-side routes (`/login`, `/memories/:id`, `/album`, `/album/new`, `/create-memory`) are handled automatically via `vercel.json`.
#   c h e e k u l o v e s c h i k k i  
 