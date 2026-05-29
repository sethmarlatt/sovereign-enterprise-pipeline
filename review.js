#!/usr/bin/env node
'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 3001;
const LOGS_DIR = path.join(__dirname, 'logs');
const SITE_CSS = path.join(__dirname, '..', 'sovereign-site', 'src', 'styles', 'global.css');

// ── Helpers ─────────────────────────────────────────────────────────────────

function findOutputFile(dateArg) {
  if (dateArg) return path.join(LOGS_DIR, `output-${dateArg}.json`);
  const files = fs.readdirSync(LOGS_DIR)
    .filter(f => f.startsWith('output-') && f.endsWith('.json'))
    .sort().reverse();
  if (!files.length) throw new Error('No output file found in logs/. Run pipeline first.');
  return path.join(LOGS_DIR, files[0]);
}

function pillarColor(id) {
  const map = {
    'ai-technology': '#4a9eff',
    'business-strategy': '#a855f7',
    'financial-markets': '#22c55e',
    'geopolitics': '#ef4444',
    'innovation-entrepreneurship': '#f97316',
  };
  return map[id] || '#c8a45a';
}

// ── HTML Renderer ────────────────────────────────────────────────────────────

function renderHeroItem(item, idx, isLead = false) {
  const pc = pillarColor(item.pillarId);
  return `
    <div class="review-item${isLead ? ' review-item--lead' : ''}" data-type="hero" data-idx="${idx}" data-approved="true">
      <article class="hero-item${isLead ? ' hero-item--lead' : ''}">
        <div class="hero-item__header">
          <span class="pillar-badge" style="color:${pc};border-color:${pc}">${item.pillarName}</span>
          <span class="hero-item__rank">#${item.rank}</span>
        </div>
        <h2 class="hero-item__title"><a href="${item.url}" target="_blank">${item.title}</a></h2>
        ${isLead ? `<p class="hero-item__summary">${item.summary}</p>` : ''}
        <div class="hero-item__insight">
          <span class="hero-item__insight-label">Sovereign Insight</span>
          <span class="insight-text">${item.insight}</span>
        </div>
        <div class="hero-item__footer">
          <span class="hero-item__source">${item.source}</span>
          <a href="${item.url}" class="hero-item__link" target="_blank">Read →</a>
        </div>
      </article>
      <div class="rv-controls">
        <button class="rv-btn rv-approve" onclick="toggle('hero',${idx},true)" title="Approve">✓</button>
        <button class="rv-btn rv-reject" onclick="toggle('hero',${idx},false)" title="Reject">✗</button>
        <button class="rv-btn rv-edit" onclick="openEdit('hero',${idx})" title="Edit">✎</button>
      </div>
    </div>`;
}

function renderGridCard(card, idx) {
  const pc = pillarColor(card.pillarId);
  return `
    <div class="review-item" data-type="grid" data-idx="${idx}" data-approved="true">
      <article class="grid-card">
        <div class="grid-card__tag">${card.tag}</div>
        <h3 class="grid-card__title"><a href="${card.url}" target="_blank">${card.title}</a></h3>
        <p class="grid-card__summary">${card.summary}</p>
        <div class="grid-card__footer">
          <span class="grid-card__pillar" style="color:${pc}">${card.pillarName}</span>
          <a href="${card.url}" class="grid-card__link" target="_blank">→</a>
        </div>
      </article>
      <div class="rv-controls">
        <button class="rv-btn rv-approve" onclick="toggle('grid',${idx},true)" title="Approve">✓</button>
        <button class="rv-btn rv-reject" onclick="toggle('grid',${idx},false)" title="Reject">✗</button>
        <button class="rv-btn rv-edit" onclick="openEdit('grid',${idx})" title="Edit">✎</button>
      </div>
    </div>`;
}

function renderSocialPost(post, idx) {
  const label = post.platform === 'linkedin' ? 'LinkedIn' : 'X / Twitter';
  const icon = post.platform === 'linkedin' ? '🔷' : '✦';
  const tags = (post.hashtags || []).join(' ');
  return `
    <div class="review-item review-item--social" data-type="social" data-idx="${idx}" data-approved="true">
      <div class="social-post">
        <div class="social-post__header">
          <span class="social-post__platform">${icon} ${label}</span>
          <span class="social-post__pillar">${post.pillarId}</span>
        </div>
        <p class="social-post__text">${post.text}</p>
        ${tags ? `<p class="social-post__tags">${tags}</p>` : ''}
      </div>
      <div class="rv-controls">
        <button class="rv-btn rv-approve" onclick="toggle('social',${idx},true)" title="Approve">✓</button>
        <button class="rv-btn rv-reject" onclick="toggle('social',${idx},false)" title="Reject">✗</button>
        <button class="rv-btn rv-edit" onclick="openEdit('social',${idx})" title="Edit">✎</button>
      </div>
    </div>`;
}

function buildPage(data, siteCss, date) {
  const { enriched, social } = data;
  const hero = enriched.heroItems;
  const grid = enriched.gridCards;
  const posts = social.posts || [];
  const total = hero.length + grid.length + posts.length;

  const heroHtml = [
    `<div class="hero-layout">`,
    `<div class="hero-layout__main">${renderHeroItem(hero[0], 0, true)}</div>`,
    `<div class="hero-layout__stack">`,
    hero.slice(1, 3).map((h, i) => renderHeroItem(h, i + 1)).join(''),
    `</div>`,
    `<div class="hero-layout__secondary">`,
    hero.slice(3, 5).map((h, i) => renderHeroItem(h, i + 3)).join(''),
    `</div>`,
    `</div>`,
  ].join('');

  const gridHtml = `<div class="grid-layout">${grid.map((c, i) => renderGridCard(c, i)).join('')}</div>`;
  const socialHtml = `<div class="social-list">${posts.map((p, i) => renderSocialPost(p, i)).join('')}</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Review — ${date}</title>
<style>
${siteCss}

/* ── Review-specific overrides ── */
body { padding-bottom: 80px; }

.rv-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: #0c0c0e;
  border-bottom: 1px solid rgba(200,164,90,0.3);
  padding: 12px 32px;
  display: flex;
  align-items: center;
  gap: 24px;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.rv-bar__title { color: #c8a45a; font-weight: 700; }
.rv-bar__date  { color: #6b6760; }
.rv-bar__mode  { margin-left: auto; color: #4a9eff; }

.rv-section-header {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #6b6760;
  padding: 28px 0 14px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.rv-section-header::after { content:''; flex:1; height:1px; background:rgba(255,255,255,0.07); }
.rv-count { color: #c8a45a; margin-left: 8px; }

.review-item {
  position: relative;
  transition: opacity 0.2s;
}
.review-item[data-approved="false"] { opacity: 0.35; }
.review-item[data-approved="false"] .hero-item__title a,
.review-item[data-approved="false"] .grid-card__title a { text-decoration: line-through; }

.rv-controls {
  display: none;
  position: absolute;
  top: 8px;
  right: 8px;
  gap: 4px;
  z-index: 10;
}
.review-item:hover .rv-controls { display: flex; }

.rv-btn {
  width: 28px; height: 28px;
  border: none; border-radius: 3px;
  cursor: pointer;
  font-size: 13px;
  display: flex; align-items: center; justify-content: center;
  transition: background 0.1s;
}
.rv-approve { background: rgba(34,197,94,0.15); color: #22c55e; }
.rv-approve:hover { background: rgba(34,197,94,0.3); }
.rv-reject  { background: rgba(239,68,68,0.15);  color: #ef4444; }
.rv-reject:hover  { background: rgba(239,68,68,0.3); }
.rv-edit    { background: rgba(200,164,90,0.15); color: #c8a45a; }
.rv-edit:hover    { background: rgba(200,164,90,0.3); }

.rv-approved-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #22c55e;
  background: rgba(34,197,94,0.12);
  border: 1px solid rgba(34,197,94,0.25);
  padding: 2px 7px;
  border-radius: 2px;
  pointer-events: none;
}
.rv-rejected-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #ef4444;
  background: rgba(239,68,68,0.12);
  border: 1px solid rgba(239,68,68,0.25);
  padding: 2px 7px;
  border-radius: 2px;
  pointer-events: none;
}

/* Social posts */
.social-list { display: flex; flex-direction: column; gap: 1px; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.07); border-radius: 2px; overflow: hidden; }
.review-item--social { background: #13131a; }
.social-post { padding: 16px 20px; display: flex; flex-direction: column; gap: 8px; }
.social-post__header { display: flex; justify-content: space-between; font-size: 11px; }
.social-post__platform { color: #c8a45a; font-weight: 600; letter-spacing: 0.08em; }
.social-post__pillar { color: #6b6760; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; }
.social-post__text { font-size: 13px; color: #e8e4dc; line-height: 1.6; }
.social-post__tags { font-size: 11px; color: #4a9eff; }

/* Publish bar */
.publish-bar {
  position: fixed;
  bottom: 0; left: 0; right: 0;
  background: #0c0c0e;
  border-top: 1px solid rgba(200,164,90,0.3);
  padding: 14px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  z-index: 200;
}
.publish-bar__status { font-size: 13px; color: #9a9590; }
.publish-bar__status strong { color: #c8a45a; }
#publish-btn {
  padding: 10px 28px;
  background: #c8a45a;
  color: #0c0c0e;
  border: none;
  border-radius: 2px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: opacity 0.15s;
}
#publish-btn:hover { opacity: 0.85; }
#publish-btn:disabled { opacity: 0.4; cursor: not-allowed; }

/* Modal */
.modal-overlay {
  display: none;
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.7);
  z-index: 300;
  align-items: center;
  justify-content: center;
}
.modal-overlay.open { display: flex; }
.modal {
  background: #1c1c26;
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 4px;
  padding: 28px;
  width: 560px;
  max-width: 95vw;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.modal h3 { font-size: 13px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #c8a45a; }
.modal label { display: flex; flex-direction: column; gap: 6px; font-size: 11px; color: #9a9590; letter-spacing: 0.08em; text-transform: uppercase; }
.modal input, .modal textarea {
  background: #13131a;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 2px;
  color: #e8e4dc;
  font-size: 13px;
  padding: 8px 12px;
  font-family: system-ui;
  outline: none;
  resize: vertical;
}
.modal input:focus, .modal textarea:focus { border-color: rgba(200,164,90,0.5); }
.modal textarea { min-height: 80px; }
.modal-footer { display: flex; gap: 10px; justify-content: flex-end; margin-top: 4px; }
.btn-save {
  padding: 8px 20px;
  background: #c8a45a; color: #0c0c0e;
  border: none; border-radius: 2px;
  font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
  cursor: pointer;
}
.btn-cancel {
  padding: 8px 20px;
  background: transparent; color: #9a9590;
  border: 1px solid rgba(255,255,255,0.1); border-radius: 2px;
  font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase;
  cursor: pointer;
}

/* Success */
.success-overlay {
  display: none;
  position: fixed; inset: 0;
  background: #0c0c0e;
  z-index: 400;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
}
.success-overlay.open { display: flex; }
.success-overlay h2 { color: #22c55e; font-size: 18px; letter-spacing: 0.1em; }
.success-overlay p { color: #9a9590; font-size: 13px; }
</style>
</head>
<body>

<div class="rv-bar">
  <span class="rv-bar__title">Sovereign Enterprise</span>
  <span style="color:rgba(255,255,255,0.2)">|</span>
  <span>Content Review</span>
  <span class="rv-bar__date">${date}</span>
  <span class="rv-bar__mode">${data.dryRun ? 'DRY RUN' : 'LIVE'}</span>
</div>

<div class="page-wrapper">

  <div class="rv-section-header">
    Hero Digest <span class="rv-count" id="hero-count">${hero.length}/${hero.length}</span>
  </div>
  ${heroHtml}

  <div class="rv-section-header" style="margin-top:32px;">
    Intelligence Grid <span class="rv-count" id="grid-count">${grid.length}/${grid.length}</span>
  </div>
  ${gridHtml}

  <div class="rv-section-header" style="margin-top:32px;">
    Social Posts <span class="rv-count" id="social-count">${posts.length}/${posts.length}</span>
  </div>
  ${socialHtml}

</div>

<div class="publish-bar">
  <span class="publish-bar__status">
    <strong id="approved-count">${total}</strong>/${total} items approved
  </span>
  <button id="publish-btn" onclick="publish()">Publish for Tomorrow →</button>
</div>

<!-- Edit modal -->
<div class="modal-overlay" id="modal-overlay">
  <div class="modal">
    <h3>Edit Item</h3>
    <label>Title
      <input id="edit-title" type="text" />
    </label>
    <label>Summary
      <textarea id="edit-summary" rows="3"></textarea>
    </label>
    <label id="edit-insight-label" style="display:none">Insight
      <textarea id="edit-insight" rows="3"></textarea>
    </label>
    <label id="edit-tag-label" style="display:none">Tag
      <input id="edit-tag" type="text" />
    </label>
    <label id="edit-text-label" style="display:none">Post Text
      <textarea id="edit-text" rows="4"></textarea>
    </label>
    <div class="modal-footer">
      <button class="btn-cancel" onclick="closeEdit()">Cancel</button>
      <button class="btn-save" onclick="saveEdit()">Save Changes</button>
    </div>
  </div>
</div>

<!-- Success overlay -->
<div class="success-overlay" id="success-overlay">
  <h2>Published ✓</h2>
  <p>Content written and pushed to site. Closing in 3s...</p>
</div>

<script>
const __RAW__ = ${JSON.stringify({ hero, grid, posts })};

// Deep-copy state
const state = {
  hero:   __RAW__.hero.map(d => ({ approved: true, data: JSON.parse(JSON.stringify(d)) })),
  grid:   __RAW__.grid.map(d => ({ approved: true, data: JSON.parse(JSON.stringify(d)) })),
  social: __RAW__.posts.map(d => ({ approved: true, data: JSON.parse(JSON.stringify(d)) })),
};

let editTarget = null; // { type, idx }

function toggle(type, idx, approve) {
  state[type][idx].approved = approve;
  const el = document.querySelector(\`[data-type="\${type}"][data-idx="\${idx}"]\`);
  el.dataset.approved = String(approve);

  // Update or add status badge
  let badge = el.querySelector('.rv-approved-badge, .rv-rejected-badge');
  if (!badge) {
    badge = document.createElement('div');
    el.appendChild(badge);
  }
  if (approve) {
    badge.className = 'rv-approved-badge';
    badge.textContent = 'Approved';
  } else {
    badge.className = 'rv-rejected-badge';
    badge.textContent = 'Rejected';
  }

  updateCounts();
}

function updateCounts() {
  const hA = state.hero.filter(s => s.approved).length;
  const gA = state.grid.filter(s => s.approved).length;
  const sA = state.social.filter(s => s.approved).length;
  const total = state.hero.length + state.grid.length + state.social.length;
  const approvedTotal = hA + gA + sA;

  document.getElementById('hero-count').textContent = hA + '/' + state.hero.length;
  document.getElementById('grid-count').textContent = gA + '/' + state.grid.length;
  document.getElementById('social-count').textContent = sA + '/' + state.social.length;
  document.getElementById('approved-count').textContent = approvedTotal;
}

function openEdit(type, idx) {
  editTarget = { type, idx };
  const d = state[type][idx].data;

  document.getElementById('edit-title').value = d.title || '';
  document.getElementById('edit-summary').value = d.summary || '';

  // Show/hide relevant fields
  const insightLabel = document.getElementById('edit-insight-label');
  const tagLabel = document.getElementById('edit-tag-label');
  const textLabel = document.getElementById('edit-text-label');

  insightLabel.style.display = 'none';
  tagLabel.style.display = 'none';
  textLabel.style.display = 'none';

  if (type === 'hero') {
    insightLabel.style.display = '';
    document.getElementById('edit-insight').value = d.insight || '';
  } else if (type === 'grid') {
    tagLabel.style.display = '';
    document.getElementById('edit-tag').value = d.tag || '';
  } else if (type === 'social') {
    textLabel.style.display = '';
    document.getElementById('edit-text').value = d.text || '';
    // Hide title/summary for social
    document.getElementById('edit-title').closest('label').style.display = 'none';
    document.getElementById('edit-summary').closest('label').style.display = 'none';
  } else {
    document.getElementById('edit-title').closest('label').style.display = '';
    document.getElementById('edit-summary').closest('label').style.display = '';
  }

  document.getElementById('modal-overlay').classList.add('open');
}

function closeEdit() {
  editTarget = null;
  document.getElementById('modal-overlay').classList.remove('open');
  // Reset label visibility
  document.getElementById('edit-title').closest('label').style.display = '';
  document.getElementById('edit-summary').closest('label').style.display = '';
}

function saveEdit() {
  if (!editTarget) return;
  const { type, idx } = editTarget;
  const d = state[type][idx].data;

  if (type !== 'social') {
    d.title = document.getElementById('edit-title').value.trim();
    d.summary = document.getElementById('edit-summary').value.trim();
  }
  if (type === 'hero') d.insight = document.getElementById('edit-insight').value.trim();
  if (type === 'grid') d.tag = document.getElementById('edit-tag').value.trim();
  if (type === 'social') d.text = document.getElementById('edit-text').value.trim();

  // Update visible text in the card
  const el = document.querySelector(\`[data-type="\${type}"][data-idx="\${idx}"]\`);
  if (type !== 'social') {
    const titleLink = el.querySelector('.hero-item__title a, .grid-card__title a');
    if (titleLink) titleLink.textContent = d.title;
    const summaryEl = el.querySelector('.hero-item__summary, .grid-card__summary');
    if (summaryEl) summaryEl.textContent = d.summary;
  }
  if (type === 'hero') {
    const insightEl = el.querySelector('.insight-text');
    if (insightEl) insightEl.textContent = d.insight;
  }
  if (type === 'grid') {
    const tagEl = el.querySelector('.grid-card__tag');
    if (tagEl) tagEl.textContent = d.tag;
  }
  if (type === 'social') {
    const textEl = el.querySelector('.social-post__text');
    if (textEl) textEl.textContent = d.text;
  }

  closeEdit();
}

async function publish() {
  const btn = document.getElementById('publish-btn');
  btn.disabled = true;
  btn.textContent = 'Publishing…';

  const payload = {
    heroItems:   state.hero.filter(s => s.approved).map(s => s.data),
    gridCards:   state.grid.filter(s => s.approved).map(s => s.data),
    socialPosts: state.social.filter(s => s.approved).map(s => s.data),
  };

  try {
    const res = await fetch('/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Unknown error');

    document.getElementById('success-overlay').classList.add('open');
    setTimeout(() => window.close(), 3000);
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Publish for Tomorrow →';
    alert('Publish failed: ' + err.message);
  }
}

// Keyboard shortcut: A = approve all
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeEdit();
});
</script>
</body>
</html>`;
}

// ── Server ───────────────────────────────────────────────────────────────────

async function main() {
  const dateArg = process.argv.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a));
  const outputPath = findOutputFile(dateArg);

  console.log(`\n  [review] Loading: ${path.basename(outputPath)}`);
  const data = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  const date = path.basename(outputPath).replace('output-', '').replace('.json', '');

  const siteCss = fs.existsSync(SITE_CSS)
    ? fs.readFileSync(SITE_CSS, 'utf8')
    : '/* site css not found — run from sovereign-pipeline/ */';

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/', (req, res) => {
    res.send(buildPage(data, siteCss, date));
  });

  app.post('/approve', (req, res) => {
    const { heroItems, gridCards, socialPosts } = req.body;
    const approved = { date, heroItems, gridCards, socialPosts };

    const outPath = path.join(LOGS_DIR, `approved-${date}.json`);
    fs.writeFileSync(outPath, JSON.stringify(approved, null, 2));
    console.log(`\n  [review] Approved file written → ${path.basename(outPath)}`);
    console.log(`  [review] ${heroItems.length} hero · ${gridCards.length} grid · ${socialPosts.length} social`);

    // Fire publish.js
    const child = spawn('node', [path.join(__dirname, 'publish.js'), date], {
      stdio: 'inherit',
      detached: false,
    });
    child.on('exit', code => {
      console.log(`  [review] publish.js exited (${code})`);
      process.exit(0);
    });

    res.json({ ok: true });
  });

  const server = app.listen(PORT, async () => {
    console.log(`  [review] Ready → http://localhost:${PORT}`);
    console.log(`  [review] Reviewing digest for: ${date}\n`);

    // Auto-open browser
    try {
      const open = (await import('open')).default;
      await open(`http://localhost:${PORT}`);
    } catch {
      console.log(`  [review] Open your browser at http://localhost:${PORT}`);
    }
  });

  server.on('error', err => {
    if (err.code === 'EADDRINUSE') {
      console.error(`  [review] Port ${PORT} in use. Kill the existing process or use a different port.`);
    } else {
      console.error(`  [review] Server error: ${err.message}`);
    }
    process.exit(1);
  });
}

main().catch(err => {
  console.error(`  [review] Error: ${err.message}`);
  process.exit(1);
});
