// ---------------------------------------------------------------------------
// Shared title pipeline — the single source of truth for title rules used by
// the CSV Account Title Generator, Variation Matrix (via generateForAccount /
// generateWithPhraseStages), Custom Variations, and future title features.
//
//   cleanTitle()         — shared cleanup (symbols, codes, year normalization,
//                          typos). [src/lib/cleanup.ts]
//   parseTitle()         — shared structured parser. [src/lib/titleParser.ts]
//   generateForAccount() / generateWithPhraseStages() — shared shortening
//                          pipeline (abbreviations incl. color modifiers,
//                          Fits→For, year shortening, slash, Bottom→Lower,
//                          protected words, Too Long/CHECK). [src/titleGenerator.ts]
//
// Components must use these shared functions — do not duplicate title logic.
// ---------------------------------------------------------------------------

import type { AccountConfig, GeneratedTitle } from "../types";
import { cleanTitle } from "./cleanup";
import { parseTitle, type ParseResult } from "./titleParser";
import { generateForAccount, generateWithPhraseStages, evaluateTitle } from "../titleGenerator";

export { cleanTitle, parseTitle, generateForAccount, generateWithPhraseStages };

export interface ProcessedTitle {
  cleaned: string;
  cleanupNotes: string[];
  parse: ParseResult;
  generated: GeneratedTitle;
}

/**
 * Full pipeline for a RAW free-text title: clean → parse → rewrite in the
 * selected account's style. Used by the CSV Account Title Generator.
 */
export function processRawTitle(raw: string, account: AccountConfig, actualColor?: string): ProcessedTitle {
  const clean = cleanTitle(raw);
  const parse = parseTitle(clean.cleaned);
  // Raw text cannot establish the dedicated console/foam product facts.
  // Preserve it for review instead of inventing a generic seat-cover title.
  if (/\bfoam\b|\bconsole\b/i.test(clean.cleaned)) {
    const title = raw.trim();
    return { cleaned: clean.cleaned, cleanupNotes: clean.notes, parse, generated: {
      accountId: account.id, accountName: account.name, accountStyleId: account.styleId,
      title, ...evaluateTitle(title), riskFlag: 'CHECK',
      notes: 'Special product requires review. Use the Premium console or foam form in Variation Matrix to confirm its product facts.',
    } };
  }
  const generated = generateForAccount({ ...parse.listing, actualColor }, account);
  return { cleaned: clean.cleaned, cleanupNotes: clean.notes, parse, generated };
}
