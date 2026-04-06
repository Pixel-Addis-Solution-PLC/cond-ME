import { useState } from "react";
import { 
  GripVertical, 
  ChevronDown, 
  ChevronRight, 
  Plus, 
  Edit2, 
  Trash2, 
  X,
  Settings,
  Check,
  LayoutTemplate,
  Type,
  FolderTree,
  ListTree,
  List,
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
import { useDroppable } from "@dnd-kit/core";
import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "../../lib/utils";
import type { FormSection, FormField } from "../../types";
import FieldSettingsDrawer from "./FieldSettingsDrawer";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

export const FIELD_TYPES = [
  { value: "Text", label: "Text", icon: Type },
  { value: "Projects", label: "Projects", icon: FolderTree },
  { value: "Project activities", label: "Project activities", icon: ListTree },
  { value: "System or project list", label: "System or project list", icon: List },
  { value: "Custom form", label: "Custom form", icon: LayoutTemplate },
  { value: "Custom options", label: "Custom options", icon: SlidersHorizontal },
  { value: "Multiple choice grid", label: "Multiple choice grid", icon: Grid3X3 },
  { value: "Date", label: "Date", icon: Calendar },
  { value: "Number", label: "Number", icon: Hash },
  { value: "Unformatted number", label: "Unformatted number", icon: Binary },
  { value: "Yes/No", label: "Yes/No", icon: ToggleLeft },
  { value: "Location", label: "Location", icon: MapPin },
  { value: "Organizational unit", label: "Organizational unit", icon: Network },
  { value: "File", label: "File", icon: FileUp },
  { value: "Signature", label: "Signature", icon: PenTool },
  { value: "Latitude/longitude", label: "Latitude/longitude", icon: Navigation },
  { value: "Link", label: "Link", icon: LinkIcon },
];

interface FormFieldRowProps {
  field: FormField;
  sectionId: string;
  onRemove: () => void;
  onUpdate: (updates: Partial<FormField>) => void;
  onEdit: () => void;
}

function FormFieldRow({ field, sectionId, onRemove, onUpdate, onEdit }: FormFieldRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(field.label);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ 
    id: field.id,
    data: {
      type: 'field',
      sectionId
    }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.5 : 1
  };

  const handleUpdate = () => {
    onUpdate({ label });
    setIsEditing(false);
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 px-4 py-2.5 bg-white border border-gray-100 rounded-xl shadow-sm group hover:border-primary/30 transition-all mb-2"
    >
      <div {...attributes} {...listeners} className="text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing">
        <GripVertical size={14} />
      </div>
      
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <div className="flex items-center gap-2">
            <Input 
              autoFocus
              value={label}
              onChange={e => setLabel(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleUpdate()}
              className="flex-1 h-9 text-xs font-medium border-2 border-primary/20 rounded focus:outline-none focus:border-primary/40 px-2"
            />
            <Button size="icon" variant="ghost" onClick={handleUpdate} className="h-8 w-8 text-success hover:bg-success/10 rounded"><Check size={14} /></Button>
            <Button size="icon" variant="ghost" onClick={() => setIsEditing(false)} className="h-8 w-8 text-red-500 hover:bg-red-50 rounded"><X size={14} /></Button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-gray-700">{field.label}</span>
              {field.required && <span className="text-red-500 text-[10px]">*</span>}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <select 
                value={field.type}
                onChange={(e) => onUpdate({ type: e.target.value })}
                className="text-[11px] text-gray-400 font-medium bg-transparent border-0 p-0 focus:ring-0 cursor-pointer hover:text-primary transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                {FIELD_TYPES.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-50 p-1 rounded-xl shadow-sm border border-gray-100">
        <Button 
          variant="ghost"
          size="icon"
          onClick={onEdit}
          className="h-8 w-8 hover:bg-white rounded-lg text-gray-400 hover:text-primary transition-all animate-in fade-in slide-in-from-right-2 duration-200"
          title="Edit Properties"
        >
          <Edit2 size={15} />
        </Button>
        <div className="w-[1px] h-4 bg-gray-200" />
        <Button 
          variant="ghost"
          size="icon"
          onClick={onRemove}
          className="h-8 w-8 hover:bg-white rounded-lg text-gray-400 hover:text-red-500 transition-all animate-in fade-in slide-in-from-right-1 duration-300"
          title="Remove Field"
        >
          <Trash2 size={15} />
        </Button>
      </div>
    </div>
  );
}

interface SectionRowProps {
  section: FormSection;
  onRemove: () => void;
  onUpdate: (updates: Partial<FormSection>) => void;
  onEditField: (field: FormField) => void;
}

function SectionRow({ section, onRemove, onUpdate, onEditField }: SectionRowProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(section.title);

  const handleUpdate = () => {
    onUpdate({ title });
    setIsEditing(false);
  };

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ 
    id: section.id,
    data: {
      type: 'section'
    }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 5 : 1,
    opacity: isDragging ? 0.3 : 1
  };

  const handleAddField = () => {
    const newField: FormField = {
      id: `f-${Date.now()}`,
      type: "Text",
      label: "New Field",
      required: false,
      order: section.fields.length + 1
    };
    onUpdate({ fields: [...section.fields, newField] });
  };

  const removeField = (fieldId: string) => {
    onUpdate({ fields: section.fields.filter(f => f.id !== fieldId) });
  };

  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    onUpdate({
      fields: section.fields.map(f => f.id === fieldId ? { ...f, ...updates } : f)
    });
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      className="border border-gray-200 rounded-2xl bg-gray-50/50 mb-4 overflow-hidden shadow-sm hover:shadow-md transition-all"
    >
      <div className="flex items-center gap-2 px-4 py-3 bg-white border-b border-gray-200 group">
        <div {...attributes} {...listeners} className="text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing">
          <GripVertical size={16} />
        </div>
        
        <Button 
          variant="ghost"
          size="icon"
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-8 w-8 text-gray-400 hover:text-gray-600 transition-colors bg-transparent hover:bg-transparent"
        >
          {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
        </Button>

        <div className="flex-1">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Input 
                autoFocus
                value={title}
                onChange={e => setTitle(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleUpdate()}
                className="flex-1 h-9 text-sm font-semibold text-primary border-2 border-primary/20 rounded-xl focus:outline-none focus:border-primary/40 px-3"
              />
              <Button size="icon" variant="ghost" onClick={handleUpdate} className="h-9 w-9 text-success hover:bg-success/10 rounded-xl"><Check size={18} /></Button>
              <Button size="icon" variant="ghost" onClick={() => setIsEditing(false)} className="h-9 w-9 text-red-500 hover:bg-red-50 rounded-xl"><X size={18} /></Button>
            </div>
          ) : (
            <div className="text-sm font-semibold text-primary flex items-center gap-2">
              {section.title}
              <span className="text-[11px] text-gray-400 font-medium bg-gray-100 px-2 py-0.5 rounded-full">
                {section.fields.length} fields
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-50 p-1 rounded-xl shadow-sm border border-gray-100">
          <Button 
            variant="ghost"
            size="sm"
            onClick={handleAddField}
            className="flex items-center gap-1.5 h-8 px-3 py-1.5 text-[11px] font-semibold text-gray-500 hover:text-primary hover:bg-white rounded-lg transition-all animate-in fade-in slide-in-from-right-3 duration-200"
          >
            <Plus size={14} />
            Add field
          </Button>
          <div className="w-[1px] h-4 bg-gray-200 mx-0.5" />
          <Button 
            variant="ghost"
            size="icon"
            onClick={() => setIsEditing(true)}
            className="h-8 w-8 hover:bg-white rounded-lg text-gray-400 hover:text-primary transition-all animate-in fade-in slide-in-from-right-2 duration-300"
            title="Edit Section"
          >
            <Edit2 size={15} />
          </Button>
          <Button 
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="h-8 w-8 hover:bg-white rounded-lg text-gray-400 hover:text-red-500 transition-all animate-in fade-in slide-in-from-right-1 duration-400"
            title="Remove Section"
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-3 space-y-1 ml-8 border-l-2 border-primary/10">
          <SortableContext items={section.fields.map(f => f.id)} strategy={verticalListSortingStrategy}>
            {section.fields.map((field) => (
              <FormFieldRow 
                key={field.id} 
                sectionId={section.id}
                field={field} 
                onRemove={() => removeField(field.id)}
                onUpdate={(updates) => updateField(field.id, updates)}
                onEdit={() => onEditField(field)}
              />
            ))}
          </SortableContext>
          
          <Button 
            variant="outline"
            onClick={handleAddField}
            className="w-full py-5 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 text-xs font-semibold hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-2 mt-2 bg-transparent hover:bg-primary/5"
          >
            <Plus size={16} />
            Add a field to this section
          </Button>
        </div>
      )}
    </div>
  );
}

interface FormBuilderProps {
  sections: FormSection[];
  onSectionsChange: (sections: FormSection[]) => void;
}

export default function FormBuilder({ sections, onSectionsChange }: FormBuilderProps) {
  const [editingField, setEditingField] = useState<FormField | null>(null);

  const updateSection = (id: string, updates: Partial<FormSection>) => {
    onSectionsChange(sections.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    onSectionsChange(sections.map(s => ({
      ...s,
      fields: s.fields.map(f => f.id === fieldId ? { ...f, ...updates } : f)
    })));
  };

  const removeSection = (id: string) => {
    onSectionsChange(sections.filter(s => s.id !== id));
  };

  return (
    <div className="flex-1 bg-white p-8 overflow-y-auto scrollbar-thin">
      <div className="max-w-4xl mx-auto space-y-4">
        <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
          {sections.map((section) => (
            <SectionRow 
              key={section.id} 
              section={section} 
              onRemove={() => removeSection(section.id)}
              onUpdate={(updates) => updateSection(section.id, updates)}
              onEditField={(field) => setEditingField(field)}
            />
          ))}
        </SortableContext>

        <FieldSettingsDrawer 
          isOpen={!!editingField}
          field={editingField}
          onClose={() => setEditingField(null)}
          onUpdate={updateField}
        />

        {sections.length === 0 && (
          <EmptyBuilderState />
        )}
      </div>
    </div>
  );
}

function EmptyBuilderState() {
  const { setNodeRef, isOver } = useDroppable({
    id: 'empty-builder',
  });

  return (
    <div 
      ref={setNodeRef}
      className={cn(
        "p-32 text-center rounded-3xl border-2 border-dashed transition-all",
        isOver 
          ? "bg-primary/5 border-primary shadow-inner scale-[1.01]" 
          : "bg-gray-50 border-gray-200"
      )}
    >
      <div className={cn(
        "w-16 h-16 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center mx-auto mb-6 text-gray-300 transition-transform",
        isOver && "scale-110 text-primary rotate-12"
      )}>
        <LayoutTemplate size={32} />
      </div>
      <h3 className={cn(
        "text-sm font-bold mb-2 transition-colors",
        isOver ? "text-primary" : "text-gray-400"
      )}>
        Start your form
      </h3>
      <p className="text-gray-400 text-xs mt-2 max-w-xs mx-auto font-medium">
        Use the toolbar or drag items from the palette to start building your custom form.
      </p>
    </div>
  );
}
