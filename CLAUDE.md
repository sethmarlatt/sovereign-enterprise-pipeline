# Sovereign Enterprise Nightly Pipeline

## Overview
Three-agent content intelligence pipeline that runs nightly at 2 AM UTC.
Scouts RSS feeds across 5 sovereign pillars, enriches top articles via Claude,
and generates social media posts.

## Architecture
```
pipeline.js
  → Agent A (Scout)   — fetches & ranks articles per pillar
  → Agent B (Enricher) — produces hero digest (5) + lead grid (6) + insights
  → Agent C (Social)  — generates platform-specific social copy
  → output-formatter  — renders structured JSON + console summary
```

## Running
```bash
node pipeline.js --dry-run   # mock data, no API calls
node pipeline.js             # live — requires ANTHROPIC_API_KEY
```

## Environment
- `ANTHROPIC_API_KEY` — required for live mode
- `LOG_LEVEL` — optional: debug | info (default: info)

## Cron
```
0 2 * * * cd /path/to/sovereign-pipeline && ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY node pipeline.js >> logs/pipeline.log 2>&1
```

## Output Files
Each run writes to `logs/output-YYYY-MM-DD.json` with full structured output.

## Pillars
1. AI & Technology
2. Business Strategy & Leadership
3. Financial Markets & Investing
4. Geopolitics & Global Affairs
5. Innovation & Entrepreneurship
