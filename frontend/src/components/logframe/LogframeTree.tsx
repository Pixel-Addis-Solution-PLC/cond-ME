import { useState, useRef } from "react";
import {
  DndContext,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  Plus,
  Download,
  Upload,
  ChevronDown,
  ChevronsUpDown,
  FileText,
  History,
  FileSpreadsheet,
  Loader2,
  CheckCircle2,
  GitFork,
  Target,
  LayoutGrid,
  Filter,
  Maximize2,
  Settings2
} from "lucide-react";
import LogframeRow from "./LogframeRow";
import AddNodeDrawer from "./AddNodeDrawer";
import { useCreateLogframeNode, useReorderLogframeNode } from "../../hooks/useLogframe";
import type { LogframeNode } from "../../types";
import { LogframeNodeType } from "../../types";
import { cn } from "../../lib/utils";
import api from "../../lib/api";
import { useQueryClient } from "@tanstack/react-query";

// Shadcn UI
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PermissionGate from "../auth/PermissionGate";

interface LogframeTreeProps {
  elements: LogframeNode[];
  projectId: string;
  projectTitle: string;
  customLevels?: string[];
}

const DEFAULT_LEVELS = ["Goal", "Outcome", "Output", "Activity"];

export default function LogframeTree({ elements, projectId, projectTitle, customLevels }: LogframeTreeProps) {
  const levels = customLevels?.length ? customLevels : DEFAULT_LEVELS;
  const [allExpanded, setAllExpanded] = useState(true);
  const [nodeDrawerOpen, setNodeDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<"add" | "edit">("add");
  const [targetType, setTargetType] = useState<LogframeNodeType>(LogframeNodeType.GOAL);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const reorderNodeMutation = useReorderLogframeNode(projectId);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleAddGoal = () => {
    setTargetType(LogframeNodeType.GOAL);
    setDrawerMode("add");
    setNodeDrawerOpen(true);
  };

  const handleGenerateTemplate = async () => {
    try {
      const response = await api.get("/logframe/template", { responseType: "blob" });
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "logframe_template.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error("Error downloading template:", error);
      console.error("Error details:", error.response?.data);
      alert(`Template download failed: ${error.response?.data?.message || error.message || 'Unknown error'}`);
    }
  };

  const handleImportClick = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    
    setTimeout(() => {
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    }, 100);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setIsImporting(true);
    try {
      const response = await api.post(`/logframe/import/${projectId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      console.log('Import response:', response);
      
      setImportSuccess(true);
      queryClient.invalidateQueries({ queryKey: ["logframe", projectId] });
      setTimeout(() => setImportSuccess(false), 3000);
    } catch (error: any) {
      console.error("Import failed:", error);
      console.error("Error details:", error.response?.data);
      alert(`Import failed: ${error.response?.data?.message || error.message || 'Unknown error'}`);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get(`/logframe/export/${projectId}`, { responseType: "blob" });
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `logframe_export_${projectTitle.replace(/\s+/g, "_")}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error("Error exporting logframe:", error);
      console.error("Error details:", error.response?.data);
      alert(`Export failed: ${error.response?.data?.message || error.message || 'Unknown error'}`);
    }
  };

  const findNodeAndParent = (nodes: LogframeNode[], id: string, parentId: string | null = null): { node: LogframeNode, parentId: string | null, siblings: LogframeNode[] } | null => {
    for (const node of nodes) {
      if (node.id === id) return { node, parentId, siblings: nodes };
      if (node.children?.length) {
        const result = findNodeAndParent(node.children, id, node.id);
        if (result) return result;
      }
    }
    return null;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
       const activeId = active.id as string;
       const overId = over.id as string;

       const activeInfo = findNodeAndParent(elements, activeId);
       const overInfo = findNodeAndParent(elements, overId);

       if (activeInfo && overInfo) {
          const newOrder = overInfo.siblings.findIndex(s => s.id === overId);
          reorderNodeMutation.mutate({
            nodeId: activeId,
            parentId: overInfo.parentId,
            newOrder: newOrder
          });
       }
    }
  };

  const flattenNodes = (nodes: LogframeNode[]): LogframeNode[] => {
    let result: LogframeNode[] = [];
    for (const node of nodes) {
      result.push(node);
      if (node.children?.length > 0) {
        result = [...result, ...flattenNodes(node.children)];
      }
    }
    return result;
  };

  return (
    <DndContext 
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragEnd={handleDragEnd}
      modifiers={[restrictToVerticalAxis]}
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".csv" 
        style={{ display: 'none' }}
      />

      <div className="space-y-4 max-w-[1600px] mx-auto">
        {/* Modern Action Bar */}
        <div className="flex items-center justify-between h-14 bg-white border border-gray-100 rounded-xl px-5 sticky top-0 z-20">
          <div className="flex items-center gap-6">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-gray-400 mb-0.5 tracking-tight">Logical framework</span>
              <div className="flex items-center gap-2">
                 <h2 className="text-sm font-bold text-gray-800 tracking-tight leading-none">Project Design</h2>
                 <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/10 tracking-tight">{elements.length} Goals</span>
              </div>
            </div>
            <div className="h-8 w-px bg-gray-100" />
            <div className="flex items-center gap-1">
               <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" className="text-gray-400 hover:text-gray-900 border border-transparent hover:border-gray-50 h-9 w-9 rounded-lg">
                        <Filter size={16} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Filter View</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" onClick={() => setAllExpanded(!allExpanded)} className="text-gray-400 hover:text-primary border border-transparent hover:border-gray-50 h-9 w-9 rounded-lg">
                        <ChevronsUpDown size={16} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Expand/Collapse All</TooltipContent>
                  </Tooltip>
               </TooltipProvider>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {importSuccess && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-600 rounded-lg text-[9px] font-bold border border-green-100">
                <CheckCircle2 size={12} /> Import success
              </div>
            )}

            <PermissionGate permission="logframe.create">
              <Button 
                onClick={handleAddGoal}
                variant="outline"
                size="sm"
                className="h-9 rounded-lg border-gray-200 text-gray-600 hover:bg-primary/5 hover:text-primary transition-all font-bold text-[9px] gap-2 px-4 border-2"
              >
                <Plus size={14} strokeWidth={3} /> Add {levels[0] || "Goal"}
              </Button>
            </PermissionGate>
            
            <PermissionGate permission="logframe.create">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="brand"
                    size="sm"
                    disabled={isImporting}
                    className={cn(
                      "h-9 rounded-lg transition-all font-bold text-[9px] gap-2 px-5",
                      isImporting && "opacity-50"
                    )}
                  >
                    {isImporting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} strokeWidth={3} />}
                    Import
                    <ChevronDown size={12} strokeWidth={3} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl border-gray-100 p-1.5 bg-white">
                  <DropdownMenuItem onSelect={async (e) => { e.preventDefault(); await handleGenerateTemplate(); }} className="py-2.5 px-3 rounded-lg font-bold text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors cursor-pointer gap-2.5 text-xs">
                     <FileSpreadsheet size={16} className="text-gray-400" />
                     Generate Template
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleImportClick(); }} className="py-2.5 px-3 rounded-lg font-bold text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors cursor-pointer gap-2.5 text-xs">
                     <FileText size={16} className="text-gray-400" />
                     Import Template
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1.5 bg-gray-50" />
                  <DropdownMenuItem onSelect={(e) => { e.preventDefault(); }} className="py-2.5 px-3 rounded-lg font-bold text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors cursor-pointer gap-2.5 text-xs">
                     <History size={16} className="text-gray-400" />
                     Import History
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </PermissionGate>

            <PermissionGate permission="logframe.view">
              <Button 
                variant="outline"
                size="sm"
                onClick={handleExport}
                className="h-9 rounded-lg border-gray-200 text-gray-400 hover:text-gray-900 transition-all font-bold text-[9px] gap-2 px-4"
              >
                <Download size={14} strokeWidth={3} /> Export
              </Button>
            </PermissionGate>
          </div>
        </div>

        {/* Professional Table Container */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden min-h-[600px] flex flex-col shadow-sm">
          <Table>
            {/* Table Header */}
            <TableHeader className="sticky top-0 z-10 bg-white">
              <TableRow className="bg-gray-50/50 hover:bg-transparent border-b border-gray-100 h-11">
                <TableHead className="w-full px-6 text-[10px] uppercase font-bold text-gray-400">Element title</TableHead>
                <TableHead className="w-[80px] px-4 text-[10px] uppercase font-bold text-gray-400">Baseline</TableHead>
                <TableHead className="w-[100px] px-4 text-[10px] uppercase font-bold text-gray-400">Target</TableHead>
                <TableHead className="w-[110px] px-4 text-[10px] uppercase font-bold text-gray-400">Frequency</TableHead>
                <TableHead className="w-[120px] px-4 text-[10px] uppercase font-bold text-gray-400">Type</TableHead>
                <TableHead className="w-[160px] px-6 text-right text-[10px] uppercase font-bold text-gray-400">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="relative">
              <SortableContext items={elements.map(el => el.id)} strategy={verticalListSortingStrategy}>
                {elements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-[500px]">
                      <div className="flex flex-col items-center justify-center text-center animate-in fade-in duration-500">
                        <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-6 border border-gray-100">
                           <GitFork size={32} strokeWidth={1.5} className="text-primary" />
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-sm font-bold text-gray-900 tracking-tight">No framework defined</p>
                          <p className="text-[11px] font-bold text-gray-400 max-w-xs px-10">Start by adding a goal or import data.</p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  elements.map((el) => (
                    <LogframeRow
                      key={el.id}
                      element={el}
                      depth={0}
                      projectId={projectId}
                      allNodes={flattenNodes(elements)}
                    />
                  ))
                )}
              </SortableContext>
            </TableBody>
          </Table>
        </div>

        {/* Compact Legend */}
        <div className="flex items-center justify-between px-6 py-4 bg-white/50 border border-gray-100 rounded-xl">
          <div className="flex items-center gap-6">
            {[
              { label: levels[0] || "Goal", color: "#2c5e7b" },
              { label: levels[1] || "Outcome", color: "hsl(var(--primary))" },
              { label: levels[2] || "Output", color: "hsl(var(--primary))" },
              { label: levels[3] || "Activity", color: "#9b8cb9" },
              { label: "Indicator", color: "#f5a623" },
            ].map(({ label, color }) => (
              <div key={label} className="flex items-center gap-2 group cursor-default">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
                <span className="text-[9px] font-bold text-gray-400 group-hover:text-gray-600 transition-colors tracking-tight">{label}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 text-[9px] font-bold text-gray-400 px-4 py-1.5 bg-gray-50 rounded-lg">
             <div className="flex items-center gap-1.5"><LayoutGrid size={12} /> Dense view</div>
             <div className="h-3 w-px bg-gray-200" />
             <div className="flex items-center gap-1.5 text-gray-300 underline underline-offset-4 cursor-pointer hover:text-gray-500">Show details</div>
          </div>
        </div>
      </div>

      <AddNodeDrawer
        isOpen={nodeDrawerOpen}
        onClose={() => setNodeDrawerOpen(false)}
        projectId={projectId}
        allNodes={flattenNodes(elements)}
        type={targetType}
        node={undefined}
      />
    </DndContext>
  );
}
