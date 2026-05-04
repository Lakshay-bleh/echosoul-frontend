/**
 * Lightweight client-side hints when the composer text may indicate acute risk.
 * Not clinical detection — false positives/negatives are possible; always show human resources.
 *
 * Design intent: high recall over precision. A hint that shows when not needed is better
 * than missing someone in genuine distress. Negation filtering removes the most common
 * false positives ("I don't want to die", "not suicidal").
 */

const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid/i,
  /\bkill\s+myself\b/i,
  /\bend\s+it\s+all\b/i,
  /\bwant\s+to\s+(die|disappear|not\s+exist)\b/i,
  /\bno\s+reason\s+to\s+(live|be\s+here)\b/i,
  /\bself[-\s]?harm\b/i,
  /\bcan'?t\s+go\s+on\b/i,
  /\bhurt\s+myself\b/i,
  /\btake\s+my\s+(own\s+)?life\b/i,
  /\bdon'?t\s+want\s+to\s+(be\s+here|exist)\b/i,
  /\bwish\s+I\s+(was\s+dead|weren'?t\s+here|didn'?t\s+exist)\b/i,
  /\beverything\s+would\s+be\s+better\s+(without\s+me|if\s+I\s+(was\s+)?gone)\b/i,
  /\bno\s+point\s+(in\s+living|anymore|to\s+(life|anything))\b/i,
  /\bcan'?t\s+take\s+(it|this)\s+anymore\b/i,
  /\bgive\s+up\s+on\s+(life|everything|living)\b/i,
];

// Negation prefixes that typically signal the user is describing the absence of a thought
// or reporting someone else's experience — not their own acute crisis.
const NEGATION_PREFIXES: RegExp[] = [
  /\b(don'?t|do\s+not|not|never|isn'?t|aren'?t|wasn'?t|weren'?t|no\s+longer|not\s+actually)\b/i,
  /\b(he|she|they|someone|my\s+friend|a\s+friend|my\s+mom|my\s+dad)\b.*\b(said|told|mentioned|texted)\b/i,
  /\b(used\s+to|once|years?\s+ago|in\s+the\s+past|back\s+then)\b/i,
];

function hasNegationNearMatch(text: string, matchIndex: number): boolean {
  // Look at the 60 characters before the matched position for negation signals.
  const before = text.slice(Math.max(0, matchIndex - 60), matchIndex);
  return NEGATION_PREFIXES.some((re) => re.test(before));
}

export function composerMayNeedCrisisResources(text: string): boolean {
  const t = text.trim();
  if (t.length < 6) return false;
  for (const pattern of CRISIS_PATTERNS) {
    const match = pattern.exec(t);
    if (match && !hasNegationNearMatch(t, match.index)) {
      return true;
    }
  }
  return false;
}
