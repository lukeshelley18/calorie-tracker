# CalTrack — AI-Powered Calorie & Macro Tracker

A personal calorie and macro tracking web application powered by AI. Type what you ate in plain English, and the app automatically calculates calories and macros.

## Features

- **AI Food Logging** — Type "2 eggs, 3 slices bacon, and a banana" and get instant macros
- **USDA Nutrition Database** — Accurate data for thousands of whole foods
- **Confidence System** — High confidence foods auto-save; low confidence shows you options to pick from
- **Dashboard** — Today's calories, macros, and progress bars at a glance
- **Analytics** — 30-day trends for calories, macros, and weight
- **Weight Tracking** — Log and chart your weight over time
- **Configurable Goals** — Set calorie and macro targets with presets
- **Barcode Scanner** — Scan packaged food barcodes via camera
- **Export** — Download food logs and weight as CSV or JSON
- **Dark Mode** — Full dark mode support
- **Offline-first DB** — SQLite via Prisma, no cloud required

## Quick Start

### 1. Prerequisites

- Node.js 18+
- npm

### 2. Clone & Install

```bash
cd calorie-tracker
npm install
```

### 3. Set up environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in:

```env
# Required: OpenAI API key for AI food parsing
OPENAI_API_KEY=sk-...

# Required (free): USDA FoodData Central API key
# Get yours at: https://fdc.nal.usda.gov/api-guide.html
USDA_API_KEY=your_key_here
```

> **USDA key**: The demo key (`DEMO_KEY`) works for testing but is rate-limited. Register for a free key at https://fdc.nal.usda.gov/api-guide.html — it takes 30 seconds.

### 4. Set up the database

```bash
npx prisma migrate dev --name init
tsx prisma/seed.ts
```

Or use the convenience script:

```bash
npm run setup
```

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

### Logging food (the main feature)

Type any natural language description in the input box:

```
2 eggs and 3 strips of bacon
Chicken breast 200g with a cup of rice
Protein shake
Half a pepperoni pizza
Big Mac with large fries and a coke
```

Press **Enter** (or click **Log Food**). The app will:
1. Parse your description with GPT-4o-mini
2. Look up each food in USDA FoodData Central
3. Auto-save high-confidence matches
4. Show you options for any ambiguous items

### Barcode scanning

Click the barcode icon in the food input to scan packaged foods using your camera. Data comes from Open Food Facts.

### Setting goals

Go to **Goals** to configure daily calorie and macro targets. Use presets (Weight Loss, Maintenance, Muscle Gain, Athlete) or customize with sliders.

### Analytics

Go to **Analytics** to see 30-day trends for calories, macros, and weight.

### Exporting data

Go to **Log → Export** to download:
- Food logs as CSV or JSON
- Weight logs as CSV
- Full backup as JSON

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx            # Dashboard
│   ├── log/page.tsx        # Food log history
│   ├── analytics/page.tsx  # Charts & insights
│   ├── weight/page.tsx     # Weight tracking
│   ├── goals/page.tsx      # Goal configuration
│   └── api/                # API routes
│       ├── food/parse/     # AI food parsing endpoint
│       ├── food/search/    # Nutrition database search
│       ├── entries/        # Food entry CRUD
│       ├── weight/         # Weight entry CRUD
│       ├── goals/          # Goals CRUD
│       └── export/         # Data export
├── components/
│   ├── dashboard/          # Dashboard widgets
│   ├── food-log/           # Food input & list components
│   ├── analytics/          # Chart components
│   ├── weight/             # Weight components
│   ├── goals/              # Goals form
│   ├── layout/             # Navbar, providers
│   └── ui/                 # Reusable UI components
├── lib/
│   ├── actions.ts          # Server actions
│   ├── openai.ts           # OpenAI integration
│   ├── prisma.ts           # Prisma client
│   ├── utils.ts            # Utilities
│   └── nutrition/
│       ├── usda.ts         # USDA FoodData Central
│       ├── openfoodfacts.ts # Open Food Facts (barcodes)
│       └── service.ts      # Nutrition service layer + caching
└── types/index.ts          # TypeScript types
```

## How AI Food Parsing Works

1. **User input** → sent to `/api/food/parse`
2. **OpenAI GPT-4o-mini** parses the text into structured foods with quantities and estimated gram weights
3. **USDA FoodData Central** is queried for each food
4. **Confidence scoring** based on data source and match quality:
   - **High (≥0.8)**: Auto-saved immediately
   - **Medium (0.5–0.8)**: Shows top 3 options for you to confirm
   - **Low (<0.5)**: Asks you to select or skip
5. **Local caching** stores successful lookups to speed up future queries
6. **Fallback**: If USDA fails, tries Open Food Facts, then estimates via GPT

## Available npm Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:migrate` | Run database migrations |
| `npm run db:seed` | Seed default data |
| `npm run db:studio` | Open Prisma Studio (DB browser) |
| `npm run setup` | Full setup: install + migrate + seed |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | OpenAI API key for food parsing |
| `USDA_API_KEY` | Recommended | USDA FoodData Central API key (free) |
| `DEFAULT_CALORIE_GOAL` | No | Initial calorie goal (default: 2000) |
| `DEFAULT_PROTEIN_GOAL` | No | Initial protein goal (default: 150) |
| `DEFAULT_CARBS_GOAL` | No | Initial carbs goal (default: 250) |
| `DEFAULT_FAT_GOAL` | No | Initial fat goal (default: 70) |
