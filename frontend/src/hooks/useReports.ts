import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { Report } from "../types/index";

export const useReports = () => {
  return useQuery<Report[]>({
    queryKey: ["reports"],
    queryFn: async () => {
      const { data } = await api.get("/reports");
      return data;
    },
  });
};

export const useCreateReport = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (reportData: Partial<Report>) => {
      const { data } = await api.post("/reports", reportData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
};

export const useDeleteReport = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/reports/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
};

export const useUpdateReport = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Report> }) => {
      const response = await api.put(`/reports/${id}`, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["reports", data.id, "data"] });
    },
  });
};

export const useReportData = (id: string | null) => {
  return useQuery<{ report: Report; data: any[]; formDefinition?: any }>({
    queryKey: ["reports", id, "data"],
    queryFn: async () => {
      if (!id) return { report: {} as Report, data: [] };
      const { data } = await api.get(`/reports/${id}/execute`);
      return data;
    },
    enabled: !!id,
  });
};
