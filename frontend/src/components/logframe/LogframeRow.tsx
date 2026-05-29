import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { 
  PlusCircle, 
  ChevronDown, 
  Trash2, 
  GripVertical, 
  MessageSquare,
  BarChart3,
  Copy,
  Plus,
  GitFork,
  Target,
  Pencil,
  Star,
  ChevronRight
} from "lucide-react";
import { cn, getApiErrorMessage } from "../../lib/utils";
import type { LogframeNode, Indicator } from "../../types";
import { LogframeNodeType } from "../../types";
import LevelBadge from "./LevelBadge";
import AddIndicatorDrawer from "./AddIndicatorDrawer";
import AddNodeDrawer from "./AddNodeDrawer";
import LogframeCommentDrawer from "./LogframeCommentDrawer";
import DuplicateActivityDialog from "./DuplicateActivityDialog";
import DataVisualizationDialog from "./DataVisualizationDialog";
import { useDeleteLogframeNode, useToggleActivityFavorite } from "../../hooks/useLogframe";
import { useDeleteIndicator } from "../../hooks/useIndicators";

// Shadcn UI
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  TableRow,
  TableCell,
} from "@/components/ui/table";
import PermissionGate from "../auth/PermissionGate";
import { useToast } from "../../hooks/use-toast";

interface LogframeRowProps {
  element: LogframeNode;
  depth: number;
  projectId: string;
  allNodes?: LogframeNode[];
}

export default function LogframeRow({ element, depth, projectId, allNodes = [] }: LogframeRowProps) {
  const [expanded, setExpanded] = useState(true);
  const [indicatorDrawerOpen, setIndicatorDrawerOpen] = useState(false);
  const [nodeDrawerOpen, setNodeDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<"add" | "edit">("add");
  const [targetType, setTargetType] = useState<LogframeNodeType>(LogframeNodeType.OUTCOME);
  const [commentDrawerOpen, setCommentDrawerOpen] = useState(false);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [vizDialogOpen, setVizDialogOpen] = useState(false);
  const [editingIndicator, setEditingIndicator] = useState<Indicator | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const deleteNode = useDeleteLogframeNode(projectId);
  const deleteIndicator = useDeleteIndicator();
  const toggleFavorite = useToggleActivityFavorite();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: element.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const hasContent = (element.children?.length > 0) || (element.indicators?.length > 0);
  const levelKey = (element.type.charAt(0) + element.type.slice(1).toLowerCase()) as any;
  const stripeClass = `node-stripe-${element.type.toLowerCase()}`;

  return (
    <div className="flex flex-col w-full relative" ref={setNodeRef} style={style}>
      {/* Node Row */}
      <TableRow 
        className={cn(
          "group min-h-[44px] items-center border-b border-gray-100 transition-colors bg-white relative hover:bg-gray-50/50",
          stripeClass,
          expanded && hasContent && "border-b-transparent"
        )}
      >
        <TableCell 
          className="w-full p-0 relative"
        >
          <div 
            className="flex items-center min-w-0 py-3"
            style={{ paddingLeft: `${depth * 32 + 16}px` }}
          >
            {depth > 0 && (
              <div className="tree-node-vertical-line h-full top-0" style={{ left: `${(depth - 1) * 32 + 25}px` }} />
            )}
            {depth > 0 && (
              <div className="tree-node-horizontal-line" style={{ left: `${(depth - 1) * 32 + 25}px`, width: '12px', top: '50%' }} />
            )}
            
            {hasContent ? (
              <button 
                onClick={() => setExpanded(!expanded)}
                className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors mr-1 z-10"
              >
                {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <div className="w-5 mr-1" />
            )}

            <div 
              {...attributes} 
              {...listeners}
              className="w-8 h-8 flex items-center justify-center text-gray-300 hover:text-gray-400 cursor-grab active:cursor-grabbing mr-1"
            >
              <GripVertical size={14} />
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
               <div className="shrink-0"><LevelBadge level={levelKey} /></div>
               {element.type === LogframeNodeType.ACTIVITY ? (
                 <button 
                   onClick={() => navigate(`/projects/${projectId}/activities/${element.id}`)}
                   className="text-[11px] font-bold text-gray-700 leading-tight hover:text-primary transition-colors text-left whitespace-normal break-words line-clamp-2"
                 >
                   {element.code ? `${element.code} — ` : ""}{element.title}
                 </button>
               ) : (
                 <span className="text-[11px] font-bold text-gray-700 leading-tight whitespace-normal break-words line-clamp-2">
                   {element.code ? `${element.code} — ` : ""}{element.title}
                 </span>
               )}
            </div>
          </div>
        </TableCell>

        {/* Column Fillers */}
        <TableCell className="w-[80px] border-none"></TableCell>
        <TableCell className="w-[100px] border-none"></TableCell>
        <TableCell className="w-[110px] border-none"></TableCell>
        <TableCell className="w-[120px] border-none"></TableCell>

        {/* Actions Cell */}
        <TableCell className="w-[160px] px-6 border-none">
          <div className="flex items-center justify-end gap-2">
           <PermissionGate anyPermission={["logframe.create", "indicators.create"]}>
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                   <Button variant="ghost" size="icon-sm" className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all outline-none">
                      <Plus size={14} />
                   </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl border-gray-100 shadow-2xl p-1 bg-white">
                  <PermissionGate permission="logframe.create">
                    {element.type === LogframeNodeType.GOAL && (
                      <DropdownMenuItem onClick={() => { setTargetType(LogframeNodeType.OUTCOME); setNodeDrawerOpen(true); }} className="gap-2 py-2.5 px-3 rounded-lg cursor-pointer font-bold text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors text-xs">
                          <GitFork size={14} className="opacity-40" /> Add outcome
                      </DropdownMenuItem>
                    )}
                    {element.type === LogframeNodeType.OUTCOME && (
                      <DropdownMenuItem onClick={() => { setTargetType(LogframeNodeType.OUTPUT); setNodeDrawerOpen(true); }} className="gap-2 py-2.5 px-3 rounded-lg cursor-pointer font-bold text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors text-xs">
                          <PlusCircle size={14} className="opacity-40" /> Add output
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => { setTargetType(LogframeNodeType.ACTIVITY); setNodeDrawerOpen(true); }} className="gap-2 py-2.5 px-3 rounded-lg cursor-pointer font-bold text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors text-xs">
                       <Pencil size={14} className="opacity-40" /> Add activity
                    </DropdownMenuItem>
                  </PermissionGate>
                  <DropdownMenuSeparator className="bg-gray-50 my-1" />
                  <PermissionGate permission="indicators.create">
                    <DropdownMenuItem onClick={() => { setEditingIndicator(null); setIndicatorDrawerOpen(true); }} className="gap-2 py-2.5 px-3 rounded-lg cursor-pointer font-bold text-primary focus:bg-primary/5 focus:text-primary transition-colors text-xs">
                       <Target size={14} /> Add indicator
                    </DropdownMenuItem>
                  </PermissionGate>
                </DropdownMenuContent>
             </DropdownMenu>
           </PermissionGate>

           <div className="flex items-center gap-1">
             <PermissionGate permission="logframe.view">
               <Button variant="ghost" size="icon-sm" onClick={() => setCommentDrawerOpen(true)} className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all">
                  <MessageSquare size={14} />
               </Button>
             </PermissionGate>
             <PermissionGate permission="logframe.edit">
               <Button variant="ghost" size="icon-sm" onClick={() => { setDrawerMode("edit"); setNodeDrawerOpen(true); }} className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all">
                  <Pencil size={14} />
               </Button>
             </PermissionGate>
             {element.type === LogframeNodeType.ACTIVITY && (
               <>
                 <PermissionGate permission="logframe.edit">
                   <Button 
                     variant="ghost" 
                     size="icon-sm" 
                     onClick={() => toggleFavorite.mutate(element)} 
                     className={cn(
                       "h-8 w-8 rounded-lg transition-all",
                       element.metadata?.isFavorite ? "text-yellow-400 hover:text-yellow-500 hover:bg-yellow-50" : "text-gray-400 hover:text-yellow-400 hover:bg-yellow-50"
                     )}
                     title={element.metadata?.isFavorite ? "Remove from favorites" : "Add to favorites"}
                   >
                     <Star size={14} fill={element.metadata?.isFavorite ? "currentColor" : "none"} />
                   </Button>
                 </PermissionGate>
                 <PermissionGate permission="logframe.create">
                   <Button 
                     variant="ghost" 
                     size="icon-sm" 
                     onClick={() => setDuplicateDialogOpen(true)} 
                     className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all"
                     title="Duplicate activity"
                   >
                     <Copy size={14} />
                   </Button>
                 </PermissionGate>
               </>
             )}
             <PermissionGate permission="logframe.delete">
               <Button 
                  variant="ghost" 
                  size="icon-sm" 
                  onClick={() => {
                    if (
                      !confirm(
                        `Are you sure you want to delete this ${element.type.toLowerCase()}? This will also delete all its children and indicators. This cannot be undone.`
                      )
                    )
                      return;
                    deleteNode.mutate(element.id, {
                      onSuccess: () => {
                        toast({
                          title: "Deleted",
                          description: `"${element.title}" was removed.`,
                        });
                      },
                      onError: (err: unknown) => {
                        toast({
                          title: "Failed to delete",
                          description: getApiErrorMessage(err),
                          variant: "destructive",
                        });
                      },
                    });
                  }} 
                  className="h-8 w-8 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                >
                  <Trash2 size={14} />
               </Button>
             </PermissionGate>
           </div>
          </div>
        </TableCell>
      </TableRow>

      {expanded && (
        <div className="flex flex-col w-full relative">
          {/* Indicators for this node */}
          {element.indicators?.map((indicator) => (
            <IndicatorRow
              key={indicator.id}
              indicator={indicator}
              depth={depth + 1}
              onEdit={(ind) => { setEditingIndicator(ind); setIndicatorDrawerOpen(true); }}
              onDelete={(indId) => {
                if (!confirm("Are you sure you want to delete this indicator? This cannot be undone.")) return;
                deleteIndicator.mutate(indId, {
                  onSuccess: () => {
                    toast({ title: "Indicator deleted" });
                  },
                  onError: (err: unknown) => {
                    toast({
                      title: "Failed to delete indicator",
                      description: getApiErrorMessage(err),
                      variant: "destructive",
                    });
                  },
                });
              }}
              onAnalyze={(ind) => { setVizDialogOpen(true); }}
              onComment={(ind) => { setCommentDrawerOpen(true); }}
              projectId={projectId}
              parentCode={element.code}
            />
          ))}

          {/* Children nodes */}
          {element.children?.length > 0 && (
            <SortableContext items={element.children.map(c => c.id)} strategy={verticalListSortingStrategy}>
              {element.children.map((child) => (
                <LogframeRow
                  key={child.id}
                  element={child}
                  depth={depth + 1}
                  projectId={projectId}
                  allNodes={allNodes}
                />
              ))}
            </SortableContext>
          )}
        </div>
      )}

      {/* Shared Drawers/Dialogs */}
      <AddIndicatorDrawer 
        isOpen={indicatorDrawerOpen} 
        onClose={() => { setIndicatorDrawerOpen(false); setEditingIndicator(null); }} 
        nodeId={element.id}
        elementTitle={element.title} 
        indicator={editingIndicator || undefined} 
      />
      <AddNodeDrawer 
        isOpen={nodeDrawerOpen} 
        onClose={() => setNodeDrawerOpen(false)} 
        projectId={projectId} 
        parent={element}
        type={targetType} 
        allNodes={allNodes}
        node={drawerMode === "edit" ? element : undefined} 
      />
      <LogframeCommentDrawer 
        isOpen={commentDrawerOpen} 
        onClose={() => setCommentDrawerOpen(false)} 
        nodeId={element.id} 
        nodeTitle={element.title} 
      />
      <DuplicateActivityDialog 
        isOpen={duplicateDialogOpen} 
        onClose={() => setDuplicateDialogOpen(false)} 
        projectId={projectId} 
        activity={element} 
      />
      <DataVisualizationDialog 
        isOpen={vizDialogOpen} 
        onClose={() => setVizDialogOpen(false)} 
        indicatorId={editingIndicator?.id || ""} 
      />
    </div>
  );
}

function IndicatorRow({ 
  indicator, 
  depth, 
  onEdit, 
  onDelete,
  onAnalyze, 
  onComment,
  projectId,
  parentCode
}: { 
  indicator: Indicator, 
  depth: number, 
  onEdit: (ind: Indicator) => void, 
  onDelete: (id: string) => void,
  onAnalyze: (ind: Indicator) => void,
  onComment: (ind: Indicator) => void,
  projectId: string,
  parentCode?: string
}) {
  const navigate = useNavigate();

  return (
    <TableRow className="group min-h-[44px] items-center border-b border-gray-100 transition-colors hover:bg-gray-50/50 bg-white relative node-stripe-indicator">
      <TableCell 
        className="w-full p-0 relative"
      >
        <div 
          className="flex items-center h-full relative py-3"
          style={{ paddingLeft: `${depth * 32 + 16}px` }}
        >
          <div className="tree-node-vertical-line h-full top-0" style={{ left: `${(depth - 1) * 32 + 25}px` }} />
          <div className="tree-node-horizontal-line" style={{ left: `${(depth - 1) * 32 + 25}px`, width: '12px', top: '50%' }} />
          <div className="flex items-center gap-3 min-w-0">
             <div className="shrink-0">
               <LevelBadge 
                  level="Indicator" 
                  className="scale-90" 
                  customLabel={indicator.name?.toUpperCase() || "INDICATOR"} 
               />
             </div>
             <button 
                onClick={() => navigate(`/projects/${projectId}/indicators/${indicator.id}`)}
                className="text-[11.5px] font-bold text-gray-600 leading-tight hover:text-primary transition-colors text-left whitespace-normal break-words line-clamp-2"
             >
               {parentCode ? `${parentCode} — ` : ""}{indicator.description || indicator.name}
             </button>
          </div>
        </div>
      </TableCell>

      <TableCell className="w-[80px] px-4 border-none">
        <div className="flex flex-col justify-center text-[10.5px]">
          <span className="font-bold text-gray-800 leading-none">{indicator.baselineValue ?? 0}</span>
          {indicator.metadata?.baselineDate && (
            <span className="text-[9px] text-gray-400 font-bold mt-1 uppercase tracking-tight">{indicator.metadata.baselineDate}</span>
          )}
        </div>
      </TableCell>

      <TableCell className="w-[100px] px-4 border-none">
        <div className="flex flex-col justify-center text-[10.5px]">
          <span className="font-bold text-gray-800 leading-none">{indicator.targetValue ?? 0}</span>
        </div>
      </TableCell>

      <TableCell className="w-[110px] px-4 border-none">
          <Badge variant="outline" className="bg-gray-50/50 border-gray-100 text-[9px] font-bold text-gray-500 uppercase tracking-wider px-2 py-0.5 rounded">
            {indicator.frequency || "Annually"}
          </Badge>
      </TableCell>

      <TableCell className="w-[120px] px-4 border-none">
        <div className="flex flex-col justify-center">
          <Badge variant="outline" className="bg-orange-50/50 border-orange-100 text-[9px] font-bold text-[#f5a623] uppercase tracking-wider px-2 py-0.5 rounded w-fit">
            {indicator.dataType?.toLowerCase()}
          </Badge>
         {indicator.metadata?.progressCumulativeRelation && (
           <span className="text-[9px] text-gray-400 font-bold mt-1 whitespace-normal uppercase tracking-tight">
             {indicator.metadata.progressCumulativeRelation}
           </span>
         )}
        </div>
      </TableCell>

      <TableCell className="w-[160px] px-6 border-none">
        <div className="flex items-center justify-end gap-1 transition-all">
         <PermissionGate permission="logframe.view">
           <Button variant="ghost" size="icon-sm" onClick={() => onComment(indicator)} className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all">
              <MessageSquare size={13} />
           </Button>
         </PermissionGate>
         <PermissionGate permission="indicators.view">
           <Button variant="ghost" size="icon-sm" onClick={() => onAnalyze(indicator)} className="h-8 w-8 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-all">
              <BarChart3 size={13} />
           </Button>
         </PermissionGate>
         <PermissionGate permission="indicators.edit">
           <Button variant="ghost" size="icon-sm" onClick={() => onEdit(indicator)} className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all">
              <Pencil size={13} />
           </Button>
         </PermissionGate>
         <PermissionGate permission="indicators.delete">
           <Button variant="ghost" size="icon-sm" onClick={() => onDelete(indicator.id)} className="h-8 w-8 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all">
              <Trash2 size={13} />
           </Button>
         </PermissionGate>
        </div>
      </TableCell>
    </TableRow>
  );
}
