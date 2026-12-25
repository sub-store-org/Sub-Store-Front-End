import assert from "node:assert/strict";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

// Use the same TypeScript loader and import alias as the app.
const server = await createServer({
  configFile: false,
  optimizeDeps: { disabled: true },
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
  server: { middlewareMode: true, hmr: false },
});
after(() => server.close());
const { buildTagOptions, customTagValue, matchesTagFilter, normalizeItemTags } =
  await server.ssrLoadModule("/src/utils/shareTags.ts");
const {
  ALL_TAG_MODULES,
  applyTagMutationLocally,
  buildTagSummaries,
  readTagFilter,
  resolveFilterTagAfterMutation,
  saveTagFilter,
  syncLocalStorageTagFiltersAfterMutation,
  transformTags,
} = await server.ssrLoadModule("/src/utils/tags.ts");
const labels = { all: "全部", local: "本地", remote: "远程", untagged: "无标签" };

test("built-ins and same-named custom filters select different records", () => {
  const named = { tag: ["all", "local", "remote", "untagged", "tag:all"] };
  const local = { source: "local" };
  const remote = { source: "remote" };
  const items = [named, local, remote];
  const options = buildTagOptions(items, labels);
  assert.equal(new Set(options.map(({ value }) => value)).size, 9);
  const matches = (value) => items.filter((item) => matchesTagFilter(item, value));
  for (const name of named.tag) assert.deepEqual(matches(customTagValue(name)), [named]);
  assert.deepEqual(matches("local"), [local]);
  assert.deepEqual(matches("remote"), [remote]);
  assert.deepEqual(matches("all"), items);
  assert.deepEqual(matches("untagged"), [local, remote]);
});

test("filters and summaries normalize legacy tags and preserve partial order", () => {
  const subs = [{ tag: " A, B, A " }, { tag: ["C", "A"] }];
  assert.deepEqual(
    normalizeItemTags({ name: "one", tag: " A, B, A ", subscriptionTags: "B, C" }),
    { name: "one", tag: ["A", "B"], subscriptionTags: ["B", "C"] },
  );
  const tagOrder = ["missing", "C", "B", "C"];
  assert.deepEqual(
    buildTagOptions(subs, labels, tagOrder).map((o) => o.label),
    ["全部", "C", "B", "A"],
  );
  const summaries = buildTagSummaries({
    subs,
    tagOrder,
    collections: [{ subscriptionTags: " A, A " }],
  });
  assert.deepEqual(
    summaries.map((s) => s.name),
    ["C", "B", "A"],
  );
  assert.equal(summaries[2].counts.subscriptionTags, 1);
  assert.equal(summaries[2].totalCount, 2);
});

test("mutations preserve unsaved tags and update both collection fields even if refetch fails", () => {
  const collections = [{ tag: ["A", "B"], subscriptionTags: "A, C, B" }];
  const data = {
    subs: [{ tag: "A" }],
    collections,
    shares: [{ tag: ["A"] }],
    files: [{ tag: ["B"] }],
    artifacts: [{ tag: ["A"] }],
  };
  const merge = { action: "merge", sources: ["A", "C"], target: "B" };
  assert.deepEqual(transformTags("A, draft, C, B", merge), ["B", "draft"]);
  applyTagMutationLocally(data, merge);
  for (const [item] of Object.values(data)) assert.deepEqual(item.tag, ["B"]);
  assert.deepEqual(collections[0].subscriptionTags, ["B"]);
  applyTagMutationLocally(data, { action: "rename", from: "B", to: "remote" });
  assert.deepEqual(collections[0], { tag: ["remote"], subscriptionTags: ["remote"] });
  applyTagMutationLocally(data, { action: "delete", tags: ["remote"] });
  assert.deepEqual(collections[0], { tag: [], subscriptionTags: [] });
});

test("stored filters survive rename and merge, without changing built-ins or archived tags", (t) => {
  const storage = new Map([
    ["sub-tag", "old"],
    ["file-tag", "local"],
    ["share-tag", "tag:old"],
    ["archive-tag", "old"],
  ]);
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  });
  const modules = ALL_TAG_MODULES;
  assert.equal(readTagFilter("file"), customTagValue("local"));
  assert.equal(readTagFilter("share"), customTagValue("tag:old"));
  for (const module of modules) saveTagFilter(module, customTagValue("old"));
  syncLocalStorageTagFiltersAfterMutation({
    action: "rename",
    from: "old",
    to: "local",
    modules,
  });
  for (const module of modules) assert.equal(readTagFilter(module), customTagValue("local"));
  const merge = { action: "merge", sources: ["local"], target: "all", modules };
  assert.equal(resolveFilterTagAfterMutation("local", "subCol", merge), "local");
  syncLocalStorageTagFiltersAfterMutation(merge);
  for (const module of modules) assert.equal(readTagFilter(module), customTagValue("all"));
  syncLocalStorageTagFiltersAfterMutation({ action: "delete", tags: ["all"], modules });
  for (const module of modules) assert.equal(readTagFilter(module), "all");
  assert.equal(readTagFilter("archive"), customTagValue("old"));
});
