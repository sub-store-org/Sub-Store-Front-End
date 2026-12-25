import {
  customTagValue,
  legacyTagFilter,
  normalizeTagArray,
  sortTagsByOrder,
} from "@/utils/shareTags";

export type TagModuleKey = "subCol" | "share" | "file" | "artifact";
export type BackendTagScope = "subs" | "collections" | "shares" | "files" | "artifacts";

export const ALL_TAG_MODULES: TagModuleKey[] = ["subCol", "share", "file", "artifact"];

const MODULE_TAG_STORAGE_KEYS = {
  archive: "archive-tag",
  subCol: "sub-tag",
  share: "share-tag",
  file: "file-tag",
  artifact: "artifact-tag",
};

export interface TagModuleCounts {
  subCol: number;
  subs: number;
  collections: number;
  subscriptionTags: number;
  share: number;
  file: number;
  artifact: number;
}

export interface TagSummaryItem {
  name: string;
  totalCount: number;
  counts: TagModuleCounts;
}

export interface CrossModuleTagOption {
  label: string;
  value: string;
  modules: TagModuleKey[];
}

export type TagMutation =
  | { action: "rename"; from: string; to: string }
  | { action: "merge"; sources: string[]; target: string }
  | { action: "delete"; tags: string[] };

export type TagMutationEvent = TagMutation & { modules: TagModuleKey[] };

export interface TagImpact {
  items: Array<{ scope: BackendTagScope; name: string; subscriptionTags?: boolean }>;
  collections: Array<{ name: string; added: string[]; removed: string[]; shares: string[] }>;
}

export interface TagCollectionSources {
  subs?: Array<{ tag?: unknown }>;
  collections?: Array<{ tag?: unknown; subscriptionTags?: unknown }>;
  shares?: Array<{ tag?: unknown }>;
  files?: Array<{ tag?: unknown }>;
  artifacts?: Array<{ tag?: unknown }>;
  tagOrder?: string[];
  customTags?: string[];
  includeShares?: boolean;
}

export const buildTagSummaries = ({
  subs = [],
  collections = [],
  shares = [],
  files = [],
  artifacts = [],
  tagOrder = [],
  customTags = [],
  includeShares = true,
}: TagCollectionSources): TagSummaryItem[] => {
  const summaryMap = new Map<string, TagSummaryItem>();

  const ensureEntry = (tag: string): TagSummaryItem => {
    let entry = summaryMap.get(tag);
    if (!entry) {
      entry = {
        name: tag,
        totalCount: 0,
        counts: {
          subCol: 0,
          subs: 0,
          collections: 0,
          subscriptionTags: 0,
          share: 0,
          file: 0,
          artifact: 0,
        },
      };
      summaryMap.set(tag, entry);
    }
    return entry;
  };

  subs.forEach((sub) => {
    normalizeTagArray(sub?.tag).forEach((tag) => {
      const entry = ensureEntry(tag);
      entry.counts.subs += 1;
      entry.counts.subCol += 1;
      entry.totalCount += 1;
    });
  });

  collections.forEach((col) => {
    normalizeTagArray(col?.tag).forEach((tag) => {
      const entry = ensureEntry(tag);
      entry.counts.collections += 1;
      entry.counts.subCol += 1;
      entry.totalCount += 1;
    });

    normalizeTagArray(col?.subscriptionTags).forEach((subTag) => {
      const entry = ensureEntry(subTag);
      entry.counts.subscriptionTags += 1;
    });
  });

  if (includeShares || shares.length > 0) {
    shares.forEach((share) => {
      normalizeTagArray(share?.tag).forEach((tag) => {
        const entry = ensureEntry(tag);
        entry.counts.share += 1;
        entry.totalCount += 1;
      });
    });
  }

  files.forEach((file) => {
    normalizeTagArray(file?.tag).forEach((tag) => {
      const entry = ensureEntry(tag);
      entry.counts.file += 1;
      entry.totalCount += 1;
    });
  });

  artifacts.forEach((artifact) => {
    normalizeTagArray(artifact?.tag).forEach((tag) => {
      const entry = ensureEntry(tag);
      entry.counts.artifact += 1;
      entry.totalCount += 1;
    });
  });

  normalizeTagArray(customTags).forEach((tag) => {
    ensureEntry(tag);
  });

  const sortedNames = sortTagsByOrder(Array.from(summaryMap.keys()), tagOrder);
  return sortedNames.map((name) => summaryMap.get(name)!);
};

export const collectCrossModuleTags = ({
  currentModule,
  subs = [],
  collections = [],
  shares = [],
  files = [],
  artifacts = [],
  tagOrder = [],
  customTags = [],
  includeShares = true,
  includeOtherModules = true,
}: TagCollectionSources & {
  currentModule: TagModuleKey;
  includeOtherModules?: boolean;
}): {
  currentTags: string[];
  otherTags: CrossModuleTagOption[];
  allOrderedTags: string[];
} => {
  const summaries = buildTagSummaries({
    subs,
    collections,
    shares,
    files,
    artifacts,
    tagOrder,
    customTags,
    includeShares,
  });

  const currentTagList: string[] = [];
  const otherTags: CrossModuleTagOption[] = [];

  summaries.forEach((summary) => {
    const isUnusedCustomTag =
      summary.totalCount === 0 && summary.counts.subscriptionTags === 0;
    const inCurrent =
      currentModule === "subCol"
        ? summary.counts.subCol > 0 || summary.counts.subscriptionTags > 0
        : summary.counts[currentModule] > 0;

    if (inCurrent || (isUnusedCustomTag && includeOtherModules)) {
      currentTagList.push(summary.name);
      return;
    }

    if (!includeOtherModules) {
      return;
    }

    const modules: TagModuleKey[] = [];
    if (summary.counts.subCol > 0 || summary.counts.subscriptionTags > 0) {
      modules.push("subCol");
    }
    if ((includeShares || shares.length > 0) && summary.counts.share > 0) {
      modules.push("share");
    }
    if (summary.counts.file > 0) {
      modules.push("file");
    }
    if (summary.counts.artifact > 0) {
      modules.push("artifact");
    }

    if (modules.length > 0) {
      otherTags.push({
        label: summary.name,
        value: summary.name,
        modules,
      });
    }
  });

  return {
    currentTags: currentTagList,
    otherTags,
    allOrderedTags: summaries.map((item) => item.name),
  };
};

export function transformTags(value: unknown, change: TagMutation): string[] {
  const tags = normalizeTagArray(value);
  if (change.action === "delete") return tags.filter((tag) => !change.tags.includes(tag));
  const sources = change.action === "rename" ? [change.from] : change.sources;
  const target = change.action === "rename" ? change.to : change.target;
  return [...new Set(tags.map((tag) => (sources.includes(tag) ? target : tag)))];
}

// Update cached lists before refetching. A failed GET must not undo a saved edit.
export function applyTagMutationLocally(data: TagCollectionSources, change: TagMutation) {
  for (const list of [data.subs, data.collections, data.files, data.shares, data.artifacts]) {
    for (const item of list || []) {
      if (item.tag) item.tag = transformTags(item.tag, change);
    }
  }
  for (const collection of data.collections || []) {
    if (collection.subscriptionTags) {
      collection.subscriptionTags = transformTags(collection.subscriptionTags, change);
    }
  }
}

export type TagFilterModule = keyof typeof MODULE_TAG_STORAGE_KEYS;

export function readTagFilter(module: TagFilterModule) {
  const key = MODULE_TAG_STORAGE_KEYS[module];
  return (
    localStorage.getItem(`${key}:v2`) ||
    legacyTagFilter(localStorage.getItem(key), module === "subCol")
  );
}

export function saveTagFilter(module: TagFilterModule, filter: string) {
  const key = MODULE_TAG_STORAGE_KEYS[module];
  localStorage.removeItem(key);
  if (filter === "all") localStorage.removeItem(`${key}:v2`);
  else localStorage.setItem(`${key}:v2`, filter);
}

export const resolveFilterTagAfterMutation = (
  current: string,
  module: TagFilterModule,
  event: TagMutationEvent,
): string => {
  if (module === "archive" || !event.modules.includes(module) || !current.startsWith("tag:")) {
    return current;
  }
  const [next] = transformTags([current.slice(4)], event);
  return next ? customTagValue(next) : "all";
};

export function syncLocalStorageTagFiltersAfterMutation(event: TagMutationEvent) {
  event.modules.forEach((module) => {
    const saved = readTagFilter(module);
    const next = resolveFilterTagAfterMutation(saved, module, event);
    if (next !== saved) saveTagFilter(module, next);
  });
}
