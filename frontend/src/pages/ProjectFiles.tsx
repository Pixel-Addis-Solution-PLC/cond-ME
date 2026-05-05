import { useParams } from "react-router-dom";
import { useState } from "react";
import { Upload, Link as LinkIcon, Trash2, Eye, Download, Loader2, FileText, Image, File, Plus } from "lucide-react";
import { useAttachments, useUploadFile, useCreateLink, useDeleteAttachment } from "../hooks/useAttachments";
import { useUsers } from "../hooks/useUsers";
import { useToast } from "../hooks/use-toast";
import { formatDate } from "../lib/utils";
import { getAttachmentUrl } from "../lib/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import ProjectLayout from "../components/layout/ProjectLayout";

export default function ProjectFiles() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data: attachments, isLoading } = useAttachments({ projectId: id });
  const { data: users } = useUsers();
  const uploadFile = useUploadFile();
  const createLink = useCreateLink();
  const deleteAttachment = useDeleteAttachment();

  const [linkDialog, setLinkDialog] = useState(false);
  const [linkName, setLinkName] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const getUserName = (userId?: string) => users?.find(u => u.id === userId)?.name || "—";

  const getIcon = (mimeType?: string) => {
    if (!mimeType) return <File size={16} className="text-gray-400" />;
    if (mimeType.startsWith("image/")) return <Image size={16} className="text-blue-400" />;
    return <FileText size={16} className="text-primary" />;
  };

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setUploadTitle(file.name);
    setIsUploadOpen(true);
    e.target.value = "";
  }

  async function handleUpload() {
    if (!selectedFile) return;
    try {
      await uploadFile.mutateAsync({ 
        file: selectedFile, 
        projectId: id,
        title: uploadTitle || selectedFile.name
      });
      toast({ title: "File uploaded successfully" });
      setIsUploadOpen(false);
      setSelectedFile(null);
      setUploadTitle("");
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    }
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
    <ProjectLayout projectId={id!}>
      <div className="space-y-6 animate-in fade-in duration-500">
         <div className="flex items-center justify-between border-b border-gray-100 pb-6">
            <div>
               <h2 className="text-[24px] font-light text-primary/60 tracking-tight">Project Documents</h2>
               <p className="text-[12px] text-gray-400 font-medium mt-1">Manage and store all files related to this project</p>
            </div>
            <div className="flex items-center gap-3">
               <Button onClick={() => setLinkDialog(true)} variant="outline" className="rounded-full px-6 border-primary text-primary font-bold hover:bg-primary/5">
                  <LinkIcon size={16} className="mr-2" /> Add Link
               </Button>
               <label className="cursor-pointer">
                  <div className="flex items-center gap-1.5 h-10 px-6 rounded-full bg-primary text-white text-xs font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all">
                     <Plus size={18} /> UPLOAD FILE
                  </div>
                  <input type="file" className="hidden" onChange={handleFileChange} />
               </label>
            </div>
         </div>

         <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <Table>
               <TableHeader>
                  <TableRow className="bg-gray-50/50 hover:bg-transparent">
                     <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Name</TableHead>
                     <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Source</TableHead>
                     <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Date Added</TableHead>
                     <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Size</TableHead>
                     <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Uploaded By</TableHead>
                     <TableHead className="px-6 py-4 w-24" />
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {isLoading ? (
                     <TableRow>
                        <TableCell colSpan={6} className="py-24 text-center">
                           <Loader2 className="animate-spin mx-auto text-primary" size={32} />
                        </TableCell>
                     </TableRow>
                  ) : !attachments?.length ? (
                     <TableRow>
                        <TableCell colSpan={6} className="py-24 text-center">
                           <div className="flex flex-col items-center gap-3">
                              <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                 <File size={24} />
                              </div>
                              <p className="text-gray-400 italic text-[14px]">No files or links added to this project yet.</p>
                           </div>
                        </TableCell>
                     </TableRow>
                  ) : attachments.map(att => (
                     <TableRow key={att.id} className="hover:bg-gray-50/40 transition-colors group">
                        <TableCell className="px-6 py-4">
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-white transition-colors shadow-sm">
                                 {getIcon(att.mimeType)}
                              </div>
                              <span className="text-sm font-bold text-gray-700 truncate max-w-[250px]">{att.name}</span>
                           </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm font-medium text-gray-500">
                           {att.node?.title ? (
                              <span className="bg-primary/5 text-primary px-2 py-0.5 rounded text-[11px] font-bold">Activity: {att.node.title}</span>
                           ) : (
                              <span className="bg-gray-100 text-gray-500 px-2 py-0.5 rounded text-[11px] font-bold">Project Level</span>
                           )}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-[12px] text-gray-500 font-medium">{formatDate(att.createdAt)}</TableCell>
                        <TableCell className="px-6 py-4 text-[12px] text-gray-400 font-bold">{att.size ? `${(att.size / 1024).toFixed(0)} KB` : "—"}</TableCell>
                        <TableCell className="px-6 py-4 text-sm font-semibold text-gray-600">{getUserName(att.uploadedById)}</TableCell>
                        <TableCell className="px-6 py-4">
                           <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <a href={getAttachmentUrl(att.id)} target="_blank" rel="noreferrer"
                                 className="p-2 text-gray-400 hover:text-primary transition-colors"><Eye size={14} /></a>
                              <a href={getAttachmentUrl(att.id, true)} download={att.name}
                                 className="p-2 text-gray-400 hover:text-primary transition-colors"><Download size={14} /></a>
                              <button onClick={() => { if (confirm("Delete this file?")) deleteAttachment.mutate(att.id); }}
                                 className="p-2 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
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
          <div className="fixed inset-0 bg-black/40 z-[60]" onClick={() => setLinkDialog(false)} />
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 space-y-6 animate-in zoom-in-95 duration-200">
               <div>
                  <h3 className="text-[20px] font-bold text-gray-900">Add External Link</h3>
                  <p className="text-[12px] text-gray-400 font-medium">Link to external resources like Google Drive or websites.</p>
               </div>
               <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold text-gray-400 uppercase">Link Name</Label>
                    <Input value={linkName} onChange={e => setLinkName(e.target.value)} placeholder="e.g. Project Photos" className="h-11 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold text-gray-400 uppercase">URL Address</Label>
                    <Input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} placeholder="https://..." className="h-11 rounded-xl" />
                  </div>
               </div>
               <div className="flex gap-3 pt-2">
                  <Button variant="ghost" onClick={() => setLinkDialog(false)} className="flex-1 h-11 rounded-xl font-bold">Cancel</Button>
                  <Button onClick={handleAddLink} disabled={createLink.isPending}
                    className="flex-1 h-11 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20">
                    {createLink.isPending ? "Adding..." : "Add Link"}
                  </Button>
               </div>
            </div>
          </div>
        </>
      )}
      {/* Upload Confirmation Dialog */}
      {isUploadOpen && selectedFile && (
        <>
          <div className="fixed inset-0 bg-black/40 z-[60]" onClick={() => setIsUploadOpen(false)} />
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 space-y-6 animate-in zoom-in-95 duration-200">
               <div>
                  <h3 className="text-[20px] font-bold text-gray-900">Upload File</h3>
                  <p className="text-[12px] text-gray-400 font-medium">Add a title for this document before saving.</p>
               </div>
               <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl border border-gray-100">
                     <File size={20} className="text-primary" />
                     <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-700 truncate">{selectedFile.name}</p>
                        <p className="text-[10px] text-gray-400">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                     </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold text-gray-400 uppercase">Document Title (Optional)</Label>
                    <Input value={uploadTitle} onChange={e => setUploadTitle(e.target.value)} placeholder="e.g. Activity Report" className="h-11 rounded-xl" />
                  </div>
               </div>
               <div className="flex gap-3 pt-2">
                  <Button variant="ghost" onClick={() => setIsUploadOpen(false)} className="flex-1 h-11 rounded-xl font-bold">Cancel</Button>
                  <Button onClick={handleUpload} disabled={uploadFile.isPending}
                    className="flex-1 h-11 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20">
                    {uploadFile.isPending ? <Loader2 className="animate-spin mr-2" size={16} /> : "Upload"}
                  </Button>
               </div>
            </div>
          </div>
        </>
      )}
    </ProjectLayout>
  );
}
