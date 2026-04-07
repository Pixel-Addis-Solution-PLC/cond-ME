import { useState, useRef } from "react";
import {
  Search, LayoutGrid, List, Link2, FileImage, File,
  ChevronDown, Plus, Trash2, Loader2, ExternalLink, Upload, X
} from "lucide-react";
import { cn, formatDate } from "../lib/utils";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useAttachments, useUploadFile, useCreateLink, useDeleteAttachment } from "../hooks/useAttachments";
import { useProjects } from "../hooks/useProjects";
import type { Attachment } from "../types";

type ViewMode = "grid" | "list";

function formatSize(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

function FileThumb({ attachment }: { attachment: Attachment }) {
  const baseUrl = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:3000";
  if (attachment.type === "IMAGE") {
    return (
      <img
        src={`${baseUrl}${attachment.url}`}
        alt={attachment.name}
        className="w-full h-full object-cover"
      />
    );
  }
  return (
    <div className="w-full h-full flex items-center justify-center">
      {attachment.type === "LINK"
        ? <Link2 size={40} className="text-white/40" />
        : <File size={40} className="text-white/40" />}
      {attachment.mimeType?.includes("png") && (
        <span className="absolute bottom-2 right-2 text-[10px] font-bold text-white/60 border border-white/30 px-1.5 py-0.5 rounded">
          PNG
        </span>
      )}
    </div>
  );
}

export default function FilesPage() {
  const [view, setView] = useState<ViewMode>("grid");
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [showProjectMenu, setShowProjectMenu] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<"file" | "link">("file");
  const [linkName, setLinkName] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: projects } = useProjects();
  const { data: attachments, isLoading } = useAttachments(
    selectedProjectId ? { projectId: selectedProjectId } : undefined
  );
  const uploadFile = useUploadFile();
  const createLink = useCreateLink();
  const deleteAttachment = useDeleteAttachment();

  const filtered = (attachments || []).filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.node?.title?.toLowerCase().includes(search.toLowerCase()) ||
    a.project?.title?.toLowerCase().includes(search.toLowerCase())
  );

  const selectedProject = projects?.find(p => p.id === selectedProjectId);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadFile.mutateAsync({ file, projectId: selectedProjectId || undefined });
    setIsAddOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkName || !linkUrl) return;
    await createLink.mutateAsync({ name: linkName, url: linkUrl, projectId: selectedProjectId || undefined });
    setLinkName("");
    setLinkUrl("");
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-0 animate-slide-up -mx-6 -mt-6">
      {/* Topbar */}
      <div className="flex items-center justify-between px-6 h-12 bg-gray-100 border-b border-gray-200">
        <h1 className="text-sm font-semibold text-gray-700">Files</h1>
        <div className="flex items-center gap-2">
          {/* Project filter */}
          <div className="relative">
            <button
              onClick={() => setShowProjectMenu(v => !v)}
              className="flex items-center gap-1 px-3 h-8 text-xs text-gray-600 font-medium hover:bg-gray-200 rounded transition-colors"
            >
              {selectedProject ? selectedProject.title : "All projects"}
              <ChevronDown size={12} />
            </button>
            {showProjectMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowProjectMenu(false)} />
                <div className="absolute right-0 top-9 z-20 bg-white border border-gray-200 rounded-lg shadow-lg min-w-[180px] py-1 overflow-hidden">
                  <button
                    onClick={() => { setSelectedProjectId(""); setShowProjectMenu(false); }}
                    className={cn("w-full text-left px-3 py-2 text-xs font-medium hover:bg-gray-50 transition-colors",
                      !selectedProjectId && "text-primary bg-primary/5")}
                  >
                    All projects
                  </button>
                  {projects?.map(p => (
                    <button
                      key={p.id}
                      onClick={() => { setSelectedProjectId(p.id); setShowProjectMenu(false); }}
                      className={cn("w-full text-left px-3 py-2 text-xs font-medium hover:bg-gray-50 transition-colors truncate",
                        selectedProjectId === p.id && "text-primary bg-primary/5")}
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* View toggles */}
          <div className="flex items-center gap-0.5 border-l border-gray-300 pl-2 ml-1">
            <button
              onClick={() => setView("grid")}
              className={cn("h-7 w-7 rounded flex items-center justify-center transition-colors",
                view === "grid" ? "text-primary bg-white" : "text-gray-500 hover:bg-gray-200")}
            >
              <LayoutGrid size={14} />
            </button>
            <button
              onClick={() => setView("list")}
              className={cn("h-7 w-7 rounded flex items-center justify-center transition-colors",
                view === "list" ? "text-primary bg-white" : "text-gray-500 hover:bg-gray-200")}
            >
              <List size={14} />
            </button>
          </div>

          {/* Search */}
          {showSearch ? (
            <div className="relative border-l border-gray-300 pl-2 ml-1">
              <Search size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search files..."
                autoFocus
                className="h-7 pl-7 pr-7 w-48 text-xs border-gray-300 rounded"
              />
              <button
                onClick={() => { setShowSearch(false); setSearch(""); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <Button
              onClick={() => setShowSearch(true)}
              className="h-7 w-7 p-0 rounded bg-primary hover:bg-primary/90 text-white border-l border-gray-300 ml-1"
            >
              <Search size={14} />
            </Button>
          )}

          {/* Add button */}
          <Button onClick={() => setIsAddOpen(true)} className="h-7 px-2.5 rounded gap-1 text-xs font-semibold bg-primary hover:bg-primary/90 ml-1">
            <Plus size={13} /> Add
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="animate-spin text-primary" size={28} />
          </div>
        ) : view === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filtered.map(a => (
              <div key={a.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all group">
                <div className="h-[120px] bg-primary flex items-center justify-center relative overflow-hidden">
                  <FileThumb attachment={a} />
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    {a.type === "LINK" && (
                      <a href={a.url} target="_blank" rel="noreferrer"
                        className="w-6 h-6 bg-white/20 hover:bg-white/40 rounded flex items-center justify-center">
                        <ExternalLink size={12} className="text-white" />
                      </a>
                    )}
                    <button
                      onClick={() => { if (confirm(`Delete "${a.name}"?`)) deleteAttachment.mutate(a.id); }}
                      className="w-6 h-6 bg-white/20 hover:bg-red-500 rounded flex items-center justify-center">
                      <Trash2 size={12} className="text-white" />
                    </button>
                  </div>
                </div>
                <div className="p-3 space-y-1">
                  <div className="text-sm font-semibold text-gray-800 truncate">{a.name}</div>
                  {a.node && <div className="text-[11px] text-primary font-medium truncate">{a.node.title}</div>}
                  {a.project && !a.node && <div className="text-[11px] text-primary font-medium truncate">{a.project.title}</div>}
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-gray-400">{timeAgo(a.createdAt)}</span>
                    {a.size && <span className="text-[11px] text-gray-400">{formatSize(a.size)}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-[11px] font-semibold text-gray-500 px-4 py-3 w-8"></th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 px-4 py-3">Name</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 px-4 py-3 w-28">Size</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 px-4 py-3 w-28">Tags</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 px-4 py-3 w-44">Uploaded in</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 px-4 py-3 w-40">Uploaded by</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 px-4 py-3 w-32">Uploaded on</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a, i) => (
                  <tr key={a.id} className={cn("group hover:bg-gray-50 transition-colors", i % 2 === 1 && "bg-gray-50/60")}>
                    <td className="px-4 py-3 text-gray-400">
                      {a.type === "LINK" ? <Link2 size={15} className="text-gray-400" /> : a.type === "IMAGE" ? <FileImage size={15} className="text-gray-400" /> : <File size={15} className="text-gray-400" />}
                    </td>
                    <td className="px-4 py-3">
                      {a.type === "LINK" ? (
                        <a href={a.url} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline font-medium">{a.name}</a>
                      ) : (
                        <span className="text-sm text-gray-700 font-medium">{a.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{a.size ? formatSize(a.size) : "0 bytes"}</td>
                    <td className="px-4 py-3 text-sm text-gray-400">—</td>
                    <td className="px-4 py-3 text-sm">
                      {a.node ? (
                        <span className="text-gray-600">
                          <span className="text-primary font-medium">{a.project?.title?.split(" ")[0] || ""}</span>
                          {" "}
                          <span className="text-primary font-medium underline">{a.node.title}</span>
                        </span>
                      ) : a.project ? (
                        <span className="text-primary font-medium">{a.project.title}</span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {a.uploadedBy ? `${a.uploadedBy.name.split(" ").slice(0, 2).join(" ")}...` : "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{timeAgo(a.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Button variant="ghost" size="icon"
                        onClick={() => { if (confirm(`Delete "${a.name}"?`)) deleteAttachment.mutate(a.id); }}
                        className="h-7 w-7 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all">
                        <Trash2 size={13} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className="py-24 text-center">
            <File className="mx-auto text-gray-200 mb-3" size={40} />
            <p className="text-sm text-gray-400 font-medium">No files yet. Upload a file or add a link.</p>
          </div>
        )}
      </div>

      {/* Add modal */}
      {isAddOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setIsAddOpen(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-bold text-gray-800">Add file or link</h2>
                <Button variant="ghost" size="icon" onClick={() => setIsAddOpen(false)} className="h-8 w-8 text-gray-400">
                  <X size={16} />
                </Button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-100">
                <button onClick={() => setAddMode("file")}
                  className={cn("flex-1 py-3 text-sm font-semibold transition-colors",
                    addMode === "file" ? "text-primary border-b-2 border-primary" : "text-gray-400")}>
                  <Upload size={14} className="inline mr-1.5" />Upload file
                </button>
                <button onClick={() => setAddMode("link")}
                  className={cn("flex-1 py-3 text-sm font-semibold transition-colors",
                    addMode === "link" ? "text-primary border-b-2 border-primary" : "text-gray-400")}>
                  <Link2 size={14} className="inline mr-1.5" />Add link
                </button>
              </div>

              <div className="p-6">
                {addMode === "file" ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
                  >
                    {uploadFile.isPending ? (
                      <Loader2 className="animate-spin text-primary mx-auto" size={28} />
                    ) : (
                      <>
                        <Upload className="mx-auto text-gray-300 mb-3" size={32} />
                        <p className="text-sm font-semibold text-gray-500">Click to upload a file</p>
                        <p className="text-xs text-gray-400 mt-1">Max 20 MB</p>
                      </>
                    )}
                    <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
                  </div>
                ) : (
                  <form onSubmit={handleLinkSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold text-gray-400">Name *</Label>
                      <Input required value={linkName} onChange={e => setLinkName(e.target.value)}
                        placeholder="e.g. Project report" className="h-10 border-2 border-gray-100 rounded-xl" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold text-gray-400">URL *</Label>
                      <Input required value={linkUrl} onChange={e => setLinkUrl(e.target.value)}
                        placeholder="https://..." className="h-10 border-2 border-gray-100 rounded-xl" />
                    </div>
                    <Button type="submit" disabled={createLink.isPending}
                      className="w-full h-10 rounded-xl font-semibold">
                      {createLink.isPending ? <Loader2 className="animate-spin" size={16} /> : "Add link"}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
