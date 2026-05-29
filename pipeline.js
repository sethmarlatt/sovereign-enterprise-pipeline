#!/usr/bin/env node
'use strict';

const pillars = require('./config/pillars');
const { runScout } = require('./agents/agent-a-scout');
const { runEnricher } = require('./agents/agent-b-enricher');
const { runSocial } = require('./agents/agent-c-social');
const { formatOutput } = require('./lib/output-formatter');

const DRY_RUN = process.argv.includes('--dry-run');
const API_KEY = process.env.ANTHROPIC_API_KEY;

async function main() {
  if (!DRY_RUN && !API_KEY) {
    console.error('\n  ERROR: ANTHROPIC_API_KEY is not set.');
    console.error('  Run with --dry-run for mock mode, or export ANTHROPIC_API_KEY for live mode.\n');
    process.exit(1);
  }

  const mode = DRY_RUN ? 'DRY RUN (mock data)' : 'LIVE (real feeds + Claude API)';
  console.log(`\n  Starting Sovereign Enterprise Pipeline — ${mode}`);

  const opts = { dryRun: DRY_RUN, apiKey: API_KEY };

  // Agent A: Scout
  const scoutResult = await runScout(pillars, opts);

  // Agent B: Enricher
  const enrichResult = await runEnricher(scoutResult, opts);

  // Agent C: Social
  const socialResult = await runSocial(enrichResult, opts);

  // Format and write output
  formatOutput({ scoutResult, enrichResult, socialResult, dryRun: DRY_RUN });
}

main().catch((err) => {
  console.error('\n  Pipeline error:', err.message);
  if (process.env.LOG_LEVEL === 'debug') console.error(err.stack);
  process.exit(1);
});
