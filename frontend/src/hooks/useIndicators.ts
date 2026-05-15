import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { Indicator, IndicatorResult } from "../types";

export function useIndicators(projectId?: string) {
  return useQuery<Indicator[]>({
    queryKey: ["indicators", projectId],
    queryFn: async () => {
      const { data } = await api.get(`/indicators/project/${projectId}`);
      return data;
    },
    enabled: !!projectId,
  });
}

export function useIndicator(id?: string) {
  return useQuery<Indicator>({
    queryKey: ["indicator", id],
    queryFn: async () => {
      const { data } = await api.get(`/indicators/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateIndicator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (indicator: Partial<Indicator>) => {
      const { data } = await api.post("/indicators", indicator);
      return data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators"] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
        queryClient.invalidateQueries({ queryKey: ["projects"] }),
      ]);
    },
  });
}

export function useUpdateIndicator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<Indicator> & { id: string }) => {
      const { data: result } = await api.put(`/indicators/${id}`, data);
      return result;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators"] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
      ]);
    },
  });
}

export function useDeleteIndicator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/indicators/${id}`);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators"] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
        queryClient.invalidateQueries({ queryKey: ["projects"] }),
      ]);
    },
  });
}

export function useAddIndicatorComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, text, author }: { id: string, text: string, author: string }) => {
      const { data } = await api.post(`/indicators/${id}/comments`, { text, author });
      return data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators"] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
      ]);
    },
  });
}

export function useAddIndicatorResult() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (result: Partial<IndicatorResult>) => {
      const { data } = await api.post("/indicators/results", result);
      return data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators"] }),
        queryClient.invalidateQueries({ queryKey: ["indicator"] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
      ]);
    },
  });
}

export function useDeleteIndicatorResult() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/indicators/results/${id}`);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators"] }),
        queryClient.invalidateQueries({ queryKey: ["indicator"] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
      ]);
    },
  });
}

export function useUpdateIndicatorResult() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<IndicatorResult> & { id: string }) => {
      const { data: result } = await api.put(`/indicators/results/${id}`, data);
      return result;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators"] }),
        queryClient.invalidateQueries({ queryKey: ["indicator"] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
      ]);
    },
  });
}

export function useCalculateIndicators() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, startDate, endDate }: { projectId: string, startDate?: string, endDate?: string }) => {
      // Intentionally omitting startDate and endDate per user request
      const { data } = await api.post(`/indicators/project/${projectId}/calculate`);
      return data;
    },
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["indicators", variables.projectId] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
      ]);
    },
  });
}
