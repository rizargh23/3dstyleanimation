import type {
  EditorialPolicyValidator,
  ValidationIssueV6,
} from '../../../Engine3D/Core/contracts/projectConfig';

interface BtdCharacterLike {
  characterId: string;
  name: string;
  periodAndAge: string;
  historicalRole: string;
  headMode: string;
  facialSpec?: unknown;
  headgear?: string;
  defaultRightProp?: string;
  defaultLeftProp?: string;
  outfitStyle?: string;
  cloakColor?: string;
}

interface BtdEpisodeLike {
  title?: string;
  pillar?: string;
  characters?: Record<string, BtdCharacterLike>;
}

const MODERN_OUTFIT_STYLES = new Set([
  'alpine-parka',
  'modern-suit',
  'military-uniform',
  'industrial-coverall',
  'lab-scientist',
  'maritime-naval',
  'casual-civilian',
]);

const ANACHRONISTIC_MODERN_PROPS = new Set(['staff', 'scroll', 'spear', 'sword-curved']);

/**
 * BeforeTheDawn Dual-Policy Validator (Islamic History faceless/restricted adab policy).
 * Extracted out of Engine3D Core so other projects can opt out cleanly.
 */
export const btdDualPolicyValidator: EditorialPolicyValidator = {
  id: 'btd-dual-policy',
  description: 'Enforces BeforeTheDawn Islamic History faceless/restricted character policy.',
  validate({ episode }) {
    const ep = episode as BtdEpisodeLike;
    const issues: ValidationIssueV6[] = [];
    for (const [key, char] of Object.entries(ep.characters ?? {})) {
      if (ep.pillar === 'islamic-history' && char.headMode === 'facial') {
        issues.push({
          level: 'error',
          code: 'BTD_ISLAMIC_FACIAL_FORBIDDEN',
          path: `characters.${key}.headMode`,
          message: 'Islamic History episodes require faceless or restricted headMode (never facial).',
        });
      }
      if (char.headMode === 'faceless' && char.facialSpec) {
        issues.push({
          level: 'error',
          code: 'BTD_FACELESS_HAS_SPEC',
          path: `characters.${key}.facialSpec`,
          message: 'Characters with headMode="faceless" must not define facialSpec.',
        });
      }
      if (char.headMode === 'facial' && !char.facialSpec) {
        issues.push({
          level: 'warning',
          code: 'BTD_FACIAL_MISSING_SPEC',
          path: `characters.${key}.facialSpec`,
          message: 'Characters with headMode="facial" should specify facialSpec.',
        });
      }
    }
    return issues;
  },
};

/**
 * BeforeTheDawn Theme/Era Attire Authenticity Guardrails.
 */
export const btdAttireAuthenticityValidator: EditorialPolicyValidator = {
  id: 'btd-attire-authenticity',
  description: 'Warns on anachronistic headgear, props, or medieval cloaks in modern BTD roles.',
  validate({ episode }) {
    const ep = episode as BtdEpisodeLike;
    const issues: ValidationIssueV6[] = [];
    for (const [key, char] of Object.entries(ep.characters ?? {})) {
      const eraContext = `${char.periodAndAge ?? ''} ${char.historicalRole ?? ''} ${ep.title ?? ''}`;
      const hasModernYear = /\b(19\d{2}|20\d{2})\b(?!\s*(?:bce|bc|sm)\b)/i.test(
        char.periodAndAge ?? ''
      );
      const hasModernKeyword =
        /\b(alpine|everest|himalaya|mountaineer|climber|polar|arctic|antarctic|chernobyl|nuclear|reactor|aviation|pilot|aerospace|fighter|astronaut|ww2|wwii|world war|cold war|modern|20th century|21st century|abad ke-20|abad ke-21)\b/i.test(
          eraContext
        );

      if (!hasModernYear && !hasModernKeyword) continue;

      const isMiddleEasternRole =
        /\b(arab|arabian|islamic|muslim|middle east|timur tengah|makkah|madinah|mecca|medina|saudi|persian|iran|iraq|syria|egypt|ottoman|sheikh|imam|ulama|mufti|bedouin)\b/i.test(
          `${char.periodAndAge ?? ''} ${char.historicalRole ?? ''}`
        );

      if (
        char.headgear === 'scholar-cap' ||
        char.headgear === 'helmet-iron-early' ||
        (char.headgear === 'turban-arabian' && !isMiddleEasternRole)
      ) {
        issues.push({
          level: 'warning',
          code: 'BTD_ANACHRONISTIC_HEADGEAR',
          path: `characters.${key}.headgear`,
          message: `Historical/ancient headgear "${char.headgear}" may be anachronistic for modern/20th-century character "${char.name}" (${char.periodAndAge}).`,
        });
      }

      if (char.defaultRightProp && ANACHRONISTIC_MODERN_PROPS.has(char.defaultRightProp)) {
        issues.push({
          level: 'warning',
          code: 'BTD_ANACHRONISTIC_PROP',
          path: `characters.${key}.defaultRightProp`,
          message: `Prop "${char.defaultRightProp}" may be anachronistic for modern/alpine/aerospace character "${char.name}".`,
        });
      }
      if (char.defaultLeftProp && ANACHRONISTIC_MODERN_PROPS.has(char.defaultLeftProp)) {
        issues.push({
          level: 'warning',
          code: 'BTD_ANACHRONISTIC_PROP',
          path: `characters.${key}.defaultLeftProp`,
          message: `Prop "${char.defaultLeftProp}" may be anachronistic for modern/alpine/aerospace character "${char.name}".`,
        });
      }

      if (char.cloakColor && (!char.outfitStyle || !MODERN_OUTFIT_STYLES.has(char.outfitStyle))) {
        issues.push({
          level: 'warning',
          code: 'BTD_MODERN_CLOAK',
          path: `characters.${key}.cloakColor`,
          message: `Character "${char.name}" sets cloakColor on a modern/20th-century role without a modern outfitStyle (e.g. "alpine-parka", "modern-suit", "military-uniform", "industrial-coverall", "lab-scientist", "maritime-naval", "casual-civilian").`,
        });
      }
    }
    return issues;
  },
};

export const btdEditorialValidators: ReadonlyArray<EditorialPolicyValidator> = Object.freeze([
  btdDualPolicyValidator,
  btdAttireAuthenticityValidator,
]);
