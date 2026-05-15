import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { Project } from "../types";

export function useProjects() {
  return useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data } = await api.get("/projects");
      return data;
    },
  });
}

export function useProject(id?: string) {
  return useQuery<Project>({
    queryKey: ["projects", id],
    queryFn: async () => {
      const { data } = await api.get(`/projects/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (newProject: Omit<Project, "id" | "createdAt">) => {
      const { data } = await api.post("/projects", newProject);
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<Project> & { id: string }) => {
      const { data: result } = await api.put(`/projects/${id}`, data);
      return result;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useToggleProjectFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (project: Project) => {
      const metadata = project.metadata || {};
      const isFavorite = !metadata.isFavorite;
      const { data } = await api.put(`/projects/${project.id}`, {
        metadata: { ...metadata, isFavorite },
      });
      return data;
    },
    onSuccess: async (data) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["projects"] }),
        queryClient.invalidateQueries({ queryKey: ["projects", data.id || data.project?.id] }),
      ]);
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/projects/${id}`);
    },
    onSuccess: async (_void, deletedId) => {
      queryClient.removeQueries({ queryKey: ["projects", deletedId] });
      queryClient.removeQueries({ queryKey: ["logframe", deletedId] });
      queryClient.removeQueries({ queryKey: ["indicators", deletedId] });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["projects"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard", "projects"] }),
      ]);
    },
  });
}
