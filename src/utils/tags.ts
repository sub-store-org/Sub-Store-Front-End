import { normalizeTagArray } from "@/utils/shareTags";

export type TagModuleKey = "subCol" | "share" | "file" | "artifact";
export type BackendTagScope =
  | "subs"
  | "collections"
  | "shares"
  | "files"
  | "artifacts";

export const ALL_TAG_MODULES: TagModuleKey[] = [
  "subCol",
  "share",
  "file",
  "artifact",
];

export const MODULE_TAG_STORAGE_KEYS: Record<TagModuleKey, string> = {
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

export interface TagMutationEvent {
  action: "rename" | "merge" | "delete";
  modules: TagModuleKey[];
  from?: string;
  to?: string;
  sources?: string[];
  target?: string;
  tags?: string[];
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

export const sortTagsByOrder = (
  tags: string[],
  tagOrder: string[] = [],
): string[] => {
  const normalizedTags = normalizeTagArray(tags);
  const normalizedOrder = normalizeTagArray(tagOrder);
  if (normalizedTags.length <= 1 || normalizedOrder.length === 0) {
    return normalizedTags;
  }

  const orderIndex = new Map<string, number>();
  normalizedOrder.forEach((tag, index) => {
    orderIndex.set(tag, index);
  });

  return [...normalizedTags].sort((a, b) => {
    const indexA = orderIndex.has(a) ? orderIndex.get(a)! : Number.POSITIVE_INFINITY;
    const indexB = orderIndex.has(b) ? orderIndex.get(b)! : Number.POSITIVE_INFINITY;
    if (indexA !== indexB) {
      return indexA - indexB;
    }
    return 0;
  });
};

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

export const countAffectedItemsForTags = (
  {
    subs = [],
    collections = [],
    shares = [],
    files = [],
    artifacts = [],
  }: TagCollectionSources,
  targetTags: string[],
  modules: TagModuleKey[] = ALL_TAG_MODULES,
): {
  itemCount: number;
  subscriptionTagRefCount: number;
  moduleCounts: Record<TagModuleKey, number>;
} => {
  const moduleCounts: Record<TagModuleKey, number> = {
    subCol: 0,
    share: 0,
    file: 0,
    artifact: 0,
  };
  const tagSet = new Set(normalizeTagArray(targetTags));
  if (tagSet.size === 0 || modules.length === 0) {
    return { itemCount: 0, subscriptionTagRefCount: 0, moduleCounts };
  }

  const moduleSet = new Set(modules);
  let itemCount = 0;
  let subscriptionTagRefCount = 0;

  const hasMatch = (raw: unknown) =>
    normalizeTagArray(raw).some((tag) => tagSet.has(tag));

  if (moduleSet.has("subCol")) {
    subs.forEach((sub) => {
      if (hasMatch(sub?.tag)) {
        itemCount += 1;
        moduleCounts.subCol += 1;
      }
    });
    collections.forEach((col) => {
      const tagMatched = hasMatch(col?.tag);
      const subTagMatched = hasMatch(col?.subscriptionTags);
      if (subTagMatched) subscriptionTagRefCount += 1;
      if (tagMatched || subTagMatched) {
        itemCount += 1;
        moduleCounts.subCol += 1;
      }
    });
  }

  if (moduleSet.has("share")) {
    shares.forEach((share) => {
      if (hasMatch(share?.tag)) {
        itemCount += 1;
        moduleCounts.share += 1;
      }
    });
  }

  if (moduleSet.has("file")) {
    files.forEach((file) => {
      if (hasMatch(file?.tag)) {
        itemCount += 1;
        moduleCounts.file += 1;
      }
    });
  }

  if (moduleSet.has("artifact")) {
    artifacts.forEach((artifact) => {
      if (hasMatch(artifact?.tag)) {
        itemCount += 1;
        moduleCounts.artifact += 1;
      }
    });
  }

  return { itemCount, subscriptionTagRefCount, moduleCounts };
};

export const resolveFilterTagAfterMutation = (
  currentFilterTag: string,
  pageModule: TagModuleKey,
  event: TagMutationEvent,
): string => {
  if (!event.modules.includes(pageModule)) {
    return currentFilterTag;
  }

  if (event.action === "rename" && event.from && event.to) {
    if (currentFilterTag === event.from) {
      return event.to;
    }
  } else if (event.action === "merge" && event.sources && event.target) {
    if (event.sources.includes(currentFilterTag)) {
      return event.target;
    }
  } else if (event.action === "delete" && event.tags) {
    if (event.tags.includes(currentFilterTag)) {
      return "all";
    }
  }

  return currentFilterTag;
};

export const syncLocalStorageTagFiltersAfterMutation = (
  event: TagMutationEvent,
) => {
  event.modules.forEach((moduleKey) => {
    const storageKey = MODULE_TAG_STORAGE_KEYS[moduleKey];
    if (!storageKey) return;
    const saved = localStorage.getItem(storageKey);
    if (!saved) return;

    const resolved = resolveFilterTagAfterMutation(saved, moduleKey, event);
    if (resolved === "all") {
      localStorage.removeItem(storageKey);
    } else if (resolved !== saved) {
      localStorage.setItem(storageKey, resolved);
    }
  });
};
