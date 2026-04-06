import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { SystemList } from "../types";

export function useSystemLists() {
  return useQuery<SystemList[]>({
    queryKey: ["system-lists"],
    queryFn: async () => {
      const { data } = await api.get("/system-lists");
      return data;
    },
  });
}

export function useSystemList(id?: string) {
  return useQuery<SystemList>({
    queryKey: ["system-lists", id],
    queryFn: async () => {
      const { data } = await api.get(`/system-lists/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateSystemList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (list: Partial<SystemList>) => {
      const { data } = await api.post("/system-lists", list);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-lists"] });
    },
  });
}

export function useUpdateSystemList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<SystemList> & { id: string }) => {
      const { data: result } = await api.put(`/system-lists/${id}`, data);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-lists"] });
    },
  });
}

export function useDeleteSystemList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/system-lists/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-lists"] });
    },
  });
}
