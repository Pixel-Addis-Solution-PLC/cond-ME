import { useState, useEffect } from "react";
import { 
  X, 
  Copy, 
  Trash2, 
  Check,
  Search,
  Plus,
  RefreshCw,
  Loader2,
  Save,
  User as UserIcon,
  FolderKanban,
  Shield,
  LayoutGrid,
  AlertTriangle,
  Lock,
  Smartphone,
  CheckCircle2
} from "lucide-react";
import { cn } from "../../lib/utils";
import type { FormDefinition, User, Project } from "../../types";
import { useUpdateForm } from "../../hooks/useForms";
import { useUsers } from "../../hooks/useUsers";
import { useProjects } from "../../hooks/useProjects";

// Shadcn UI Imports
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface ShareFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  form: FormDefinition;
}

export default function ShareFormDrawer({ isOpen, onClose, form }: ShareFormDrawerProps) {
  const updateForm = useUpdateForm();
  const { data: users } = useUsers();
  const { data: projects } = useProjects();

  const [shareConfig, setShareConfig] = useState(form.shareConfig || {
    successTitle: "Success",
    successDescription: "The record was added successfully",
    isPublic: true,
    internalPermissions: []
  });
  const [shareSlug, setShareSlug] = useState(form.shareSlug || "");
  const [isCopied, setIsCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (form.shareConfig) setShareConfig({
      ...form.shareConfig,
      internalPermissions: form.shareConfig.internalPermissions || []
    });
    if (form.shareSlug) setShareSlug(form.shareSlug);
  }, [form]);

  const publicUrl = shareSlug 
    ? `${window.location.origin}/p/${shareSlug}`
    : "No URL generated yet";

  const handleGenerateSlug = (confirmFirst = false) => {
    if (confirmFirst && shareSlug && !confirm("Are you sure you want to re-generate the link? The old link will stop working immediately.")) {
      return;
    }
    const newSlug = Math.random().toString(36).substring(2, 12);
    setShareSlug(newSlug);
  };

  const handleDeleteSlug = () => {
    if (!shareSlug) return;
    if (confirm("Are you sure you want to delete the shared link? The public form will no longer be accessible.")) {
      setShareSlug("");
    }
  };

  const handleCopy = () => {
    if (!shareSlug) return;
    navigator.clipboard.writeText(publicUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleAddPermission = (id: string, name: string, type: "USER" | "PROJECT" | "DIVISION" | "PROFILE") => {
    const exists = shareConfig.internalPermissions?.some(p => p.id === id);
    if (exists) return;

    const newPermission = {
      id,
      type,
      name,
      rights: "GUEST" as const,
      isConfidential: false,
      allowMobile: true
    };

    setShareConfig({
      ...shareConfig,
      internalPermissions: [...(shareConfig.internalPermissions || []), newPermission]
    });
    setSearchQuery("");
    setIsSearching(false);
  };

  const handleRemovePermission = (id: string) => {
    setShareConfig({
      ...shareConfig,
      internalPermissions: shareConfig.internalPermissions?.filter(p => p.id !== id) || []
    });
  };

  const handleUpdatePermission = (id: string, updates: any) => {
    setShareConfig({
      ...shareConfig,
      internalPermissions: shareConfig.internalPermissions?.map(p => 
        p.id === id ? { ...p, ...updates } : p
      ) || []
    });
  };

  const handleDone = () => {
    updateForm.mutate({
      id: form.id,
      shareSlug,
      shareConfig
    }, {
      onSuccess: () => {
        onClose();
      }
    });
  };

  const filteredItems = [
    ...(users?.map(u => ({ id: u.id, type: "USER" as const, displayTitle: u.name })) || []),
    ...(projects?.map(p => ({ id: p.id, type: "PROJECT" as const, displayTitle: p.title })) || [])
  ].filter(item => 
    item.displayTitle.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 5);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[650px] border-l border-gray-100 flex flex-col h-full bg-white">
        <SheetHeader className="h-16 px-8 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#48c1cf]/10 text-[#48c1cf] flex items-center justify-center shrink-0">
             <Shield size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col text-left">
            <SheetTitle className="text-xl font-black text-gray-900 leading-none">
              Share & Access
            </SheetTitle>
            <SheetTitle className="text-[11px] text-gray-400 font-bold mt-1">
               Manage form visibility and permissions
            </SheetTitle>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-10 py-8 space-y-12 scrollbar-thin">
          {/* Public Sharing Section */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-bold text-gray-800 flex items-center gap-2">
                <LayoutGrid size={12} className="text-[#48c1cf]" />
                Public form URL
              </Label>
              {!shareSlug && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => handleGenerateSlug()}
                  className="text-[11px] font-bold text-[#48c1cf] hover:text-[#48c1cf] hover:bg-[#48c1cf]/5 h-auto py-1"
                >
                  <Plus size={12} strokeWidth={3} /> Generate link
                </Button>
              )}
            </div>
            
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Input 
                  readOnly
                  value={publicUrl}
                  className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-gray-50/30 pr-12"
                />
                {shareSlug && (
                  <Button 
                    variant="ghost"
                    size="icon"
                    onClick={handleCopy}
                    className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#48c1cf] h-10 w-10 rounded-lg"
                  >
                    {isCopied ? <Check size={18} className="text-emerald-500" strokeWidth={3} /> : <Copy size={18} />}
                  </Button>
                )}
              </div>
              
              {shareSlug && (
                <div className="flex gap-2">
                  <Button 
                    variant="brand-outline"
                    size="icon"
                    onClick={() => handleGenerateSlug(true)}
                    className="h-12 w-12 rounded-xl"
                  >
                    <RefreshCw size={18} strokeWidth={2.5} />
                  </Button>
                  <Button 
                    variant="ghost"
                    size="icon"
                    onClick={handleDeleteSlug}
                    className="h-12 w-12 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 border-2 border-gray-100"
                  >
                    <Trash2 size={18} strokeWidth={2.5} />
                  </Button>
                </div>
              )}
            </div>
          </section>

          {/* Access Building Implementation */}
          <section className="space-y-6 pt-10 border-t border-gray-100">
            <Label className="text-[11px] font-bold text-gray-800 flex items-center gap-2">
              <Shield size={12} className="text-[#48c1cf]" />
              Internal access building
            </Label>

            <div className="relative">
              <div className="relative">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input 
                  placeholder="Search user or project to add..."
                  className="h-12 pl-12 border-2 border-gray-100 rounded-xl text-sm font-bold focus:border-[#48c1cf]/30 bg-gray-50/20"
                  value={searchQuery}
                  onFocus={() => setIsSearching(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {isSearching && searchQuery && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 z-20 py-2 animate-in fade-in slide-in-from-top-2">
                  {filteredItems.map((item) => (
                    <Button
                      key={item.id}
                      variant="ghost"
                      onClick={() => handleAddPermission(item.id, item.displayTitle, item.type)}
                      className="w-full h-auto px-5 py-3 text-left hover:bg-[#48c1cf]/5 flex items-center gap-3 transition-colors group justify-start bg-transparent"
                    >
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-[#48c1cf]/10 group-hover:text-[#48c1cf] transition-colors">
                        {item.type === "USER" ? <UserIcon size={16} /> : <FolderKanban size={16} />}
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <div className="text-sm font-bold text-gray-700 truncate group-hover:text-[#48c1cf] transition-colors">{item.displayTitle}</div>
                        <div className="text-[11px] text-gray-400 font-bold">{item.type}</div>
                      </div>
                      <Plus size={16} className="text-[#48c1cf] opacity-0 group-hover:opacity-100" strokeWidth={3} />
                    </Button>
                  ))}
                  {filteredItems.length === 0 && (
                    <div className="px-5 py-4 text-center text-xs text-gray-400 font-medium italic">No results found</div>
                  )}
                </div>
              )}
            </div>

            <div className="border-2 border-gray-50 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50/50">
                    <th className="px-5 py-3 text-[11px] font-bold text-gray-400">Type</th>
                    <th className="px-5 py-3 text-[11px] font-bold text-gray-400">Name</th>
                    <th className="px-5 py-3 text-[11px] font-bold text-gray-400 text-center">Rights</th>
                    <th className="px-5 py-3 text-[11px] font-bold text-gray-400 text-center">Confid.</th>
                    <th className="px-5 py-3 text-[11px] font-bold text-gray-400 text-center">Mobile</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {shareConfig.internalPermissions?.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded-md text-[10px] font-bold",
                          p.type === "USER" ? "bg-blue-50 text-blue-500" : "bg-purple-50 text-purple-500"
                        )}>
                          {p.type}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-bold text-gray-700 truncate max-w-[150px]">{p.name}</td>
                      <td className="px-5 py-3 text-center">
                        <Select 
                          value={p.rights} 
                          onValueChange={(val) => handleUpdatePermission(p.id, { rights: val })}
                        >
                          <SelectTrigger className="border-0 bg-transparent h-auto p-0 font-bold text-[#48c1cf] focus:ring-0 justify-center gap-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl p-1">
                            <SelectItem value="GUEST" className="font-bold cursor-pointer">Guest</SelectItem>
                            <SelectItem value="EDITOR" className="font-bold cursor-pointer">Editor</SelectItem>
                            <SelectItem value="ADMIN" className="font-bold cursor-pointer">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <Button 
                          variant="ghost"
                          size="icon"
                          onClick={() => handleUpdatePermission(p.id, { isConfidential: !p.isConfidential })}
                          className={cn(
                            "h-8 w-8 rounded-lg transition-all",
                            p.isConfidential ? "bg-red-50 text-red-500" : "text-gray-200"
                          )}
                        >
                          <Lock size={14} fill={p.isConfidential ? "currentColor" : "none"} />
                        </Button>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <Button 
                          variant="ghost"
                          size="icon"
                          onClick={() => handleUpdatePermission(p.id, { allowMobile: !p.allowMobile })}
                          className={cn(
                            "h-8 w-8 rounded-lg transition-all",
                            p.allowMobile ? "bg-[#48c1cf]/10 text-[#48c1cf]" : "text-gray-200"
                          )}
                        >
                          <Smartphone size={14} strokeWidth={p.allowMobile ? 3 : 2} />
                        </Button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button 
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemovePermission(p.id)}
                          className="h-8 w-8 text-gray-300 hover:text-red-500 rounded-lg"
                        >
                          <X size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {(!shareConfig.internalPermissions || shareConfig.internalPermissions.length === 0) && (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-gray-300 font-medium italic">
                        <AlertTriangle size={20} className="mx-auto mb-2 opacity-20" />
                        No internal permissions defined yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Experience Config */}
          <section className="space-y-8 pt-10 border-t border-gray-100">
             <Label className="text-[11px] font-bold text-gray-800 flex items-center gap-2">
                <CheckCircle2 size={12} className="text-emerald-500" />
                Submission experience
              </Label>
            
            <div className="space-y-6">
              <div className="space-y-3">
                <Label className="text-[11px] font-bold text-gray-400">
                  Success message title <span className="text-red-400">*</span>
                </Label>
                <Input 
                  value={shareConfig.successTitle}
                  onChange={(e) => setShareConfig({ ...shareConfig, successTitle: e.target.value })}
                  className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-gray-50/20"
                />
              </div>

              <div className="space-y-3">
                <Label className="text-[11px] font-bold text-gray-400">
                  Success message description <span className="text-red-400">*</span>
                </Label>
                <Textarea 
                  value={shareConfig.successDescription}
                  onChange={(e) => setShareConfig({ ...shareConfig, successDescription: e.target.value })}
                  className="min-h-[100px] border-2 border-gray-100 rounded-2xl text-sm font-medium text-gray-600 bg-gray-50/20 resize-none shadow-inner"
                />
              </div>
            </div>
          </section>
        </div>

        <div className="p-8 bg-white border-t border-gray-100 sticky bottom-0 z-10 shrink-0">
          <Button 
            variant="brand"
            size="xl"
            onClick={handleDone}
            disabled={updateForm.isPending}
            className="w-full"
          >
            {updateForm.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Save strokeWidth={4} />
            )}
            <span>Save configuration</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
