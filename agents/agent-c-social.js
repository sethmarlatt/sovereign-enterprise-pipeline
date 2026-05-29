'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const { validateSocialPost } = require('../lib/schema');

const SOCIAL_SYSTEM_PROMPT = `You are the social media voice for Sovereign Enterprise — a premium intelligence publication for elite executives and investors. Your tone is authoritative, sharp, and non-obvious. No hype, no filler. Deliver insight, not headlines.

For each hero item provided, generate one LinkedIn post (200–250 chars, sophisticated, 2–3 relevant hashtags) and one X/Twitter post (max 240 chars, punchy, 1–2 hashtags).

Respond with ONLY valid JSON — an array of post objects:
[{ "platform": "linkedin", "pillarId": "...", "text": "...", "hashtags": ["#Tag1"] }, ...]`;

const MOCK_SOCIAL_POSTS = [
  {
    platform: 'linkedin',
    pillarId: 'ai-technology',
    text: 'Claude 4\'s 200K context window changes the economics of enterprise knowledge work. Firms deploying agent networks this year will operate at a cost structure their competitors can\'t match. The window for first-mover advantage closes in 12 months.',
    hashtags: ['#AI', '#EnterpriseStrategy', '#SovereignIntelligence'],
  },
  {
    platform: 'twitter',
    pillarId: 'ai-technology',
    text: 'Claude 4 drops with 200K context + native tool orchestration. The AI agent era isn\'t coming — it\'s here. First movers have 12 months. #AI #TechIntelligence',
    hashtags: ['#AI', '#TechIntelligence'],
  },
  {
    platform: 'linkedin',
    pillarId: 'geopolitics',
    text: 'The petrodollar has been cracking for years. The Gulf-yuan agreements make it structural. Any enterprise with unhedged USD exposure to Gulf energy markets is now carrying a currency risk that didn\'t exist 24 months ago.',
    hashtags: ['#Geopolitics', '#MacroRisk', '#SovereignIntelligence'],
  },
  {
    platform: 'twitter',
    pillarId: 'geopolitics',
    text: 'Saudi + UAE now settling 30% of oil in yuan. The petrodollar hairline fracture just became a structural crack. Reassess your FX exposure. #Geopolitics #MacroIntelligence',
    hashtags: ['#Geopolitics', '#MacroIntelligence'],
  },
  {
    platform: 'linkedin',
    pillarId: 'financial-markets',
    text: 'Private credit at $2T AUM is compressing borrowing costs for mid-market borrowers in ways banks no longer can. If your CFO hasn\'t modeled a private credit refinancing since 2024, the math has changed materially in your favor.',
    hashtags: ['#PrivateCredit', '#CapitalMarkets', '#SovereignIntelligence'],
  },
  {
    platform: 'twitter',
    pillarId: 'financial-markets',
    text: 'Private credit just crossed $2T AUM. Borrowing costs for growth-stage cos are at a generational inflection. Refinance bank debt now before the next cycle tightens. #Markets #PrivateCredit',
    hashtags: ['#Markets', '#PrivateCredit'],
  },
  {
    platform: 'linkedin',
    pillarId: 'business-strategy',
    text: 'In AI-era M&A, data estate quality is the new P/E multiple. Companies without structured proprietary data pipelines are facing brutal compression on their valuations. The window to build it is before the next deal cycle — not during due diligence.',
    hashtags: ['#Strategy', '#DataStrategy', '#SovereignIntelligence'],
  },
  {
    platform: 'twitter',
    pillarId: 'business-strategy',
    text: 'AI-era M&A is pricing data estate quality first. No proprietary data = brutal multiple compression. Build it before due diligence, not during. #Strategy #DataIntelligence',
    hashtags: ['#Strategy', '#DataIntelligence'],
  },
  {
    platform: 'linkedin',
    pillarId: 'innovation-entrepreneurship',
    text: 'Defense tech just surpassed SaaS in Q1 venture funding. This isn\'t a blip — it\'s a decade-long procurement cycle beginning. B2B founders: SBIR/STTR non-dilutive funding is now a viable primary growth channel. The playbook has changed.',
    hashtags: ['#DefenseTech', '#Entrepreneurship', '#SovereignIntelligence'],
  },
  {
    platform: 'twitter',
    pillarId: 'innovation-entrepreneurship',
    text: 'Defense tech > SaaS in Q1 venture funding. First time ever. A decade-long procurement boom is starting. B2B founders: SBIR/STTR is your new primary channel. #DefenseTech #StartupIntelligence',
    hashtags: ['#DefenseTech', '#StartupIntelligence'],
  },
];

/**
 * Agent C: Social
 * Generates LinkedIn and Twitter/X posts for each hero digest item.
 * In live mode uses Claude; dry-run returns mock posts.
 */
async function runSocial(enrichResult, { dryRun = false, apiKey } = {}) {
  console.log('  [Agent C] Generating social content...');

  if (dryRun) {
    console.log('  [Agent C] Using mock social posts (dry run)');
    const posts = MOCK_SOCIAL_POSTS.map((p) => validateSocialPost(p));
    return { posts };
  }

  const client = new Anthropic({ apiKey });

  const itemList = enrichResult.heroItems.map((item, i) =>
    `[${i + 1}] pillarId="${item.pillarId}" title="${item.title}" insight="${item.insight}"`
  ).join('\n');

  try {
    const msg = await client.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 4096,
      system: SOCIAL_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Generate LinkedIn and Twitter posts for these ${enrichResult.heroItems.length} sovereign intelligence stories:\n\n${itemList}`,
        },
      ],
    });

    const text = msg.content[0].text.trim();
    const parsed = JSON.parse(text);
    const posts = parsed.map((p) => validateSocialPost(p));
    return { posts };
  } catch (err) {
    console.error(`  [Agent C] Social generation failed: ${err.message}`);
    return { posts: [] };
  }
}

module.exports = { runSocial };
