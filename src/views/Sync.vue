<template>
  <div
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
    style="overflow: hidden"
  >
    <Teleport to="body">
      <div class="drag-btn-wrapper" v-if="artifacts.length > 0">
        <nut-drag
          :attract="true"
          :boundary="{
            top: 56 + 8,
            left: 16,
            bottom: bottomSafeArea + 48 + 12 + 8,
            right: 16,
          }"
          :style="{
            cursor: 'pointer',
            left: '15px',
            bottom: `${
              bottomSafeArea +
              48 + 36 + 
              (!isMobile() ? (appearanceSetting.isSimpleMode ? 44 : 48) : 0)
            }px`,
          }"
        >
          <div
            v-if="appearanceSetting.showFloatingRefreshButton"
            class="drag-btn refresh"
            @click="refresh"
          >
            <font-awesome-icon icon="fa-solid fa-arrow-rotate-right" />
          </div>

          <div
            v-if="appearanceSetting.showFloatingAddButton"
            @touchmove="onTa"
            @touchend="enTa"
            @click="onclickAddArtifact"
          >
            <div class="drag-btn">
              <font-awesome-icon icon="fa-solid fa-plus" />
            </div>
          </div>
        </nut-drag>
      </div>
    </Teleport>

    <div class="subs-list-wrapper" :class="{ 'dual-column-mode': isDualColumnMode }">
      <div
        v-if="artifacts.length > 0 && tags.length > 0"
        ref="radioWrapperRef"
        class="radio-wrapper"
      >
        <span
          v-for="item in tags"
          :key="item.value"
          class="tag"
          :class="{ current: item.value === tag }"
          @click="setTag(item.value)"
        >
          {{ item.label }}
        </span>
        <span
          class="tag tag-manage-btn"
          :title="$t('tagManage.title')"
          @click="tagManagerVisible = true"
        >
          <font-awesome-icon icon="fa-solid fa-sliders" />
        </span>
      </div>

      <div class="subs-list-container" :style="{ paddingTop: `${radioWrapperHeight ? radioWrapperHeight : (radioWrapperHeight+10)}px` }">
        <div class="sticky-title-wrapper sync-title">
          <div v-if="isNodeBackend" class="sync-title-main">
            <div
              class="global-cron-tip"
              :title="globalSyncCronText"
            >
              <font-awesome-icon icon="fa-solid fa-clock" />
              <span>{{ globalSyncCronText }}</span>
            </div>
          </div>
          <p v-else class="list-title">{{ $t(`syncPage.title`) }}</p>
          <div class="actions-wrapper">
            <nut-button
              v-if="artifacts.length > 0"
              class="upload-all-btn btn"
              type="info"
              plain
              :disabled="uploadAllIsDisabled"
              size="small"
              :loading="uploadAllIsLoading"
              @click="uploadAll"
            >
              <font-awesome-icon
                icon="fa-solid fa-cloud-arrow-up"
                v-if="!uploadAllIsLoading"
              />
            </nut-button>
            <nut-button
              v-if="syncPlatform !== 'gitlab'"
              class="upload-all-btn btn"
              type="info"
              plain
              size="small"
              :loading="downloadAllIsLoading"
              @click="downloadAll"
            >
              <font-awesome-icon
                icon="fa-solid fa-cloud-arrow-down"
                v-if="!downloadAllIsLoading"
              />
            </nut-button>
            <nut-button
              class="preview-btn btn"
              type="info"
              plain
              size="small"
              @click="preview"
            >
              <font-awesome-icon icon="fa-solid fa-eye" />
            </nut-button>
          </div>
        </div>

        <div v-if="artifacts.length > 0">
          <draggable
            class="sync-draggable-list"
            :class="{ 'dual-column': isDualColumnMode }"
            v-model="filteredArtifacts"
            @change="changeArtifacts"
            @start="handleDragStart"
            @end="handleDragEnd"
            itemKey="name"
            :scroll-sensitivity="200"
            :force-fallback="true"
            :scrollSpeed="8"
            :scroll="true"
            v-bind="{
              animation: 200,
              disabled: false,
              delay: 200,
              chosenClass: 'chosensub',
              handle: 'div',
            }"
          >
            <template #item="{ element }">
              <div
                :key="element.name"
                class="draggable-itemsync"
              >
                <ArtifactsListItem
                  :name="element.name"
                  @edit="onClickEdit"
                  :disabled="swipeDisabled"
                  :is-dual-column="isDualColumnMode"
                />
              </div>
            </template>
          </draggable>
        </div>
      </div>
    </div>

    <!--没有数据-->
    <div
      v-if="!isLoading && fetchResult && artifacts.length === 0"
      class="empty-state-wrapper"
    >
      <nut-empty image="empty">
        <template #description>
          <h3>{{ $t(`syncPage.emptySub.title`) }}</h3>
          <p>{{ $t(`syncPage.emptySub.desc`) }}</p>
        </template>
      </nut-empty>
      <nut-button @click="onclickAddArtifact" type="primary">
        {{ $t(`syncPage.emptySub.btn`) }}
      </nut-button>
    </div>

    <!--数据加载失败-->
    <div v-if="!isLoading && !fetchResult" class="empty-state-wrapper">
      <nut-empty image="error" style="padding: 32px 30px">
        <template #description>
          <h3>{{ $t(`subPage.loadFailed.title`) }}</h3>
          <p>{{ $t(`subPage.loadFailed.desc`) }}</p>
          <a href="https://telegram.me/zhetengsha/218" style="color: var(--primary-color)"> {{ $t(`magicPath.troubleshooting`) }}</a>
          <p>
            {{ $t(`subPage.loadFailed.about`) }}
            <a
              href="/aboutUs"
              style="color: var(--primary-color)"
            >
              {{ $t(`subPage.loadFailed.about`) }}
            </a>
          </p>
        </template>
      </nut-empty>
      <nut-button icon="refresh" type="primary" @click="refresh">
        {{ $t(`subPage.loadFailed.btn`) }}
      </nut-button>
      <!-- <a
        href="https://www.notion.so/Sub-Store-6259586994d34c11a4ced5c406264b46"
        target="_blank"
      >
        <span>{{ $t(`subPage.loadFailed.doc`) }}</span>
        <font-awesome-icon icon="fa-solid fa-arrow-up-right-from-square" />
      </a> -->
    </div>
    <TagManagerPopup
      v-model:visible="tagManagerVisible"
      default-module="artifact"
      @mutated="handleTagsMutated"
    />
  </div>
</template>

<script lang="ts" setup>
import ArtifactsListItem from "@/components/ArtifactsListItem.vue";
import { useArtifactsStore } from "@/store/artifacts";
import { storeToRefs } from "pinia";
import { useGlobalStore } from "@/store/global";
import { ref, computed, toRaw, onMounted, watch } from "vue";
import { initStores } from "@/utils/initApp";
import { useSettingsStore } from "@/store/settings";
import { useMethodStore } from '@/store/methodStore';
import draggable from "vuedraggable";
import { useSubsApi } from "@/api/subs";
import { useI18n } from "vue-i18n";
import { useAppNotifyStore } from "@/store/appNotify";
import { useBackend } from "@/hooks/useBackend";
import { useFilteredDraggableList } from "@/hooks/useFilteredDraggableList";
import { useListViewMode } from "@/hooks/useListViewMode";
import { useTagBarHeight } from "@/hooks/useTagBarHeight";
import { Dialog } from "@nutui/nutui";
import { isMobile } from "@/utils/isMobile";
import { listItemMatchesSearch, shouldSearchListRemark } from "@/utils/listSearch";
import { useRouter } from "vue-router";
import { useSystemStore } from "@/store/system";
import { useListSearchStore } from "@/store/listSearch";
import TagManagerPopup from "@/components/TagManagerPopup.vue";
import {
  resolveFilterTagAfterMutation,
  sortTagsByOrder,
  type TagMutationEvent,
} from "@/utils/tags";

const { env } = useBackend();
const subsApi = useSubsApi();
const router = useRouter();
const globalStore = useGlobalStore();
const artifactsStore = useArtifactsStore();
const settingsStore = useSettingsStore();
const systemStore = useSystemStore();
const methodStore = useMethodStore();
const listSearchStore = useListSearchStore();
const { effectiveListViewMode } = useListViewMode();

const {
  // isSimpleMode,
  isLoading,
  fetchResult,
  bottomSafeArea,
  // showFloatingRefreshButton,
} = storeToRefs(globalStore);
const { artifacts } = storeToRefs(artifactsStore);
const { navBarHeight } = storeToRefs(systemStore);
const isDualColumnMode = computed(() => {
  return effectiveListViewMode.value === "dual-column";
});
const {
  appearanceSetting,
  artifactStore: artifactStoreUrl,
  artifactStoreStatus,
  syncPlatform,
  tagOrder,
} = storeToRefs(settingsStore);
const tagManagerVisible = ref(false);
const { showNotify } = useAppNotifyStore();
const swipeDisabled = ref(false);
const sortFailed = ref(false);
const touchStartY = ref(null);
const touchStartX = ref(null);
const { t } = useI18n();
const isNodeBackend = computed(() => env.value?.backend === "Node");
const globalSyncCron = computed(() => {
  return `${env.value?.meta?.node?.env?.SUB_STORE_BACKEND_SYNC_CRON || ""}`.trim();
});
const globalSyncCronText = computed(() => {
  return globalSyncCron.value
    ? t("syncPage.globalCronTip", { cron: globalSyncCron.value })
    : t("syncPage.globalCronUnsetTip");
});
const getTag = () => {
  return localStorage.getItem("artifact-tag") || "all";
};
const tag = ref(getTag());
const tagNavBarHeight = computed(() => navBarHeight.value);
const tags = computed(() => {
  if (artifacts.value.length === 0) return [];

  let hasUntagged = false;
  const set = new Set<string>();
  artifacts.value.forEach(artifact => {
    if (Array.isArray(artifact.tag) && artifact.tag.length > 0) {
      artifact.tag.forEach(item => {
        set.add(item);
      });
    } else {
      hasUntagged = true;
    }
  });

  const customTags = sortTagsByOrder(Array.from(set), tagOrder.value || []).map(
    (item: string) => ({
      label: item,
      value: item,
    }),
  );
  const result = [{ label: t("specificWord.all"), value: "all" }, ...customTags];
  if (customTags.length > 0 && hasUntagged) {
    result.push({ label: t("specificWord.untagged"), value: "untagged" });
  }

  if (!result.find(item => item.value === tag.value)) {
    tag.value = "all";
  }

  return result;
});
const handleTagsMutated = (event: TagMutationEvent) => {
  const nextTag = resolveFilterTagAfterMutation(tag.value, "artifact", event);
  if (nextTag !== tag.value) {
    setTag(nextTag);
  }
};
const { tagBarRef: radioWrapperRef, tagBarHeight: radioWrapperHeight } = useTagBarHeight([
  tag,
  () => tags.value,
]);

const onTouchStart = (event: TouchEvent) => {
  touchStartY.value = Math.abs(event.touches[0].clientY);
  touchStartX.value = Math.abs(event.touches[0].clientX);
};

const onTouchMove = (event: TouchEvent) => {
  const deltaY = Math.abs(event.changedTouches[0].clientY - touchStartY.value);
  const deltaX = Math.abs(event.changedTouches[0].clientX - touchStartX.value);

  const isScrollingUp = deltaX > 2;
  const isScrollingUps = deltaY < 10;

  if (isScrollingUp && isScrollingUps) {
    event.preventDefault();
  }
};

const onTouchEnd = () => {
  touchStartY.value = null;
  touchStartX.value = null;
};

const uploadAllIsDisabled = computed(() => {
  return artifacts.value.length === 0;
});
const uploadAllIsLoading = ref(false);
const uploadAll = async () => {
  uploadAllIsLoading.value = true;
  await artifactsStore.syncAllArtifact();
  await settingsStore.fetchSettings();
  uploadAllIsLoading.value = false;
};
const downloadAllIsLoading = ref(false);
const downloadAll = async () => {
  downloadAllIsLoading.value = true;
  Dialog({
    popClass: "auto-dialog",
    title: t(`syncPage.preview.title`),
    content: artifactStoreUrl.value
      ? `${t("syncPage.download.content")}\n\n${t("syncPage.preview.content", {
          status: artifactStoreStatus.value || "VALID",
        })}\n${t("syncPage.preview.url")}`
      : `${t("syncPage.download.content")}\n\n${t("syncPage.preview.content", {
          status: artifactStoreStatus.value || "-",
        })}\n${t("syncPage.preview.noUrl")}`,
    noOkBtn: !artifactStoreUrl.value,
    okText: t(`syncPage.download.confirm`),
    cancelText: t(`syncPage.preview.cancel`),
    // @ts-ignore
    closeOnClickOverlay: true,
    onOk: async () => {
      try {
        await artifactsStore.restoreArtifacts();
      } catch (e) {
        showNotify({
          title: t("myPage.notify.restore.failed"),
          type: "danger",
          content: `${e.message ?? e}`,
        });
      } finally {
        downloadAllIsLoading.value = false;
      }
    },
    onCancel: async () => {
      downloadAllIsLoading.value = false;
    },
  });
};

const refresh = () => {
  initStores(true, true, false);
};

const preview = () => {
  if (
    artifactStoreUrl.value &&
    (!artifactStoreStatus.value || artifactStoreStatus.value === "VALID")
  ) {
    window.open(artifactStoreUrl.value);
  } else {
    Dialog({
      popClass: "auto-dialog",
      title: t(`syncPage.preview.title`),
      content: artifactStoreUrl.value
        ? `${t("syncPage.preview.content", {
            status: artifactStoreStatus.value || "VALID",
          })}\n${t("syncPage.preview.url")}`
        : `${t("syncPage.preview.content", {
            status: artifactStoreStatus.value || "-",
          })}\n${t("syncPage.preview.noUrl")}`,
      noOkBtn: !artifactStoreUrl.value,
      okText: t(`syncPage.preview.confirm`),
      cancelText: t(`syncPage.preview.cancel`),
      // @ts-ignore
      closeOnClickOverlay: true,
      onOk: () => {
        window.open(artifactStoreUrl.value);
      },
    });
  }
};

const onClickEdit = (artifact: Artifact) => {
  router.push(`/edit/sync/${artifact.name}`);
};

const as = ref(false);

const onTa = () => {
  as.value = true;
};

const enTa = () => {
  setTimeout(() => {
    as.value = false;
  }, 100);
};

const onclickAddArtifact = () => {
  if (as.value) return;
  router.push("/edit/sync/UNTITLED");
};

onMounted(() => {
  methodStore.registerMethod("addSync", onclickAddArtifact);
});

// const sortArtifacts = (newCollections: any) => {
//   artifacts.value = newCollections;
// };
let dragData = null;
const changeArtifacts = async () => {
  try {
    let sortArtifacts: any;
    if (env.value.version > "2.14.48") {
      console.log("new sort > v2.14.48");
      const nameSortArray = artifacts.value.map((k) => k.name);
      // console.log(nameSortArray);
      sortArtifacts = await subsApi.newSortSub(
        "artifacts",
        JSON.parse(JSON.stringify(toRaw(nameSortArray)))
      );
      // console.log(JSON.stringify(sortArtifacts));
    } else {
      console.log("old sort < v2.14.48");
      sortArtifacts = await subsApi.sortSub(
        "artifacts",
        JSON.parse(JSON.stringify(toRaw(artifacts.value)))
      );
    }
    if (sortArtifacts?.data?.status !== "success") {
      sortFailed.value = true;
      showNotify({
        title: t("notify.sortsub.failed"),
        type: "danger",
        content: JSON.stringify(sortArtifacts),
      });
    }
  } catch (error) {
    sortFailed.value = true;
  }
};

const handleDragStart = () => {
  dragData = artifacts.value;
  swipeDisabled.value = true;
};

const handleDragEnd = () => {
  console.log("禁用禁止拖动");
  if (sortFailed.value) {
    artifacts.value = dragData;
  } else {
    dragData = null;
  }
  swipeDisabled.value = false;
};

const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
};

const setTag = (current: string) => {
  tag.value = current;
  if (current === "all") {
    localStorage.removeItem("artifact-tag");
  } else {
    localStorage.setItem("artifact-tag", current);
  }
  scrollToTop();
};

const shouldShowElementByTag = (element: Artifact) => {
  if (tag.value === "all") return true;
  if (tag.value === "untagged") {
    return !Array.isArray(element.tag) || element.tag.length === 0;
  }
  return element.tag?.includes(tag.value);
};
const shouldShowElement = (element: Artifact) => {
  return shouldShowElementByTag(element)
    && listItemMatchesSearch(element, listSearchStore.normalizedQuery, {
      includeRemark: shouldSearchListRemark(appearanceSetting.value),
    });
};
const filteredArtifacts = useFilteredDraggableList(artifacts, shouldShowElement);
</script>

<style lang="scss" scoped>
.drag-btn-wrapper {
  position: relative;
  z-index: 999;

  .drag-btn {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background-image: linear-gradient(
      to bottom right,
      var(--primary-color),
      var(--primary-color-end)
    );
    box-shadow: 0 4px 8px #0003;
    display: flex;
    justify-content: center;
    align-items: center;

    &.refresh {
      background: var(--second-color);
      margin-bottom: 12px;
    }

    > svg {
      width: 20px;
      height: 20px;
      color: #fffb;
    }
  }
}

.list-title {
  padding-left: 8px;
  font-weight: bold;
}

.sync-title {
  margin-top: 0px;
  display: flex;
  justify-content: space-between;

  .sync-title-main {
    min-width: 0;
    flex: 1;
    padding-left: 8px;
  }

  .global-cron-tip {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    max-width: 100%;
    min-height: 32px;
    gap: 8px;
    color: var(--comment-text-color);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.35;

    svg {
      flex: 0 0 auto;
      width: 16px;
      height: 16px;
    }

    span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .actions-wrapper {
    flex: 0 0 auto;

    .btn:not(:last-child) {
      margin-right: 8px;
    }
  }
}

.subs-list-wrapper {
  width: calc(100% - 1.5rem);
  margin-left: auto;
  margin-right: auto;

  .radio-wrapper {
    box-sizing: border-box;
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    position: fixed;
    padding: 10px;
    top: v-bind(tagNavBarHeight);
    z-index: 10;
    backdrop-filter: blur(var(--nav-bar-blur));
    -webkit-backdrop-filter: blur(var(--nav-bar-blur));
    background: var(--nav-bar-color);
    pointer-events: none;
    @include centered-fixed-container;

    @media screen and (min-width: 768px) {
      border-radius: var(--item-card-radios);
      overflow: hidden;
    }

    .tag {
      font-size: 12px;
      color: var(--second-text-color);
      margin: 0 5px;
      padding: 7.5px 2.5px 4px;
      cursor: pointer;
      pointer-events: auto;
      -webkit-user-select: none;
      user-select: none;
      border-bottom: 1px solid transparent;
    }

    .current {
      border-bottom: 1px solid var(--primary-color);
      color: var(--primary-color);
    }

    .tag-manage-btn {
      display: inline-flex;
      align-items: center;
      color: var(--comment-text-color);

      &:hover {
        color: var(--primary-color);
      }
    }
  }
}

.upload-all-btn,
.preview-btn {
  color: var(--comment-text-color) !important;
  border: none;
  background: none;
  width: 44px;

  :deep(view) {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  svg {
    width: 20px;
    height: 20px;
  }
}

.draggable-itemsync {
  margin-top: 12px;
  margin-bottom: 12px;
  border-radius: var(--item-card-radios);
  overflow: hidden;
}

.sync-draggable-list.dual-column {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
  padding-top: 12px;

  > .draggable-itemsync {
    min-width: 0;
    margin: 0;
    border-radius: var(--item-card-radios);
    overflow: hidden;
  }
}
</style>
