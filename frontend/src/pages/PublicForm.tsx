import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  Send,
  ChevronDown,
  Upload,
  X,
  Check,
  Grid3X3,
  MapPin,
  Navigation,
  PenTool,
  Network,
  Link as LinkIcon
} from "lucide-react";
import { cn } from "../lib/utils";
import type { FormDefinition, FormField } from "../types";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";

export default function PublicForm() {
  const { slug } = useParams<{ slug: string }>();
  const [form, setForm] = useState<FormDefinition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const fetchForm = async () => {
      try {
        const response = await fetch(`http://localhost:3000/api/forms/public/${slug}`);
        if (!response.ok) throw new Error("Form not found or is no longer public");
        const data = await response.json();
        setForm(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchForm();
  }, [slug]);

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch(`http://localhost:3000/api/forms/public/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: formData })
      });
      if (!response.ok) throw new Error("Failed to submit form");
      setSubmitted(true);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
      <Loader2 className="animate-spin text-primary mb-4" size={48} />
      <p className="text-gray-500 font-bold text-xs">Loading form...</p>
    </div>
  );

  if (error || !form) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
      <AlertCircle className="text-red-400 mb-6" size={64} />
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Access Denied</h1>
      <p className="text-gray-500 max-w-md mx-auto">{error || "This form is not available for public submission."}</p>
    </div>
  );

  if (submitted) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-12 text-center border border-gray-100 animate-fade-in">
        <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-8">
          <CheckCircle2 className="text-success" size={48} />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          {form.shareConfig?.successTitle || "Success!"}
        </h2>
        <p className="text-gray-500 leading-relaxed">
          {form.shareConfig?.successDescription || "Your response has been recorded successfully."}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fdfdfd] py-12 px-6">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="p-10 border-b border-gray-100 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-primary" />
            <h1 className="text-4xl font-bold text-primary tracking-tight mb-2">{form.title}</h1>
            {form.description && <p className="text-gray-400 text-sm">{form.description}</p>}
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="p-10 space-y-12">
            {form.sections.map(section => (
              <div key={section.id} className="space-y-8">
                <div className="flex items-center gap-4">
                  <span className="text-[11px] font-bold text-gray-400 whitespace-nowrap">
                    {section.title}
                  </span>
                  <div className="h-px w-full bg-gray-100" />
                </div>
                
                <div className="space-y-8">
                  {section.fields.map(field => (
                    <div key={field.id} className="group transition-all">
                      <label className="block text-[12px] font-bold text-gray-500 mb-3 group-focus-within:text-primary transition-colors">
                        {field.label} {field.required && <span className="text-red-400">*</span>}
                      </label>
                      <DynamicInput 
                        field={field} 
                        value={formData[field.id] || ""} 
                        onChange={(val) => handleFieldChange(field.id, val)} 
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-6">
              <Button 
                type="submit"
                disabled={submitting}
                variant="brand"
                size="xl"
                className="w-full shadow-lg shadow-primary/20 active:scale-[0.98] flex items-center justify-center gap-3 text-lg"
              >
                {submitting ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                {submitting ? "Submitting..." : "Submit response"}
              </Button>
            </div>
          </form>
        </div>

        <div className="mt-8 text-center">
          <p className="text-[11px] text-gray-300 font-bold flex items-center justify-center gap-2">
            Powered by <span className="text-gray-400 text-xs">Formalto</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// Reusing DynamicInput logic for self-containment in Public view
function DynamicInput({ field, value, onChange }: { field: FormField, value: any, onChange: (val: any) => void }) {
  const commonClasses = "w-full px-5 py-4 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-primary/30 transition-all text-base font-medium bg-gray-50/30 focus:bg-white";

  if (field.type === "Yes/No") {
    return (
      <div className="flex p-1.5 bg-gray-100 rounded-2xl w-full sm:w-64">
        {[
          { label: "Yes", val: "true" },
          { label: "No", val: "false" }
        ].map((opt) => (
          <Button
            key={opt.label}
            type="button"
            variant={value === opt.val ? "default" : "ghost"}
            onClick={() => onChange(opt.val)}
            className={cn(
              "flex-1 py-3 text-sm font-bold rounded-xl transition-all",
              value === opt.val 
                ? "bg-white text-primary shadow-md hover:bg-white" 
                : "text-gray-400 hover:text-gray-600 hover:bg-transparent"
            )}
          >
            {opt.label}
          </Button>
        ))}
      </div>
    );
  }

  if (["select", "Projects", "Project activities", "System or project list", "Custom form", "Custom options", "Organizational unit"].includes(field.type)) {
    return (
      <div className="relative group">
        <select 
          value={value}
          onChange={e => onChange(e.target.value)}
          required={field.required}
          className={cn(commonClasses, "appearance-none pr-12 cursor-pointer")}
        >
          <option value="">Select an option...</option>
          {field.options?.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
        <ChevronDown size={20} className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-primary transition-colors pointer-events-none" />
      </div>
    );
  }

  if (field.type === "Date") {
    return <Input type="date" required={field.required} value={value} onChange={e => onChange(e.target.value)} className={commonClasses} />;
  }

  if (field.type === "Number" || field.type === "Unformatted number") {
    return <Input type="number" required={field.required} value={value} onChange={e => onChange(e.target.value)} className={commonClasses} placeholder={field.placeholder || "0.00"} />;
  }

  if (field.type === "Long Text") {
    return <Textarea required={field.required} value={value} onChange={e => onChange(e.target.value)} className={cn(commonClasses, "min-h-[150px] resize-y")} placeholder={field.placeholder || "Enter your response..."} />;
  }

  if (field.type === "File") {
    return (
      <label className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-200 rounded-3xl hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer group">
        <Upload size={40} className="text-gray-300 group-hover:text-primary transition-colors mb-4" />
        <p className="text-sm font-bold text-gray-500 group-hover:text-primary mb-1">
          {value || "Click to upload file"}
        </p>
        <p className="text-xs text-gray-400">PDF, JPG, PNG up to 10MB</p>
        <Input type="file" className="hidden" onChange={(e) => onChange(e.target.files?.[0]?.name)} />
      </label>
    );
  }

  return (
    <Input 
      type="text" 
      required={field.required}
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className={commonClasses} 
      placeholder={field.placeholder || "Type here..."} 
    />
  );
}
