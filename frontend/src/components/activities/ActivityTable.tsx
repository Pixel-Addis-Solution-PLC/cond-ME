import { Link } from "react-router-dom";
import {
  MessageSquare,
  Edit2,
  Copy,
  Trash2,
  Star,
  ChevronDown,
} from "lucide-react";
import { useUsers } from "../../hooks/useUsers";
import { cn } from "../../lib/utils";
import { Button } from "../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";

interface Activity {
  id: string;
  code: string;
  title: string;
  metadata?: {
    startDate?: string;
    endDate?: string;
    status?: string;
    rate?: number;
    assignee?: string;
    locations?: Array<string | { region: string; city?: string; woreda?: string; kebele?: string }>;
    parentTitle?: string;
    parentCode?: string;
    plannedTimeline?: Array<{ id: string; startDate: string; endDate: string }>;
    isFavorite?: boolean;
  };
}

interface ActivityTableProps {
  activities: Activity[];
  projectId: string;
  onEdit: (activity: Activity) => void;
  onDelete: (id: string, title: string) => void;
  onCopy: (activity: Activity) => void;
  onChat: (activity: Activity) => void;
  onToggleFavorite: (activity: Activity) => void;
}

const STATUS_COLORS: Record<string, string> = {
  "ACTIVE": "bg-green-500",
  "NOT STARTED": "bg-orange-400",
  "COMPLETED": "bg-blue-500",
  "DELAYED": "bg-red-400",
};

export default function ActivityTable({ activities, projectId, onEdit, onDelete, onCopy, onChat, onToggleFavorite }: ActivityTableProps) {
  const { data: users } = useUsers();

  const getAssigneeName = (userId?: string) => {
    if (!userId) return "-";
    const user = users?.find(u => u.id === userId);
    return user ? user.name : "Unknown User";
  };

  return (
    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50/50 hover:bg-transparent">
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 pl-12">Activity</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 text-center">Start date</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 text-center">End date</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 text-center">Rate</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 text-center">Status</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Goal</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Locations</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Assignee</TableHead>
            <TableHead className="px-6 py-4 text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-gray-50">
          {activities.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="px-6 py-12 text-center text-gray-400 font-medium italic">
                No activities found for this project.
              </TableCell>
            </TableRow>
          ) : (
            activities.map((activity) => (
              <TableRow 
                key={activity.id} 
                onClick={() => window.location.href = `/projects/${projectId}/activities/${activity.id}`}
                className="group hover:bg-gray-50/30 transition-all cursor-pointer"
              >
                <TableCell className="px-6 py-4 pl-12 relative">
                  <Star 
                    size={14} 
                    onClick={(e) => { e.stopPropagation(); onToggleFavorite(activity); }}
                    className={cn(
                      "absolute left-4 top-1/2 -translate-y-1/2 transition-colors cursor-pointer",
                      activity.metadata?.isFavorite ? "text-yellow-400 fill-yellow-400" : "text-gray-200 hover:text-yellow-400/60"
                    )} 
                  />
                  <Link 
                    to={`/projects/${projectId}/activities/${activity.id}`}
                    className="text-xs font-bold text-gray-700 tracking-tight hover:text-primary transition-colors"
                  >
                    {activity.code} - {activity.title}
                  </Link>
                </TableCell>
                <TableCell className="px-6 py-4 text-center text-xs text-gray-500 font-mono">
                  {activity.metadata?.plannedTimeline?.[0]?.startDate || activity.metadata?.startDate || "-"}
                </TableCell>
                <TableCell className="px-6 py-4 text-center text-xs text-gray-500 font-mono">
                  {activity.metadata?.plannedTimeline?.[0]?.endDate || activity.metadata?.endDate || "-"}
                </TableCell>
                <TableCell className="px-6 py-4 text-center">
                  <div className="inline-flex px-2 py-1 bg-red-400 text-white text-[10px] font-black rounded-sm shadow-sm ring-1 ring-inset ring-red-500/20">
                    {activity.metadata?.rate || 0}%
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4 text-center">
                   <div className={cn(
                     "inline-flex px-3 py-1 rounded text-white text-[10px] font-black shadow-sm",
                     STATUS_COLORS[activity.metadata?.status?.toUpperCase() || "NOT STARTED"]
                   )}>
                      {activity.metadata?.status || "NOT STARTED"}
                   </div>
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-black text-gray-800 leading-none">{activity.metadata?.parentCode || "1.1.1"}</span>
                    <span className="text-[10px] text-gray-400 font-bold mt-0.5 line-clamp-1">
                      {activity.metadata?.parentTitle || "Project Impact"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4 text-xs text-gray-400 italic">
                  {(() => {
                    const locs = activity.metadata?.locations;
                    if (!locs || locs.length === 0) return "-";
                    return locs.map(l => {
                      if (typeof l === "string") return l;
                      const parts = [l.region, l.city, l.woreda, l.kebele].filter(Boolean);
                      return parts.join(", ");
                    }).join(" · ");
                  })()}
                </TableCell>
                <TableCell className="px-6 py-4 text-xs text-gray-700 font-medium whitespace-nowrap">
                   {getAssigneeName(activity.metadata?.assignee)}
                </TableCell>
                <TableCell className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-1 transition-all">
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={(e) => { e.stopPropagation(); onChat(activity); }}
                      title="Comments" 
                      className="h-8 w-8 rounded text-gray-400 hover:text-primary hover:bg-primary/5 transition-all p-0"
                    >
                      <MessageSquare size={14} />
                    </Button>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={(e) => { e.stopPropagation(); onEdit(activity); }}
                      title="Edit" 
                      className="h-8 w-8 rounded text-gray-400 hover:text-primary hover:bg-primary/5 transition-all p-0"
                    >
                      <Edit2 size={14} />
                    </Button>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={(e) => { e.stopPropagation(); onCopy(activity); }}
                      title="Copy" 
                      className="h-8 w-8 rounded text-gray-400 hover:text-primary hover:bg-primary/5 transition-all p-0"
                    >
                      <Copy size={13} />
                    </Button>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={(e) => { e.stopPropagation(); onDelete(activity.id, activity.title); }}
                      title="Delete" 
                      className="h-8 w-8 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all p-0"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
