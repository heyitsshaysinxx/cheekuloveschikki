# Cheeku Loves Chikki 💗

> A private romantic digital scrapbook web application built exclusively for two (`Cheeku 🥰` & `Chikki 🥰`).

**Cheeku Loves Chikki** blends nostalgic pixel-art accents with a cozy scrapbook aesthetic, featuring an immutable memory timeline (one memory per calendar date), customizable digital love letters, multi-style vertical photostrips with interactive pixel stickers and two-finger pinch zoom, an interactive love calendar, and high-resolution PNG photostrip exports.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite 5, Tailwind CSS, React Router v6, Framer Motion, Lucide Icons
- **Backend / Database / Storage**: Supabase (PostgreSQL + Row Level Security + Auth + Storage)
- **Hosting**: Vercel (SPA routing via `vercel.json`)

---

## 🌸 Core Features

1. **Private Gmail Authentication for Two**
   - Secured by Supabase Auth (Email & Password) with persistent sessions and authenticated-only Row Level Security (RLS).
   - Closed ecosystem with no public signups or name editing:
     - `shay.sinxx24@gmail.com` → **Cheeku 🥰**
     - `dikshapanwar2010@gmail.com` → **Chikki 🥰**
   - Creator and reply author names are resolved automatically from the signed-in Gmail account.

2. **One Memory Per Calendar Date (Strict Immutability)**
   - Database `UNIQUE` constraint on `memory_date` preventing duplicate memories on the same day.
   - PostgreSQL `BEFORE UPDATE` trigger locking the original letter, styling, creator, and date after creation.
   - Append-only additional letters/replies for continuing conversations over time without altering history.
   - Full deletion removes the memory, replies, photostrip rows, and uploaded files from Supabase Storage.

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
   - High-resolution HTML5 Canvas PNG export (`1200px` wide) pre-loading `Caveat` & `Quicksand` web fonts and drawing matching boundary frames, stickers, photos, and footer caption.

5. **Chronological Timeline, Love Calendar & Our Album**
   - Dashboard timeline showing all saved memories, creator badges, reply counts, and attached photostrips.
   - Monthly calendar popup marking memory dates with pixel hearts for one-click navigation.
   - Dedicated **Our Album** gallery supporting both memory-attached strips (max 1 per memory) and unlimited standalone photostrips on any calendar date.

---

## 📁 Repository Structure

```text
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
│   ├── migrations/
│   │   └── 01_fix_grants_and_reload_schema.sql # Grants & PostgREST cache reload helper
│   ├── flush_test_data.sql                 # Clears test memories/photostrips while keeping schema & accounts
│   └── schema_fresh_setup.sql              # Single-file setup script for the fresh Supabase DB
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

# 3. Start local dev server (http://localhost:5173)
npm run dev

# 4. Type-check & production build
npm run lint
npm run build
```

---

## 🗄️ Supabase Database Setup

### Option A: Fresh New Database (Recommended for Production)
1. Create a new project on [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the entire contents of [`supabase/schema_fresh_setup.sql`](file:///d:/Projects/website/supabase/schema_fresh_setup.sql), and click **Run**.
3. Go to **Authentication → Sign In / Providers** and turn **OFF** **"Allow new users to sign up"**.
4. Go to **Authentication → Users → Add User → Create New User** and create both accounts (with **Auto Confirm User** enabled):
   - `shay.sinxx24@gmail.com`
   - `dikshapanwar2010@gmail.com`
5. Go to **Project Settings → API** and copy your **Project URL** (`VITE_SUPABASE_URL`) and **anon public key** (`VITE_SUPABASE_ANON_KEY`).

### Option B: Flushing Test Data After Testing
- Open **SQL Editor → New Query** and run [`supabase/flush_test_data.sql`](file:///d:/Projects/website/supabase/flush_test_data.sql) to wipe only test memories, replies, and photostrips while preserving tables, RLS policies, profiles, and Auth users (then empty the `photos` bucket in **Storage → photos** if needed).
- If you ever get a `permission denied` error after setup, run [`supabase/migrations/01_fix_grants_and_reload_schema.sql`](file:///d:/Projects/website/supabase/migrations/01_fix_grants_and_reload_schema.sql).

---

## 🌐 Deploying to Vercel

1. Push the repository to GitHub (`.env` is excluded by `.gitignore`).
2. Import the repository in [vercel.com](https://vercel.com) → **Add New → Project**.
3. Build settings (auto-detected):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add Environment Variables under **Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **Deploy**. Client-side routes (`/login`, `/memories/:id`, `/album`, `/album/new`, `/create-memory`) are handled automatically via `vercel.json`.
6. In Supabase → **Authentication → URL Configuration**, set **Site URL** to `https://your-app.vercel.app` and add `https://your-app.vercel.app/**` to **Redirect URLs**.
