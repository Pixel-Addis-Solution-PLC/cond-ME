import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  Plus, 
  ChevronsUpDown, 
  ChevronsDownUp,
  Save,
  Loader2,
  CheckCircle2,
  RotateCw,
  ChevronDown
} from "lucide-react";
import { 
  DndContext, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  closestCorners,
  DragOverlay,
  defaultDropAnimationSideEffects
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import FieldPalette from "../components/forms/FieldPalette";
import FormBuilder from "../components/forms/FormBuilder";
import FormInfoDrawer from "../components/forms/FormInfoDrawer";
import FormHeader from "../components/forms/FormHeader";
import ShareFormDrawer from "../components/forms/ShareFormDrawer";
import { useFormDefinition, useUpdateForm, useCloneForm, useDeleteForm } from "../hooks/useForms";
import { cn } from "../lib/utils";
import type { FormSection } from "../types";
import { useNavigate } from "react-router-dom";
import { Button, buttonVariants } from "../components/ui/button";

export default function FormDesign() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: form, isLoading, isError } = useFormDefinition(id);
  const updateForm = useUpdateForm();
  const cloneForm = useCloneForm();
  const deleteForm = useDeleteForm();
  
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [localSections, setLocalSections] = useState<FormSection[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    if (form?.sections) {
      setLocalSections(form.sections);
    }
  }, [form]);

  const handleSaveDesign = () => {
    if (!id) return;
    updateForm.mutate({
      id,
      sections: localSections
    }, {
      onSuccess: () => setHasUnsavedChanges(false)
    });
  };

  const handleSectionsChange = (newSections: FormSection[]) => {
    setLocalSections(newSections);
    setHasUnsavedChanges(true);
  };

  const handleAddSection = () => {
    const newSection: FormSection = {
      id: `sec-${Date.now()}`,
      title: "New Section",
      order: localSections.length + 1,
      fields: []
    };
    handleSectionsChange([...localSections, newSection]);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // 1. Handling Section Reordering
    if (activeId.startsWith('sec-') && overId.startsWith('sec-')) {
      const oldIndex = localSections.findIndex(s => s.id === activeId);
      const newIndex = localSections.findIndex(s => s.id === overId);
      handleSectionsChange(arrayMove(localSections, oldIndex, newIndex));
      return;
    }

    // 2. Handling Field Reordering or Cross-Section Movement
    const activeData = active.data.current;
    if (activeId.startsWith('f-') || activeData?.isPaletteItem) {
      const overData = over.data.current;
      const targetSectionId = overData?.sectionId || (overId.startsWith('sec-') ? overId : null);
      
      // NEW: Cold Start support - Dropping on empty builder
      if (!targetSectionId && overId === 'empty-builder') {
        const newField = {
          id: `f-${Date.now()}`,
          type: activeData?.type || "Text",
          label: `New ${activeData?.type || "Text"} Field`,
          required: false,
          order: 1
        };
        const newSection: FormSection = {
          id: `sec-${Date.now()}`,
          title: "Section 1",
          order: 1,
          fields: [newField]
        };
        handleSectionsChange([newSection]);
        return;
      }

      if (!targetSectionId) return;

      const newSections = [...localSections];
      const targetSection = newSections.find(s => s.id === targetSectionId);
      if (!targetSection) return;

      // If dragging from palette
      if (activeData?.isPaletteItem) {
        const newField = {
          id: `f-${Date.now()}`,
          type: activeData.type,
          label: `New ${activeData.type} Field`,
          required: false,
          order: targetSection.fields.length + 1
        };
        const overIndex = targetSection.fields.findIndex(f => f.id === overId);
        if (overIndex === -1) {
          targetSection.fields.push(newField);
        } else {
          targetSection.fields.splice(overIndex, 0, newField);
        }
        handleSectionsChange(newSections);
        return;
      }

      // If moving existing field
      const sourceSection = newSections.find(s => s.fields.some(f => f.id === activeId));
      if (!sourceSection) return;

      const activeField = sourceSection.fields.find(f => f.id === activeId)!;
      sourceSection.fields = sourceSection.fields.filter(f => f.id !== activeId);

      const overIndex = targetSection.fields.findIndex(f => f.id === overId);
      if (overIndex === -1) {
        targetSection.fields.push(activeField);
      } else {
        targetSection.fields.splice(overIndex, 0, activeField);
      }
      handleSectionsChange(newSections);
    }
  };

  const handlePaletteAdd = (type: string) => {
    const newSections = [...localSections];
    if (newSections.length === 0) {
      // COLD START: Create first section AND the field together
      const newField = {
        id: `f-${Date.now()}`,
        type,
        label: `New ${type} Field`,
        required: false,
        order: 1
      };
      const newSection: FormSection = {
        id: `sec-${Date.now()}`,
        title: "Section 1",
        order: 1,
        fields: [newField]
      };
      handleSectionsChange([newSection]);
      return;
    }
    const lastSection = newSections[newSections.length - 1];
    lastSection.fields.push({
      id: `f-${Date.now()}`,
      type,
      label: `New ${type} Field`,
      required: false,
      order: lastSection.fields.length + 1
    });
    handleSectionsChange(newSections);
  };

  const handleClone = () => {
    if (!id || !confirm("Are you sure you want to clone this form?")) return;
    cloneForm.mutate(id, {
      onSuccess: (newForm) => {
        navigate(`/forms/${newForm.id}/design`);
      }
    });
  };

  const handleDelete = () => {
    if (!id || !confirm("Are you sure you want to delete this form? This action cannot be undone.")) return;
    deleteForm.mutate(id, {
      onSuccess: () => {
        navigate("/forms");
      }
    });
  };

  if (isLoading) return <LoadingDesign />;
  if (isError || !form) return <ErrorDesign />;

  return (
    <div className="flex bg-white h-full overflow-hidden flex-col">
      {/* New Unified Header */}
      <FormHeader 
        id={id!} 
        title={form.title} 
        onEditClick={() => setDrawerOpen(true)}
        onShareClick={() => setShareOpen(true)}
        onClone={handleClone}
        onDelete={handleDelete}
      />

      {/* Toolbar / Save Bar */}
      <div className="bg-[#f8f9fa] border-b border-gray-200 px-6 py-3 flex items-center justify-between gap-3 sticky top-0 z-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)] shrink-0">
        <div className="flex items-center gap-3">
          <Button 
            onClick={handleAddSection}
            variant="outline"
            className="flex items-center gap-2 h-10 px-5 rounded-xl border-2 border-primary text-primary font-bold shadow-sm transition-all"
          >
            <Plus size={16} strokeWidth={2.5} />
            Add a new section
          </Button>
          <div className="flex gap-2 bg-white/50 p-1 rounded-xl border border-gray-200">
            <Button variant="ghost" size="sm" className="h-8 px-3 rounded-lg text-gray-400 hover:text-primary font-bold">
               Expand all
            </Button>
            <Button variant="ghost" size="sm" className="h-8 px-3 rounded-lg text-gray-400 hover:text-primary font-bold">
               Collapse all
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" className="h-10 px-5 rounded-xl border-2 border-primary text-primary font-bold shadow-sm transition-all gap-2">
            <RotateCw size={16} />
            Translate
            <ChevronDown size={14} />
          </Button>
          
          <Button variant="outline" className="h-10 px-5 rounded-xl border-2 border-primary text-primary font-bold shadow-sm transition-all">
            Save & preview
          </Button>

          {hasUnsavedChanges && (
            <span className="text-[10px] bg-yellow-400 text-yellow-900 px-3 py-1.5 rounded-xl font-bold animate-pulse shadow-sm">
              Unsaved
            </span>
          )}
          
          <Button 
            onClick={handleSaveDesign}
            disabled={!hasUnsavedChanges || updateForm.isPending}
            variant={hasUnsavedChanges ? "brand" : "secondary"}
            className="h-11 px-8 rounded-xl font-bold shadow-md transition-all gap-2"
          >
            {updateForm.isPending ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {updateForm.isPending ? "Saving..." : "Save design"}
          </Button>
        </div>
      </div>

      {/* Main Designer Area */}
      <div className="flex-1 flex overflow-hidden">
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragEnd={handleDragEnd}
        >
          {/* Left: Palette */}
          <FieldPalette onAddClick={handlePaletteAdd} />

          {/* Center: Builder */}
          <FormBuilder 
            sections={localSections} 
            onSectionsChange={handleSectionsChange}
          />

          <DragOverlay dropAnimation={{
            duration: 250,
            easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)',
            sideEffects: defaultDropAnimationSideEffects({
              styles: {
                active: {
                  opacity: '0.4',
                },
              },
            }),
          }}>
            <div className="bg-primary/10 border-2 border-primary border-dashed rounded-xl w-64 h-12 flex items-center justify-center text-primary font-bold text-sm bg-white shadow-2xl">
              Moving item...
            </div>
          </DragOverlay>
        </DndContext>
      </div>

      {/* Form Info Drawer */}
      <FormInfoDrawer 
        isOpen={drawerOpen} 
        onClose={() => setDrawerOpen(false)} 
        formInfo={form} 
      />

      {/* NEW: Share Form Drawer / Modal */}
      <ShareFormDrawer 
        isOpen={shareOpen} 
        onClose={() => setShareOpen(false)} 
        form={form} 
      />
    </div>
  );
}

function LoadingDesign() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-400 bg-gray-50/50">
      <Loader2 className="animate-spin" size={48} />
      <p className="text-sm font-bold">Loading designer...</p>
    </div>
  );
}

function ErrorDesign() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-red-500 bg-red-50/30">
      <h3 className="font-bold text-sm">Form not found</h3>
      <Link to="/forms" className="text-xs font-bold text-primary hover:underline transition-all">Return to forms</Link>
    </div>
  );
}
