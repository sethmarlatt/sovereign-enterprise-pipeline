'use strict';

const fs = require('fs');
const path = require('path');

function pad(n, width = 2) {
  return String(n).padStart(width, '0');
}

function dateTag() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function hr(char = '─', width = 60) {
  return char.repeat(width);
}

/**
 * Prints the full pipeline summary to stdout and writes structured JSON output.
 */
function formatOutput({ scoutResult, enrichResult, socialResult, dryRun }) {
  const tag = dryRun ? ' [DRY RUN]' : '';
  const timestamp = new Date().toISOString();

  console.log('');
  console.log(hr('═'));
  console.log(`  SOVEREIGN ENTERPRISE — NIGHTLY PIPELINE${tag}`);
  console.log(`  ${timestamp}`);
  console.log(hr('═'));

  // Agent A Summary
  console.log('');
  console.log('  AGENT A — SCOUT');
  console.log(hr());
  console.log(`  Pillars scanned : ${scoutResult.pillars.length}`);
  console.log(`  Total articles  : ${scoutResult.totalArticles}`);
  console.log('');
  for (const p of scoutResult.pillars) {
    const bar = '▓'.repeat(Math.min(p.articleCount, 20));
    console.log(`  ${p.emoji} ${p.name.padEnd(38)} ${bar} ${p.articleCount} articles`);
  }

  // Agent B Summary
  console.log('');
  console.log('  AGENT B — ENRICHER');
  console.log(hr());
  console.log(`  Hero digest     : ${enrichResult.heroItems.length}/5`);
  console.log(`  Lead grid cards : ${enrichResult.gridCards.length}/6`);
  console.log('');
  console.log('  Hero Digest:');
  for (const item of enrichResult.heroItems) {
    console.log(`    ${item.rank}. [${item.pillarName}] ${item.title}`);
    console.log(`       ↳ ${item.insight}`);
  }
  console.log('');
  console.log('  Lead Grid:');
  for (const card of enrichResult.gridCards) {
    console.log(`    • [${card.tag}] ${card.title}`);
  }

  // Agent C Summary
  console.log('');
  console.log('  AGENT C — SOCIAL');
  console.log(hr());
  console.log(`  Posts generated : ${socialResult.posts.length}`);
  console.log('');
  for (const post of socialResult.posts) {
    const platform = post.platform.toUpperCase().padEnd(10);
    console.log(`  ${platform} ${post.text.slice(0, 80)}${post.text.length > 80 ? '…' : ''}`);
  }

  // Pipeline complete
  console.log('');
  console.log(hr('═'));
  console.log('  Pipeline complete ✓');
  console.log(hr('═'));
  console.log('');

  // Write JSON output
  const logsDir = path.join(__dirname, '..', 'logs');
  if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

  const outputPath = path.join(logsDir, `output-${dateTag()}.json`);
  const output = {
    generatedAt: timestamp,
    dryRun,
    scout: scoutResult,
    enriched: enrichResult,
    social: socialResult,
  };
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  console.log(`  Output written → ${outputPath}`);
  console.log('');

  return output;
}

module.exports = { formatOutput };
