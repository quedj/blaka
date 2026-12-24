import { BlakaMascotName } from '../components/BlakaMascots';

export type StreamFormatTag = 'DROP' | 'AUCTION' | 'LIVE' | 'CLASS';

export type PrimaryCategoryId =
  | 'education'
  | 'sports_fitness'
  | 'tech_gaming'
  | 'home_lifestyle'
  | 'fashion_beauty'
  | 'music_faith'
  | 'events_nightlife';

export type ClassFitLevel = 'full' | 'partial' | 'none';

export interface StreamSubTag {
  id: string;
  label: string;
  description?: string;
  allowedFormats: StreamFormatTag[];
  classEligible: boolean;
}

export interface PrimaryCategoryConfig {
  id: PrimaryCategoryId;
  label: string;
  shortLabel: string;
  mascot: BlakaMascotName;
  mascotColor: string;
  classFit: ClassFitLevel;
  defaultFormat: StreamFormatTag;
  allowedFormats: StreamFormatTag[];
  monetizationHints: string[];
  classRuleSummary: string;
  subTags: StreamSubTag[];
}

export interface StreamSetupPayload {
  primaryCategoryId: PrimaryCategoryId;
  subTagIds: string[];
  format: StreamFormatTag;
}

export const STREAM_FORMAT_META: Record<
  StreamFormatTag,
  {
    tag: StreamFormatTag;
    label: string;
    description: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  DROP: {
    tag: 'DROP',
    label: 'DROP',
    description: 'Shoppable product drop, bundles, digital packs, or fixed-price inventory.',
    badgeBg: '#CCFF00',
    badgeText: '#000000',
  },
  AUCTION: {
    tag: 'AUCTION',
    label: 'AUCTION',
    description: 'Live real-time bidding war in ZAR with countdown & instant escrow.',
    badgeBg: '#FF6915',
    badgeText: '#000000',
  },
  LIVE: {
    tag: 'LIVE',
    label: 'LIVE',
    description: 'Interactive live experience, showcase, match, DJ set, or open Q&A.',
    badgeBg: '#8941FF',
    badgeText: '#FFFFFF',
  },
  CLASS: {
    tag: 'CLASS',
    label: 'CLASS',
    description: 'Interactive workshop, coaching session, tutorial, bootcamp, or live Q&A.',
    badgeBg: '#FFFFFF',
    badgeText: '#000000',
  },
};

export const STREAM_TAXONOMY_CATEGORIES: PrimaryCategoryConfig[] = [
  {
    id: 'education',
    label: 'Education',
    shortLabel: 'Education',
    mascot: 'spark',
    mascotColor: '#CCFF00',
    classFit: 'full',
    defaultFormat: 'CLASS',
    allowedFormats: ['CLASS', 'LIVE', 'DROP'],
    monetizationHints: [
      'Paid ticketed seats',
      'Downloadable notes & PDFs',
      '1-on-1 follow-up bookings',
    ],
    classRuleSummary: 'CLASS enabled by default across all Education sub-tags.',
    subTags: [
      {
        id: 'tutoring_exam_prep',
        label: 'Tutoring & Exam Prep',
        description: 'Matric, University & High School prep',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'tech_coding_cyber',
        label: 'Tech, Coding & Cybersecurity',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'business_entrepreneurship',
        label: 'Business & Entrepreneurship',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'finance_trading',
        label: 'Finance & Trading',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'language_communication',
        label: 'Language & Communication',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'career_prep_interviews',
        label: 'Career Prep & Interviews',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'arts_design_creative',
        label: 'Arts, Design & Creative Skills',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
    ],
  },
  {
    id: 'sports_fitness',
    label: 'Sports & Fitness',
    shortLabel: 'Sports & Fitness',
    mascot: 'bull',
    mascotColor: '#FF6915',
    classFit: 'full',
    defaultFormat: 'CLASS',
    allowedFormats: ['CLASS', 'LIVE', 'DROP'],
    monetizationHints: [
      'Class passes',
      'Training gear & supplements',
      '1-on-1 coaching slots',
    ],
    classRuleSummary:
      'CLASS enabled for Training / Workouts, Coaching, and Bootcamps. Live Matches & Local Leagues are LIVE / DROP only.',
    subTags: [
      {
        id: 'training_workouts',
        label: 'Training / Workouts',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'coaching',
        label: 'Coaching',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'bootcamps',
        label: 'Bootcamps',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'live_matches',
        label: 'Live Matches',
        description: 'Restricted to LIVE / DROP',
        allowedFormats: ['LIVE', 'DROP'],
        classEligible: false,
      },
      {
        id: 'local_leagues',
        label: 'Local Leagues',
        description: 'Restricted to LIVE / DROP',
        allowedFormats: ['LIVE', 'DROP'],
        classEligible: false,
      },
    ],
  },
  {
    id: 'tech_gaming',
    label: 'Tech & Gaming',
    shortLabel: 'Tech & Gaming',
    mascot: 'gamepad',
    mascotColor: '#8941FF',
    classFit: 'full',
    defaultFormat: 'DROP',
    allowedFormats: ['DROP', 'AUCTION', 'LIVE', 'CLASS'],
    monetizationHints: [
      'Paid workshops',
      'Tool & hardware kits',
      'Digital guides',
    ],
    classRuleSummary:
      'CLASS enabled for Car Audio, Diagnostics, Gadgets, and Coding / Tech Demos. Gaming Streams stay LIVE / DROP.',
    subTags: [
      {
        id: 'car_audio',
        label: 'Car Audio',
        allowedFormats: ['CLASS', 'DROP', 'AUCTION', 'LIVE'],
        classEligible: true,
      },
      {
        id: 'diagnostics',
        label: 'Diagnostics',
        allowedFormats: ['CLASS', 'DROP', 'AUCTION', 'LIVE'],
        classEligible: true,
      },
      {
        id: 'gadgets',
        label: 'Gadgets',
        allowedFormats: ['CLASS', 'DROP', 'AUCTION', 'LIVE'],
        classEligible: true,
      },
      {
        id: 'coding_tech_demos',
        label: 'Coding / Tech Demos',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'gaming_streams',
        label: 'Gaming Streams',
        description: 'Restricted to LIVE / DROP',
        allowedFormats: ['LIVE', 'DROP'],
        classEligible: false,
      },
    ],
  },
  {
    id: 'home_lifestyle',
    label: 'Home & Lifestyle',
    shortLabel: 'Home & Lifestyle',
    mascot: 'palette',
    mascotColor: '#CCFF00',
    classFit: 'full',
    defaultFormat: 'DROP',
    allowedFormats: ['DROP', 'AUCTION', 'LIVE', 'CLASS'],
    monetizationHints: [
      'Recipe packs',
      'Starter kits',
      'Cooking & craft supplies',
    ],
    classRuleSummary:
      'CLASS enabled for Food & Cooking, DIY, and Crafts. Spaza / Essentials is restricted to DROP.',
    subTags: [
      {
        id: 'food_cooking',
        label: 'Food & Cooking',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'diy',
        label: 'DIY',
        allowedFormats: ['CLASS', 'LIVE', 'DROP', 'AUCTION'],
        classEligible: true,
      },
      {
        id: 'crafts',
        label: 'Crafts',
        allowedFormats: ['CLASS', 'LIVE', 'DROP', 'AUCTION'],
        classEligible: true,
      },
      {
        id: 'spaza_essentials',
        label: 'Spaza / Essentials',
        description: 'Restricted to DROP',
        allowedFormats: ['DROP'],
        classEligible: false,
      },
    ],
  },
  {
    id: 'fashion_beauty',
    label: 'Fashion & Beauty',
    shortLabel: 'Fashion & Beauty',
    mascot: 'rocket',
    mascotColor: '#FF6915',
    classFit: 'partial',
    defaultFormat: 'DROP',
    allowedFormats: ['DROP', 'AUCTION', 'LIVE', 'CLASS'],
    monetizationHints: [
      'Installation & skincare masterclasses',
      'Curated hair & beauty bundles',
      'Live sneaker & streetwear auctions',
    ],
    classRuleSummary:
      'CLASS enabled only for Hair & Wigs (installation/styling) and Skincare (routines/consults). Streetwear, Sneakers & Thrift Drops are DROP / AUCTION.',
    subTags: [
      {
        id: 'hair_wigs',
        label: 'Hair & Wigs',
        description: 'Installation & styling tutorials',
        allowedFormats: ['CLASS', 'DROP', 'AUCTION', 'LIVE'],
        classEligible: true,
      },
      {
        id: 'skincare',
        label: 'Skincare',
        description: 'Routines & consults',
        allowedFormats: ['CLASS', 'DROP', 'LIVE'],
        classEligible: true,
      },
      {
        id: 'streetwear',
        label: 'Streetwear',
        description: 'DROP / AUCTION',
        allowedFormats: ['DROP', 'AUCTION'],
        classEligible: false,
      },
      {
        id: 'sneakers',
        label: 'Sneakers',
        description: 'DROP / AUCTION',
        allowedFormats: ['DROP', 'AUCTION'],
        classEligible: false,
      },
      {
        id: 'thrift_drops',
        label: 'Thrift Drops',
        description: 'DROP / AUCTION',
        allowedFormats: ['DROP', 'AUCTION'],
        classEligible: false,
      },
    ],
  },
  {
    id: 'music_faith',
    label: 'Music & Faith',
    shortLabel: 'Music & Faith',
    mascot: 'wizard',
    mascotColor: '#8941FF',
    classFit: 'partial',
    defaultFormat: 'LIVE',
    allowedFormats: ['LIVE', 'DROP', 'CLASS'],
    monetizationHints: [
      'Paid vocal & production workshops',
      'Study notes, sheet music & sample packs',
      'Show merch & live ZAR support',
    ],
    classRuleSummary:
      'CLASS enabled only for Vocal / Choir Practice, Music Production, and Bible Study / Teachings. Concerts, Festivals, DJ Sets & Gospel Shows are LIVE / DROP.',
    subTags: [
      {
        id: 'vocal_choir',
        label: 'Vocal / Choir Practice',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'music_production',
        label: 'Music Production',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'bible_study',
        label: 'Bible Study / Teachings',
        allowedFormats: ['CLASS', 'LIVE', 'DROP'],
        classEligible: true,
      },
      {
        id: 'concerts',
        label: 'Concerts',
        description: 'LIVE / DROP only',
        allowedFormats: ['LIVE', 'DROP'],
        classEligible: false,
      },
      {
        id: 'festivals_music',
        label: 'Festivals',
        description: 'LIVE / DROP only',
        allowedFormats: ['LIVE', 'DROP'],
        classEligible: false,
      },
      {
        id: 'dj_sets',
        label: 'DJ Sets',
        description: 'LIVE / DROP only',
        allowedFormats: ['LIVE', 'DROP'],
        classEligible: false,
      },
      {
        id: 'gospel_shows',
        label: 'Gospel Shows',
        description: 'LIVE / DROP only',
        allowedFormats: ['LIVE', 'DROP'],
        classEligible: false,
      },
    ],
  },
  {
    id: 'events_nightlife',
    label: 'Events & Nightlife',
    shortLabel: 'Events & Nightlife',
    mascot: 'ghost',
    mascotColor: '#E4E4E4',
    classFit: 'none',
    defaultFormat: 'LIVE',
    allowedFormats: ['LIVE', 'DROP', 'AUCTION'],
    monetizationHints: [
      'VIP ticket drops',
      'Pop-up & launch party merch',
      'Live event collectible auctions',
    ],
    classRuleSummary: 'CLASS is disabled for Events & Nightlife. Restricted to LIVE, DROP, and AUCTION only.',
    subTags: [
      {
        id: 'festivals',
        label: 'Festivals',
        allowedFormats: ['LIVE', 'DROP', 'AUCTION'],
        classEligible: false,
      },
      {
        id: 'comedy',
        label: 'Comedy',
        allowedFormats: ['LIVE', 'DROP', 'AUCTION'],
        classEligible: false,
      },
      {
        id: 'pop_ups',
        label: 'Pop-Ups',
        allowedFormats: ['LIVE', 'DROP', 'AUCTION'],
        classEligible: false,
      },
      {
        id: 'launch_parties',
        label: 'Launch Parties',
        allowedFormats: ['LIVE', 'DROP', 'AUCTION'],
        classEligible: false,
      },
      {
        id: 'markets',
        label: 'Markets',
        allowedFormats: ['LIVE', 'DROP', 'AUCTION'],
        classEligible: false,
      },
    ],
  },
];

export const MAX_STREAM_SUBTAGS = 2;

export function getPrimaryCategoryById(id: string): PrimaryCategoryConfig | undefined {
  return STREAM_TAXONOMY_CATEGORIES.find((c) => c.id === id);
}

/**
 * Returns the allowed Stream Format Tags (`DROP` | `AUCTION` | `LIVE` | `CLASS`)
 * for a given Primary Category and 0-2 selected Sub-tags.
 */
export function getAllowedFormatsForSelection(
  primaryCategoryId: PrimaryCategoryId,
  subTagIds: string[]
): StreamFormatTag[] {
  const category = getPrimaryCategoryById(primaryCategoryId);
  if (!category) return ['LIVE', 'DROP'];

  const selectedSubTags = category.subTags.filter((t) => subTagIds.includes(t.id));
  if (selectedSubTags.length === 0) {
    return [...category.allowedFormats];
  }

  // Strict intersection across all selected sub-tags so incompatible combos never allow CLASS
  const allFormats: StreamFormatTag[] = ['DROP', 'AUCTION', 'LIVE', 'CLASS'];
  const intersection = allFormats.filter((fmt) =>
    selectedSubTags.every((sub) => sub.allowedFormats.includes(fmt))
  );

  // Fallback if two sub-tags have zero format overlap (e.g. Spaza DROP + Food CLASS):
  // still never permit CLASS unless every selected sub-tag permits CLASS.
  if (intersection.length === 0) {
    return ['DROP'];
  }
  return intersection;
}

export function getClassEligibilityStatus(
  primaryCategoryId: PrimaryCategoryId,
  subTagIds: string[]
): {
  eligible: boolean;
  reason: string;
  eligibleSubTagLabels: string[];
} {
  const category = getPrimaryCategoryById(primaryCategoryId);
  if (!category) {
    return { eligible: false, reason: 'Select a valid primary category first.', eligibleSubTagLabels: [] };
  }

  const eligibleSubTags = category.subTags.filter((t) => t.classEligible);
  const eligibleSubTagLabels = eligibleSubTags.map((t) => t.label);

  if (category.classFit === 'none' || eligibleSubTags.length === 0) {
    return {
      eligible: false,
      reason: `${category.label} streams cannot use CLASS format — restricted to LIVE, DROP, and AUCTION only.`,
      eligibleSubTagLabels: [],
    };
  }

  const selectedSubTags = category.subTags.filter((t) => subTagIds.includes(t.id));
  if (selectedSubTags.length === 0) {
    return {
      eligible: category.classFit === 'full',
      reason:
        category.classFit === 'full'
          ? category.classRuleSummary
          : `Pick a CLASS-eligible sub-tag (${eligibleSubTagLabels.join(', ')}) to unlock CLASS format.`,
      eligibleSubTagLabels,
    };
  }

  const nonClassSelected = selectedSubTags.filter((t) => !t.classEligible);
  if (nonClassSelected.length > 0) {
    return {
      eligible: false,
      reason: `${nonClassSelected.map((t) => t.label).join(' & ')} cannot be hosted as a CLASS. Use ${getAllowedFormatsForSelection(
        primaryCategoryId,
        subTagIds
      ).join(' / ')}, or choose ${eligibleSubTagLabels.join(', ')}.`,
      eligibleSubTagLabels,
    };
  }

  return {
    eligible: true,
    reason: `CLASS unlocked for ${selectedSubTags.map((t) => t.label).join(' + ')}.`,
    eligibleSubTagLabels,
  };
}

export function validateStreamSetup(payload: {
  primaryCategoryId: PrimaryCategoryId | '';
  subTagIds: string[];
  format: StreamFormatTag | '';
}): {
  valid: boolean;
  errors: string[];
  allowedFormats: StreamFormatTag[];
} {
  const errors: string[] = [];
  if (!payload.primaryCategoryId) {
    errors.push('Select 1 Primary Category.');
    return { valid: false, errors, allowedFormats: [] };
  }

  const category = getPrimaryCategoryById(payload.primaryCategoryId);
  if (!category) {
    errors.push('Unknown Primary Category.');
    return { valid: false, errors, allowedFormats: [] };
  }

  const validSubTags = payload.subTagIds.filter((id) =>
    category.subTags.some((t) => t.id === id)
  );
  if (validSubTags.length === 0) {
    errors.push('Pick at least 1 Sub-tag (up to 2).');
  }
  if (validSubTags.length > MAX_STREAM_SUBTAGS) {
    errors.push(`Maximum ${MAX_STREAM_SUBTAGS} Sub-tags allowed per stream.`);
  }

  const allowedFormats = getAllowedFormatsForSelection(payload.primaryCategoryId, validSubTags);
  if (!payload.format) {
    errors.push('Select 1 Stream Format Tag (DROP, AUCTION, LIVE, or CLASS).');
  } else if (!allowedFormats.includes(payload.format)) {
    const classStatus = getClassEligibilityStatus(payload.primaryCategoryId, validSubTags);
    errors.push(
      payload.format === 'CLASS'
        ? classStatus.reason
        : `${payload.format} is not allowed for the selected sub-tags. Allowed: ${allowedFormats.join(', ')}.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    allowedFormats,
  };
}
