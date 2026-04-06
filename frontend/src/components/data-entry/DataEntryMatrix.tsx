import { useState } from "react";
import {
  BarChart2,
  GitFork,
  MessageSquare,
  History,
} from "lucide-react";
import type { Indicator } from "../../types";
import { useAddIndicatorResult } from "../../hooks/useIndicators";
import { cn } from "../../lib/utils";
import { Input } from "../../components/ui/input";

interface DataEntryMatrixProps {
  indicators: Indicator[];
  projectId: string;
}

export default function DataEntryMatrix({ indicators, projectId }: DataEntryMatrixProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const addResultMutation = useAddIndicatorResult();

  if (indicators.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-100 italic text-gray-400">
        <div className="p-4 bg-white rounded-full shadow-sm mb-4">
           <BarChart2 size={24} className="text-gray-300" />
        </div>
        <p className="text-sm font-bold leading-none">No indicators found for this project</p>
        <p className="text-[10px] font-medium mt-2">Add indicators in the Logframe Design tab to start entering data</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full border-collapse min-w-[1000px]">
          <thead>
            {/* Main Group Headers */}
            <tr className="bg-gray-50/50 border-b border-gray-100">
               <th className="px-6 py-4 text-left w-[350px]">
                  <span className="text-[11px] font-bold text-gray-400">Indicator</span>
               </th>
               <th colSpan={2} className="px-4 py-4 border-l border-gray-100">
                  <span className="text-[11px] font-bold text-gray-400">Baseline</span>
               </th>
               <th colSpan={5} className="px-4 py-4 border-l border-gray-100 bg-[#48c1cf]/5">
                  <div className="flex items-center justify-center gap-2">
                     <span className="text-[11px] font-bold text-[#48c1cf]">Current</span>
                     <span className="px-2 py-0.5 bg-[#48c1cf] text-white text-[10px] font-bold rounded">2026 Q2</span>
                  </div>
               </th>
               <th colSpan={2} className="px-4 py-4 border-l border-gray-100">
                  <span className="text-[11px] font-bold text-gray-400">Final target</span>
               </th>
              <th className="px-4 py-4 border-l border-gray-100"></th>
            </tr>
            
            {/* Detail Subheaders */}
             <tr className="text-[10px] font-bold text-gray-400 border-b border-gray-100 bg-white">
              <th className="px-6 py-2"></th>
              <th className="px-2 py-2 border-l border-gray-100 text-center w-24">Date</th>
              <th className="px-2 py-2 text-center w-16">Value</th>
              
              <th className="px-2 py-2 border-l border-gray-100 bg-[#48c1cf]/5 text-center w-20">Progress</th>
              <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-20">Cumulative</th>
              <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-20">P. Target</th>
              <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-20">C. Target</th>
              <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-32">Notes</th>

              <th className="px-2 py-2 border-l border-gray-100 text-center w-20">Cumulative</th>
              <th className="px-2 py-2 text-center w-16">Rate</th>
              <th className="px-4 py-2 border-l border-gray-100"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {indicators.map((indicator, idx) => {
               const code = indicator.metadata?.code || (idx === 0 ? "1" : idx === 1 ? "1.1" : idx === 2 ? "1.1.1.1" : `1.${idx}`);
               const depth = code.split('.').length;
               
               return (
                <tr key={indicator.id} className="group hover:bg-gray-50/30 transition-colors h-16">
                  <td className="px-6 py-2">
                    <div className={cn(
                      "flex items-center gap-3 text-[12px] font-bold text-gray-700",
                      depth > 1 ? "pl-6" : ""
                    )}>
                      {depth > 1 && <GitFork size={12} className="rotate-90 text-gray-300 shrink-0" />}
                      <span className="text-[#48c1cf]/60 shrink-0">{code}</span>
                      <span className="truncate">{indicator.name}</span>
                    </div>
                  </td>
                  
                  {/* Baseline */}
                  <td className="px-2 py-2 text-center border-l border-gray-100">
                     <span className="text-[10px] font-bold text-gray-400">2026-01-01</span>
                  </td>
                  <td className="px-2 py-2 text-center">
                     <span className="text-[11px] font-black text-gray-700">{indicator.baselineValue || 0}</span>
                  </td>

                  {/* Current Section (Interactive) */}
                  <td className="px-2 py-2 border-l border-[#48c1cf]/10 bg-[#48c1cf]/10 text-center">
                    <button 
                      onClick={() => { setEditingId(indicator.id); setEditValue(""); }}
                      className="w-full text-[11px] font-black text-gray-400 hover:text-[#48c1cf] transition-colors py-1"
                    >
                      {editingId === indicator.id ? (
                        <Input 
                          autoFocus
                          type="number"
                          className="w-12 h-8 bg-white border-2 border-[#48c1cf] text-[#48c1cf] rounded-lg text-center p-0 outline-none shadow-sm"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={() => setEditingId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              // Save logic here
                              setEditingId(null);
                            }
                          }}
                        />
                      ) : (
                        "—"
                      )}
                    </button>
                  </td>
                  <td className="px-2 py-2 bg-[#48c1cf]/[0.02] text-center">
                    <span className="text-[11px] font-black text-gray-700">—</span>
                  </td>
                  <td className="px-2 py-2 bg-[#48c1cf]/[0.02] text-center">
                     <span className="text-[10px] font-bold text-gray-400">100.00</span>
                  </td>
                  <td className="px-2 py-2 bg-[#48c1cf]/[0.02] text-center">
                     <span className="text-[10px] font-bold text-gray-400">100.00</span>
                  </td>
                  <td className="px-2 py-2 bg-[#48c1cf]/[0.02] text-center">
                     <div className="w-full h-0.5 bg-[#48c1cf]/10 rounded-full scale-x-50 opacity-0 group-hover:opacity-100 transition-all duration-300" />
                  </td>

                  {/* Final Target */}
                  <td className="px-2 py-2 border-l border-gray-100 text-center">
                     <span className="text-[11px] font-black text-gray-700">{indicator.targetValue || "—"}</span>
                  </td>
                  <td className="px-2 py-2 text-center">
                    <div className="inline-block px-3 py-1 bg-gray-100 text-gray-500 text-[10px] font-bold rounded border border-gray-200">
                       N/A
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-2 border-l border-gray-100">
                    <div className="flex items-center gap-3 text-gray-300">
                      <button className="hover:text-[#48c1cf] transition-all transform hover:scale-110"><MessageSquare size={14} /></button>
                      <button className="hover:text-[#48c1cf] transition-all transform hover:scale-110"><BarChart2 size={14} /></button>
                      <button className="hover:text-[#48c1cf] transition-all transform hover:scale-110"><History size={14} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
