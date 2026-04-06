import { 
  MessageCircle, 
  Edit2, 
  Trash2, 
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCw,
  Search,
  Database
} from "lucide-react";
import { cn, getInitials } from "../../lib/utils";
import type { FormField, FormRecord } from "../../types";
import { formatDistanceToNow } from "date-fns";
import { Input } from "../ui/input";
import { Checkbox } from "../ui/checkbox";
import { Button } from "../ui/button";

interface RecordsGridProps {
  fields: FormField[];
  records: FormRecord[];
  onEdit: (record: FormRecord) => void;
  onDelete: (recordId: string) => void;
}

export default function RecordsGrid({ fields, records, onEdit, onDelete }: RecordsGridProps) {
  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden shadow-sm border border-gray-100 rounded-xl m-2">
      {/* Search & Bulk Actions Bar */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 group-hover:text-primary transition-colors z-10" size={16} />
          <Input 
            type="text" 
            placeholder="Search records..." 
            className="w-full pl-10 pr-4 h-10 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-9 w-9 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-full transition-all">
            <MoreHorizontal size={20} />
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-auto border-b border-gray-100 scrollbar-thin">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-20">
            <tr className="bg-gray-50/80 backdrop-blur-sm border-b border-gray-100 shadow-sm">
              <th className="px-4 py-3 w-10">
                <Checkbox className="h-4 w-4 rounded-md border-gray-300 data-[state=checked]:bg-primary" />
              </th>
              {fields.map((field) => (
                <th key={field.id} className="px-4 py-3 font-semibold text-gray-500 border-r border-gray-100 last:border-0 hover:bg-gray-100/50 transition-colors cursor-pointer min-w-[150px] text-[11px]">
                  {field.label}
                </th>
              ))}
              <th className="px-4 py-3 font-semibold text-gray-500 border-r border-gray-100 min-w-[120px] text-[11px]">Created</th>
              <th className="px-4 py-3 font-semibold text-gray-500 border-r border-gray-100 min-w-[120px] text-[11px]">Status</th>
              <th className="px-4 py-3 font-semibold text-gray-500 border-r border-gray-100 min-w-[150px] text-[11px]">Submitted by</th>
              <th className="px-4 py-3 font-semibold text-gray-400 text-center w-24 sticky right-0 bg-gray-50/80 text-[11px]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {records.map((record, idx) => (
              <tr key={record.id} className={cn("group transition-colors", idx % 2 === 0 ? "bg-white" : "bg-gray-50/20")}>
                <td className="px-4 py-3 text-center border-r border-transparent">
                  <Checkbox className="h-4 w-4 rounded-md border-gray-300 data-[state=checked]:bg-primary" />
                </td>
                {fields.map((field) => (
                  <td key={field.id} className="px-4 py-3 text-gray-700 whitespace-nowrap border-r border-gray-50 last:border-0 font-medium">
                    {record.data[field.id] || "—"}
                  </td>
                ))}
                 <td className="px-4 py-3 text-gray-400 border-r border-gray-50 font-medium">
                  {formatDistanceToNow(new Date(record.createdAt), { addSuffix: true })}
                </td>
                <td className="px-4 py-3 border-r border-gray-50">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[9px] font-bold border",
                    record.status === "APPROVED" ? "bg-success/10 text-success border-success/20" :
                    record.status === "PENDING" ? "bg-yellow-50 text-yellow-600 border-yellow-100" :
                    "bg-red-50 text-red-500 border-red-100"
                  )}>
                    {record.status}
                  </span>
                </td>
                <td className="px-4 py-3 border-r border-gray-50">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-semibold border border-primary/10">
                      {getInitials(record.submittedBy?.name || "User")}
                    </div>
                    <span className="text-gray-600 font-medium truncate max-w-[120px]">{record.submittedBy?.name || "Anonymous"}</span>
                  </div>
                </td>
                 <td className="px-2 py-3 sticky right-0 bg-white group-hover:bg-gray-50 transition-colors border-l border-gray-50 shadow-[-4px_0_12_rgba(0,0,0,0.02)]">
                  <div className="flex items-center justify-center gap-1">
                    <Button 
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-all p-0"
                      onClick={() => onEdit(record)}
                    >
                      <Edit2 size={14} />
                    </Button>
                    <Button 
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all p-0"
                      onClick={() => onDelete(record.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {records.length === 0 && (
          <div className="p-20 text-center">
             <Database className="mx-auto text-gray-100 mb-3" size={48} />
            <p className="text-sm text-gray-400 font-bold">No records found</p>
          </div>
        )}
      </div>

       {/* Pagination Footer */}
      <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-[11px] font-semibold text-gray-400">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" disabled className="h-8 w-8 text-gray-200 cursor-not-allowed p-0"><ChevronsLeft size={16} /></Button>
            <Button variant="ghost" size="icon" disabled className="h-8 w-8 text-gray-200 cursor-not-allowed p-0"><ChevronLeft size={16} /></Button>
            <span className="px-3 py-1 bg-white border border-gray-200 rounded text-gray-600 font-semibold">Page 1 of 1</span>
            <Button variant="ghost" size="icon" disabled className="h-8 w-8 text-gray-200 cursor-not-allowed p-0"><ChevronRight size={16} /></Button>
            <Button variant="ghost" size="icon" disabled className="h-8 w-8 text-gray-200 cursor-not-allowed p-0"><ChevronsRight size={16} /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-primary hover:bg-white transition-all ml-2 p-0"><RotateCw size={14} /></Button>
          </div>
        </div>
        <div>
          Displaying 1 - {records.length} of {records.length}
        </div>
      </div>
    </div>
  );
}
