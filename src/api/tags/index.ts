import type { AxiosPromise } from "axios";

import request from "@/api";
import type { BackendTagScope } from "@/utils/tags";

export interface TagRenamePayload {
  from: string;
  to: string;
  scopes?: BackendTagScope[];
}

export interface TagMergePayload {
  sources: string[];
  target: string;
  scopes?: BackendTagScope[];
}

export interface TagDeletePayload {
  tags: string[];
  scopes?: BackendTagScope[];
}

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
    renameTag: (data: TagRenamePayload): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags/rename",
        method: "post",
        data,
      });
    },
    mergeTags: (data: TagMergePayload): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags/merge",
        method: "post",
        data,
      });
    },
    deleteTags: (data: TagDeletePayload): AxiosPromise<MyAxiosRes> => {
      return request({
        url: "/api/tags/delete",
        method: "post",
        data,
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
