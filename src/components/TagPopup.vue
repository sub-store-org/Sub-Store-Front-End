<!-- 标签弹窗 -->
<template>
  <nut-popup
    v-model:visible="isVisible"
    pop-class="tag-popup"
    position="bottom"
    :style="{
      height: `95%`,
      padding: '20px 12px 0 12px',
      backgroundColor: 'var(--background-color)',
    }"
    :lock-scroll="true"
    :safe-area-inset-bottom="true"
    close-icon="close-little"
    z-index="11000"
    closeable
    round
    @close="close"
  >
    <div class="popup-title">{{ t("subPage.tag.addTagTitle") }}</div>
    <div class="popup-header">
      <div class="tag-input">
        <nut-input
          class="nut-input-text"
          v-model.trim="keyword"
          :placeholder="t('subPage.tag.tagPlaceholder')"
          type="text"
          input-align="left"
          clearable
          @clear="clearSearch"
        />
      </div>
      <button
        type="button"
        class="manage-entry-btn"
        @click="openTagManager"
      >
        <font-awesome-icon icon="fa-solid fa-sliders" />
        <span>{{ t("tagManage.entryBtn") }}</span>
      </button>
    </div>

    <div class="popup-main">
      <div class="tag-list">
        <draggable
          v-if="!keyword"
          v-model="allTags"
          class="tag-draggable-wrap"
          :sort="true"
          item-key="value"
          animation="300"
          :scroll-sensitivity="200"
          :force-fallback="true"
          :scroll-speed="8"
          :scroll="true"
        >
          <template #item="{ element }">
            <nut-tag
              :key="element.value"
              :class="{ active: element.isActive }"
              @click="handleTagItem(element)"
            >
              {{ element.label }}
            </nut-tag>
          </template>
        </draggable>

        <div v-else class="tag-draggable-wrap">
          <nut-tag
            v-for="element in filteredCurrentTags"
            :key="element.value"
            :class="{ active: element.isActive }"
            @click="handleTagItem(element)"
          >
            {{ element.label }}
          </nut-tag>
        </div>

        <!-- 新建标签 -->
        <div class="add-tag-box">
          <nut-input
            v-if="isAddTag"
            class="add-tag-input"
            v-model.trim="addTagValue"
            :placeholder="t('subPage.tag.tagPlaceholder')"
            :autofocus="true"
            max-length="30"
            type="text"
            input-align="left"
            :border="false"
            @blur="saveTag"
            @keyup.enter="saveTag"
            closeable
          />
          <nut-tag v-else class="add-tag" @click="addTag">
            {{ t("subPage.tag.addTagBtn") }}
          </nut-tag>
        </div>
      </div>

      <!-- 跨模块标签复用 -->
      <div v-if="showOtherModules && filteredOtherTags.length > 0" class="other-tags-section">
        <div class="other-tags-header">
          <span class="other-tags-title">{{ t("subPage.tag.otherModulesTitle") }}</span>
          <span class="other-tags-tip">{{ t("subPage.tag.otherModulesTip") }}</span>
        </div>
        <div class="other-tags-list">
          <nut-tag
            v-for="element in filteredOtherTags"
            :key="element.value"
            class="other-module-tag"
            :class="{ active: element.isActive }"
            @click="handleOtherTagItem(element)"
          >
            <span>{{ element.label }}</span>
            <span class="other-module-source">
              {{ formatModuleSources(element.modules) }}
            </span>
          </nut-tag>
        </div>
      </div>
    </div>
  </nut-popup>

  <TagManagerPopup
    v-model:visible="tagManagerVisible"
    :default-module="currentModule"
    @mutated="handleTagsMutated"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import draggable from "vuedraggable";

import TagManagerPopup from "@/components/TagManagerPopup.vue";
import { useBackend } from "@/hooks/useBackend";
import { useArtifactsStore } from "@/store/artifacts";
import { useSettingsStore } from "@/store/settings";
import { useSubsStore } from "@/store/subs";
import { normalizeTagArray } from "@/utils/shareTags";
import {
  collectCrossModuleTags,
  type TagModuleKey,
  type TagMutationEvent,
} from "@/utils/tags";

interface CurrentTagItem {
  label: string;
  value: string;
  isActive: boolean;
}

interface OtherTagItem {
  label: string;
  value: string;
  modules: TagModuleKey[];
  isActive: boolean;
}

const { t } = useI18n();
const { env } = useBackend();
const subsStore = useSubsStore();
const artifactsStore = useArtifactsStore();
const settingsStore = useSettingsStore();

const { subs, collections, files, shares } = storeToRefs(subsStore);
const { artifacts } = storeToRefs(artifactsStore);
const { tagOrder, customTags } = storeToRefs(settingsStore);

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  currentTag: {
    type: String,
    default: "",
  },
  type: {
    type: String,
    default: "subCol",
  },
  showOtherModules: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(["update:visible", "setTag"]);

const isVisible = ref(props.visible);
const keyword = ref("");
const isAddTag = ref(false);
const addTagValue = ref("");
const tagManagerVisible = ref(false);
const allTags = ref<CurrentTagItem[]>([]);
const otherTags = ref<OtherTagItem[]>([]);

const currentModule = computed<TagModuleKey>(() => {
  if (
    props.type === "share" ||
    props.type === "file" ||
    props.type === "artifact"
  ) {
    return props.type;
  }
  return "subCol";
});

const includeShares = computed(() => {
  return Boolean(env.value?.feature?.share) || shares.value.length > 0;
});

const filteredCurrentTags = computed(() => {
  const query = keyword.value.trim().toLowerCase();
  if (!query) {
    return allTags.value;
  }
  return allTags.value.filter((item) =>
    item.label.toLowerCase().includes(query),
  );
});

const filteredOtherTags = computed(() => {
  const query = keyword.value.trim().toLowerCase();
  if (!query) {
    return otherTags.value;
  }
  return otherTags.value.filter((item) =>
    item.label.toLowerCase().includes(query),
  );
});

const getSelectedTagValues = () => {
  return normalizeTagArray([
    ...allTags.value.filter((item) => item.isActive).map((item) => item.value),
    ...otherTags.value.filter((item) => item.isActive).map((item) => item.value),
  ]);
};

const loadTags = (selectedOverride?: string[]) => {
  const activeTagList =
    selectedOverride ?? normalizeTagArray(props.currentTag);
  const activeSet = new Set(activeTagList);

  const { currentTags, otherTags: crossModuleTags } = collectCrossModuleTags({
    currentModule: currentModule.value,
    subs: subs.value,
    collections: collections.value,
    shares: shares.value,
    files: files.value,
    artifacts: artifacts.value,
    tagOrder: tagOrder.value || [],
    customTags: customTags.value || [],
    includeShares: includeShares.value,
    includeOtherModules: props.showOtherModules,
  });

  // Preserve the current item's real saved tag order first,
  // then show remaining unselected tags from this module in global tagOrder.
  const unselectedCurrentTags = currentTags.filter((tag) => !activeSet.has(tag));
  const orderedCurrentNames = [...activeTagList, ...unselectedCurrentTags];

  allTags.value = orderedCurrentNames.map((name) => ({
    label: name,
    value: name,
    isActive: activeSet.has(name),
  }));

  otherTags.value = crossModuleTags
    .filter((item) => !activeSet.has(item.value))
    .map((item) => ({
      label: item.label,
      value: item.value,
      modules: item.modules,
      isActive: false,
    }));
};

watch(
  () => props.visible,
  (newValue) => {
    isVisible.value = newValue;
    if (newValue) {
      keyword.value = "";
      isAddTag.value = false;
      loadTags();
    }
  },
);

watch(
  [tagOrder, customTags],
  () => {
    if (isVisible.value) {
      loadTags(getSelectedTagValues());
    }
  },
  { deep: true },
);

const clearSearch = () => {
  keyword.value = "";
};

const addTag = () => {
  addTagValue.value = "";
  isAddTag.value = true;
};

const saveTag = () => {
  const newTags = normalizeTagArray(addTagValue.value);
  if (newTags.length === 0) {
    isAddTag.value = false;
    return;
  }

  newTags.forEach((tagName) => {
    const existingCurrent = allTags.value.find((i) => i.value === tagName);
    if (existingCurrent) {
      existingCurrent.isActive = true;
      return;
    }

    const existingOther = otherTags.value.find((i) => i.value === tagName);
    if (existingOther) {
      existingOther.isActive = true;
      return;
    }

    allTags.value.push({
      label: tagName,
      value: tagName,
      isActive: true,
    });
  });

  addTagValue.value = "";
  isAddTag.value = false;
};

const handleTagItem = (item: CurrentTagItem) => {
  const target = allTags.value.find((i) => i.value === item.value);
  if (target) {
    target.isActive = !target.isActive;
  }
};

const handleOtherTagItem = (item: OtherTagItem) => {
  const target = otherTags.value.find((i) => i.value === item.value);
  if (target) {
    target.isActive = !target.isActive;
  }
};

const formatModuleSources = (modules: TagModuleKey[]) => {
  return modules.map((mod) => t(`tagManage.modules.${mod}`)).join("/");
};

const openTagManager = () => {
  tagManagerVisible.value = true;
};

const handleTagsMutated = (event: TagMutationEvent) => {
  let selected = getSelectedTagValues();
  if (event.modules.includes(currentModule.value)) {
    if (event.action === "rename" && event.from && event.to) {
      selected = normalizeTagArray(
        selected.map((tag) => (tag === event.from ? event.to! : tag)),
      );
    } else if (event.action === "merge" && event.sources && event.target) {
      selected = normalizeTagArray(
        selected.map((tag) =>
          event.sources!.includes(tag) ? event.target! : tag,
        ),
      );
    } else if (event.action === "delete" && event.tags) {
      selected = selected.filter((tag) => !event.tags!.includes(tag));
    }
  }
  loadTags(selected);
};

onMounted(() => {
  loadTags();
});

const show = () => {
  isVisible.value = true;
  emit("update:visible", true);
};

const close = () => {
  const selectedTags = getSelectedTagValues().join(",");
  emit("setTag", selectedTags);
  isAddTag.value = false;
  hide();
};

const hide = () => {
  isVisible.value = false;
  emit("update:visible", false);
};

defineExpose({ show, close });
</script>

<style lang="scss" scoped>
.tag-popup {
  background: var(--background-color);
  .popup-title {
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
    color: var(--primary-text-color);
    font-size: 18px;
    font-weight: bold;
  }
  .popup-header {
    padding: 0 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    .tag-input {
      flex: 1;
      min-width: 0;
      .nut-input {
        background: var(--background-color);
      }
    }
    .manage-entry-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid var(--divider-color);
      background: var(--card-color);
      color: var(--second-text-color);
      font-size: 12px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;

      &:hover {
        border-color: var(--primary-color);
        color: var(--primary-color);
      }
    }
  }
  .popup-main {
    padding: 0 10px 24px;
    max-height: calc(100% - 92px);
    overflow-y: auto;

    .tag-list {
      padding-top: 14px;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      .tag-draggable-wrap {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
      }
      .nut-tag {
        padding: 4px 10px;
        text-align: center;
        font-size: 14px;
        cursor: pointer;
        color: var(--primary-text-color);

        &.active {
          color: var(--primary-color);
          border: 1px solid var(--primary-color);
          background: var(--background-color);
        }
      }
      .add-tag-box {
        display: flex;
        align-items: center;
        height: 31px;
        .add-tag {
          border: 1px dashed var(--primary-color);
          color: var(--primary-color);
          background: var(--background-color);
        }
        .add-tag-input {
          padding: 0;
          background: var(--background-color);
          display: flex;
          align-items: center;
        }
      }
    }

    .other-tags-section {
      margin-top: 22px;
      padding-top: 14px;
      border-top: 1px solid var(--divider-color);

      .other-tags-header {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 10px;

        .other-tags-title {
          font-size: 13px;
          font-weight: 600;
          color: var(--second-text-color);
        }

        .other-tags-tip {
          font-size: 11px;
          color: var(--comment-text-color);
        }
      }

      .other-tags-list {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;

        .other-module-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          font-size: 13px;
          cursor: pointer;
          color: var(--primary-text-color);

          &.active {
            color: var(--primary-color);
            border: 1px solid var(--primary-color);
            background: var(--background-color);
          }

          .other-module-source {
            font-size: 11px;
            opacity: 0.65;
          }
        }
      }
    }
  }
}
</style>
