import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { FormDefinition, FormRecord } from "../types";

export function useForms() {
  return useQuery<FormDefinition[]>({
    queryKey: ["forms"],
    queryFn: async () => {
      const { data } = await api.get("/forms");
      return data;
    },
  });
}

export function useFormDefinition(id?: string) {
  return useQuery<FormDefinition>({
    queryKey: ["forms", id],
    queryFn: async () => {
      const { data } = await api.get(`/forms/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (form: Partial<FormDefinition>) => {
      const { data } = await api.post("/forms", form);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
  });
}

export function useUpdateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<FormDefinition> & { id: string }) => {
      const { data: result } = await api.put(`/forms/${id}`, data);
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["forms"] });
      queryClient.invalidateQueries({ queryKey: ["forms", variables.id] });
    },
  });
}

export function useDeleteForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/forms/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
  });
}

export function useCloneForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/forms/${id}/clone`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
  });
}

// --- Records ---

export function useFormRecords(formId?: string) {
  return useQuery<FormRecord[]>({
    queryKey: ["form-records", formId],
    queryFn: async () => {
      const { data } = await api.get("/forms/records/all", { params: { formId } });
      return data;
    },
  });
}

export function useSubmitRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (record: Partial<FormRecord>) => {
      const { data } = await api.post("/forms/records", record);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["form-records", variables.formId] });
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
  });
}

export function useUpdateRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...record }: Partial<FormRecord> & { id: string }) => {
      const { data } = await api.put(`/forms/records/${id}`, record);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["form-records", variables.formId] });
    },
  });
}

export function useDeleteRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string, formId: string }) => {
      await api.delete(`/forms/records/${id}`);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["form-records", variables.formId] });
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
  });
}
