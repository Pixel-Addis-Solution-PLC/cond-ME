import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { Loader2, AlertCircle, Star, ChevronDown } from "lucide-react";
import { useLogframeTree, useToggleActivityFavorite } from "../hooks/useLogframe";
import ProjectLayout from "../components/layout/ProjectLayout";
import { Button } from "../components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../components/ui/table";

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: nodes, isLoading, isError } = useLogframeTree(id);
  const toggleActivityFavorite = useToggleActivityFavorite();

  // Extract all activities and filter favorites
  const favoriteActivities = useMemo(() => {
    if (!nodes) return [];
    console.log("Total nodes in tree:", nodes.length);
    const list: any[] = [];
    const flatten = (items: any[]) => {
      items.forEach(item => {
        list.push(item);
        if (item.children) flatten(item.children);
      });
    };
    flatten(nodes);
    console.log("Flattened nodes count:", list.length);
    const favs = list.filter(n => n.type === "ACTIVITY" && n.metadata?.isFavorite);
    console.log("Favorite activities found:", favs.length, favs.map(f => f.title));
    return favs;
  }, [nodes]);

  if (isLoading) {
    return (
      <ProjectLayout projectId={id!}>
        <div className="flex flex-col items-center justify-center py-32 gap-3">
          <Loader2 className="text-primary animate-spin" size={32} />
          <p className="text-sm text-gray-500 font-medium">Loading project details...</p>
        </div>
      </ProjectLayout>
    );
  }

  if (isError) {
    return (
      <ProjectLayout projectId={id!}>
        <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500">
          <AlertCircle size={32} />
          <h2 className="text-2xl font-bold text-gray-800">Project not found</h2>
        </div>
      </ProjectLayout>
    );
  }

  return (
    <ProjectLayout projectId={id!}>
      {/* Favorite Activities */}
      <section className="space-y-6">
        <h2 className="text-[26px] font-light text-primary/80 tracking-tight">Favorite activities</h2>
        
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden min-h-[160px] flex flex-col">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 hover:bg-transparent border-b border-gray-100">
                <TableHead className="px-8 py-3.5 text-[10px] uppercase tracking-widest font-bold text-gray-400">Activity</TableHead>
                <TableHead className="px-8 py-3.5 text-[10px] uppercase tracking-widest font-bold text-gray-400">
                  <div className="flex items-center gap-1.5">
                    Dates
                    <ChevronDown size={11} className="opacity-60" />
                  </div>
                </TableHead>
                <TableHead className="px-8 py-3.5" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {favoriteActivities.length > 0 ? (
                favoriteActivities.map(activity => (
                  <TableRow key={activity.id} className="hover:bg-gray-50/30 transition-colors">
                    <TableCell className="px-8 py-4">
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-[13px] font-bold text-gray-800 truncate">{activity.title}</span>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{activity.code || "No Code"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-8 py-4 text-[11px] font-bold text-gray-500 whitespace-nowrap">
                      {activity.metadata?.startDate || "—"}
                    </TableCell>
                    <TableCell className="px-8 py-4 text-right">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => toggleActivityFavorite.mutate(activity)}
                        className="text-yellow-400 hover:bg-yellow-50"
                      >
                        <Star size={14} fill="currentColor" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="h-40 text-center">
                    <p className="text-gray-500 text-[13px] font-medium">You have not marked any of the activities as favorite.</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </ProjectLayout>
  );
}
