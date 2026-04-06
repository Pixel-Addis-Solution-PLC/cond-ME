import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Star,
  Pencil,
  ChevronDown,
  Plus,
  Loader2,
  AlertCircle,
  Calendar,
  Briefcase,
  Upload,
  Link as LinkIcon,
  MessageSquare,
  ArrowLeft,
  Trash2,
  Globe
} from "lucide-react";
import { useLogframeNode, useToggleActivityFavorite, useUpdateLogframeNode } from "../hooks/useLogframe";
import LogframeCommentDrawer from "../components/logframe/LogframeCommentDrawer";
import { useState, useRef } from "react";
import { formatDate, cn } from "../lib/utils";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { Input } from "../components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "../components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";

export default function ActivityDetail() {
  const { id, activityId } = useParams<{ id: string, activityId: string }>();
  const navigate = useNavigate();
  const { data: activity, isLoading, isError } = useLogframeNode(activityId);
  const toggleFavorite = useToggleActivityFavorite();
  const updateNode = useUpdateLogframeNode();
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Dialog & Drawer Visibility
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isWorkPlanOpen, setIsWorkPlanOpen] = useState(false);
  const [workPlanType, setWorkPlanType] = useState<"planned" | "actual">("planned");

  // Form States
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [dateRanges, setDateRanges] = useState<Array<{ startDate: string, endDate: string }>>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <Loader2 className="text-primary animate-spin" size={32} />
        <p className="text-sm text-gray-500 font-medium">Loading activity details...</p>
      </div>
    );
  }

  if (isError || !activity) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500">
        <AlertCircle size={32} />
        <h2 className="text-2xl font-bold text-gray-800">Activity not found</h2>
        <Link 
          to={`/projects/${id}/activities`} 
          className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors"
        >
          Back to activities
        </Link>
      </div>
    );
  }

  const isFavorite = activity.metadata?.isFavorite;
  const progress = activity.metadata?.rate || 0;
  const status = activity.metadata?.status || "NOT STARTED";

  const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

  const handleSaveResource = (type: "link" | "file", data: any) => {
    const existingResources = activity.metadata?.files || [];
    const newResource = {
      ...data,
      id: Math.random().toString(36).substring(2, 9),
      type,
      createdAt: new Date().toISOString(),
      userName: "Wondwosen Gizachew", // This would normally come from an auth hook
    };

    updateNode.mutate({
      id: activity.id,
      metadata: {
        ...activity.metadata,
        files: [...existingResources, newResource]
      }
    });

    setIsLinkOpen(false);
    setIsUploadOpen(false);
    setLinkLabel("");
    setLinkUrl("");
    setSelectedFile(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const onUploadClick = () => {
    if (selectedFile) {
        handleSaveResource("file", { 
          name: selectedFile.name, 
          size: `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`,
          fileType: selectedFile.type 
        });
    }
  };

  const handleDeleteResource = (id: string) => {
     const existingResources = activity.metadata?.files || [];
     updateNode.mutate({
       id: activity.id,
       metadata: {
         ...activity.metadata,
         files: existingResources.filter((f: any) => f.id !== id)
       }
     });
  };

  const handleOpenWorkPlan = (type: "planned" | "actual") => {
    const existing = type === "planned" 
      ? activity.metadata?.plannedTimeline || [] 
      : activity.metadata?.actualTimeline || [];
    setWorkPlanType(type);
    setDateRanges(existing.length > 0 ? existing : [{ startDate: "", endDate: "" }]);
    setIsWorkPlanOpen(true);
  };

  const handleSaveTimeline = () => {
    const key = workPlanType === "planned" ? "plannedTimeline" : "actualTimeline";
    updateNode.mutate({
      id: activity.id,
      metadata: {
        ...activity.metadata,
        [key]: dateRanges.filter((r: any) => r.startDate && r.endDate)
      }
    });
    setIsWorkPlanOpen(false);
  };

  const renderTimelineBar = (ranges: any[], colorClass: string) => {
    return ranges.map((range: any, idx: number) => {
      if (!range.startDate) return null;
      const start = new Date(range.startDate);
      const end = new Date(range.endDate);
      const startMonth = start.getMonth();
      const endMonth = end.getMonth();
      
      const left = (startMonth / 12) * 100;
      const width = ((endMonth - startMonth + 1) / 12) * 100;

      return (
        <div 
          key={idx}
          className={cn("absolute top-1/2 -translate-y-1/2 h-3 rounded-sm shadow-sm", colorClass)}
          style={{ left: `${left}%`, width: `${width}%` }}
        />
      );
    });
  };

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in relative">
      {/* Top Thin Strap */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-primary/40 z-30" />
      
      {/* Sub Header / Action Bar */}
      <div className="bg-white border-b border-gray-100 px-8 py-3 shrink-0 flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center gap-5">
           <button 
             onClick={() => toggleFavorite.mutate(activity)}
             className={cn(
               "transition-all duration-200 hover:scale-110 active:scale-95",
               isFavorite ? "text-yellow-400" : "text-gray-300 hover:text-yellow-400/60"
             )}
           >
              <Star size={20} fill={isFavorite ? "currentColor" : "none"} strokeWidth={isFavorite ? 2 : 1.5} />
           </button>
           
           <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-gray-400 bg-gray-50 px-2.5 py-1 rounded-sm border border-gray-200 uppercase tracking-wider">
                 {activity.code || "ACT"}
              </span>
              <h1 className="text-[20px] font-medium text-gray-700 tracking-tight">
                 {activity.title}
              </h1>
              <button className="p-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all ml-2">
                 <Pencil size={14} />
              </button>
           </div>
        </div>

        <div className="flex items-center gap-8 h-full">
            <nav className="flex items-center gap-8 mr-8">
               {[
                 { label: "Overview", to: `/projects/${id}` },
                 { label: "Activities", to: `/projects/${id}/activities` },
                 { label: "Logframe", to: `/projects/${id}/logframe` },
                 { label: "Responsible", to: `/projects/${id}` }
               ].map((tab) => (
                 <Link 
                   key={tab.label} 
                   to={tab.to}
                   className={cn(
                     "text-[12px] font-medium cursor-pointer transition-all pb-1",
                     tab.label === "Activities" ? "text-primary border-b-2 border-primary" : "text-gray-400 hover:text-gray-600"
                   )}
                 >
                   {tab.label}
                 </Link>
               ))}
               <span className="text-[12px] font-medium text-gray-400 flex items-center gap-1 cursor-not-allowed">More <ChevronDown size={14} /></span>
            </nav>
            <div 
              onClick={() => setIsChatOpen(true)}
              className="h-10 w-10 flex items-center justify-center bg-primary text-white rounded-sm shadow-md cursor-pointer hover:bg-primary/90 transition-all group"
            >
               <MessageSquare size={18} className="group-hover:scale-110 transition-transform" />
            </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-[280px] border-r border-gray-100 bg-white overflow-y-auto scrollbar-thin px-8 py-8 space-y-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
            {/* Status Section */}
            <div className="space-y-4">
               <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Status</Label>
               <div className="pt-1">
                  <span className={cn(
                    "px-4 py-1.5 rounded-sm text-white text-[11px] font-black uppercase tracking-wider shadow-sm flex items-center justify-between group cursor-pointer",
                    status === "NOT STARTED" ? "bg-orange-400" : "bg-primary"
                  )}>
                    {status}
                    <Pencil size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
               </div>
            </div>

            {/* Implementation Gauge */}
            <div className="space-y-4">
               <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Implementation</Label>
               <div className="relative flex items-center justify-center py-2">
                  <svg className="w-24 h-24 transform -rotate-90">
                    <circle
                      cx="48"
                      cy="48"
                      r="40"
                      stroke="#f1f5f9"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r="40"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={251.2}
                      strokeDashoffset={251.2 - (251.2 * progress) / 100}
                      className="text-primary transition-all duration-1000 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[18px] font-black text-gray-700">{progress}%</span>
                  </div>
               </div>
            </div>

            {/* Metadata Fields */}
            <div className="space-y-6 pt-4 border-t border-gray-50">
               <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Description</Label>
                  <p className="text-[13px] text-gray-600 font-medium leading-relaxed italic">
                    {activity.metadata?.description || "No description provided."}
                  </p>
               </div>

               <div className="grid grid-cols-1 gap-6">
                  <div className="flex items-center justify-between">
                     <Label className="text-[11px] font-bold text-gray-700">Start date</Label>
                     <span className="text-[12px] font-medium text-gray-500">
                        {activity.metadata?.plannedTimeline?.[0]?.startDate || activity.metadata?.startDate || "-"}
                     </span>
                  </div>
                  <div className="flex items-center justify-between">
                     <Label className="text-[11px] font-bold text-gray-700">End date</Label>
                     <span className="text-[12px] font-medium text-gray-500">
                        {activity.metadata?.plannedTimeline?.[0]?.endDate || activity.metadata?.endDate || "-"}
                     </span>
                  </div>
                  <div className="flex items-center justify-between">
                     <Label className="text-[11px] font-bold text-gray-700">Output</Label>
                     <span className="text-[12px] font-bold text-primary">{activity.metadata?.parentCode || "1.1.1"}</span>
                  </div>
               </div>
            </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 overflow-y-auto p-12 space-y-20">
            {/* Files Section */}
            <section className="space-y-6">
               <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <h2 className="text-[24px] font-light text-primary/60 tracking-tight">Files</h2>
                  <div className="flex items-center gap-3">
                     <Button 
                       onClick={() => setIsLinkOpen(true)}
                       variant="outline" 
                       className="h-9 px-6 rounded-full border-primary text-primary font-black text-[11px] hover:bg-primary/5 uppercase tracking-wider"
                     >
                       Add a link
                     </Button>
                     <Button 
                       onClick={() => setIsUploadOpen(true)}
                       variant="outline" 
                       className="h-9 px-6 rounded-full border-primary text-primary font-black text-[11px] hover:bg-primary/5 uppercase tracking-wider"
                     >
                       Upload
                     </Button>
                  </div>
               </div>
               
               <div className="bg-white border border-gray-100 rounded-sm overflow-hidden">
                  <div className="grid grid-cols-[1fr_200px_150px_150px_50px] bg-gray-50/50 border-b border-gray-100">
                    <div className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Name</div>
                    <div className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Tag</div>
                    <div className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Date</div>
                    <div className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">User</div>
                    <div />
                  </div>
                  
                  {!activity.metadata?.files || activity.metadata.files.length === 0 ? (
                    <div className="p-12 text-center text-gray-300 italic text-[13px]">No resources yet</div>
                  ) : (
                    activity.metadata.files.map((file: any) => (
                      <div key={file.id} className="grid grid-cols-[1fr_200px_150px_150px_50px] border-b border-gray-50 group hover:bg-gray-50 transition-colors items-center">
                        <div className="px-6 py-4 flex items-center gap-3">
                           <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                              {file.type === "link" ? <Globe size={14} /> : <Upload size={14} />}
                           </div>
                           <span className="text-[13px] font-bold text-gray-700">{file.name}</span>
                        </div>
                        <div className="px-6 py-4 flex">
                           <span className="px-2 py-1 bg-gray-100 text-[10px] font-bold text-gray-500 rounded uppercase">
                              {file.type}
                           </span>
                        </div>
                        <div className="px-6 py-4 text-[12px] text-gray-500 font-medium">
                           {formatDate(file.createdAt)}
                        </div>
                        <div className="px-6 py-4 text-[12px] text-gray-700 font-bold">
                           {file.userName}
                        </div>
                        <div className="px-6 py-4 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button 
                             onClick={() => handleDeleteResource(file.id)}
                             className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                           >
                              <Trash2 size={16} />
                           </button>
                        </div>
                      </div>
                    ))
                  )}
               </div>
            </section>

            {/* Work Plan Section */}
            <section className="space-y-6">
               <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <h2 className="text-[24px] font-light text-primary/60 tracking-tight">Work plan</h2>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-6 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                       <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-primary rounded-sm" /> Planned
                       </div>
                       <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-primary/20 rounded-sm stripe-bg" /> Actual
                       </div>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[11px] font-bold text-gray-600 cursor-pointer">
                       Y1 - 2026 <ChevronDown size={14} />
                    </div>
                  </div>
               </div>

               <div className="bg-white border border-gray-100 rounded-sm overflow-hidden">
                  <div className="grid grid-cols-[300px_1fr_40px] border-b border-gray-100 bg-gray-50/50">
                    <div className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400 border-r border-gray-100">Activity</div>
                    <div className="grid grid-cols-12 h-full items-center text-center">
                       {months.map((m, i) => (
                         <div key={i} className="text-[10px] font-bold text-gray-400 border-r last:border-0 border-gray-100 py-3">{m}</div>
                       ))}
                    </div>
                    <div />
                  </div>

                  <div className="grid grid-cols-[300px_1fr_40px] group border-b border-gray-50 hover:bg-gray-50/30 transition-colors">
                    <div className="px-6 py-4 border-r border-gray-100">
                       <span className="text-[12px] font-bold text-gray-700">{activity.code} - {activity.title}</span>
                    </div>
                    <div className="grid grid-cols-12 h-full relative">
                       {/* Background grid lines */}
                       {Array.from({length: 12}).map((_: any, i: number) => (
                         <div key={i} className="border-r last:border-0 border-gray-100/50 h-full" />
                       ))}
                       
                       {/* Planned timeline bars */}
                       {renderTimelineBar(activity.metadata?.plannedTimeline || [], "bg-primary")}

                       {/* Actual timeline bars */}
                       {renderTimelineBar(activity.metadata?.actualTimeline || [], "bg-primary/20 stripe-bg border border-primary/10")}
                    </div>
                    <div className="flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <button className="text-gray-400 hover:text-gray-700 p-2"><Pencil size={14} /></button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end" className="w-48 rounded-xl border-gray-200 shadow-2xl p-1">
                            <DropdownMenuItem 
                              onClick={() => handleOpenWorkPlan("planned")}
                              className="text-[13px] font-bold text-gray-600 hover:text-primary rounded-lg py-3 px-4 cursor-pointer gap-2"
                            >
                               Planned dates
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleOpenWorkPlan("actual")}
                              className="text-[13px] font-bold text-gray-600 hover:text-primary rounded-lg py-3 px-4 cursor-pointer gap-2"
                            >
                               Actual dates
                            </DropdownMenuItem>
                         </DropdownMenuContent>
                       </DropdownMenu>
                    </div>
                  </div>
               </div>
            </section>
        </main>
      </div>

      {/* Add Link Dialog */}
      <Dialog open={isLinkOpen} onOpenChange={setIsLinkOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl p-0 overflow-hidden border-none shadow-2xl">
          <DialogHeader className="p-8 bg-[#48c1cf] text-white space-y-1">
            <DialogTitle className="text-2xl font-medium tracking-tight">Add a link</DialogTitle>
          </DialogHeader>
          <div className="p-8 space-y-6">
            <div className="space-y-4">
              <Input 
                placeholder="Label" 
                value={linkLabel}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLinkLabel(e.target.value)}
                className="h-11 border-2 border-gray-100 rounded-lg text-sm font-medium focus:border-primary/30"
              />
              <Input 
                placeholder="http://example.com" 
                value={linkUrl}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLinkUrl(e.target.value)}
                className="h-11 border-2 border-gray-100 rounded-lg text-sm font-medium focus:border-primary/30"
              />
            </div>
            <div className="flex justify-center">
              <Button 
                onClick={() => handleSaveResource("link", { name: linkLabel || linkUrl, url: linkUrl })}
                disabled={!linkUrl}
                className="h-10 px-8 rounded-full border-2 border-[#48c1cf]/20 text-[#48c1cf] bg-white hover:bg-[#48c1cf]/5 font-bold uppercase tracking-widest text-[10px]"
              >
                Add
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl p-0 overflow-hidden border-none shadow-2xl">
          <DialogHeader className="p-8 bg-[#48c1cf] text-white space-y-1">
            <DialogTitle className="text-2xl font-medium tracking-tight whitespace-nowrap">Upload files</DialogTitle>
          </DialogHeader>
          <div className="p-8 space-y-6">
             <div 
               onClick={() => fileInputRef.current?.click()}
               className={cn(
                 "p-10 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-4 cursor-pointer transition-colors",
                 selectedFile ? "border-green-400 bg-green-50" : "border-[#48c1cf]/40 bg-[#48c1cf]/5 hover:bg-[#48c1cf]/10"
               )}
             >
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center shadow-sm",
                  selectedFile ? "bg-green-100 text-green-600" : "bg-white text-[#48c1cf]"
                )}>
                   <Upload size={24} />
                </div>
                <span className="text-sm font-medium text-gray-600 text-center">
                   {selectedFile ? selectedFile.name : "Drop files or click here to upload"}
                </span>
                <input 
                   type="file"
                   ref={fileInputRef}
                   onChange={handleFileChange}
                   className="hidden"
                />
             </div>
             <div className="flex justify-center">
              <Button 
                onClick={onUploadClick}
                disabled={!selectedFile}
                className="h-10 px-8 rounded-full border-2 border-[#48c1cf]/20 text-[#48c1cf] bg-white hover:bg-[#48c1cf]/5 font-bold uppercase tracking-widest text-[10px] disabled:opacity-50"
              >
                Upload
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Work Plan Drawer */}
      <Sheet open={isWorkPlanOpen} onOpenChange={setIsWorkPlanOpen}>
        <SheetContent className="sm:max-w-[500px] p-0 border-l-0 shadow-2xl flex flex-col h-full bg-white">
          <SheetHeader className="p-8 bg-[#48c1cf] text-white flex-row items-center gap-4 space-y-0 text-left shrink-0">
             <SheetTitle className="text-3xl font-medium tracking-tight text-white">Edit work plan</SheetTitle>
          </SheetHeader>
          
          <div className="flex-1 overflow-y-auto p-12 space-y-10">
             <div className="space-y-6">
                <Label className="text-[13px] font-black text-gray-800 uppercase tracking-wide">
                  {workPlanType === "planned" ? "Planned timeline" : "Actual timeline"}
                </Label>
                
                <div className="space-y-6">
                   <div className="grid grid-cols-[1fr_1fr_40px] gap-4">
                      <Label className="text-[11px] font-black text-gray-800">Start date *</Label>
                      <Label className="text-[11px] font-black text-gray-800">End date *</Label>
                      <div />
                   </div>

                   {dateRanges.map((range, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_1fr_40px] gap-4 items-center animate-in fade-in slide-in-from-top-1">
                        <Input 
                          type="date" 
                          value={range.startDate}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                             const newRanges = [...dateRanges];
                             newRanges[idx].startDate = e.target.value;
                             setDateRanges(newRanges);
                          }}
                          className="border-0 border-b border-dashed border-cyan-400 rounded-none px-0 h-10 shadow-none focus-visible:ring-0 text-[13px] font-medium text-cyan-600"
                        />
                        <Input 
                          type="date"
                          value={range.endDate}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const newRanges = [...dateRanges];
                            newRanges[idx].endDate = e.target.value;
                            setDateRanges(newRanges);
                          }}
                          className="border-0 border-b border-dashed border-cyan-400 rounded-none px-0 h-10 shadow-none focus-visible:ring-0 text-[13px] font-medium text-cyan-600"
                        />
                        <button 
                          onClick={() => setDateRanges(dateRanges.filter((_, i) => i !== idx))}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                        >
                           <Trash2 size={16} />
                        </button>
                      </div>
                   ))}

                   {dateRanges.length === 0 && (
                      <div className="text-gray-400 italic text-[13px] py-2">No dates</div>
                   )}

                   <div className="pt-2">
                      <Button 
                        onClick={() => setDateRanges([...dateRanges, { startDate: "", endDate: "" }])}
                        variant="outline" 
                        className="h-9 px-4 rounded-full border-2 border-cyan-400/30 text-cyan-500 font-black text-[10px] hover:bg-cyan-50 uppercase tracking-widest gap-2"
                      >
                         Add Dates <Plus size={14} strokeWidth={3} />
                      </Button>
                   </div>
                </div>
             </div>
          </div>

          <div className="p-8 border-t border-gray-100 flex justify-center sticky bottom-0 bg-white z-10 shrink-0">
             <Button 
               onClick={handleSaveTimeline}
               className="h-10 px-12 rounded-full border-2 border-cyan-400/30 text-cyan-500 bg-white hover:bg-cyan-50 font-black uppercase tracking-widest text-[11px]"
             >
                Save
             </Button>
          </div>
        </SheetContent>
      </Sheet>
      <LogframeCommentDrawer 
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        nodeId={activity.id}
        nodeTitle={activity.title}
      />
    </div>
  );
}
