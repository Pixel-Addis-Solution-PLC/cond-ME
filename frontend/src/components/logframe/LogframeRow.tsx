import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { 
  PlusCircle, 
  ChevronRight, 
  ChevronDown, 
  MoreVertical, 
  Edit2, 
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
  ArrowUpRight
} from "lucide-react";
import { cn } from "../../lib/utils";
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
      <div 
        className={cn(
          "group grid grid-cols-[1fr_80px_100px_110px_120px_160px] gap-0 min-h-[44px] items-start border-b border-gray-100 transition-colors bg-white relative",
          stripeClass,
          expanded && hasContent && "border-b-transparent"
        )}
      >
        <div 
          className="flex items-center min-w-0 h-full relative"
          style={{ paddingLeft: `${depth * 32 + 16}px` }}
        >
          {depth > 0 && (
            <div className="tree-node-vertical-line" style={{ left: `${(depth - 1) * 32 + 25}px` }} />
          )}
          {depth > 0 && (
            <div className="tree-node-horizontal-line" style={{ left: `${(depth - 1) * 32 + 25}px`, width: '12px' }} />
          )}
          
          {hasContent ? (
            <button 
              onClick={() => setExpanded(!expanded)}
              className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors mr-1 z-10 mt-3"
            >
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : (
            <div className="w-5 mr-1 mt-3" />
          )}

          <div 
            {...attributes} 
            {...listeners}
            className="w-8 h-8 flex items-center justify-center text-gray-300 hover:text-gray-400 cursor-grab active:cursor-grabbing mr-1 mt-1.5"
          >
            <GripVertical size={14} />
          </div>

          <div className="flex items-start gap-2.5 min-w-0 py-3.5">
             <div className="mt-0.5"><LevelBadge level={levelKey} /></div>
             {element.type === LogframeNodeType.ACTIVITY ? (
               <button 
                 onClick={() => navigate(`/projects/${projectId}/activities/${element.id}`)}
                 className="text-[11px] font-semibold text-gray-700 leading-tight hover:text-[#48c1cf] transition-colors text-left whitespace-normal break-words"
               >
                 {element.code ? `${element.code} — ` : ""}{element.title}
               </button>
             ) : (
               <span className="text-[11px] font-semibold text-gray-700 leading-tight whitespace-normal break-words">
                 {element.code ? `${element.code} — ` : ""}{element.title}
               </span>
             )}
          </div>
        </div>

        {/* Column Fillers */}
        <div className="border-l border-gray-100/50 h-full flex items-center px-4"></div>
        <div className="border-l border-gray-100/50 h-full flex items-center px-4"></div>
        <div className="border-l border-gray-100/50 h-full flex items-center px-4"></div>
        <div className="border-l border-gray-100/50 h-full flex items-center px-4"></div>

        {/* Actions Cell */}
        <div className="h-full border-l border-gray-100/50 flex items-start justify-end px-6 gap-2 pt-2.5">
           <DropdownMenu>
              <DropdownMenuTrigger asChild>
                 <Button variant="ghost" size="icon-sm" className="h-[28px] w-[28px] rounded-lg text-gray-400 hover:text-[#48c1cf] transition-all outline-none">
                    <Plus size={14} />
                 </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl border-gray-100 shadow-2xl p-1 bg-white">
                {element.type === LogframeNodeType.GOAL && (
                  <DropdownMenuItem onClick={() => { setTargetType(LogframeNodeType.OUTCOME); setNodeDrawerOpen(true); }} className="gap-2 py-2 rounded-lg cursor-pointer font-medium text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf]">
                      <GitFork size={14} className="opacity-40" /> Add outcome
                  </DropdownMenuItem>
                )}
                {element.type === LogframeNodeType.OUTCOME && (
                  <DropdownMenuItem onClick={() => { setTargetType(LogframeNodeType.OUTPUT); setNodeDrawerOpen(true); }} className="gap-2 py-2 rounded-lg cursor-pointer font-medium text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf]">
                      <PlusCircle size={14} className="opacity-40" /> Add output
                  </DropdownMenuItem>
                )}
                {element.type === LogframeNodeType.OUTPUT && (
                   <DropdownMenuItem onClick={() => { setTargetType(LogframeNodeType.ACTIVITY); setNodeDrawerOpen(true); }} className="gap-2 py-2 rounded-lg cursor-pointer font-medium text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf]">
                      <Pencil size={14} className="opacity-40" /> Add activity
                   </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-gray-50" />
                <DropdownMenuItem onClick={() => { setEditingIndicator(null); setIndicatorDrawerOpen(true); }} className="gap-2 py-2 rounded-lg cursor-pointer font-medium text-[#48c1cf] focus:bg-[#48c1cf]/5 focus:text-[#48c1cf]">
                   <Target size={14} /> Add indicator
                </DropdownMenuItem>
              </DropdownMenuContent>
           </DropdownMenu>

           <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
             <Button variant="ghost" size="icon" onClick={() => { setDrawerMode("edit"); setNodeDrawerOpen(true); }} className="h-8 w-8 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all p-0">
                <Pencil size={14} />
             </Button>
             <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => {
                  if (confirm(`Are you sure you want to delete this ${element.type.toLowerCase()}? This will also delete all its children and indicators.`)) {
                    deleteNode.mutate(element.id);
                  }
                }} 
                className="h-8 w-8 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all p-0"
              >
                <Trash2 size={14} />
             </Button>
           </div>
        </div>
      </div>

      {expanded && (
        <div className="flex flex-col w-full relative">
          {/* Indicators for this node */}
          {element.indicators?.map((indicator) => (
            <IndicatorRow
              key={indicator.id}
              indicator={indicator}
              depth={depth + 1}
              onEdit={(ind) => { setEditingIndicator(ind); setIndicatorDrawerOpen(true); }}
              onDelete={(id) => { 
                if (confirm("Are you sure you want to delete this indicator?")) {
                  deleteIndicator.mutate(id);
                }
              }}
              onAnalyze={(ind) => { setVizDialogOpen(true); }}
              onComment={(ind) => { setCommentDrawerOpen(true); }}
              projectId={projectId}
              parentCode={element.code}
            />
          ))}

          {/* Children nodes */}
          {element.children?.map((child) => (
            <LogframeRow
              key={child.id}
              element={child}
              depth={depth + 1}
              projectId={projectId}
              allNodes={allNodes}
            />
          ))}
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
    <div className="group grid grid-cols-[1fr_80px_100px_110px_120px_160px] gap-0 min-h-[44px] items-start border-b border-gray-50 transition-colors hover:bg-gray-50/30 bg-white relative node-stripe-indicator">
      <div 
        className="flex items-center h-full relative"
        style={{ paddingLeft: `${depth * 32 + 16}px` }}
      >
        <div className="tree-node-vertical-line mt-3" style={{ left: `${(depth - 1) * 32 + 25}px` }} />
        <div className="tree-node-horizontal-line mt-5" style={{ left: `${(depth - 1) * 32 + 25}px`, width: '12px' }} />
        <div className="flex items-start gap-3 min-w-0 py-3.5">
           <div className="mt-0.5">
             <LevelBadge 
                level="Indicator" 
                className="scale-90" 
                customLabel={indicator.name?.toUpperCase() || "INDICATOR"} 
             />
           </div>
           <button 
              onClick={() => navigate(`/projects/${projectId}/indicators/${indicator.id}`)}
              className="text-[11.5px] font-bold text-gray-600 leading-tight hover:text-[#48c1cf] transition-colors text-left whitespace-normal break-words"
           >
             {parentCode ? `${parentCode} — ` : ""}{indicator.description || indicator.name}
           </button>
        </div>
      </div>

      <div className="px-4 text-[10.5px] h-full border-l border-gray-100/30 flex flex-col justify-start pt-4">
         <span className="font-bold text-gray-800 leading-none">{indicator.baselineValue ?? 0}</span>
          {indicator.metadata?.baselineDate && (
            <span className="text-[9.5px] text-gray-400 font-bold mt-0.5">{indicator.metadata.baselineDate}</span>
          )}
      </div>

      <div className="px-4 text-[10.5px] h-full border-l border-gray-100/30 flex flex-col justify-start pt-4">
         <span className="font-bold text-gray-800 leading-none">{indicator.targetValue ?? 0}</span>
      </div>

      <div className="px-4 h-full border-l border-gray-100/30 flex items-start pt-3.5">
          <span className="text-[10px] font-bold text-gray-500 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded leading-none">
            {indicator.frequency || "Annually"}
          </span>
      </div>

      <div className="px-4 h-full border-l border-gray-100/30 flex flex-col justify-start pt-4">
          <span className="text-[10px] font-bold text-[#f5a623] leading-none capitalize">
            {indicator.dataType?.toLowerCase()}
          </span>
         {indicator.metadata?.progressCumulativeRelation && (
           <span className="text-[9.5px] text-gray-400 font-bold mt-0.5 whitespace-normal">
             {indicator.metadata.progressCumulativeRelation}
           </span>
         )}
      </div>

      <div className="h-full border-l border-gray-100/30 flex items-start justify-end px-6 gap-1 pt-2.5">
         <Button variant="ghost" size="icon" onClick={() => onComment(indicator)} className="h-8 w-8 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all p-0">
            <MessageSquare size={13} />
         </Button>
         <Button variant="ghost" size="icon" onClick={() => onAnalyze(indicator)} className="h-8 w-8 rounded-md text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-all p-0">
            <BarChart3 size={13} />
         </Button>
         <Button variant="ghost" size="icon" onClick={() => onEdit(indicator)} className="h-8 w-8 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all p-0">
            <Pencil size={13} />
         </Button>
         <Button variant="ghost" size="icon" onClick={() => onDelete(indicator.id)} className="h-8 w-8 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all p-0">
            <Trash2 size={13} />
         </Button>
      </div>
    </div>
  );
}
