# LingoHack25 Project Guidelines

## Project Overview
This is a multilingual Next.js application built for the **LingoHack25 hackathon** by WeMakeDevs, showcasing AI-powered localization using **Lingo.dev**.

## Tech Stack
- **Framework**: Next.js 16+ with Turbopack
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Localization**: Lingo.dev Compiler + i18next
- **Languages**: English (source), Spanish, French

## Key Features
✅ Build-time multilingual compilation via Lingo.dev Compiler  
✅ Client-side language switching with i18next  
✅ Responsive design with Tailwind CSS  
✅ GitHub Actions workflow for automatic translations  
✅ Optimized for hackathon judging criteria  

## Development Workflow

### Adding New Features
1. Create components in `src/components/`
2. Update translation files in `public/locales/*/common.json`
3. Test locally: `npm run dev`
4. Build for production: `npm run build`

### Adding New Languages
1. Update `i18n.json` to include new locale
2. Update `next.config.ts` targetLocales array
3. Create translation files in `public/locales/[lang]/`
4. Rebuild: `npm run build`

### Translation Management
- **Option 1**: Lingo.dev CLI - `npx lingo.dev@latest run`
- **Option 2**: GitHub Actions - Automatically translates on push with `LINGODOTDEV_API_KEY` secret

## Important Files
- `next.config.ts` - Lingo.dev Compiler configuration
- `i18n.json` - Lingo.dev settings
- `public/locales/` - Translation files (JSON)
- `.github/workflows/i18n.yml` - Automatic translation workflow
- `src/lib/i18n.ts` - i18next client-side setup

## Build & Deploy

```bash
# Development
npm run dev          # http://localhost:3000

# Production
npm run build        # Lingo.dev compiles translations
npm start            # Start production server

# Code Quality
npm run lint         # Run ESLint
```

## Hackathon Criteria Checklist
- [ ] **Potential Impact**: Demonstrates global reach with multilingual UI
- [ ] **Creativity & Originality**: Innovative use of Lingo.dev Compiler
- [ ] **Technical Implementation**: Clean code, proper TypeScript, optimal Next.js setup
- [ ] **Aesthetics & UX**: Modern design, smooth UX, responsive layout
- [ ] **Learning & Growth**: Cutting-edge localization patterns

## Resources
- [Lingo.dev Docs](https://lingo.dev)
- [Next.js Docs](https://nextjs.org/docs)
- [i18next Docs](https://www.i18next.com/)
- [LingoHack25](https://www.wemakedevs.org/hackathons/lingohack25)

## Common Tasks

### Update translations manually
Edit JSON files in `public/locales/[lang]/common.json`

### Add a new page
Create file in `src/app/[pagename]/page.tsx`

### Add a new component
Create file in `src/components/[ComponentName].tsx`

### Run with Lingo CLI
```bash
npx lingo.dev@latest run
```

## Notes
- Always run `npm run build` before committing to ensure Lingo.dev integration works
- Use TypeScript for all new code
- Follow Tailwind CSS conventions for styling
- Add translations for all user-facing text
