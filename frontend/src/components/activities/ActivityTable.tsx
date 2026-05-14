import { Link, useNavigate } from "react-router-dom";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { useState } from "react";

interface Activity {
  id: string;
  code: string;
  title: string;
  actualValue?: number;
  targetValue?: number;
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
  const navigate = useNavigate();
  // Fetch users for assignee names
  const { data: users } = useUsers();
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null);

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
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 text-center">Actual</TableHead>
            <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 text-center">Target</TableHead>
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
                onClick={() => navigate(`/projects/${projectId}/activities/${activity.id}`)}
                className="group hover:bg-gray-50/30 transition-all cursor-pointer"
              >
                <TableCell className="px-6 py-4 pl-12 relative min-w-[300px]">
                  <div className="flex flex-col gap-0.5 max-w-[280px]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-primary/40 uppercase tracking-widest">{activity.code}</span>
                      <Star 
                        size={12} 
                        onClick={(e) => { e.stopPropagation(); onToggleFavorite(activity); }}
                        className={cn(
                          "transition-colors cursor-pointer",
                          activity.metadata?.isFavorite ? "text-yellow-400 fill-yellow-400" : "text-gray-200 hover:text-yellow-400/60"
                        )} 
                      />
                    </div>
                    <div className="relative group/title">
                      <Link 
                        to={`/projects/${projectId}/activities/${activity.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-[13px] font-bold text-gray-800 tracking-tight hover:text-primary transition-colors line-clamp-1 block"
                      >
                        {activity.title}
                      </Link>
                      {activity.title.length > 40 && (
                        <div className="absolute left-0 -bottom-4 opacity-0 group-hover/title:opacity-100 transition-opacity z-50">
                           <button 
                             onClick={(e) => { e.stopPropagation(); setSelectedTitle(activity.title); }} 
                             className="text-[9px] font-bold text-primary hover:underline bg-white px-1 shadow-sm border border-gray-100 rounded"
                           >
                             more...
                           </button>
                        </div>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4 text-center text-[11px] text-gray-500 font-bold uppercase tracking-tight">
                  {activity.metadata?.plannedTimeline?.[0]?.startDate || activity.metadata?.startDate || "—"}
                </TableCell>
                <TableCell className="px-6 py-4 text-center text-[11px] text-gray-500 font-bold uppercase tracking-tight">
                  {activity.metadata?.plannedTimeline?.[0]?.endDate || activity.metadata?.endDate || "—"}
                </TableCell>
                <TableCell className="px-6 py-4 text-center text-[11px] text-gray-800 font-black">
                  {activity.actualValue || 0}
                </TableCell>
                <TableCell className="px-6 py-4 text-center text-[11px] text-gray-800 font-black">
                  {activity.targetValue || 0}
                </TableCell>
                <TableCell className="px-6 py-4 text-center">
                  {(() => {
                    const rate = activity.actualValue && activity.targetValue ? Math.round((Number(activity.actualValue) / Number(activity.targetValue)) * 100) : (activity.metadata?.rate || 0);
                    const color = rate >= 100 ? "bg-green-100 text-green-700" : rate >= 50 ? "bg-blue-100 text-blue-700" : rate > 0 ? "bg-orange-100 text-orange-700" : "bg-gray-100 text-gray-500";
                    return (
                      <div className={cn("inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-black min-w-[28px] justify-center", color)}>
                        {rate}%
                      </div>
                    );
                  })()}
                </TableCell>
                <TableCell className="px-6 py-4 text-center">
                   {(() => {
                     const status = activity.metadata?.status || "NOT STARTED";
                     const config: Record<string, string> = {
                       "ACTIVE": "bg-green-500 text-white",
                       "NOT STARTED": "bg-orange-400 text-white",
                       "COMPLETED": "bg-blue-500 text-white",
                       "DELAYED": "bg-red-500 text-white",
                     };
                     return (
                       <div className={cn(
                         "inline-flex px-2 py-0.5 rounded text-[9px] font-bold shadow-sm uppercase tracking-wider whitespace-nowrap",
                         config[status.toUpperCase()] || "bg-gray-400 text-white"
                       )}>
                          {status}
                       </div>
                     );
                   })()}
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-black text-primary/80 leading-none tracking-tight">
                      {activity.metadata?.parentCode || "1.1.1"}
                    </span>
                    <span className="text-[10px] text-gray-400 font-bold line-clamp-1">
                      {activity.metadata?.parentTitle || "Project Objective"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4 text-xs text-gray-400 italic max-w-[150px]">
                  <div className="line-clamp-1">
                    {(() => {
                      const locs = activity.metadata?.locations;
                      if (!locs || locs.length === 0) return "-";
                      return locs.map(l => {
                        if (typeof l === "string") return l;
                        const parts = [l.region, l.city, l.woreda, l.kebele].filter(Boolean);
                        return parts.join(", ");
                      }).join(" · ");
                    })()}
                  </div>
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

      <Dialog open={!!selectedTitle} onOpenChange={(open) => !open && setSelectedTitle(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden border-none shadow-2xl">
          <DialogHeader className="px-8 py-6 bg-primary/5 border-b border-primary/10">
            <DialogTitle className="text-[18px] font-bold text-primary">Full Activity Description</DialogTitle>
          </DialogHeader>
          <div className="p-8">
            <p className="text-[15px] text-gray-600 leading-relaxed">
              {selectedTitle}
            </p>
            <div className="flex justify-end pt-6">
              <Button onClick={() => setSelectedTitle(null)} className="rounded-xl px-8 h-10 bg-primary hover:bg-primary/90 text-white font-bold">
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
