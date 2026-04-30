import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import { Upload, Link as LinkIcon, Trash2, Eye, Download, Loader2, FileText, Image, File } from "lucide-react";
import { useProject } from "../hooks/useProjects";
import { useAttachments, useUploadFile, useCreateLink, useDeleteAttachment } from "../hooks/useAttachments";
import { useUsers } from "../hooks/useUsers";
import { useToast } from "../hooks/use-toast";
import { formatDate } from "../lib/utils";
import { getAttachmentUrl } from "../lib/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export default function ProjectFiles() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data: project } = useProject(id);
  const { data: attachments, isLoading } = useAttachments({ projectId: id });
  const { data: users } = useUsers();
  const uploadFile = useUploadFile();
  const createLink = useCreateLink();
  const deleteAttachment = useDeleteAttachment();

  const [linkDialog, setLinkDialog] = useState(false);
  const [linkName, setLinkName] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  const getUserName = (userId?: string) => users?.find(u => u.id === userId)?.name || "—";

  const getIcon = (mimeType?: string) => {
    if (!mimeType) return <File size={14} className="text-gray-400" />;
    if (mimeType.startsWith("image/")) return <Image size={14} className="text-blue-400" />;
    return <FileText size={14} className="text-primary" />;
  };

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadFile.mutateAsync({ file, projectId: id });
      toast({ title: "File uploaded" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    }
    e.target.value = "";
  }

  async function handleAddLink() {
    if (!linkName || !linkUrl) return;
    try {
      await createLink.mutateAsync({ name: linkName, url: linkUrl, projectId: id });
      toast({ title: "Link added" });
      setLinkDialog(false); setLinkName(""); setLinkUrl("");
    } catch {
      toast({ title: "Failed to add link", variant: "destructive" });
    }
  }

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in">
      <div className="bg-primary h-1.5 shrink-0" />
      <div className="bg-white border-b border-gray-100 px-8 py-3 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Link to={`/projects/${id}`} className="hover:text-primary transition-colors">{project?.title}</Link>
          <span className="text-gray-300">/</span>
          <span className="font-semibold">Files</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLinkDialog(true)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-primary text-primary text-xs font-bold hover:bg-primary/5 transition-colors"
          >
            <LinkIcon size={12} /> ADD A LINK
          </button>
          <label className="cursor-pointer">
            <div className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-primary text-primary text-xs font-bold hover:bg-primary/5 transition-colors">
              <Upload size={12} /> UPLOAD
            </div>
            <input type="file" className="hidden" onChange={handleUpload} />
          </label>
        </div>
      </div>

      <div className="flex-1 p-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 hover:bg-transparent">
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Name</TableHead>
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Activity</TableHead>
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Tag</TableHead>
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Date</TableHead>
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400 text-center">↑</TableHead>
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">User</TableHead>
                <TableHead className="px-6 py-3 w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="py-12 text-center"><Loader2 className="animate-spin mx-auto text-primary" size={24} /></TableCell></TableRow>
              ) : !attachments?.length ? (
                <TableRow><TableCell colSpan={7} className="py-12 text-center text-sm text-gray-400 italic">No files yet</TableCell></TableRow>
              ) : attachments.map(att => (
                <TableRow key={att.id} className="hover:bg-gray-50/40 transition-colors group">
                  <TableCell className="px-6 py-3">
                    <div className="flex items-center gap-2">
                      {getIcon(att.mimeType)}
                      <span className="text-sm font-medium text-gray-700 truncate max-w-[200px]">{att.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-3 text-sm text-gray-500">{att.node?.title || "—"}</TableCell>
                  <TableCell className="px-6 py-3 text-sm text-gray-400">—</TableCell>
                  <TableCell className="px-6 py-3 text-xs text-gray-500 font-mono">{formatDate(att.createdAt)}</TableCell>
                  <TableCell className="px-6 py-3 text-center text-xs text-gray-400">{att.size ? `${(att.size / 1024).toFixed(0)} KB` : "—"}</TableCell>
                  <TableCell className="px-6 py-3 text-sm text-gray-600">{getUserName(att.uploadedById)}</TableCell>
                  <TableCell className="px-6 py-3">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <a href={getAttachmentUrl(att.id)} target="_blank" rel="noreferrer"
                        className="p-1.5 text-gray-400 hover:text-primary transition-colors"><Eye size={13} /></a>
                      <a href={getAttachmentUrl(att.id, true)} download={att.name}
                        className="p-1.5 text-gray-400 hover:text-primary transition-colors"><Download size={13} /></a>
                      <button onClick={() => { if (confirm("Delete this file?")) deleteAttachment.mutate(att.id); }}
                        className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Add link dialog */}
      {linkDialog && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setLinkDialog(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 space-y-4">
              <h3 className="font-bold text-gray-900">Add a link</h3>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-500">Name</Label>
                <Input value={linkName} onChange={e => setLinkName(e.target.value)} placeholder="Link name" className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-500">URL</Label>
                <Input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} placeholder="https://..." className="h-10" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setLinkDialog(false)} className="flex-1 h-10 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
                <button onClick={handleAddLink} disabled={createLink.isPending}
                  className="flex-1 h-10 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors">
                  {createLink.isPending ? "Adding..." : "Add"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
