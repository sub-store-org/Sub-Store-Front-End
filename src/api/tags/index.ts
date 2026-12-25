import type { AxiosPromise } from "axios";

import request from "@/api";
import type { TagImpact, TagMutation } from "@/utils/tags";

export function useTagsApi() {
  return {
    getTags: (): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags",
        method: "get",
      });
    },
    createTag: (name: string): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags",
        method: "post",
        data: { name },
      });
    },
    previewTagMutation: (change: TagMutation): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags/preview",
        method: "post",
        data: change,
        validateStatus: () => true,
      });
    },
    mutateTags: (change: TagMutation, expectedImpact: TagImpact): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags/" + change.action,
        method: "post",
        data: { ...change, expectedImpact },
        validateStatus: () => true,
      });
    },
    updateTagOrder: (tagOrder: string[]): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags/order",
        method: "post",
        data: { tagOrder },
      });
    },
  };
}
