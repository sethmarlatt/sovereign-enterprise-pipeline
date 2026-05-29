'use strict';

/**
 * Validates an object against a required-fields spec.
 * Throws if any required field is missing or wrong type.
 */
function validate(obj, spec, label) {
  for (const [field, type] of Object.entries(spec)) {
    if (obj[field] === undefined || obj[field] === null) {
      throw new Error(`Schema: ${label} missing required field "${field}"`);
    }
    if (typeof obj[field] !== type) {
      throw new Error(`Schema: ${label}.${field} expected ${type}, got ${typeof obj[field]}`);
    }
  }
  return obj;
}

const ARTICLE_SPEC = {
  id: 'string',
  title: 'string',
  url: 'string',
  summary: 'string',
  pillarId: 'string',
  pillarName: 'string',
  source: 'string',
};

const HERO_ITEM_SPEC = {
  rank: 'number',
  title: 'string',
  summary: 'string',
  url: 'string',
  pillarId: 'string',
  pillarName: 'string',
  insight: 'string',
  source: 'string',
};

const GRID_CARD_SPEC = {
  title: 'string',
  summary: 'string',
  url: 'string',
  pillarId: 'string',
  pillarName: 'string',
  tag: 'string',
};

const SOCIAL_POST_SPEC = {
  platform: 'string',
  pillarId: 'string',
  text: 'string',
};

module.exports = {
  validateArticle: (obj) => validate(obj, ARTICLE_SPEC, 'Article'),
  validateHeroItem: (obj) => validate(obj, HERO_ITEM_SPEC, 'HeroItem'),
  validateGridCard: (obj) => validate(obj, GRID_CARD_SPEC, 'GridCard'),
  validateSocialPost: (obj) => validate(obj, SOCIAL_POST_SPEC, 'SocialPost'),
};
