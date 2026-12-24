<template>
  <nut-popup
    v-model:visible="isVisible"
    pop-class="tag-manager-popup"
    position="bottom"
    :style="{
      height: '88%',
      padding: '18px 14px 0 14px',
      backgroundColor: 'var(--background-color)',
    }"
    :lock-scroll="true"
    :safe-area-inset-bottom="true"
    close-icon="close-little"
    z-index="11100"
    closeable
    round
    @close="handleClose"
  >
    <div class="tag-manager-shell">
      <div class="popup-header">
        <div class="popup-title">{{ t("tagManage.title") }}</div>
        <div class="popup-subtitle">{{ t("tagManage.subtitle") }}</div>
      </div>

      <div v-if="!supportsTagBatchApi" class="legacy-notice">
        <nut-icon name="tips" size="14" />
        <span>{{ t("tagManage.legacyBackendTip") }}</span>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <nut-input
            v-model.trim="keyword"
            class="search-input"
            :placeholder="t('tagManage.searchPlaceholder')"
            type="text"
            input-align="left"
            clearable
            @clear="keyword = ''"
          />
        </div>
        <div class="toolbar-actions">
          <nut-button
            size="small"
            type="primary"
            :disabled="isSubmitting"
            @click="toggleCreateBar"
          >
            <font-awesome-icon icon="fa-solid fa-plus" class="btn-icon" />
            {{ t("tagManage.createBtn") }}
          </nut-button>
          <nut-button
            size="small"
            plain
            type="primary"
            :disabled="!supportsTagBatchApi || summaries.length < 2 || isSubmitting"
            @click="openMergePopup()"
          >
            <font-awesome-icon icon="fa-solid fa-code-merge" class="btn-icon" />
            {{ t("tagManage.mergeBtn") }}
          </nut-button>
          <nut-button
            v-if="hasCustomOrder"
            size="small"
            plain
            type="default"
            :disabled="isSubmitting"
            @click="confirmResetOrder"
          >
            {{ t("tagManage.resetOrderBtn") }}
          </nut-button>
        </div>
      </div>

      <div v-if="createBarVisible" class="create-bar">
        <div class="create-input-row">
          <nut-input
            v-model.trim="newTagName"
            class="create-input"
            :placeholder="t('tagManage.createPlaceholder')"
            :autofocus="true"
            max-length="30"
            type="text"
            input-align="left"
            clearable
            @keyup.enter="submitCreateTag"
          />
          <nut-button
            size="small"
            type="primary"
            :disabled="!canSubmitCreate || isSubmitting"
            :loading="isSubmitting"
            @click="submitCreateTag"
          >
            {{ t("tagManage.createConfirmBtn") }}
          </nut-button>
        </div>
        <div v-if="createError" class="create-error">{{ createError }}</div>
      </div>

      <div v-if="keyword && summaries.length > 0" class="sort-disabled-tip">
        {{ t("tagManage.searchSortTip") }}
      </div>
      <div v-else-if="summaries.length > 1" class="sort-tip">
        {{ t("tagManage.dragSortTip") }}
      </div>

      <div class="popup-body">
        <div v-if="summaries.length === 0" class="empty-state">
          <font-awesome-icon icon="fa-solid fa-tags" class="empty-icon" />
          <p class="empty-title">{{ t("tagManage.emptyTitle") }}</p>
          <p class="empty-desc">{{ t("tagManage.emptyDesc") }}</p>
        </div>

        <div v-else-if="filteredSummaries.length === 0" class="empty-state">
          <p class="empty-title">{{ t("tagManage.noMatch") }}</p>
        </div>

        <draggable
          v-else-if="!keyword"
          v-model="draggableItems"
          class="tag-card-list"
          item-key="name"
          handle=".tag-drag-handle"
          animation="200"
          :disabled="isSubmitting"
          :force-fallback="true"
          :scroll="true"
          :scroll-sensitivity="160"
          :scroll-speed="8"
          @start="onDragStart"
          @end="onDragEnd"
        >
          <template #item="{ element }">
            <div class="tag-card">
              <div
                class="tag-drag-handle"
                :title="t('tagManage.dragHandleTitle')"
              >
                <font-awesome-icon icon="fa-solid fa-grip" />
              </div>

              <div class="tag-info">
                <div class="tag-name-row">
                  <span class="tag-name">{{ element.name }}</span>
                  <span class="tag-total-count">
                    {{ t("tagManage.itemCount", { count: element.totalCount }) }}
                  </span>
                </div>
                <div class="tag-module-badges">
                  <span
                    v-for="badge in getModuleBadges(element)"
                    :key="badge.key"
                    class="module-badge"
                    :class="{ 'is-current-module': badge.key === defaultModule }"
                  >
                    {{ badge.label }} {{ badge.count }}
                  </span>
                  <span
                    v-if="element.counts.subscriptionTags > 0"
                    class="module-badge is-ref-badge"
                  >
                    {{
                      t("tagManage.subscriptionTagRefBadge", {
                        count: element.counts.subscriptionTags,
                      })
                    }}
                  </span>
                  <span
                    v-if="
                      getModuleBadges(element).length === 0 &&
                      element.counts.subscriptionTags === 0
                    "
                    class="module-badge is-unused-badge"
                  >
                    {{ t("tagManage.unusedBadge") }}
                  </span>
                </div>
              </div>

              <div class="tag-actions">
                <button
                  type="button"
                  class="icon-action-btn"
                  :disabled="!supportsTagBatchApi || isSubmitting"
                  :title="t('tagManage.renameBtn')"
                  @click="openRenamePopup(element)"
                >
                  <font-awesome-icon icon="fa-solid fa-pen-to-square" />
                </button>
                <button
                  type="button"
                  class="icon-action-btn is-danger"
                  :disabled="!supportsTagBatchApi || isSubmitting"
                  :title="t('tagManage.deleteBtn')"
                  @click="openDeletePopup(element)"
                >
                  <font-awesome-icon icon="fa-solid fa-trash-can" />
                </button>
              </div>
            </div>
          </template>
        </draggable>

        <div v-else class="tag-card-list">
          <div
            v-for="element in filteredSummaries"
            :key="element.name"
            class="tag-card"
          >
            <div class="tag-info">
              <div class="tag-name-row">
                <span class="tag-name">{{ element.name }}</span>
                <span class="tag-total-count">
                  {{ t("tagManage.itemCount", { count: element.totalCount }) }}
                </span>
              </div>
              <div class="tag-module-badges">
                <span
                  v-for="badge in getModuleBadges(element)"
                  :key="badge.key"
                  class="module-badge"
                  :class="{ 'is-current-module': badge.key === defaultModule }"
                >
                  {{ badge.label }} {{ badge.count }}
                </span>
                <span
                  v-if="element.counts.subscriptionTags > 0"
                  class="module-badge is-ref-badge"
                >
                  {{
                    t("tagManage.subscriptionTagRefBadge", {
                      count: element.counts.subscriptionTags,
                    })
                  }}
                </span>
                <span
                  v-if="
                    getModuleBadges(element).length === 0 &&
                    element.counts.subscriptionTags === 0
                  "
                  class="module-badge is-unused-badge"
                >
                  {{ t("tagManage.unusedBadge") }}
                </span>
              </div>
            </div>

            <div class="tag-actions">
              <button
                type="button"
                class="icon-action-btn"
                :disabled="!supportsTagBatchApi || isSubmitting"
                :title="t('tagManage.renameBtn')"
                @click="openRenamePopup(element)"
              >
                <font-awesome-icon icon="fa-solid fa-pen-to-square" />
              </button>
              <button
                type="button"
                class="icon-action-btn is-danger"
                :disabled="!supportsTagBatchApi || isSubmitting"
                :title="t('tagManage.deleteBtn')"
                @click="openDeletePopup(element)"
              >
                <font-awesome-icon icon="fa-solid fa-trash-can" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </nut-popup>

  <!-- 重命名子弹窗 -->
  <nut-popup
    v-model:visible="renameVisible"
    pop-class="tag-action-popup"
    position="bottom"
    :style="{
      maxHeight: '85vh',
      padding: '16px 16px 18px 16px',
      boxSizing: 'border-box',
      backgroundColor: 'var(--background-color)',
    }"
    :lock-scroll="true"
    :safe-area-inset-bottom="true"
    close-icon="close-little"
    z-index="11300"
    closeable
    round
  >
    <div class="action-popup-shell">
      <div class="action-title">{{ t("tagManage.renameDialog.title") }}</div>
      <div class="action-field">
        <div class="field-label">{{ t("tagManage.renameDialog.sourceLabel") }}</div>
        <div class="readonly-tag-pill">{{ renameSource }}</div>
      </div>

      <div class="action-field">
        <div class="field-label">{{ t("tagManage.renameDialog.targetLabel") }}</div>
        <nut-input
          v-model.trim="renameTarget"
          class="action-input"
          :placeholder="t('tagManage.renameDialog.targetPlaceholder')"
          max-length="30"
          type="text"
          clearable
          @keyup.enter="submitRename"
        />
        <div v-if="renameError" class="field-error">{{ renameError }}</div>
        <div v-else-if="renameWillMergeHint" class="field-hint">
          {{ t("tagManage.renameDialog.mergeHint") }}
        </div>
      </div>

      <div class="action-field">
        <div class="impact-summary">
          {{
            t("tagManage.impactSummary", {
              count: renameImpact.itemCount,
            })
          }}
          <span v-if="renameImpact.subscriptionTagRefCount > 0">
            {{
              t("tagManage.impactSubTagRefs", {
                count: renameImpact.subscriptionTagRefCount,
              })
            }}
          </span>
        </div>
        <div
          v-if="getImpactModuleBadges(renameImpact.moduleCounts).length > 0"
          class="impact-module-badges"
        >
          <span
            v-for="badge in getImpactModuleBadges(renameImpact.moduleCounts)"
            :key="badge.key"
            class="module-badge"
          >
            {{ badge.label }} {{ badge.count }}
          </span>
        </div>
      </div>

      <div class="action-footer">
        <nut-button plain type="default" size="small" @click="renameVisible = false">
          {{ t("tagManage.cancel") }}
        </nut-button>
        <nut-button
          type="primary"
          size="small"
          :disabled="!canSubmitRename || isSubmitting"
          :loading="isSubmitting"
          @click="submitRename"
        >
          {{ t("tagManage.confirm") }}
        </nut-button>
      </div>
    </div>
  </nut-popup>

  <!-- 合并标签子弹窗 -->
  <nut-popup
    v-model:visible="mergeVisible"
    pop-class="tag-action-popup"
    position="bottom"
    :style="{
      maxHeight: '85vh',
      padding: '16px 16px 18px 16px',
      boxSizing: 'border-box',
      backgroundColor: 'var(--background-color)',
    }"
    :lock-scroll="true"
    :safe-area-inset-bottom="true"
    close-icon="close-little"
    z-index="11300"
    closeable
    round
  >
    <div class="action-popup-shell">
      <div class="action-title">{{ t("tagManage.mergeDialog.title") }}</div>

      <div class="action-field">
        <div class="field-label">{{ t("tagManage.mergeDialog.sourcesLabel") }}</div>
        <div class="selectable-tag-pool">
          <button
            v-for="item in summaries"
            :key="item.name"
            type="button"
            class="select-tag-chip"
            :class="{ active: mergeSources.includes(item.name) }"
            @click="toggleMergeSource(item.name)"
          >
            <span>{{ item.name }}</span>
            <span class="chip-count">{{ item.totalCount }}</span>
          </button>
        </div>
      </div>

      <div class="action-field">
        <div class="field-label">{{ t("tagManage.mergeDialog.targetLabel") }}</div>
        <nut-input
          v-model.trim="mergeTarget"
          class="action-input"
          :placeholder="t('tagManage.mergeDialog.targetPlaceholder')"
          max-length="30"
          type="text"
          clearable
        />
        <div v-if="mergeSources.length > 0" class="quick-target-row">
          <span class="quick-target-label">{{ t("tagManage.mergeDialog.quickPick") }}</span>
          <button
            v-for="src in mergeSources"
            :key="src"
            type="button"
            class="quick-target-chip"
            :class="{ active: mergeTarget === src }"
            @click="mergeTarget = src"
          >
            {{ src }}
          </button>
        </div>
        <div v-if="mergeError" class="field-error">{{ mergeError }}</div>
        <div v-else-if="mergeNeedMoreHint" class="field-muted-hint">
          {{ t("tagManage.validation.needDistinctSource") }}
        </div>
      </div>

      <div class="action-field">
        <div class="impact-summary">
          {{
            t("tagManage.impactSummary", {
              count: mergeImpact.itemCount,
            })
          }}
          <span v-if="mergeImpact.subscriptionTagRefCount > 0">
            {{
              t("tagManage.impactSubTagRefs", {
                count: mergeImpact.subscriptionTagRefCount,
              })
            }}
          </span>
        </div>
        <div
          v-if="getImpactModuleBadges(mergeImpact.moduleCounts).length > 0"
          class="impact-module-badges"
        >
          <span
            v-for="badge in getImpactModuleBadges(mergeImpact.moduleCounts)"
            :key="badge.key"
            class="module-badge"
          >
            {{ badge.label }} {{ badge.count }}
          </span>
        </div>
      </div>

      <div class="action-footer">
        <nut-button plain type="default" size="small" @click="mergeVisible = false">
          {{ t("tagManage.cancel") }}
        </nut-button>
        <nut-button
          type="primary"
          size="small"
          :disabled="!canSubmitMerge || isSubmitting"
          :loading="isSubmitting"
          @click="submitMerge"
        >
          {{ t("tagManage.mergeDialog.confirmBtn") }}
        </nut-button>
      </div>
    </div>
  </nut-popup>

  <!-- 删除标签子弹窗 -->
  <nut-popup
    v-model:visible="deleteVisible"
    pop-class="tag-action-popup"
    position="bottom"
    :style="{
      maxHeight: '85vh',
      padding: '16px 16px 18px 16px',
      boxSizing: 'border-box',
      backgroundColor: 'var(--background-color)',
    }"
    :lock-scroll="true"
    :safe-area-inset-bottom="true"
    close-icon="close-little"
    z-index="11300"
    closeable
    round
  >
    <div class="action-popup-shell">
      <div class="action-title">{{ t("tagManage.deleteDialog.title") }}</div>
      <div class="action-field">
        <div class="field-label">{{ t("tagManage.deleteDialog.targetLabel") }}</div>
        <div class="readonly-tag-pill is-danger">{{ deleteTarget }}</div>
      </div>

      <div class="action-field">
        <div class="impact-summary is-danger-text">
          {{
            t("tagManage.deleteDialog.impactSummary", {
              count: deleteImpact.itemCount,
            })
          }}
          <span v-if="deleteImpact.subscriptionTagRefCount > 0">
            {{
              t("tagManage.impactSubTagRefs", {
                count: deleteImpact.subscriptionTagRefCount,
              })
            }}
          </span>
        </div>
        <div
          v-if="getImpactModuleBadges(deleteImpact.moduleCounts).length > 0"
          class="impact-module-badges"
        >
          <span
            v-for="badge in getImpactModuleBadges(deleteImpact.moduleCounts)"
            :key="badge.key"
            class="module-badge"
          >
            {{ badge.label }} {{ badge.count }}
          </span>
        </div>
      </div>

      <div class="action-footer">
        <nut-button plain type="default" size="small" @click="deleteVisible = false">
          {{ t("tagManage.cancel") }}
        </nut-button>
        <nut-button
          type="danger"
          size="small"
          :disabled="isSubmitting"
          :loading="isSubmitting"
          @click="submitDelete"
        >
          {{ t("tagManage.deleteDialog.confirmBtn") }}
        </nut-button>
      </div>
    </div>
  </nut-popup>

  <!-- 重置排序确认子弹窗 -->
  <nut-popup
    v-model:visible="resetOrderVisible"
    pop-class="tag-action-popup"
    position="bottom"
    :style="{
      maxHeight: '85vh',
      padding: '16px 16px 18px 16px',
      boxSizing: 'border-box',
      backgroundColor: 'var(--background-color)',
    }"
    :lock-scroll="true"
    :safe-area-inset-bottom="true"
    close-icon="close-little"
    z-index="11300"
    closeable
    round
  >
    <div class="action-popup-shell">
      <div class="action-title">{{ t("tagManage.resetOrderDialog.title") }}</div>
      <div class="impact-summary">{{ t("tagManage.resetOrderDialog.content") }}</div>
      <div class="action-footer">
        <nut-button plain type="default" size="small" @click="resetOrderVisible = false">
          {{ t("tagManage.cancel") }}
        </nut-button>
        <nut-button
          type="primary"
          size="small"
          :disabled="isSubmitting"
          :loading="isSubmitting"
          @click="submitResetOrder"
        >
          {{ t("tagManage.confirm") }}
        </nut-button>
      </div>
    </div>
  </nut-popup>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import draggable from "vuedraggable";

import { useTagsApi } from "@/api/tags";
import { useBackend } from "@/hooks/useBackend";
import { useAppNotifyStore } from "@/store/appNotify";
import { useArtifactsStore } from "@/store/artifacts";
import { useSettingsStore } from "@/store/settings";
import { useSubsStore } from "@/store/subs";
import {
  ALL_TAG_MODULES,
  buildTagSummaries,
  countAffectedItemsForTags,
  syncLocalStorageTagFiltersAfterMutation,
  type TagModuleKey,
  type TagMutationEvent,
  type TagSummaryItem,
} from "@/utils/tags";

const props = defineProps<{
  visible: boolean;
  defaultModule?: TagModuleKey;
}>();

const emit = defineEmits<{
  (e: "update:visible", value: boolean): void;
  (e: "mutated", event: TagMutationEvent): void;
}>();

const { t } = useI18n();
const tagsApi = useTagsApi();
const { env } = useBackend();
const { showNotify } = useAppNotifyStore();
const subsStore = useSubsStore();
const artifactsStore = useArtifactsStore();
const settingsStore = useSettingsStore();

const { subs, collections, shares, files } = storeToRefs(subsStore);
const { artifacts } = storeToRefs(artifactsStore);
const { tagOrder, customTags } = storeToRefs(settingsStore);

const isVisible = computed({
  get: () => props.visible,
  set: (value: boolean) => emit("update:visible", value),
});

const keyword = ref("");
const isSubmitting = ref(false);
const isDragging = ref(false);
const dragStartNames = ref<string[]>([]);

const shareModuleAvailable = computed(() => {
  return Boolean(env.value?.feature?.share) || shares.value.length > 0;
});

const supportsTagBatchApi = computed(() => {
  return Boolean(env.value?.feature?.tags);
});

const availableModules = computed<TagModuleKey[]>(() => {
  const modules: TagModuleKey[] = ["subCol"];
  if (shareModuleAvailable.value) {
    modules.push("share");
  }
  modules.push("file", "artifact");
  return modules;
});

const hasCustomOrder = computed(() => {
  return (tagOrder.value || []).length > 0;
});

const summaries = computed<TagSummaryItem[]>(() => {
  return buildTagSummaries({
    subs: subs.value,
    collections: collections.value,
    shares: shares.value,
    files: files.value,
    artifacts: artifacts.value,
    tagOrder: tagOrder.value || [],
    customTags: customTags.value || [],
    includeShares: shareModuleAvailable.value,
  });
});

const draggableItems = ref<TagSummaryItem[]>([]);

watch(
  summaries,
  (next) => {
    if (!isDragging.value) {
      draggableItems.value = [...next];
    }
  },
  { immediate: true },
);

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      keyword.value = "";
      createBarVisible.value = false;
      newTagName.value = "";
      draggableItems.value = [...summaries.value];
    }
  },
);

const filteredSummaries = computed(() => {
  const query = keyword.value.trim().toLowerCase();
  if (!query) return summaries.value;
  return summaries.value.filter((item) =>
    item.name.toLowerCase().includes(query),
  );
});

const getModuleLabel = (moduleKey: TagModuleKey) => {
  return t(`tagManage.modules.${moduleKey}`);
};

const getModuleBadges = (item: TagSummaryItem) => {
  const badges: Array<{ key: TagModuleKey; label: string; count: number }> = [];
  if (item.counts.subCol > 0) {
    badges.push({
      key: "subCol",
      label: getModuleLabel("subCol"),
      count: item.counts.subCol,
    });
  }
  if (shareModuleAvailable.value && item.counts.share > 0) {
    badges.push({
      key: "share",
      label: getModuleLabel("share"),
      count: item.counts.share,
    });
  }
  if (item.counts.file > 0) {
    badges.push({
      key: "file",
      label: getModuleLabel("file"),
      count: item.counts.file,
    });
  }
  if (item.counts.artifact > 0) {
    badges.push({
      key: "artifact",
      label: getModuleLabel("artifact"),
      count: item.counts.artifact,
    });
  }
  return badges;
};

const getImpactModuleBadges = (moduleCounts: Record<TagModuleKey, number>) => {
  const badges: Array<{ key: TagModuleKey; label: string; count: number }> = [];
  availableModules.value.forEach((mod) => {
    const count = moduleCounts[mod] || 0;
    if (count > 0) {
      badges.push({
        key: mod,
        label: getModuleLabel(mod),
        count,
      });
    }
  });
  return badges;
};

const onDragStart = () => {
  isDragging.value = true;
  dragStartNames.value = draggableItems.value.map((item) => item.name);
};

const onDragEnd = async () => {
  isDragging.value = false;
  const nextNames = draggableItems.value.map((item) => item.name);
  const unchanged =
    nextNames.length === dragStartNames.value.length &&
    nextNames.every((name, index) => name === dragStartNames.value[index]);

  if (unchanged) {
    return;
  }

  isSubmitting.value = true;
  try {
    const ok = await settingsStore.changeTagOrder(nextNames, {
      notifySuccess: true,
    });
    if (!ok) {
      draggableItems.value = [...summaries.value];
    }
  } finally {
    isSubmitting.value = false;
  }
};

const resetOrderVisible = ref(false);

const confirmResetOrder = () => {
  resetOrderVisible.value = true;
};

const submitResetOrder = async () => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const ok = await settingsStore.changeTagOrder([], { notifySuccess: true });
    if (ok) {
      resetOrderVisible.value = false;
    }
  } finally {
    isSubmitting.value = false;
  }
};

const refreshAllTagStores = async () => {
  await Promise.all([
    subsStore.fetchSubsData(),
    artifactsStore.fetchArtifactsData(),
  ]);
};

const getApiErrorMessage = (error: any, fallback: string) => {
  const status = error?.response?.status;
  if (status === 404 || status === 405) {
    return t("tagManage.legacyBackendTip");
  }
  return error?.response?.data?.error?.message || fallback;
};

// --- 新建 ---
const createBarVisible = ref(false);
const newTagName = ref("");

const toggleCreateBar = () => {
  createBarVisible.value = !createBarVisible.value;
  if (createBarVisible.value) {
    newTagName.value = "";
  }
};

const createError = computed(() => {
  const value = newTagName.value.trim();
  if (!value) return "";
  if (value.includes(",")) {
    return t("tagManage.validation.noComma");
  }
  if (summaries.value.some((item) => item.name === value)) {
    return t("tagManage.validation.duplicateTag");
  }
  return "";
});

const canSubmitCreate = computed(() => {
  return Boolean(newTagName.value.trim()) && !createError.value;
});

const submitCreateTag = async () => {
  if (!canSubmitCreate.value || isSubmitting.value) return;
  const name = newTagName.value.trim();

  isSubmitting.value = true;
  try {
    if (supportsTagBatchApi.value) {
      const res = await tagsApi.createTag(name);
      if (res?.data?.status === "success") {
        if (Array.isArray(res.data.data?.customTags)) {
          settingsStore.setCustomTagsLocal(res.data.data.customTags);
        }
        if (Array.isArray(res.data.data?.tagOrder)) {
          settingsStore.setTagOrderLocal(res.data.data.tagOrder);
        }
        newTagName.value = "";
        showNotify({
          type: "success",
          title: t("tagManage.notify.createSucceed"),
        });
      } else {
        showNotify({
          type: "danger",
          title:
            res?.data?.error?.message || t("tagManage.notify.createFailed"),
        });
      }
    } else {
      const nextCustomTags = [...(customTags.value || []), name];
      const nextTagOrder =
        (tagOrder.value || []).length > 0
          ? [...(tagOrder.value || []), name]
          : undefined;
      const ok = await settingsStore.changeCustomTags(nextCustomTags, {
        tagOrder: nextTagOrder,
        notifySuccess: true,
      });
      if (ok) {
        newTagName.value = "";
      }
    }
  } catch (error) {
    showNotify({
      type: "danger",
      title: getApiErrorMessage(error, t("tagManage.notify.createFailed")),
    });
  } finally {
    isSubmitting.value = false;
  }
};

// --- 重命名 ---
const renameVisible = ref(false);
const renameSource = ref("");
const renameTarget = ref("");

const openRenamePopup = (item: TagSummaryItem) => {
  renameSource.value = item.name;
  renameTarget.value = item.name;
  renameVisible.value = true;
};

const renameError = computed(() => {
  const value = renameTarget.value.trim();
  if (!value) return "";
  if (value.includes(",")) {
    return t("tagManage.validation.noComma");
  }
  return "";
});

const renameWillMergeHint = computed(() => {
  const value = renameTarget.value.trim();
  if (!value || value === renameSource.value || renameError.value) {
    return false;
  }
  return summaries.value.some((item) => item.name === value);
});

const renameImpact = computed(() => {
  return countAffectedItemsForTags(
    {
      subs: subs.value,
      collections: collections.value,
      shares: shares.value,
      files: files.value,
      artifacts: artifacts.value,
    },
    [renameSource.value],
    availableModules.value,
  );
});

const canSubmitRename = computed(() => {
  const value = renameTarget.value.trim();
  return Boolean(value) && value !== renameSource.value && !renameError.value;
});

const submitRename = async () => {
  if (!canSubmitRename.value || isSubmitting.value) return;
  const from = renameSource.value;
  const to = renameTarget.value.trim();

  isSubmitting.value = true;
  try {
    const res = await tagsApi.renameTag({ from, to });
    if (res?.data?.status === "success") {
      if (Array.isArray(res.data.data?.tagOrder)) {
        settingsStore.setTagOrderLocal(res.data.data.tagOrder);
      }
      if (Array.isArray(res.data.data?.customTags)) {
        settingsStore.setCustomTagsLocal(res.data.data.customTags);
      }
      await refreshAllTagStores();
      const event: TagMutationEvent = {
        action: "rename",
        modules: [...ALL_TAG_MODULES],
        from,
        to,
      };
      syncLocalStorageTagFiltersAfterMutation(event);
      emit("mutated", event);
      renameVisible.value = false;
      const updatedCount = res.data.data?.totalUpdated ?? 0;
      showNotify({
        type: "success",
        title:
          updatedCount > 0
            ? t("tagManage.notify.renameSucceed", { count: updatedCount })
            : t("tagManage.notify.renameSucceedNoItems"),
      });
    } else {
      showNotify({
        type: "danger",
        title:
          res?.data?.error?.message || t("tagManage.notify.renameFailed"),
      });
    }
  } catch (error) {
    showNotify({
      type: "danger",
      title: getApiErrorMessage(error, t("tagManage.notify.renameFailed")),
    });
  } finally {
    isSubmitting.value = false;
  }
};

// --- 合并 ---
const mergeVisible = ref(false);
const mergeSources = ref<string[]>([]);
const mergeTarget = ref("");

const openMergePopup = () => {
  mergeSources.value = [];
  mergeTarget.value = "";
  mergeVisible.value = true;
};

const toggleMergeSource = (tagName: string) => {
  const index = mergeSources.value.indexOf(tagName);
  if (index >= 0) {
    mergeSources.value.splice(index, 1);
  } else {
    mergeSources.value.push(tagName);
    if (!mergeTarget.value) {
      mergeTarget.value = tagName;
    }
  }
};

const effectiveMergeSources = computed(() => {
  const target = mergeTarget.value.trim();
  return mergeSources.value.filter((tag) => tag !== target);
});

const mergeError = computed(() => {
  const target = mergeTarget.value.trim();
  if (target.includes(",")) {
    return t("tagManage.validation.noComma");
  }
  return "";
});

const mergeNeedMoreHint = computed(() => {
  const target = mergeTarget.value.trim();
  return (
    mergeSources.value.length > 0 &&
    Boolean(target) &&
    !mergeError.value &&
    effectiveMergeSources.value.length === 0
  );
});

const mergeImpact = computed(() => {
  return countAffectedItemsForTags(
    {
      subs: subs.value,
      collections: collections.value,
      shares: shares.value,
      files: files.value,
      artifacts: artifacts.value,
    },
    effectiveMergeSources.value,
    availableModules.value,
  );
});

const canSubmitMerge = computed(() => {
  const target = mergeTarget.value.trim();
  return (
    Boolean(target) &&
    !mergeError.value &&
    effectiveMergeSources.value.length > 0
  );
});

const submitMerge = async () => {
  if (!canSubmitMerge.value || isSubmitting.value) return;
  const sources = [...effectiveMergeSources.value];
  const target = mergeTarget.value.trim();

  isSubmitting.value = true;
  try {
    const res = await tagsApi.mergeTags({ sources, target });
    if (res?.data?.status === "success") {
      if (Array.isArray(res.data.data?.tagOrder)) {
        settingsStore.setTagOrderLocal(res.data.data.tagOrder);
      }
      if (Array.isArray(res.data.data?.customTags)) {
        settingsStore.setCustomTagsLocal(res.data.data.customTags);
      }
      await refreshAllTagStores();
      const event: TagMutationEvent = {
        action: "merge",
        modules: [...ALL_TAG_MODULES],
        sources,
        target,
      };
      syncLocalStorageTagFiltersAfterMutation(event);
      emit("mutated", event);
      mergeVisible.value = false;
      const updatedCount = res.data.data?.totalUpdated ?? 0;
      showNotify({
        type: "success",
        title:
          updatedCount > 0
            ? t("tagManage.notify.mergeSucceed", { count: updatedCount })
            : t("tagManage.notify.mergeSucceedNoItems"),
      });
    } else {
      showNotify({
        type: "danger",
        title: res?.data?.error?.message || t("tagManage.notify.mergeFailed"),
      });
    }
  } catch (error) {
    showNotify({
      type: "danger",
      title: getApiErrorMessage(error, t("tagManage.notify.mergeFailed")),
    });
  } finally {
    isSubmitting.value = false;
  }
};

// --- 删除 ---
const deleteVisible = ref(false);
const deleteTarget = ref("");

const openDeletePopup = (item: TagSummaryItem) => {
  deleteTarget.value = item.name;
  deleteVisible.value = true;
};

const deleteImpact = computed(() => {
  return countAffectedItemsForTags(
    {
      subs: subs.value,
      collections: collections.value,
      shares: shares.value,
      files: files.value,
      artifacts: artifacts.value,
    },
    [deleteTarget.value],
    availableModules.value,
  );
});

const submitDelete = async () => {
  if (isSubmitting.value) return;
  const target = deleteTarget.value;

  isSubmitting.value = true;
  try {
    const res = await tagsApi.deleteTags({ tags: [target] });
    if (res?.data?.status === "success") {
      if (Array.isArray(res.data.data?.tagOrder)) {
        settingsStore.setTagOrderLocal(res.data.data.tagOrder);
      }
      if (Array.isArray(res.data.data?.customTags)) {
        settingsStore.setCustomTagsLocal(res.data.data.customTags);
      }
      await refreshAllTagStores();
      const event: TagMutationEvent = {
        action: "delete",
        modules: [...ALL_TAG_MODULES],
        tags: [target],
      };
      syncLocalStorageTagFiltersAfterMutation(event);
      emit("mutated", event);
      deleteVisible.value = false;
      const updatedCount = res.data.data?.totalUpdated ?? 0;
      showNotify({
        type: "success",
        title:
          updatedCount > 0
            ? t("tagManage.notify.deleteSucceed", { count: updatedCount })
            : t("tagManage.notify.deleteSucceedNoItems"),
      });
    } else {
      showNotify({
        type: "danger",
        title:
          res?.data?.error?.message || t("tagManage.notify.deleteFailed"),
      });
    }
  } catch (error) {
    showNotify({
      type: "danger",
      title: getApiErrorMessage(error, t("tagManage.notify.deleteFailed")),
    });
  } finally {
    isSubmitting.value = false;
  }
};

const handleClose = () => {
  isVisible.value = false;
};
</script>

<style lang="scss" scoped>
.tag-manager-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 720px;
  margin: 0 auto;
}

.popup-header {
  text-align: center;
  padding-bottom: 10px;
  .popup-title {
    color: var(--primary-text-color);
    font-size: 18px;
    font-weight: bold;
  }
  .popup-subtitle {
    margin-top: 4px;
    color: var(--comment-text-color);
    font-size: 12px;
  }
}

.legacy-notice {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  margin-bottom: 10px;
  border-radius: 10px;
  background: var(--card-color);
  color: var(--second-text-color);
  font-size: 12px;
  line-height: 1.4;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;

  .search-box {
    flex: 1 1 180px;
    min-width: 0;
    .search-input {
      background: var(--card-color);
      border-radius: 10px;
      padding: 6px 10px;
    }
  }

  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    .btn-icon {
      margin-right: 4px;
    }
  }
}

.sort-tip,
.sort-disabled-tip {
  font-size: 12px;
  color: var(--comment-text-color);
  margin-bottom: 8px;
  padding: 0 2px;
}

.create-bar {
  margin-bottom: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;

  .create-input-row {
    display: flex;
    align-items: center;
    gap: 8px;

    .create-input {
      flex: 1;
      min-width: 0;
      background: var(--card-color);
      border-radius: 10px;
      padding: 6px 10px;
    }
  }

  .create-error {
    font-size: 12px;
    color: var(--danger-color);
    padding: 0 4px;
  }
}

.popup-body {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 20px;
}

.empty-state {
  padding: 48px 16px;
  text-align: center;
  color: var(--comment-text-color);
  .empty-icon {
    font-size: 32px;
    margin-bottom: 12px;
    opacity: 0.5;
  }
  .empty-title {
    font-size: 15px;
    color: var(--second-text-color);
    margin: 0 0 6px;
  }
  .empty-desc {
    font-size: 12px;
    margin: 0;
  }
}

.tag-card-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tag-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--item-card-radios);
  background: var(--card-color);

  .tag-drag-handle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 32px;
    color: var(--comment-text-color);
    cursor: grab;
    flex-shrink: 0;
    &:active {
      cursor: grabbing;
    }
  }

  .tag-info {
    flex: 1;
    min-width: 0;
  }

  .tag-name-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tag-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--primary-text-color);
    word-break: break-all;
  }

  .tag-total-count {
    font-size: 12px;
    color: var(--comment-text-color);
  }

  .tag-module-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
  }

  .module-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 11px;
    color: var(--second-text-color);
    background: var(--background-color);

    &.is-current-module {
      color: var(--primary-color);
    }

    &.is-ref-badge,
    &.is-unused-badge {
      opacity: 0.78;
    }
  }

  .tag-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .icon-action-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--second-text-color);
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--background-color);
      color: var(--primary-color);
    }

    &.is-danger:hover:not(:disabled) {
      color: var(--danger-color);
    }

    &:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
  }
}

.action-popup-shell {
  max-width: 560px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  max-height: 76vh;
}

.action-title {
  text-align: center;
  font-size: 16px;
  font-weight: bold;
  color: var(--primary-text-color);
}

.action-field {
  display: flex;
  flex-direction: column;
  gap: 8px;

  .field-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--second-text-color);
  }

  .action-input {
    background: var(--card-color);
    border-radius: 10px;
    padding: 8px 12px;
  }

  .field-error {
    font-size: 12px;
    color: var(--danger-color);
  }

  .field-hint {
    font-size: 12px;
    color: var(--primary-color);
  }

  .field-muted-hint {
    font-size: 12px;
    color: var(--comment-text-color);
  }
}

.impact-module-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  .module-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    color: var(--second-text-color);
    background: var(--card-color);
  }
}

.readonly-tag-pill {
  align-self: flex-start;
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--primary-color);
  background: var(--card-color);

  &.is-danger {
    color: var(--danger-color);
  }
}

.selectable-tag-pool {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.select-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--divider-color);
  background: var(--card-color);
  color: var(--second-text-color);
  font-size: 13px;
  cursor: pointer;

  &.active {
    border-color: var(--primary-color);
    color: var(--primary-color);
    font-weight: 600;
  }

  .chip-count {
    font-size: 11px;
    opacity: 0.75;
  }
}

.quick-target-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;

  .quick-target-label {
    font-size: 12px;
    color: var(--comment-text-color);
  }

  .quick-target-chip {
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    background: var(--card-color);
    color: var(--second-text-color);
    font-size: 12px;
    cursor: pointer;

    &.active {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
  }
}

.impact-summary {
  font-size: 12px;
  color: var(--comment-text-color);

  &.is-danger-text {
    color: var(--danger-color);
  }
}

.action-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
}
</style>
