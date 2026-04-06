import {
  Type,
  FolderTree,
  ListTree,
  List,
  LayoutTemplate,
  SlidersHorizontal,
  Grid3X3,
  Calendar,
  Hash,
  Binary,
  ToggleLeft,
  MapPin,
  Network,
  FileUp,
  PenTool,
  Navigation,
  Link as LinkIcon,
} from "lucide-react";
import { useDraggable } from "@dnd-kit/core";
import { cn } from "../../lib/utils";
import type { FieldType } from "../../types/form";

interface PaletteItem {
  id: string;
  type: FieldType;
  icon: any; // Lucide icon
  label: string;
}

const PALETTE_ITEMS: PaletteItem[] = [
  { id: "text", type: "Text", icon: Type, label: "Text" },
  { id: "projects", type: "Projects", icon: FolderTree, label: "Projects" },
  { id: "proj-act", type: "Project activities", icon: ListTree, label: "Project activities" },
  { id: "sys-list", type: "System or project list", icon: List, label: "System or project list" },
  { id: "cust-form", type: "Custom form", icon: LayoutTemplate, label: "Custom form" },
  { id: "cust-opt", type: "Custom options", icon: SlidersHorizontal, label: "Custom options" },
  { id: "mc-grid", type: "Multiple choice grid", icon: Grid3X3, label: "Multiple choice grid" },
  { id: "date", type: "Date", icon: Calendar, label: "Date" },
  { id: "num", type: "Number", icon: Hash, label: "Number" },
  { id: "num-unf", type: "Unformatted number", icon: Binary, label: "Unformatted number" },
  { id: "yesno", type: "Yes/No", icon: ToggleLeft, label: "Yes/No" },
  { id: "loc", type: "Location", icon: MapPin, label: "Location" },
  { id: "org", type: "Organizational unit", icon: Network, label: "Organizational unit" },
  { id: "file", type: "File", icon: FileUp, label: "File" },
  { id: "sig", type: "Signature", icon: PenTool, label: "Signature" },
  { id: "latlong", type: "Latitude/longitude", icon: Navigation, label: "Latitude/longitude" },
  { id: "link", type: "Link", icon: LinkIcon, label: "Link" },
];

interface FieldPaletteProps {
  onAddClick?: (type: string) => void;
}

export default function FieldPalette({ onAddClick }: FieldPaletteProps) {
  return (
    <div className="w-[260px] bg-white border-r border-gray-200 h-full flex flex-col shrink-0">
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {PALETTE_ITEMS.map((item) => (
          <DraggablePaletteItem 
            key={item.id} 
            item={item} 
            onClick={() => onAddClick?.(item.type)} 
          />
        ))}
      </div>
    </div>
  );
}

function DraggablePaletteItem({ item, onClick }: { item: PaletteItem; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${item.id}`,
    data: {
      type: item.type,
      isPaletteItem: true
    }
  });

  const Icon = item.icon;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary rounded-md cursor-grab active:cursor-grabbing transition-colors",
        isDragging && "opacity-40"
      )}
    >
      <Icon size={16} className="text-gray-400 shrink-0" />
      <span className="font-medium truncate">{item.label}</span>
    </div>
  );
}
