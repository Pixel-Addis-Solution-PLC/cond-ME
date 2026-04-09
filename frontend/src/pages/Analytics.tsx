import { useState, useEffect } from "react";
import { 
  Plus, 
  Search, 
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
  Ruler,
  Pin
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "../lib/utils";
import { Button } from "../components/ui/button";
import AddReportDialog from "../components/analytics/AddReportDialog";
import ReportViewer from "../components/analytics/ReportViewer";
import ReportOptionsDrawer from "../components/analytics/ReportOptionsDrawer";
import { useReports, useDeleteReport, useReportData, useUpdateReport } from "../hooks/useReports";
import { Skeleton } from "../components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

export default function Analytics() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [currentOptions, setCurrentOptions] = useState<any>(null); // State for unsaved changes
  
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
                 <h1 className="text-[20px] font-medium text-gray-700 truncate max-w-[300px]">
                   {reportDetail?.report.title || "Loading..."}
                 </h1>
                 <button className="w-8 h-8 rounded-full bg-[#00bcd4] text-white flex items-center justify-center hover:bg-[#00acc1] transition-colors">
                   <Pencil size={14} strokeWidth={3} />
                 </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <h1 className="text-[24px] font-normal text-gray-400">Analytics</h1>
              <button 
                onClick={() => setIsAddOpen(true)}
                className="w-8 h-8 rounded-full bg-[#00bcd4] text-white flex items-center justify-center hover:bg-[#00acc1] transition-colors shadow-sm"
              >
                <Plus size={20} strokeWidth={3} />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-0 h-full">
          {selectedReportId ? (
            <div className="flex items-center gap-3 pr-4 border-r border-gray-300 h-full">
               <Button onClick={handleReload} variant="outline" className="h-[32px] rounded-full border-[#00bcd4] text-[#00bcd4] hover:bg-[#00bcd4]/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none">
                 <RotateCcw size={14} /> RELOAD
               </Button>
               <Button onClick={handleExport} variant="outline" className="h-[32px] rounded-full border-[#00bcd4] text-[#00bcd4] hover:bg-[#00bcd4]/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none">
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
                      alert("Report pinned to your Dashboard!");
                   } else {
                      alert("Report is already on your dashboard.");
                   }
                }}
                variant="outline" 
                className="h-[32px] rounded-full border-[#00bcd4] text-[#00bcd4] hover:bg-[#00bcd4]/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none"
               >
                 <Pin size={14} /> PIN
               </Button>
               <Button variant="outline" className="h-[32px] rounded-full border-[#00bcd4] text-[#00bcd4] hover:bg-[#00bcd4]/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none">
                 <Share2 size={14} /> SHARE
               </Button>
               <Button 
                onClick={handleSave} 
                disabled={updateReport.isPending}
                variant="outline" 
                className="h-[32px] rounded-full border-[#00bcd4] text-[#00bcd4] hover:bg-[#00bcd4]/5 font-bold text-[10px] uppercase gap-1.5 px-4 shadow-none"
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
             <div className="w-10 h-[60px] bg-[#00acc1] flex items-center justify-center cursor-pointer hover:bg-[#0097a7] transition-colors">
                <Search size={22} className="text-white" />
             </div>
          )}
          
          {selectedReportId && (
            <button 
              onClick={() => setIsOptionsOpen(!isOptionsOpen)}
              className={cn(
                "w-[60px] h-[60px] flex items-center justify-center transition-colors",
                isOptionsOpen ? "bg-white text-[#00acc1]" : "bg-[#00acc1] text-white hover:bg-[#0097a7]"
              )}
            >
              <Ruler size={24} className="rotate-45" />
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
              <div className="border border-gray-200 rounded-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-white">
                      <th className="w-12 px-4 py-3"></th>
                      <th className="px-4 py-3 text-[12px] font-bold text-black uppercase tracking-tight">Report title</th>
                      <th className="px-4 py-3 text-[12px] font-bold text-black uppercase tracking-tight">Dataset</th>
                      <th className="px-4 py-3 text-[12px] font-bold text-black uppercase tracking-tight">Created on</th>
                      <th className="px-4 py-3 text-[12px] font-bold text-black uppercase tracking-tight">Created by</th>
                      <th className="w-[120px] px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      [1, 2, 3].map((i) => (
                        <tr key={i} className="border-b border-gray-100 last:border-0 h-[52px]">
                          <td colSpan={6} className="px-4"><Skeleton className="h-4 w-full" /></td>
                        </tr>
                      ))
                    ) : reports?.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-20 text-center text-gray-400 font-medium">No reports found. Click "+" to create one.</td>
                      </tr>
                    ) : (
                      reports?.map((report) => (
                        <tr 
                          key={report.id} 
                          onClick={() => setSelectedReportId(report.id)}
                          className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors group cursor-pointer h-[52px]"
                        >
                          <td className="px-4 py-3 flex items-center justify-center">
                            {report.outputType.toLowerCase().includes('table') ? (
                               <TableIcon size={14} className="text-gray-400" />
                            ) : (
                               <BarChart3 size={14} className="text-gray-400" />
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[13px] font-medium text-gray-800 hover:text-[#00bcd4] hover:underline transition-colors line-clamp-1">
                              {report.title}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[13px] text-gray-600 font-medium">{report.dataset}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[13px] text-gray-500 whitespace-nowrap">
                              {formatDistanceToNow(new Date(report.createdAt))} ago
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[13px] text-gray-800 font-medium">{report.createdBy?.name || "Unknown"}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                               <button className="text-gray-400 hover:text-gray-600 transition-colors">
                                 <Pencil size={15} />
                               </button>
                               <button 
                                 onClick={(e) => handleDelete(report.id, e)}
                                 className="text-gray-400 hover:text-red-500 transition-colors"
                               >
                                 <Trash2 size={15} />
                               </button>
                               <button className="text-gray-400 hover:text-amber-400 transition-colors">
                                 <Star size={15} />
                               </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Options Drawer */}
        {selectedReportId && reportDetail && (
          <ReportOptionsDrawer 
            isOpen={isOptionsOpen} 
            onClose={() => setIsOptionsOpen(false)}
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
