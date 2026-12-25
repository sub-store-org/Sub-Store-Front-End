<template>
  <div v-if="loading" class="impact">{{ t("tagManage.preview.loading") }}</div>
  <div v-else-if="failed" class="impact warning">
    {{ t("tagManage.preview.failed") }}
    <button type="button" @click="$emit('retry')">{{ t("tagManage.preview.retry") }}</button>
  </div>
  <div v-else-if="impact" class="impact">
    <div :class="{ warning: deleting }">
      {{
        t(deleting ? "tagManage.deleteDialog.impactSummary" : "tagManage.impactSummary", {
          count: impact.items.length,
        })
      }}
      <span v-if="refs">{{ t("tagManage.impactSubTagRefs", { count: refs }) }}</span>
    </div>
    <div v-if="impact.collections.length" class="warning changes">
      <strong>{{ t("tagManage.preview.membership") }}</strong>
      <div v-for="collection in impact.collections" :key="collection.name" class="collection">
        <strong>{{ collection.name }}</strong>
        <div v-if="collection.added.length">
          {{ t("tagManage.preview.added", { names: collection.added.join(", ") }) }}
        </div>
        <div v-if="collection.removed.length">
          {{ t("tagManage.preview.removed", { names: collection.removed.join(", ") }) }}
        </div>
        <div v-if="collection.shares.length">
          {{
            t("tagManage.preview.shares", {
              count: collection.shares.length,
              names: collection.shares.join(", "),
            })
          }}
        </div>
      </div>
    </div>
    <details v-for="[scope, names] of groups" :key="scope" :open="impact.items.length <= 8">
      <summary>{{ t(scopeLabels[scope]) }} ({{ names.length }})</summary>
      <div v-for="(name, index) in names" :key="index" class="name">{{ name }}</div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { BackendTagScope, TagImpact } from "@/utils/tags";

const props = defineProps<{
  impact: TagImpact | null;
  loading: boolean;
  failed: boolean;
  deleting?: boolean;
}>();
defineEmits(["retry"]);
const { t } = useI18n();
const scopeLabels: Record<BackendTagScope, string> = {
  subs: "tagManage.modules.subCol",
  collections: "tagManage.preview.collections",
  shares: "tagManage.modules.share",
  files: "tagManage.modules.file",
  artifacts: "tagManage.modules.artifact",
};
const refs = computed(
  () => props.impact?.items.filter((item) => item.subscriptionTags).length,
);
const groups = computed(() => {
  const result = new Map<BackendTagScope, string[]>();
  for (const { scope, name } of props.impact?.items || []) {
    if (!result.has(scope)) result.set(scope, []);
    result.get(scope)!.push(name);
  }
  return result;
});
</script>

<style lang="scss" scoped>
.impact {
  max-height: 32vh;
  overflow-y: auto;
  overflow-wrap: anywhere;
  color: var(--second-text-color);
  font-size: 13px;
  line-height: 1.55;
}

.warning {
  color: var(--danger-color);
}

.changes {
  margin: 8px 0;
  padding: 8px 12px;
  border-left: 3px solid currentColor;
  background: var(--card-color);
}

.collection,
details {
  margin-top: 6px;
}

summary {
  cursor: pointer;
  color: var(--primary-text-color);
}

.name {
  padding-left: 16px;
}

button {
  background: none;
  border: 0;
  color: var(--primary-color);
  cursor: pointer;
}
</style>
