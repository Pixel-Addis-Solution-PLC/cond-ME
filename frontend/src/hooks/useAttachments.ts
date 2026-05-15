import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { Attachment } from "../types";

export function useAttachments(params?: { projectId?: string; nodeId?: string }) {
  return useQuery<Attachment[]>({
    queryKey: ["attachments", params],
    queryFn: async () => {
      const { data } = await api.get("/attachments", { params });
      return data;
    },
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { file: File; projectId?: string; nodeId?: string; title?: string }) => {
      const form = new FormData();
      form.append("file", payload.file);
      if (payload.projectId) form.append("projectId", payload.projectId);
      if (payload.nodeId) form.append("nodeId", payload.nodeId);
      if (payload.title) form.append("title", payload.title);
      const { data } = await api.post("/attachments/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["attachments"] });
    },
  });
}

export function useCreateLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; url: string; projectId?: string; nodeId?: string }) => {
      const { data } = await api.post("/attachments/link", payload);
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["attachments"] });
    },
  });
}

export function useDeleteAttachment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/attachments/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["attachments"] });
    },
  });
}
