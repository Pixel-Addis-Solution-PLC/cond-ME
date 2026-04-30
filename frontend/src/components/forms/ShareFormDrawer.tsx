import { useState } from "react";
import { Copy, Check, ExternalLink, Globe, Lock } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { useUpdateForm } from "../../hooks/useForms";
import { useToast } from "../../hooks/use-toast";
import type { FormDefinition } from "../../types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  form: FormDefinition;
}

export default function ShareFormDrawer({ isOpen, onClose, form }: Props) {
  const { toast } = useToast();
  const updateForm = useUpdateForm();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const isShared = !!form.shareSlug;
  const shareUrl = isShared
    ? `${window.location.origin}/p/${form.shareSlug}`
    : null;

  async function toggleSharing() {
    try {
      if (isShared) {
        await updateForm.mutateAsync({ id: form.id, shareSlug: undefined });
        toast({ title: "Public link disabled" });
      } else {
        const slug = `${form.id.slice(0, 8)}-${Date.now().toString(36)}`;
        await updateForm.mutateAsync({ id: form.id, shareSlug: slug });
        toast({ title: "Public link enabled" });
      }
    } catch {
      toast({ title: "Failed to update sharing", variant: "destructive" });
    }
  }

  function copyLink() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Link copied" });
  }

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer-panel">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">Share Form</h2>
            <p className="text-xs text-gray-400 mt-0.5">{form.title}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors text-xl leading-none">&times;</button>
        </div>

        <div className="px-6 py-6 space-y-6">
          {/* Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-gray-100 bg-gray-50/50">
            <div className="flex items-center gap-3">
              {isShared ? <Globe size={18} className="text-primary" /> : <Lock size={18} className="text-gray-400" />}
              <div>
                <div className="text-sm font-semibold text-gray-800">Public link</div>
                <div className="text-xs text-gray-400">
                  {isShared ? "Anyone with the link can submit" : "Only accessible internally"}
                </div>
              </div>
            </div>
            <Switch
              checked={isShared}
              onCheckedChange={toggleSharing}
              disabled={updateForm.isPending}
            />
          </div>

          {/* Link */}
          {shareUrl && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Public URL</label>
              <div className="flex gap-2">
                <Input value={shareUrl} readOnly className="text-xs font-mono bg-gray-50 border-gray-200" />
                <Button variant="outline" size="icon" onClick={copyLink} className="shrink-0">
                  {copied ? <Check size={15} className="text-green-500" /> : <Copy size={15} />}
                </Button>
                <Button variant="outline" size="icon" asChild className="shrink-0">
                  <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={15} />
                  </a>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
