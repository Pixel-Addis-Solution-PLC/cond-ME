import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";
import type { Permission } from "../types";

export function usePermissions() {
  return useQuery<Permission[]>({
    queryKey: ["permissions"],
    queryFn: async () => {
      const { data } = await api.get("/permissions");
      return data;
    },
  });
}
