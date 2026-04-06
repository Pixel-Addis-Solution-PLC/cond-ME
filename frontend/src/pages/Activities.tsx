import { useParams, Link } from "react-router-dom";
import { GitFork, Database, ArrowLeft, Loader2, AlertCircle, Plus, Search, Filter, MoreHorizontal, MessageSquare, Edit2, Copy, Trash2, Star } from "lucide-react";
import { useProject } from "../hooks/useProjects";
import { useLogframeTree } from "../hooks/useLogframe";
import { useState } from "react";
import { useCreateLogframeNode, useDeleteLogframeNode, useToggleActivityFavorite } from "../hooks/useLogframe";
import AddNodeDrawer from "../components/logframe/AddNodeDrawer";
import LogframeCommentDrawer from "../components/logframe/LogframeCommentDrawer";
import ActivityTable from "../components/activities/ActivityTable";
import { LogframeNodeType } from "../types";
import { Button, buttonVariants } from "../components/ui/button";
import { cn } from "../lib/utils";

export default function Activities() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading: projectLoading } = useProject(id);
  const { data: tree, isLoading: treeLoading, isError, error } = useLogframeTree(id);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [selectedChatNode, setSelectedChatNode] = useState<any>(null);

  const deleteNode = useDeleteLogframeNode(id!);
  const createNode = useCreateLogframeNode();
  const toggleFavorite = useToggleActivityFavorite();

  if (projectLoading || treeLoading) {
    return (
      <div className="flex flex-col items-center gap-4 text-gray-400 py-32">
        <Loader2 className="animate-spin" size={48} />
        <p className="text-sm font-bold">Loading activities...</p>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500 bg-red-50 rounded-2xl border border-red-100 mx-4">
        <AlertCircle size={48} />
        <p className="text-sm font-bold">Failed to load activities</p>
        <p className="text-xs text-red-400">{(error as any)?.message || "Project not found"}</p>
        <Link to="/projects" className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-11 px-8 rounded-xl border-2 border-gray-100 shadow-sm font-bold")}>
          Return to projects
        </Link>
      </div>
    );
  }

  // Extract all activities from the logframe tree
  const getAllActivities = (nodes: any[]): any[] => {
    let result: any[] = [];
    nodes.forEach(node => {
      if (node.type === "ACTIVITY") {
        result.push(node);
      }
      if (node.children) {
        result = [...result, ...getAllActivities(node.children)];
      }
    });
    return result;
  };

  const activities = getAllActivities(tree || []);

  const handleEdit = (activity: any) => {
    setSelectedNode(activity);
    setIsAddOpen(true);
  };

  const handleClose = () => {
    setIsAddOpen(false);
    setSelectedNode(null);
  };

  const handleDelete = (nodeId: string, title: string) => {
    if (confirm(`Are you sure you want to delete "${title}"?`)) {
      deleteNode.mutate(nodeId);
    }
  };

  const handleCopy = (activity: any) => {
    const { id: _, ...nodeData } = activity;
    createNode.mutate({
      ...nodeData,
      title: `${activity.title} (Copy)`,
      projectId: id!,
    });
  };

  const handleChat = (activity: any) => {
    setSelectedChatNode(activity);
    setIsChatOpen(true);
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-light text-gray-600 tracking-tight">Activities</h1>
          <Button 
            onClick={() => setIsAddOpen(true)}
            className="h-10 w-10 rounded-full bg-[#5bc0de] hover:bg-[#46b8da] shadow-md"
          >
            <Plus size={20} />
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-500 bg-white px-4 py-2 rounded-lg border border-gray-100 shadow-sm">
             <span className="font-medium">All activities</span>
             <Filter size={14} className="text-gray-400" />
          </div>
          <div className="flex bg-white/50 border border-gray-200 p-1 rounded-xl shadow-sm">
             <Button variant="ghost" size="sm" className="h-8 px-4 rounded-lg font-bold text-primary">List</Button>
             <Button variant="ghost" size="sm" className="h-8 px-4 rounded-lg font-bold text-gray-400 hover:text-gray-600">Chart</Button>
          </div>
          <Button variant="outline" className="h-10 w-10 p-0">
             <Search size={20} />
          </Button>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <ActivityTable 
          activities={activities as any} 
          projectId={id!} 
          onEdit={handleEdit as any}
          onDelete={handleDelete as any}
          onCopy={handleCopy as any}
          onChat={handleChat as any}
          onToggleFavorite={(activity: any) => toggleFavorite.mutate(activity)}
        />
      </div>

      <AddNodeDrawer 
        isOpen={isAddOpen}
        onClose={handleClose}
        projectId={id!}
        type={LogframeNodeType.ACTIVITY}
        node={selectedNode as any}
        allNodes={tree || []}
      />

      <LogframeCommentDrawer 
        isOpen={isChatOpen}
        onClose={() => { setIsChatOpen(false); setSelectedChatNode(null); }}
        nodeId={selectedChatNode?.id || ""}
        nodeTitle={selectedChatNode?.title || ""}
      />
    </div>
  );
}
