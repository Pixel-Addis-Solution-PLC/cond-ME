import { useState, useEffect } from "react";
import { useToast } from "../hooks/use-toast";
import { 
  Plus, 
  Search,
  X,
  Pencil, 
  Trash2, 
  Star, 
  Table as TableIcon, 
  BarChart3, 
  ChevronLeft,
  RotateCcw,
  Share2,
  Download,
  Save,
  SlidersHorizontal,
  Pin
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "../lib/utils";
import { Button } from "../components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import AddReportDialog from "../components/analytics/AddReportDialog";
import ReportViewer from "../components/analytics/ReportViewer";
import ReportOptionsDrawer from "../components/analytics/ReportOptionsDrawer";
import { useReports, useDeleteReport, useReportData, useUpdateReport } from "../hooks/useReports";
import { Skeleton } from "../components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

export default function Analytics() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [currentOptions, setCurrentOptions] = useState<any>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  
  const { data: reports, isLoading } = useReports();
  const { data: reportDetail, isLoading: isLoadingDetail, refetch } = useReportData(selectedReportId);
  const deleteReport = useDeleteReport();
  const updateReport = useUpdateReport();

  // Initialize options from report metadata when report changes
  useEffect(() => {
    if (reportDetail?.report) {
       setCurrentOptions(reportDetail.report.metadata || {
          groupBy: "",
          orderBy: "createdAt",
          measures: [],
          filters: []
       });
    }
  }, [reportDetail?.report?.id]);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  const handleTitleEdit = () => {
    setEditTitle(reportDetail?.report.title || "");
    setIsEditingTitle(true);
  };

  const handleTitleSave = () => {
    if (!selectedReportId || !editTitle.trim()) return;
    updateReport.mutate({ id: selectedReportId, data: { title: editTitle } }, {
      onSuccess: () => { setIsEditingTitle(false); toast({ title: "Title updated" }); },
    });
  };

  const handleShare = () => {
    const url = `${window.location.origin}/analytics?report=${selectedReportId}`;
    navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    toast({ title: "Report link copied to clipboard" });
  };

  const handleBack = () => {
    setSelectedReportId(null);
    setIsOptionsOpen(false);
    setCurrentOptions(null);
  };

  const handleSave = () => {
    if (selectedReportId && currentOptions) {
      updateReport.mutate({
        id: selectedReportId,
        data: { metadata: currentOptions }
      });
    }
  };

  const handleReload = () => {
    refetch();
  };

  const handleOutputTypeChange = (val: string) => {
    if (selectedReportId) {
      updateReport.mutate({
        id: selectedReportId,
        data: { outputType: val }
      });
    }
  };

  const handleExport = () => {
    if (!reportDetail?.data || reportDetail.data.length === 0) return;
    
    const headers = Object.keys(reportDetail.data[0]).filter(k => 
      !['id', 'metadata', 'data', 'submittedBy', 'form', 'node'].includes(k) && typeof reportDetail.data[0][k] !== 'object'
    );
    
    const csvRows = [
      headers.join(","),
      ...reportDetail.data.map(row => headers.map(h => `"${String(row[h] || "").replace(/"/g, '""')}"`).join(","))
    ];
    
    const blob = new Blob([csvRows.join("\n")], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `${reportDetail.report.title || 'report'}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this report?")) {
      deleteReport.mutate(id);
    }
  };

  return (
    <div className="flex flex-col h-full -m-6 h-[calc(100vh-60px)] overflow-hidden bg-white">
      {/* Header Bar */}
      <div className="h-[60px] bg-[#f0f0f0] border-b border-gray-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-4 flex-1">
          {selectedReportId ? (
            <div className="flex items-center gap-3">
              <button 
                onClick={handleBack}
                className="w-10 h-10 -ml-2 hover:bg-gray-200 flex items-center justify-center transition-colors shrink-0"
              >
                <ChevronLeft size={24} className="text-gray-600" />
              </button>
              <div className="flex items-center gap-2">
                 {isEditingTitle ? (
                   <input
                     autoFocus
                     value={editTitle}
                     onChange={e => setEditTitle(e.target.value)}
                     onBlur={handleTitleSave}
                     onKeyDown={e => { if (e.key === "Enter") handleTitleSave(); if (e.key === "Escape") setIsEditingTitle(false); }}
                     className="text-[20px] font-medium text-gray-700 bg-transparent border-b-2 border-primary outline-none max-w-[300px]"
                   />
                 ) : (
                   <h1 className="text-[20px] font-medium text-gray-700 truncate max-w-[300px]">
                     {reportDetail?.report.title || "Loading..."}
                   </h1>
                 )}
                 <button onClick={handleTitleEdit} className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary/90 transition-colors">
                   <Pencil size={14} strokeWidth={3} />
                 </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <h1 className="text-[24px] font-normal text-gray-400">Analytics</h1>
              <button 
                onClick={() => setIsAddOpen(true)}
                className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary transition-colors shadow-sm"
              >
                <Plus size={20} strokeWidth={3} />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-0 h-full">
          {selectedReportId ? (
            <div className="flex items-center gap-3 pr-4 border-r border-gray-300 h-full">
               <Button onClick={handleReload} variant="outline" className="h-[32px] rounded-full border-primary text-primary hover:bg-primary/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none">
                 <RotateCcw size={14} /> RELOAD
               </Button>
               <Button onClick={handleExport} variant="outline" className="h-[32px] rounded-full border-primary text-primary hover:bg-primary/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none">
                 <Download size={14} /> EXPORT
               </Button>
               <Button 
                onClick={() => {
                   if (!selectedReportId) return;
                   const saved = localStorage.getItem('logalto_dashboard_layout');
                   let layout = saved ? JSON.parse(saved) : [];
                   if (!layout.includes(selectedReportId)) {
                      layout.push(selectedReportId);
                      localStorage.setItem('logalto_dashboard_layout', JSON.stringify(layout));
                      toast({ title: "Report pinned to Dashboard" });
                   } else {
                      toast({ title: "Already pinned to Dashboard" });
                   }
                }}
                variant="outline" 
                className="h-[32px] rounded-full border-primary text-primary hover:bg-primary/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none"
               >
                 <Pin size={14} /> PIN
               </Button>
               <Button onClick={handleShare} variant="outline" className="h-[32px] rounded-full border-primary text-primary hover:bg-primary/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none">
                 <Share2 size={14} /> {isCopied ? "COPIED!" : "SHARE"}
               </Button>
               <Button 
                onClick={handleSave} 
                disabled={updateReport.isPending}
                variant="outline" 
                className="h-[32px] rounded-full border-primary text-primary hover:bg-primary/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none"
               >
                 <Save size={14} /> {updateReport.isPending ? "SAVING..." : "SAVE"}
               </Button>
               
               <div className="ml-2 w-[220px]">
                 <Select 
                  value={reportDetail?.report.outputType || "Standard table"}
                  onValueChange={handleOutputTypeChange}
                 >
                    <SelectTrigger className="h-[32px] border-none bg-transparent hover:bg-gray-100/50 focus:ring-0 text-[13px] font-medium text-gray-700">
                       <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                       <SelectItem value="Standard table">Standard table</SelectItem>
                       <SelectItem value="Pivot table">Pivot table</SelectItem>
                       <SelectItem value="Pie chart">Pie chart</SelectItem>
                       <SelectItem value="Vertical bar chart">Vertical bar chart</SelectItem>
                       <SelectItem value="Vertical stacked bar chart">Vertical stacked bar chart</SelectItem>
                       <SelectItem value="Horizontal bar chart">Horizontal bar chart</SelectItem>
                       <SelectItem value="Horizontal stacked bar chart">Horizontal stacked bar chart</SelectItem>
                       <SelectItem value="Line chart">Line chart</SelectItem>
                       <SelectItem value="Geographic distribution">Geographic distribution</SelectItem>
                       <SelectItem value="Geographic location">Geographic location</SelectItem>
                       <SelectItem value="Icon chart">Icon chart</SelectItem>
                       <SelectItem value="Radar chart">Radar chart</SelectItem>
                    </SelectContent>
                 </Select>
               </div>
            </div>
          ) : (
             <div className="flex items-center gap-2 px-4">
               {searchOpen ? (
                 <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 h-8">
                   <Search size={13} className="text-gray-400 shrink-0" />
                   <input
                     autoFocus
                     value={search}
                     onChange={e => setSearch(e.target.value)}
                     placeholder="Search reports..."
                     className="outline-none text-sm text-gray-700 w-48 placeholder:text-gray-400 bg-transparent"
                   />
                   <button onClick={() => { setSearch(""); setSearchOpen(false); }} className="text-gray-400 hover:text-gray-600">
                     <X size={13} />
                   </button>
                 </div>
               ) : (
                 <button
                   onClick={() => setSearchOpen(true)}
                   className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
                 >
                   <Search size={15} />
                 </button>
               )}
             </div>
          )}
          
          {selectedReportId && (
            <button 
              onClick={() => setIsOptionsOpen(!isOptionsOpen)}
              className={cn(
                "w-[60px] h-[60px] flex items-center justify-center transition-colors",
                isOptionsOpen ? "bg-white text-primary" : "bg-primary text-white hover:bg-primary/90"
              )}
            >
              <SlidersHorizontal size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto bg-white p-8">
          {selectedReportId ? (
            isLoadingDetail ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-[400px] w-full" />
              </div>
            ) : reportDetail && (
              <ReportViewer 
                report={reportDetail.report} 
                data={reportDetail.data} 
                options={currentOptions || reportDetail.report.metadata}
              />
            )
          ) : (
            <>
              <h2 className="text-[22px] font-normal text-gray-600 mb-8 mt-2">My reports</h2>

              {/* Reports Table */}
              <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/50 hover:bg-transparent">
                      <TableHead className="w-12 px-6 py-3 text-[10px] uppercase font-bold text-gray-400"></TableHead>
                      <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Report title</TableHead>
                      <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Dataset</TableHead>
                      <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Created on</TableHead>
                      <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Created by</TableHead>
                      <TableHead className="w-32 px-6 py-3 text-[10px] uppercase font-bold text-gray-400 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      [1, 2, 3].map((i) => (
                        <TableRow key={i}>
                          <TableCell colSpan={6} className="px-6 py-4"><Skeleton className="h-4 w-full" /></TableCell>
                        </TableRow>
                      ))
                    ) : reports?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="py-20 text-center text-gray-400 font-medium">No reports found. Click "+" to create one.</TableCell>
                      </TableRow>
                    ) : (
                      reports?.filter(r =>
                        !search || r.title.toLowerCase().includes(search.toLowerCase()) || r.dataset.toLowerCase().includes(search.toLowerCase())
                      ).map((report) => (
                        <TableRow 
                          key={report.id} 
                          onClick={() => setSelectedReportId(report.id)}
                          className="group hover:bg-gray-50/30 transition-colors cursor-pointer"
                        >
                          <TableCell className="px-6 py-4">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                              {report.outputType.toLowerCase().includes('table') ? (
                                 <TableIcon size={14} />
                              ) : (
                                 <BarChart3 size={14} />
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className="text-[13px] font-bold text-gray-700 hover:text-primary transition-colors line-clamp-1">
                              {report.title}
                            </span>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className="text-[13px] text-gray-600 font-medium">{report.dataset}</span>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className="text-[12px] text-gray-500 font-medium whitespace-nowrap">
                              {formatDistanceToNow(new Date(report.createdAt))} ago
                            </span>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className="text-[13px] text-gray-700 font-bold">{report.createdBy?.name || "Unknown"}</span>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex items-center gap-1 justify-end">
                               <button
                                 onClick={e => { e.stopPropagation(); setSelectedReportId(report.id); }}
                                 className="h-8 w-8 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-primary/5 rounded-md transition-all"
                                 title="Open report"
                               >
                                 <Pencil size={14} />
                               </button>
                               <button 
                                 onClick={(e) => handleDelete(report.id, e)}
                                 className="h-8 w-8 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
                                 title="Delete"
                               >
                                 <Trash2 size={14} />
                               </button>
                               <button
                                 onClick={e => {
                                   e.stopPropagation();
                                   const saved = localStorage.getItem('logalto_dashboard_layout');
                                   let layout = saved ? JSON.parse(saved) : [];
                                   const isPinned = layout.includes(report.id);
                                   if (isPinned) {
                                     layout = layout.filter((id: string) => id !== report.id);
                                     toast({ title: "Unpinned from Dashboard" });
                                   } else {
                                     layout.push(report.id);
                                     toast({ title: "Pinned to Dashboard" });
                                   }
                                   localStorage.setItem('logalto_dashboard_layout', JSON.stringify(layout));
                                 }}
                                 className="h-8 w-8 flex items-center justify-center text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-md transition-all"
                                 title="Pin to Dashboard"
                               >
                                 <Star size={14} />
                               </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </div>

        {/* Options Drawer */}
        {selectedReportId && reportDetail && (
          <ReportOptionsDrawer 
            isOpen={isOptionsOpen} 
            onClose={() => setIsOptionsOpen(false)}
            onGenerate={handleReload}
            report={reportDetail.report}
            formDefinition={reportDetail.formDefinition}
            options={currentOptions || reportDetail.report.metadata || {}}
            setOptions={setCurrentOptions}
          />
        )}
      </div>

      <AddReportDialog 
        isOpen={isAddOpen} 
        onOpenChange={setIsAddOpen} 
      />
    </div>
  );
}
