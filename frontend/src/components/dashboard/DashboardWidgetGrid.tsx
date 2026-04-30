import React, { useState, useEffect } from 'react';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripHorizontal, Maximize2, Trash2, MoreVertical, X } from 'lucide-react';
import ReportViewer from "../analytics/ReportViewer";
import { useReportData } from "../../hooks/useReports";
import { Skeleton } from "../ui/skeleton";
import { Button } from "../ui/button";
import type { Report } from "../../types";

interface WidgetProps {
  id: string;
  report: Report;
  onRemove: (id: string) => void;
  isOverlay?: boolean;
}

function DashboardWidget({ id, report, onRemove, isOverlay }: WidgetProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const { data: reportDetail, isLoading } = useReportData(report.id);
  
  const [isFullscreen, setIsFullscreen] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.4 : 1,
  };

  const widgetContent = (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden hover:shadow-md transition-shadow">
      {/* Widget Header */}
      <div className="h-10 bg-gray-50/80 border-b border-gray-100 flex items-center justify-between px-3 shrink-0 cursor-move group"
           {...(isOverlay ? {} : {ref: setNodeRef, ...attributes, ...listeners})}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <GripHorizontal size={14} className="text-gray-300 group-hover:text-gray-500" />
          <h3 className="text-[12px] font-bold text-gray-700 truncate">{report.title}</h3>
        </div>
        <div className="flex items-center gap-1"
             onPointerDown={(e) => e.stopPropagation()} // Prevent drag when clicking buttons
        >
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setIsFullscreen(true)} 
            className="h-7 w-7 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg p-0"
          >
            <Maximize2 size={12} />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => onRemove(id)} 
            className="h-7 w-7 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg p-0"
          >
            <X size={14} />
          </Button>
        </div>
      </div>
      
      {/* Widget Body */}
      <div className="flex-1 p-4 overflow-hidden relative">
        {isLoading ? (
          <div className="space-y-4">
             <Skeleton className="h-4 w-1/3" />
             <Skeleton className="h-[200px] w-full" />
          </div>
        ) : reportDetail ? (
          <div className="h-full transform scale-90 origin-top-left w-[111%]">
            <ReportViewer 
              report={reportDetail.report} 
              data={reportDetail.data} 
              options={reportDetail.report.metadata} 
            />
          </div>
        ) : (
          <div className="text-center text-xs text-gray-400 py-10">Data unavailable</div>
        )}
      </div>

      {isFullscreen && !isOverlay && (
        <div className="fixed inset-0 z-50 bg-black/50 p-8 flex flex-col" onPointerDown={(e) => e.stopPropagation()}>
          <div className="bg-white rounded-2xl flex-1 flex flex-col overflow-hidden shadow-2xl">
            <div className="h-14 bg-gray-50 flex items-center justify-between px-6 border-b border-gray-100 shrink-0">
               <h2 className="text-lg font-bold text-gray-800">{report.title}</h2>
               <Button variant="ghost" size="icon" onClick={() => setIsFullscreen(false)} className="rounded-full">
                 <X size={20} />
               </Button>
            </div>
            <div className="flex-1 overflow-auto p-8">
              {reportDetail && (
                <ReportViewer 
                  report={reportDetail.report} 
                  data={reportDetail.data} 
                  options={reportDetail.report.metadata} 
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isOverlay) {
    return <div style={{ height: '400px' }} className="rotate-2 scale-105 shadow-2xl">{widgetContent}</div>;
  }

  return (
    <div ref={setNodeRef} style={style} className="col-span-1 h-[400px]">
      {widgetContent}
    </div>
  );
}

export default function DashboardWidgetGrid({ availableReports }: { availableReports: Report[] }) {
  // Load layout from local storage or default to first 2 reports
  const [activeWidgets, setActiveWidgets] = useState<string[]>(() => {
    const saved = localStorage.getItem('logalto_dashboard_layout');
    if (saved) return JSON.parse(saved);
    return availableReports.slice(0, 2).map((r: Report) => r.id);
  });

  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 } // prevent accidental drag on click
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    localStorage.setItem('logalto_dashboard_layout', JSON.stringify(activeWidgets));
  }, [activeWidgets]);

  const handleDragStart = (event: any) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setActiveWidgets((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
    setActiveId(null);
  };

  const handleRemoveWidget = (id: string) => {
    setActiveWidgets(prev => prev.filter(wId => wId !== id));
  };

  // Add all missing reports (for demo purposes if they click 'add widget', but we'll show them automatically if they want)
  const unpinnedReports = availableReports.filter(r => !activeWidgets.includes(r.id));

  return (
    <div className="space-y-4">
      {/* Dynamic Grid Layout */}
      <DndContext 
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <SortableContext items={activeWidgets} strategy={rectSortingStrategy}>
            {activeWidgets.map(id => {
              const rep = availableReports.find(r => r.id === id);
              if (!rep) return null;
              return (
                <DashboardWidget 
                  key={id} 
                  id={id} 
                  report={rep} 
                  onRemove={handleRemoveWidget} 
                />
              );
            })}
          </SortableContext>
        </div>

        <DragOverlay>
          {activeId ? (
            <DashboardWidget 
              id={activeId} 
              report={availableReports.find(r => r.id === activeId)!} 
              onRemove={() => {}} 
              isOverlay 
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Quick Add Widget Interface */}
      {unpinnedReports.length > 0 && (
        <div className="p-6 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50 flex flex-col items-center justify-center text-center">
           <h3 className="text-sm font-bold text-gray-700 mb-2">Pin more reports to your dashboard</h3>
           <div className="flex flex-wrap gap-2 justify-center">
             {unpinnedReports.map(rep => (
               <Button 
                key={rep.id} 
                variant="outline" 
                size="sm"
                onClick={() => setActiveWidgets(prev => [...prev, rep.id])}
                className="rounded-full text-[11px] font-bold text-[#00acc1] border-[#00acc1]/20 bg-white hover:bg-[#00acc1]/5"
               >
                 + {rep.title}
               </Button>
             ))}
           </div>
        </div>
      )}
    </div>
  );
}
