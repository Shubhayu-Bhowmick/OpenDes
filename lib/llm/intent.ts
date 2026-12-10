/*
  Rule-based routing (no model call): does this message ask for a new look
  (whole page rewritten by the stronger model) or a change (small edits by
  the faster one)?
*/
const STYLE = String.raw`(?:more )?(?:premium|luxurious|luxury|modern|minimal|elegant|classy|bolder|cooler|fun|playful|exciting|beautiful|stunning|attractive|professional|polished|cool|pop|look (?:good|better))`;
const WHOLE = String.raw`(?:it|this|the (?:whole )?(?:site|website|page|design|look)|everything|my (?:site|website|page))`;

// Asks for a new look across the page, e.g. "start over", "make it more premium".
const REDESIGN = new RegExp(
  String.raw`\b(?:redesign|re-design|start over|from scratch|new (?:design|look|style|theme)|different (?:look|style|design|feel|vibe)|whole (?:site|page|look)|overall look|look and feel|overhaul|change the (?:vibe|aesthetic|style|theme)|(?:make|turn) ${WHOLE} (?:look |feel )?${STYLE}|(?:site|website|page|design|look) (?:should|needs to) (?:be|look|feel) ${STYLE})\b`,
  "i",
);

export function isRedesign(message: string) {
  return REDESIGN.test(message);
}
