import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";

export function useAggregateReports(projectId?: string, nodeId?: string, filters?: any[]) {
  return useQuery({
    queryKey: ["aggregate-reports", projectId, nodeId, filters],
    queryFn: async () => {
      const { data } = await api.get("/attendance/reports", {
        params: { 
          projectId, 
          nodeId,
          filters: filters ? JSON.stringify(filters) : undefined 
        }
      });
      return data;
    }
  });
}
