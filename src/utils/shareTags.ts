export interface TagOption {
  label: string;
  value: string;
}

export interface TaggableItem {
  tag?: unknown;
  source?: unknown;
}

export const normalizeTagArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return [
      ...new Set(
        value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean),
      ),
    ];
  }

  if (typeof value === "string") {
    return [
      ...new Set(
        value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ];
  }

  return [];
};

export function normalizeItemTags<T extends { tag?: unknown; subscriptionTags?: unknown }>(
  item: T,
) {
  return {
    ...item,
    tag: normalizeTagArray(item.tag),
    ...("subscriptionTags" in item && {
      subscriptionTags: normalizeTagArray(item.subscriptionTags),
    }),
  };
}

export const stringifyTagInput = (value: unknown): string => {
  return normalizeTagArray(value).join(", ");
};

export const sortTagsByOrder = (tags: string[], tagOrder: string[] = []) => {
  const remaining = new Set(normalizeTagArray(tags));
  const ordered = normalizeTagArray(tagOrder).filter((name) => remaining.delete(name));
  return [...ordered, ...remaining];
};

// Built-in filters have bare values. Only custom labels are prefixed, including
// labels that themselves start with "tag:".
export const customTagValue = (name: string) => `tag:${name}`;

export const legacyTagFilter = (value?: string | null, hasSources = false) => {
  if (!value || value === "all" || value === "untagged") return value || "all";
  if (hasSources && (value === "local" || value === "remote")) return value;
  return customTagValue(value);
};

export const buildTagOptions = (
  items: TaggableItem[],
  labels: { all: string; untagged: string; local?: string; remote?: string },
  tagOrder: string[] = [],
  showUntaggedAlone = false,
): TagOption[] => {
  if (!items.length) return [];
  const names = new Set<string>();
  let untagged = false;
  for (const item of items) {
    const tags = normalizeTagArray(item.tag);
    if (!tags.length) untagged = true;
    tags.forEach((name) => names.add(name));
  }

  const options = [{ label: labels.all, value: "all" }];
  for (const label of sortTagsByOrder([...names], tagOrder)) {
    options.push({ label, value: customTagValue(label) });
  }
  for (const source of ["remote", "local"] as const) {
    if (labels[source] && items.some((item) => item.source === source)) {
      options.push({ label: labels[source], value: source });
    }
  }
  if (untagged && (names.size || showUntaggedAlone)) {
    options.push({ label: labels.untagged, value: "untagged" });
  }
  return options;
};

export const matchesTagFilter = (item: TaggableItem, filter: string) => {
  if (filter === "all") return true;
  if (filter === "remote" || filter === "local") return item.source === filter;
  const tags = normalizeTagArray(item.tag);
  if (filter === "untagged") return tags.length === 0;
  return tags.some((name) => customTagValue(name) === filter);
};

export const groupSharesByType = (shares: Share[]) => {
  return {
    sub: shares.filter((share) => share.type === "sub"),
    col: shares.filter((share) => share.type === "col"),
    file: shares.filter((share) => share.type === "file"),
  };
};
