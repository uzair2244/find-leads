# OpenCode Learning Log - Find Lead Platform

## Project: Lead Generation Platform with Map Integration

---

## Successes

### Initial Setup
- Project structure created with feature-based organization
- Backend fully functional with Express + TypeScript + MongoDB
- Frontend built with Vite + React + TypeScript + Tailwind
- All type checks passing
- Production build successful

### Backend Features
- User authentication (register, login, get me)
- JWT token generation and verification
- Lead CRUD operations with MongoDB
- Input validation with Zod
- Error handling middleware

### Frontend Features
- Interactive map with React Leaflet + OpenStreetMap
- **Place search** - Search by city, state, or address using Nominatim
- **Category filter** - 12 business categories with icons
- **Business markers** - Red markers for search results, green for saved
- **Detail panel** - Click marker to see full business details
- **Save to leads** - One-click save from popup or detail panel
- Lead management (save, edit, delete, filter)
- Beautiful UI with Motion animations
- Responsive design with Tailwind CSS

---

## Failures & Lessons Learned

### Common Pitfalls to Avoid
1. **Don't mix TypeScript/JS** - Keep consistent language across codebase
2. **Don't over-engineer** - Start simple, refactor when patterns emerge
3. **Don't skip error handling** - Every async call needs explicit error paths
4. **Don't ignore mobile** - Design mobile-first, check 375px/768px/1024px/1440px

### Issues Fixed
- **PowerShell mkdir**: Use `New-Item -ItemType Directory` instead of `mkdir -p`
- **Unused imports**: Remove unused imports to avoid TypeScript errors
- **AuthLayout children**: Accept children prop instead of using Outlet for non-nested routes
- **Overpass API ERR_CONNECTION_RESET**: Added multiple API endpoints as fallbacks (overpass-api.de, overpass.kumi.systems, maps.mail.ru)
- **No search suggestions**: Added debounced Nominatim search with 400ms delay
- **No quick search**: Added quick city suggestion buttons
- **Zone drawing interferes with map**: Use refs instead of state for continuous events (mousemove) to avoid re-renders during drawing

---

## UI/UX Patterns (Claude-like Quality)

### Animation Guidelines
- **Duration**: 150-300ms for micro-interactions
- **Easing**: ease-out for entrances, ease-in for exits
- **Respect**: `prefers-reduced-motion` media query
- **Library**: Motion (formerly Framer Motion)

### Color System
```css
--primary: #6366f1 (Indigo)
--primary-hover: #4f46e5
--success: #10b981
--warning: #f59e0b
--error: #ef4444
--neutral-50: #f8fafc
--neutral-100: #f1f5f9
--neutral-900: #0f172a
```

### Typography
- **Font**: Inter (clean, professional)
- **Scale**: 12/14/16/20/24/32px
- **Headings**: Distinguished by weight and size, not decoration

### Spacing Scale
4px / 8px / 12px / 16px / 24px / 32px / 48px / 64px

### Component Patterns
1. **Loading States**: Skeleton loaders, not spinners
2. **Empty States**: Friendly illustrations with CTAs
3. **Error States**: Clear messages with recovery actions
4. **Success States**: Subtle toast notifications

### Micro-interactions
- Button hover: scale(1.02) + shadow elevation
- Card hover: subtle shadow transition
- Page transitions: fade + slide (20px, 300ms)
- Form validation: inline errors with shake animation

---

## Technical Decisions

### Database Choice: MongoDB
- **Reason**: Flexible schema for OSM tags (vary per business type)
- **ODM**: Mongoose for schema validation and type safety

### Frontend State Management
- **Server State**: TanStack React Query (caching, retries)
- **Client State**: Zustand (lightweight, simple)

### API Integration
- **Overpass API**: Direct browser calls with rate limiting
- **Backend API**: Axios with interceptors for auth tokens

### Map Integration
- **React Leaflet**: Declarative React components for Leaflet
- **OpenStreetMap**: Free tiles, no API key needed
- **Overpass API**: Free, community-maintained

---

## Session Notes

### Session 1: Initial Setup (Completed)
- Created project structure with feature-based organization
- Set up backend with Express + TypeScript + MongoDB
- Set up frontend with Vite + React + TypeScript + Tailwind
- Built all core features:
  - User authentication (register, login)
  - Interactive map with Leaflet + OpenStreetMap
  - Overpass API integration for business search
  - Lead management (save, edit, delete, filter)
- Type checking passing
- Production build successful

### Session 2: Map Improvements (Completed)
- Added Nominatim geocoding for place/city/state search
- Added category filter with icons (12 categories)
- Markers now show on map with business details
- Click marker opens detail panel with full business info
- Save to leads directly from marker popup or detail panel
- Auto-fly to searched location
- Search only triggers after first place search
- Added text search to filter by business name

### Session 3: Bug Fixes & UX Improvements (Completed)
- **Fixed Overpass API connection reset** - Added multiple API endpoints as fallbacks
- **Added debounced search suggestions** - Suggestions show as you type
- **Added quick city suggestions** - New York, London, Mumbai, Tokyo, Paris
- **Added clear button** - Easy to clear search input
- **Better error handling** - User-friendly error messages
- **Added useDebounce hook** - 400ms debounce for place search

### Session 4: Performance & Zone Search (Completed)
- **Added marker clustering** - Groups nearby markers to reduce visual clutter
- **Added zone drawing** - Users can draw rectangles to search specific areas
- **Zoom restriction** - Auto-search only triggers at zoom 14+ to prevent overload
- **Zoom indicator** - Shows current zoom level and warns when too low
- **Drawing mode** - Visual indicator when in zone drawing mode
- **Zone badge** - Shows when a zone is selected
- **Fixed zone drawing** - Disabled map dragging while drawing to prevent interference
- **Fixed zone drawing v2** - Used refs instead of state to avoid re-render issues during drawing

### Session 5: Caching & Backend Proxy (Completed)
- **Backend Overpass proxy** - Added `/api/overpass/query` endpoint with 3 fallback APIs (overpass-api.de, overpass.kumi.systems, maps.mail.ru)
- **Zone-based caching** - SearchCache model stores zone results; loads from cache if same bounds/category/text
- **Client-side category filtering** - Category switching no longer re-fetches API; filters cached results in-memory
- **In-memory cache** - `useZoneData` hook uses Map for instant category switching, persists to MongoDB
- **Removed zoom-only search** - Zone drawing is now the only way to trigger search (no auto-search on zoom)
- **Fixed MapView** - Uses `useZoneData` hook, shows cache/API source indicator, better result filtering
- **Fixed server TypeScript errors** - SearchCache model and jwt.ts type issues resolved with `as any`
- **Production build verified** - Both client and server compile cleanly

### Session 6: ORS POI Integration & Detailed Modal (Completed)
- **Business Detail Modal** - Comprehensive modal showing all OSM data (contact, hours, services, tags)
- **ORS POI as primary** - OpenRouteService POI API as primary data source with Overpass fallback
- **Backend ORS service** - Created `src/services/ors.ts` with ORS POI search and category mapping
- **Backend POI endpoint** - Added `/api/overpass/poi` endpoint with ORS primary, Overpass fallback
- **Frontend ORS integration** - Updated `lib/overpass.ts` with `searchORSPOI` and combined `searchPlaces`
- **Search source indicator** - UI shows 🗺️ ORS, 🔄 Overpass, or 📦 Cache as data source
- **ORS category mapping** - Mapped ORS category IDs to app categories (restaurants, cafes, etc.)
- **Production build verified** - Both client and server compile cleanly

### Files Created
**Backend (server/)**
- `src/index.ts` - Express server entry point
- `src/config/env.ts` - Environment variables
- `src/config/db.ts` - MongoDB connection
- `src/models/User.ts` - User model
- `src/models/Lead.ts` - Lead model
- `src/models/SearchCache.ts` - Zone search cache model
- `src/middleware/auth.ts` - JWT authentication
- `src/middleware/validation.ts` - Zod validation
- `src/middleware/error.ts` - Error handler
- `src/utils/jwt.ts` - JWT utilities
- `src/controllers/auth.ts` - Auth controller
- `src/controllers/leads.ts` - Leads controller
- `src/controllers/searchCache.ts` - Search cache CRUD
- `src/routes/auth.ts` - Auth routes
- `src/routes/leads.ts` - Leads routes
- `src/routes/overpass.ts` - Backend Overpass proxy with ORS POI primary
- `src/routes/searchCache.ts` - Search cache routes
- `src/services/ors.ts` - ORS POI service with category mapping
- `src/types/overpass.ts` - Overpass element types

**Frontend (client/)**
- `src/App.tsx` - Main app with routing
- `src/main.tsx` - Entry point
- `src/styles/globals.css` - Global styles
- `src/layouts/AppLayout.tsx` - Protected layout
- `src/layouts/AuthLayout.tsx` - Auth layout
- `src/pages/LoginPage.tsx` - Login page
- `src/pages/RegisterPage.tsx` - Register page
- `src/pages/MapPage.tsx` - Map page
- `src/pages/LeadsPage.tsx` - Leads page
- `src/features/auth/hooks/useAuth.ts` - Auth state
- `src/features/map/hooks/useMapSearch.ts` - Map search (Nominatim + ORS + Overpass)
- `src/features/map/hooks/useSearchCache.ts` - Zone cache with client-side filtering
- `src/features/map/hooks/useZoneData.ts` - Zone data hook (in-memory + DB)
- `src/features/map/components/MapView.tsx` - Map component with zone drawing, clustering
- `src/features/map/components/MarkerClusterGroup.tsx` - Custom Leaflet cluster wrapper
- `src/features/map/components/BusinessDetailModal.tsx` - Detailed business modal with all OSM data
- `src/features/leads/hooks/useLeads.ts` - Leads API
- `src/features/leads/components/LeadCard.tsx` - Lead card
- `src/features/leads/components/LeadForm.tsx` - Lead form
- `src/features/leads/components/LeadList.tsx` - Lead list
- `src/shared/ui/Button.tsx` - Button component
- `src/shared/ui/Input.tsx` - Input component
- `src/shared/ui/Card.tsx` - Card component
- `src/shared/ui/Badge.tsx` - Badge component
- `src/shared/ui/Modal.tsx` - Modal component
- `src/lib/api.ts` - Axios client
- `src/lib/overpass.ts` - Overpass API + Nominatim geocoding
- `src/types/index.ts` - TypeScript types

---

## Mistakes to Track
(Will log mistakes and how to avoid them)

---

## Questions Resolved
1. Full stack with backend? Yes
2. Database? MongoDB
3. Auth? Simple JWT

---
