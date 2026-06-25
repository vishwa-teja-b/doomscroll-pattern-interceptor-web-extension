/**
 * classifier/KeywordClassifier.ts — Lightweight fallback classifier (no model needed)
 * 
 * SOLID: Liskov Substitution Principle
 * This implements the Classifier interface identically to SeedSetClassifier.
 * ContentEngine doesn't care which one it gets — both return { category, confidence }.
 */

import { ContentMetadata, ClassificationResult, Category, ScoringResult, IClassifier } from '../types';
import { CLASSIFIER_CONFIG, CATEGORIES } from '../config';

// Educational keywords — commonly appear in learning-focused content
const EDUCATIONAL_KEYWORDS = [
  'explain', 'tutorial', 'learn', 'guide', 'how to', 'course',
  'lecture', 'education', 'study', 'skill', 'master', 'method',
  'theory', 'concept', 'understand', 'knowledge', 'science',
  'experiment', 'research', 'analysis', 'evidence', 'proof',
  'physics', 'chemistry', 'biology', 'mathematics', 'history',
  'philosophy', 'programming', 'coding', 'algorithm', 'engineering',
  'technology', 'design', 'business', 'economics', 'psychology',
  'art', 'music', 'literature', 'writing', 'speaking',
  'tip', 'trick', 'advice', 'secret', 'hack', 'productivity',
];

// Dopamine-farming slop keywords — engagement bait
const SLOP_KEYWORDS = [
  'fail', 'fail compilation', 'epic', 'best', 'funniest',
  'funny moments', 'try not to laugh', 'challenge',
  'reacts to', 'reaction', 'ranks', 'ranking', 'rates',
  'tier list', 'top 10', 'number', '#1', '#2',
  'trending', 'viral', 'blowup', 'flex', 'cringe',
  'irl', 'imo', 'ngl', 'fr fr', 'fr',
  'drama', 'tea', 'gossip', 'exposed', 'scandal',
  'love', 'crush', 'relationship', 'dating',
  'satisfying', 'oddly satisfying', 'asmr',
  'compilation', 'montage', 'moments',
  'prank', 'joke', 'meme', 'shitpost',
];

// Slop-indicator emoji patterns — high emoji density signals dopamine content
const SLOP_EMOJI_PATTERNS = [
  '💀', '😂', '🔥', '✨', '👀', '💅', '🤡', '😭', '🍃', '🎯',
  '🍆', '🍑', '👻', '🐐', '🚀', '💯', '⚡', '🤡', '😩', '😩',
];

export class KeywordClassifier implements IClassifier {
  public readonly name = 'keyword';

  /**
   * Classifies content metadata using keyword and pattern analysis.
   */
  classify(metadata: ContentMetadata): ClassificationResult {
    const text = this._buildSearchText(metadata);
    const lowerText = text.toLowerCase();

    // Compute component scores
    const keywordScore = this._scoreKeywords(lowerText);
    const emojiScore = this._scoreEmojis(text);
    const hashtagScore = this._scoreHashtags(metadata.hashtags);
    const channelScore = this._scoreChannel(metadata.channel.toLowerCase());

    // Weighted combination
    const eduScore =
      keywordScore.edu * 0.4 +
      hashtagScore.edu * 0.15 +
      channelScore.edu * 0.3 +
      (1 - emojiScore.slop) * 0.15;

    const slopScore =
      keywordScore.slop * 0.35 +
      emojiScore.slop * 0.25 +
      hashtagScore.slop * 0.2 +
      channelScore.slop * 0.2;

    // Decision with margin
    const margin = CLASSIFIER_CONFIG.MARGIN || 0.05;

    if (eduScore > slopScore + margin) {
      return {
        category: Category.EDUCATIONAL,
        confidence: Math.min(eduScore, 0.95),
      };
    }

    if (slopScore > eduScore + margin) {
      return {
        category: Category.DOPAMINE_SLOP,
        confidence: Math.min(slopScore, 0.95),
      };
    }

    return {
      category: Category.MIXED,
      confidence: Math.max(eduScore, slopScore),
    };
  }

  /**
   * Builds a single searchable text string from metadata.
   */
  private _buildSearchText(metadata: ContentMetadata): string {
    return [
      metadata.title,
      metadata.description,
      metadata.hashtags.join(' '),
    ]
      .filter(Boolean)
      .join(' ');
  }

  /**
   * Scores text against educational and slop keyword lists.
   */
  private _scoreKeywords(lowerText: string): ScoringResult {
    let eduHits = 0;
    let slopHits = 0;

    // Count educational keyword matches
    for (const keyword of EDUCATIONAL_KEYWORDS) {
      if (lowerText.includes(keyword)) {
        eduHits++;
      }
    }

    // Count slop keyword matches
    for (const keyword of SLOP_KEYWORDS) {
      try {
        if (keyword.includes('\\d') || keyword.includes('\\.')) {
          const regex = new RegExp(keyword, 'i');
          if (regex.test(lowerText)) {
            slopHits++;
          }
        } else {
          if (lowerText.includes(keyword)) {
            slopHits++;
          }
        }
      } catch {
        // If regex is invalid, try as literal string
        if (lowerText.includes(keyword)) {
          slopHits++;
        }
      }
    }

    // Normalize: sigmoid-like scaling so 3+ hits → high score
    const eduScore = eduHits > 0 ? Math.min(1, eduHits / 3) : 0;
    const slopScore = slopHits > 0 ? Math.min(1, slopHits / 3) : 0;

    return { edu: eduScore, slop: slopScore };
  }

  /**
   * Scores emoji density. High density of reaction emoji → slop signal.
   */
  private _scoreEmojis(text: string): ScoringResult {
    if (!text) return { edu: 0, slop: 0 };

    let slopEmojiCount = 0;
    for (const emoji of SLOP_EMOJI_PATTERNS) {
      const count = (text.match(new RegExp(this._escapeRegex(emoji), 'g')) || []).length;
      slopEmojiCount += count;
    }

    const slopScore = Math.min(1, slopEmojiCount / 3);
    return { edu: 0, slop: slopScore };
  }

  /**
   * Scores hashtags.
   */
  private _scoreHashtags(hashtags: string[]): ScoringResult {
    if (!hashtags || hashtags.length === 0) return { edu: 0, slop: 0 };

    const eduTags = [
      '#tutorial', '#explained', '#education', '#learning',
      '#science', '#programming', '#coding', '#math', '#physics',
      '#engineering', '#history', '#lecture',
    ];

    const slopTags = [
      '#fyp', '#foryou', '#viral', '#trending', '#foryoupage',
      '#xyzbca', '#blowthisup', '#fail', '#funny', '#drama', '#tea',
      '#satisfying', '#oddlysatisfying',
    ];

    let eduHits = 0;
    let slopHits = 0;

    for (const tag of hashtags) {
      if (eduTags.includes(tag)) eduHits++;
      if (slopTags.includes(tag)) slopHits++;
    }

    return {
      edu: eduHits > 0 ? Math.min(1, eduHits / 2) : 0,
      slop: slopHits > 0 ? Math.min(1, slopHits / 2) : 0,
    };
  }

  /**
   * Scores channel name against known educational creators.
   */
  private _scoreChannel(channelLower: string): ScoringResult {
    if (!channelLower) return { edu: 0, slop: 0 };

    const eduCreators = [
      'veritasium', '3blue1brown', 'kurzgesagt', 'fireship',
      'crash course', 'numberphile', 'computerphile', 'vsauce',
      'smarter every day', 'mark rober', 'primer', 'two minute papers',
      'khan academy', 'mit opencourseware', 'ted', 'ted-ed',
      'scishow', 'minutephysics', 'cgp grey', 'wendover productions',
      'real engineering', 'tom scott', 'linus tech tips',
      'digital foundry', 'technology connections', 'ben eater',
      'the coding train', 'computerphile', 'standup maths',
      'steve mould', 'action lab', 'thought emporium',
      'practical engineering', 'stuff made here',
    ];

    for (const creator of eduCreators) {
      if (channelLower.includes(creator)) {
        return { edu: 0.95, slop: 0 };
      }
    }

    return { edu: 0, slop: 0 };
  }

  /**
   * Escapes special regex characters in a string.
   */
  private _escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
