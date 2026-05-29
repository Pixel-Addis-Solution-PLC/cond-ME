import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { LogframeNode } from "../types";

function removeNodeByIdFromTree(nodes: LogframeNode[], removeId: string): LogframeNode[] {
  return nodes
    .filter((n) => n.id !== removeId)
    .map((n) => ({
      ...n,
      children: n.children?.length ? removeNodeByIdFromTree(n.children, removeId) : [],
    }));
}

export function useLogframeTree(projectId?: string) {
  return useQuery<LogframeNode[]>({
    queryKey: ["logframe", projectId],
    queryFn: async () => {
      const { data } = await api.get(`/logframe/project/${projectId}`);
      return data;
    },
    enabled: !!projectId,
  });
}

export function useCreateLogframeNode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (node: Partial<LogframeNode>) => {
      const { data } = await api.post("/logframe", node);
      return data;
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["logframe", variables.projectId] });
    },
  });
}

export function useUpdateLogframeNode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<LogframeNode> & { id: string }) => {
      const { data: result } = await api.put(`/logframe/${id}`, data);
      return result;
    },
    onSuccess: async (data) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["logframe", data.projectId] }),
        queryClient.invalidateQueries({ queryKey: ["logframe", "node", data.id] }),
      ]);
    },
  });
}

export function useDeleteLogframeNode(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/logframe/${id}`);
    },
    retry: false,
    onSuccess: async (_void, deletedId) => {
      queryClient.removeQueries({ queryKey: ["logframe", "node", deletedId] });
      queryClient.setQueryData<LogframeNode[]>(["logframe", projectId], (old) =>
        Array.isArray(old) ? removeNodeByIdFromTree(old, deletedId) : old,
      );
      await queryClient.invalidateQueries({ queryKey: ["logframe", projectId] });
    },
  });
}

export function useDuplicateLogframeNode(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, title, code, includeItems }: { id: string, title?: string, code?: string, includeItems: string[] }) => {
      const { data } = await api.post(`/logframe/${id}/duplicate`, { title, code, includeItems });
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["logframe", projectId] });
    },
  });
}

export function useLogframeComments(nodeId: string) {
  return useQuery({
    queryKey: ["logframe", "comments", nodeId],
    queryFn: async () => {
      const { data } = await api.get(`/logframe/${nodeId}/comments`);
      return data;
    },
    enabled: !!nodeId,
  });
}

export function useAddLogframeComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ nodeId, content, author }: { nodeId: string, content: string, author?: string }) => {
      const { data } = await api.post(`/logframe/${nodeId}/comments`, { content, author });
      return data;
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["logframe", "comments", variables.nodeId] });
    },
  });
}

export function useReorderLogframeNode(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { nodeId: string; parentId: string | null; newOrder: number }) => {
      const { data: result } = await api.put("/logframe/reorder", data);
      return result;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["logframe", projectId] });
    },
  });
}
export function useToggleActivityFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (node: LogframeNode) => {
      const metadata = node.metadata || {};
      const isFavorite = !metadata.isFavorite;
      const { data } = await api.put(`/logframe/${node.id}`, {
        metadata: { ...metadata, isFavorite },
      });
      return data;
    },
    onMutate: async (node) => {
      await queryClient.cancelQueries({ queryKey: ["logframe"] });
      const previousTree = queryClient.getQueryData(["logframe", node.projectId]);
      const previousNode = queryClient.getQueryData(["logframe", "node", node.id]);

      if (previousNode) {
        queryClient.setQueryData(["logframe", "node", node.id], (old: any) => ({
          ...old,
          metadata: { ...old.metadata, isFavorite: !old.metadata?.isFavorite }
        }));
      }
      if (previousTree) {
        queryClient.setQueryData(["logframe", node.projectId], (old: any[]) => {
          const update = (list: any[]): any[] => list.map(n => {
            if (n.id === node.id) return { ...n, metadata: { ...n.metadata, isFavorite: !n.metadata?.isFavorite } };
            if (n.children) return { ...n, children: update(n.children) };
            return n;
          });
          return update(old);
        });
      }
      return { previousTree, previousNode };
    },
    onError: (err, node, context) => {
      if (context?.previousTree) queryClient.setQueryData(["logframe", node.projectId], context.previousTree);
      if (context?.previousNode) queryClient.setQueryData(["logframe", "node", node.id], context.previousNode);
    },
    onSettled: async (_data, _error, node) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["logframe", node.projectId] }),
        queryClient.invalidateQueries({ queryKey: ["logframe", "node", node.id] }),
      ]);
    },
  });
}

export function useLogframeNode(nodeId?: string) {
  return useQuery<LogframeNode>({
    queryKey: ["logframe", "node", nodeId],
    queryFn: async () => {
      const { data } = await api.get(`/logframe/${nodeId}`);
      return data;
    },
    enabled: !!nodeId,
  });
}

export function useSaveDisaggregations() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ nodeId, disaggregations }: { nodeId: string, disaggregations: any[] }) => {
      const { data } = await api.post(`/logframe/${nodeId}/disaggregations`, { disaggregations });
      return data;
    },
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["logframe", "node", variables.nodeId] }),
        queryClient.invalidateQueries({ queryKey: ["logframe"] }),
        queryClient.invalidateQueries({ queryKey: ["aggregate-reports"] }),
      ]);
    },
  });
}
