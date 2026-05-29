#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SITE_CONTENT_DIR = path.join(__dirname, '..', 'sovereign-site', 'src', 'content', 'digests');
const LOGS_DIR = path.join(__dirname, 'logs');
const SITE_DIR = path.join(__dirname, '..', 'sovereign-site');

function findApprovedFile(dateArg) {
  if (dateArg) return path.join(LOGS_DIR, `approved-${dateArg}.json`);
  const files = fs.readdirSync(LOGS_DIR)
    .filter(f => f.startsWith('approved-') && f.endsWith('.json'))
    .sort()
    .reverse();
  if (!files.length) throw new Error('No approved output file found in logs/');
  return path.join(LOGS_DIR, files[0]);
}

async function main() {
  const dateArg = process.argv.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a));
  const approvedPath = findApprovedFile(dateArg);

  console.log(`  [publish] Reading: ${path.basename(approvedPath)}`);
  const approved = JSON.parse(fs.readFileSync(approvedPath, 'utf8'));

  const { date, heroItems, gridCards, socialPosts } = approved;
  if (!date) throw new Error('Approved file missing date field');

  const destPath = path.join(SITE_CONTENT_DIR, `${date}.json`);
  const content = { date, heroItems, gridCards, socialPosts: socialPosts || [] };

  fs.mkdirSync(SITE_CONTENT_DIR, { recursive: true });
  fs.writeFileSync(destPath, JSON.stringify(content, null, 2));
  console.log(`  [publish] Wrote → ${path.relative(process.cwd(), destPath)}`);

  // Sync public CSS from src so the live build always has latest styles
  const srcCss = path.join(SITE_DIR, 'src', 'styles', 'global.css');
  const pubCss = path.join(SITE_DIR, 'public', 'styles', 'global.css');
  if (fs.existsSync(srcCss)) {
    fs.mkdirSync(path.dirname(pubCss), { recursive: true });
    fs.copyFileSync(srcCss, pubCss);
  }

  // Git commit + push
  try {
    execSync(`git -C "${SITE_DIR}" add src/content/digests/${date}.json public/styles/global.css`, { stdio: 'inherit' });
    execSync(`git -C "${SITE_DIR}" commit -m "digest: ${date}"`, { stdio: 'inherit' });
    execSync(`git -C "${SITE_DIR}" push`, { stdio: 'inherit' });
    console.log(`  [publish] Pushed to remote — site will rebuild shortly.`);
  } catch (err) {
    // Not a fatal error — content is written; git may not be configured yet
    console.warn(`  [publish] Git step skipped: ${err.message.split('\n')[0]}`);
    console.warn('  [publish] Content written. Set up git remote to enable auto-deploy.');
  }

  console.log('  [publish] Done ✓');
}

main().catch(err => {
  console.error(`  [publish] Error: ${err.message}`);
  process.exit(1);
});
