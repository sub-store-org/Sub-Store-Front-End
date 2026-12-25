import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useSettingsStore } from "@/store/settings";
import { buildTagOptions, matchesTagFilter, type TaggableItem } from "@/utils/shareTags";
import {
  readTagFilter,
  resolveFilterTagAfterMutation,
  saveTagFilter,
  type TagFilterModule,
  type TagMutationEvent,
} from "@/utils/tags";

export function useTagFilter(module: TagFilterModule, items: () => TaggableItem[]) {
  const { t } = useI18n();
  const settings = useSettingsStore();
  const selected = ref(readTagFilter(module));
  const tags = computed(() =>
    buildTagOptions(
      items(),
      {
        all: t("specificWord.all"),
        untagged: t("specificWord.untagged"),
        ...(module === "subCol" && {
          remote: t("editorPage.subConfig.basic.source.remote"),
          local: t("editorPage.subConfig.basic.source.local"),
        }),
      },
      settings.tagOrder,
    ),
  );

  // A partial refresh may briefly omit the selection. Keep its original value
  // until the mutation event can remap it, without mutating state in a computed.
  const tag = computed(() =>
    tags.value.some((item) => item.value === selected.value) ? selected.value : "all",
  );
  const setTag = (value: string) => {
    selected.value = value;
    saveTagFilter(module, value);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleTagsMutated = (event: TagMutationEvent) => {
    selected.value = resolveFilterTagAfterMutation(selected.value, module, event);
  };
  const matches = (item: TaggableItem) => matchesTagFilter(item, tag.value);
  return { tags, tag, setTag, handleTagsMutated, matches };
}
