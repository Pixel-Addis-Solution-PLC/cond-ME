import { useState } from "react";
import { X, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";
import { Input } from "../ui/input";
import { useCreateReport } from "../../hooks/useReports";
import { useForms } from "../../hooks/useForms";

interface AddReportDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const DATASET_GROUPS = [
  {
    label: "Activities",
    items: ["Activity List", "Activity Milestones"],
  },
  {
    label: "Projects",
    items: ["Project List"],
  },
  {
    label: "Indicators",
    items: [
      "Indicator Disaggregated Values",
      "Indicator Target vs Actual Values",
      "Indicator Values",
      "Indicator Values Contribution",
    ],
  },
  {
    label: "General",
    items: ["Event logs", "List of User Login Attempts"],
  },
];

export default function AddReportDialog({ isOpen, onOpenChange }: AddReportDialogProps) {
  const [title, setTitle] = useState("");
  const [dataset, setDataset] = useState("");
  const [datasetSearch, setDatasetSearch] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createReport = useCreateReport();
  const { data: forms } = useForms();

  if (!isOpen) return null;

  const handleSave = () => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = "This field is required";
    if (!dataset) newErrors.dataset = "This field is required";
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }

    createReport.mutate({ title, dataset, outputType: "Standard table" }, {
      onSuccess: () => {
        onOpenChange(false);
        setTitle(""); setDataset(""); setDatasetSearch(""); setErrors({});
      },
    });
  };

  const customFormItems = (forms || []).map(f => f.title);

  const allGroups = [
    ...(customFormItems.length > 0 ? [{ label: "Custom Forms", items: customFormItems }] : []),
    ...DATASET_GROUPS,
  ];

  const filteredGroups = allGroups.map(g => ({
    ...g,
    items: g.items.filter(i => i.toLowerCase().includes(datasetSearch.toLowerCase())),
  })).filter(g => g.items.length > 0);

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={() => onOpenChange(false)} />
      <div className="fixed right-0 top-0 bottom-0 w-[420px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="flex items-stretch border-b border-gray-100 shrink-0">
          <button
            onClick={() => onOpenChange(false)}
            className="w-14 bg-primary flex items-center justify-center text-white hover:bg-primary/90 transition-colors shrink-0"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
          <div className="flex flex-col justify-center px-6 py-4">
            <h2 className="text-lg font-bold text-primary tracking-tight">Create a new report</h2>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-700 flex items-center gap-1">
              Title <span className="text-red-500">*</span>
            </label>
            <Input
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={255}
              className={cn(
                "h-10 border rounded text-sm focus:border-primary focus-visible:ring-0",
                errors.title ? "border-red-400" : "border-gray-300"
              )}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-400">{title.length} / 255 characters</span>
              {errors.title && (
                <span className="text-[11px] text-red-500 flex items-center gap-1">
                  <AlertCircle size={11} /> {errors.title}
                </span>
              )}
            </div>
          </div>

          {/* Dataset */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-700 flex items-center gap-1">
              Dataset <span className="text-red-500">*</span>
            </label>
            <div className={cn(
              "border rounded overflow-hidden",
              errors.dataset ? "border-red-400" : "border-gray-300 focus-within:border-primary"
            )}>
              {/* Search input */}
              <input
                value={datasetSearch}
                onChange={e => setDatasetSearch(e.target.value)}
                placeholder=""
                className="w-full px-3 py-2 text-sm outline-none border-b border-gray-200"
              />
              {/* Selected value display */}
              {dataset && (
                <div className="px-3 py-1.5 text-sm text-primary font-medium bg-primary/5 border-b border-gray-100">
                  {dataset}
                </div>
              )}
              {/* Grouped list */}
              <div className="max-h-64 overflow-y-auto">
                {filteredGroups.map(group => (
                  <div key={group.label}>
                    <div className="px-3 py-1.5 text-xs font-bold text-gray-800 bg-gray-50 border-b border-gray-100 sticky top-0">
                      {group.label}
                    </div>
                    {group.items.map(item => (
                      <button
                        key={item}
                        onClick={() => { setDataset(item); setDatasetSearch(""); setErrors(e => ({ ...e, dataset: "" })); }}
                        className={cn(
                          "w-full text-left px-4 py-2.5 text-sm transition-colors border-b border-gray-50 last:border-0",
                          item === dataset ? "bg-gray-200 font-semibold text-gray-900" : "text-gray-700 hover:bg-gray-50"
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                ))}
                {filteredGroups.length === 0 && (
                  <div className="px-4 py-3 text-sm text-gray-400 italic">No datasets found</div>
                )}
              </div>
            </div>
            {errors.dataset && (
              <span className="text-[11px] text-red-500 flex items-center gap-1">
                <AlertCircle size={11} /> {errors.dataset}
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-center shrink-0">
          <button
            onClick={handleSave}
            disabled={createReport.isPending}
            className="px-12 py-2.5 rounded-full border-2 border-primary text-primary text-sm font-bold hover:bg-primary hover:text-white transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {createReport.isPending && <Loader2 size={14} className="animate-spin" />}
            SAVE
          </button>
        </div>
      </div>
    </>
  );
}
