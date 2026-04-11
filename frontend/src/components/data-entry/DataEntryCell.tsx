import React, { useState, useEffect, useRef } from "react";
import { Input } from "../ui/input";
import { Loader2 } from "lucide-react";
import type { Indicator } from "../../types";
import type { Period } from "../../lib/indicator-calculations";

interface DataEntryCellProps {
  indicator: Indicator;
  currentPeriod: Period | null;
  onSave: (indicatorId: string, value: string) => Promise<void>;
}

export default function DataEntryCell({ indicator, currentPeriod, onSave }: DataEntryCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Get current value from indicator results
  const currentResult = indicator.results?.find(r => 
    currentPeriod &&
    r.periodStartDate === currentPeriod.startDate.toISOString().split('T')[0] &&
    r.periodEndDate === currentPeriod.endDate.toISOString().split('T')[0]
  );
  
  const displayValue = currentResult?.actualValue !== undefined ? currentResult.actualValue : "—";

  useEffect(() => {
    if (isEditing) {
      setValue(displayValue === "—" ? "" : displayValue.toString());
    }
  }, [isEditing, displayValue]);

  const handleSave = async (overrideValue?: string) => {
    const saveValue = (overrideValue ?? value).trim();
    
    // Only save if value changed and we aren't already saving
    if (saveValue !== displayValue.toString() && !isSaving) {
      setIsSaving(true);
      try {
        console.log(`[DataEntryCell] Saving indicator ${indicator.id} with value: ${saveValue}`);
        await onSave(indicator.id, saveValue);
      } catch (error) {
        console.error("[DataEntryCell] Failed to save:", error);
      } finally {
        setIsSaving(false);
      }
    }
    
    setIsEditing(false);
  };

  if (isSaving) {
    return (
      <div className="flex items-center justify-center w-16 h-8 bg-cyan-50/50 rounded-lg animate-pulse">
        <Loader2 className="w-3 h-3 text-[#48c1cf] animate-spin" />
      </div>
    );
  }

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        autoFocus
        type="number"
        className="w-24 h-8 bg-white border-2 border-[#48c1cf] text-[#48c1cf] rounded-lg text-center p-0 outline-none shadow-sm mx-auto [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => handleSave()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            handleSave();
          }
          if (e.key === "Escape") {
            setIsEditing(false);
          }
        }}
        onClick={(e) => e.stopPropagation()} 
      />
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setIsEditing(true)}
      className="text-[11px] font-black text-gray-600 border-b border-dotted border-[#48c1cf] transition-colors py-1 hover:text-[#48c1cf] cursor-pointer inline-block min-w-[60px] text-center"
    >
      {displayValue}
    </div>
  );
}
