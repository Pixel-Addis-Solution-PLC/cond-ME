import { useState } from "react";
import {
  Plus, Trash2, Pencil, Download, Upload, Loader2,
  AlertCircle, ClipboardList, ChevronLeft, Save, FileSpreadsheet
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "../components/ui/dialog";
import { useToast } from "../hooks/use-toast";
import {
  useAttendanceSessions, useAttendanceSession, useCreateAttendanceSession,
  useUpdateAttendanceSession, useDeleteAttendanceSession, useSaveAttendanceRecords,
} from "../hooks/useAttendance";
import type { AttendanceRecord, AttendanceSession } from "../types";
import { cn } from "../lib/utils";

const EMPTY_ROW = (): AttendanceRecord => ({
  no: 0, name: "", pen: false, noteBook: false,
  consentAccept: false, consentNotWilling: false, signature: "", remark: "",
});

const EMPTY_SESSION = {
  title: "", organization: "Consortium of Networking and Development (COND)",
  projectTitle: "", location: "", date: new Date().toISOString().slice(0, 10),
};

// ── helpers ──────────────────────────────────────────────────────────────────

function exportToCSV(session: AttendanceSession) {
  const headers = ["No", "Name of Participant", "Pen", "Note Book", "Consent Accept", "Not Willing", "Signature", "Remark"];
  const rows = session.records.map((r) => [
    r.no, r.name,
    r.pen ? "✓" : "", r.noteBook ? "✓" : "",
    r.consentAccept ? "✓" : "", r.consentNotWilling ? "✓" : "",
    r.signature || "", r.remark || "",
  ]);
  const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `attendance_${session.title.replace(/\s+/g, "_")}_${session.date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function parseCSV(text: string): Partial<AttendanceRecord>[] {
  const lines = text.trim().split("\n").slice(1); // skip header
  return lines.map((line, i) => {
    const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
    return {
      no: parseInt(cols[0]) || i + 1,
      name: cols[1] || "",
      pen: cols[2] === "✓",
      noteBook: cols[3] === "✓",
      consentAccept: cols[4] === "✓",
      consentNotWilling: cols[5] === "✓",
      signature: cols[6] || "",
      remark: cols[7] || "",
    };
  });
}

// ── Session Form Dialog ───────────────────────────────────────────────────────

function SessionDialog({
  open, onClose, initial,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Partial<AttendanceSession> | null;
}) {
  const { toast } = useToast();
  const create = useCreateAttendanceSession();
  const update = useUpdateAttendanceSession();
  const [form, setForm] = useState({ ...EMPTY_SESSION, ...initial });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const isEdit = !!initial?.id;

  async function handleSubmit() {
    if (!form.title || !form.date) {
      toast({ title: "Title and date are required", variant: "destructive" });
      return;
    }
    try {
      if (isEdit) {
        await update.mutateAsync({ id: initial!.id!, ...form });
      } else {
        await create.mutateAsync(form as any);
      }
      toast({ title: isEdit ? "Session updated" : "Session created" });
      onClose();
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  }

  const busy = create.isPending || update.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Session" : "New Attendance Session"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Organization</label>
            <Input value={form.organization} onChange={(e) => set("organization", e.target.value)} placeholder="Organization name" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Session Title *</label>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. 5.9 Conduct Final Evaluation" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Project Title</label>
            <Input value={form.projectTitle} onChange={(e) => set("projectTitle", e.target.value)} placeholder="Project title" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Location</label>
              <Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Bahir Dar" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Date *</label>
              <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={busy}>
            {busy && <Loader2 size={14} className="animate-spin mr-2" />}
            {isEdit ? "Save Changes" : "Create Session"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Attendance Sheet ──────────────────────────────────────────────────────────

function AttendanceSheet({ sessionId, onBack }: { sessionId: string; onBack: () => void }) {
  const { toast } = useToast();
  const { data: session, isLoading } = useAttendanceSession(sessionId);
  const saveRecords = useSaveAttendanceRecords();
  const [rows, setRows] = useState<AttendanceRecord[]>([]);
  const [dirty, setDirty] = useState(false);
  const [editSession, setEditSession] = useState(false);

  // Sync rows when session loads
  const [initialized, setInitialized] = useState(false);
  if (session && !initialized) {
    const base = session.records.length > 0
      ? session.records
      : Array.from({ length: 10 }, (_, i) => ({ ...EMPTY_ROW(), no: i + 1 }));
    setRows(base);
    setInitialized(true);
  }

  function updateRow(idx: number, key: keyof AttendanceRecord, value: any) {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [key]: value };
      return next;
    });
    setDirty(true);
  }

  function addRow() {
    setRows((prev) => [...prev, { ...EMPTY_ROW(), no: prev.length + 1 }]);
    setDirty(true);
  }

  function removeRow(idx: number) {
    setRows((prev) => prev.filter((_, i) => i !== idx).map((r, i) => ({ ...r, no: i + 1 })));
    setDirty(true);
  }

  async function handleSave() {
    try {
      await saveRecords.mutateAsync({ sessionId, records: rows });
      setDirty(false);
      toast({ title: "Saved successfully" });
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  }

  function handleExport() {
    if (!session) return;
    exportToCSV({ ...session, records: rows });
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const parsed = parseCSV(text);
      setRows(parsed.map((r, i) => ({ ...EMPTY_ROW(), ...r, no: r.no ?? i + 1 })));
      setDirty(true);
      toast({ title: `Imported ${parsed.length} rows` });
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="animate-spin text-primary" size={28} />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Top bar */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} className="rounded-xl">
          <ChevronLeft size={18} />
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">{session.title}</h1>
          <p className="text-xs text-gray-500 font-medium">
            {session.organization} &middot; {session.location} &middot; {new Date(session.date).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditSession(true)} className="gap-1.5 rounded-xl">
            <Pencil size={13} /> Edit Info
          </Button>
          <label className="cursor-pointer">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl pointer-events-none" asChild>
              <span><Upload size={13} /> Import CSV</span>
            </Button>
            <input type="file" accept=".csv" className="hidden" onChange={handleImport} />
          </label>
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5 rounded-xl">
            <Download size={13} /> Export CSV
          </Button>
          <Button size="sm" onClick={handleSave} disabled={!dirty || saveRecords.isPending} className="gap-1.5 rounded-xl">
            {saveRecords.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Save
          </Button>
        </div>
      </div>

      {/* Header card matching the form */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Form header */}
        <div className="border-b border-gray-200 px-6 py-4 text-center space-y-1">
          <div className="font-bold text-sm text-gray-800">{session.organization}</div>
          <div className="font-semibold text-sm text-gray-700">{session.title}</div>
          {session.projectTitle && (
            <div className="text-xs text-gray-600 font-medium">
              Project Title: {session.projectTitle}
            </div>
          )}
          <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mt-1">
            Consent, Attendance and Material Distribution
          </div>
          <div className="flex justify-between text-xs text-gray-600 font-medium pt-1">
            <span>{session.location}</span>
            <span>Date: {new Date(session.date).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th rowSpan={2} className="border border-gray-200 px-3 py-2 text-center font-bold text-gray-600 w-10">No</th>
                <th rowSpan={2} className="border border-gray-200 px-3 py-2 text-left font-bold text-gray-600 min-w-[180px]">Name of Participant</th>
                <th colSpan={2} className="border border-gray-200 px-3 py-2 text-center font-bold text-gray-600">Stationary</th>
                <th colSpan={2} className="border border-gray-200 px-3 py-2 text-center font-bold text-gray-600">Consent take Image and Video</th>
                <th rowSpan={2} className="border border-gray-200 px-3 py-2 text-center font-bold text-gray-600 min-w-[100px]">Signature</th>
                <th rowSpan={2} className="border border-gray-200 px-3 py-2 text-center font-bold text-gray-600 min-w-[120px]">Remark</th>
                <th rowSpan={2} className="border border-gray-200 px-2 py-2 w-8"></th>
              </tr>
              <tr className="bg-gray-50">
                <th className="border border-gray-200 px-3 py-2 text-center font-semibold text-gray-500 w-14">Pen</th>
                <th className="border border-gray-200 px-3 py-2 text-center font-semibold text-gray-500 w-20">Note Book</th>
                <th className="border border-gray-200 px-3 py-2 text-center font-semibold text-gray-500 w-20">I accept</th>
                <th className="border border-gray-200 px-3 py-2 text-center font-semibold text-gray-500 w-20">Not willing</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                  <td className="border border-gray-200 px-2 py-1 text-center text-gray-500 font-medium">{row.no}</td>
                  <td className="border border-gray-200 px-1 py-1">
                    <input
                      className="w-full px-2 py-1 text-xs bg-transparent outline-none focus:bg-white focus:ring-1 focus:ring-primary/30 rounded"
                      value={row.name}
                      onChange={(e) => updateRow(idx, "name", e.target.value)}
                      placeholder="Participant name"
                    />
                  </td>
                  {(["pen", "noteBook", "consentAccept", "consentNotWilling"] as const).map((field) => (
                    <td key={field} className="border border-gray-200 px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        checked={!!row[field]}
                        onChange={(e) => updateRow(idx, field, e.target.checked)}
                        className="w-3.5 h-3.5 accent-primary cursor-pointer"
                      />
                    </td>
                  ))}
                  <td className="border border-gray-200 px-1 py-1">
                    <input
                      className="w-full px-2 py-1 text-xs bg-transparent outline-none focus:bg-white focus:ring-1 focus:ring-primary/30 rounded"
                      value={row.signature || ""}
                      onChange={(e) => updateRow(idx, "signature", e.target.value)}
                    />
                  </td>
                  <td className="border border-gray-200 px-1 py-1">
                    <input
                      className="w-full px-2 py-1 text-xs bg-transparent outline-none focus:bg-white focus:ring-1 focus:ring-primary/30 rounded"
                      value={row.remark || ""}
                      onChange={(e) => updateRow(idx, "remark", e.target.value)}
                    />
                  </td>
                  <td className="border border-gray-200 px-1 py-1 text-center">
                    <button
                      onClick={() => removeRow(idx)}
                      className="text-gray-300 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-gray-100">
          <Button variant="outline" size="sm" onClick={addRow} className="gap-1.5 rounded-xl text-xs">
            <Plus size={13} /> Add Row
          </Button>
        </div>
      </div>

      {editSession && (
        <SessionDialog
          open={editSession}
          onClose={() => setEditSession(false)}
          initial={session}
        />
      )}
    </div>
  );
}

// ── Sessions List ─────────────────────────────────────────────────────────────

export default function Attendance() {
  const { toast } = useToast();
  const { data: sessions, isLoading, isError } = useAttendanceSessions();
  const deleteSession = useDeleteAttendanceSession();
  const [newDialog, setNewDialog] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  if (activeId) {
    return <AttendanceSheet sessionId={activeId} onBack={() => setActiveId(null)} />;
  }

  const filtered = (sessions || []).filter((s) =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    (s.location || "").toLowerCase().includes(search.toLowerCase())
  );

  async function handleDelete(id: string) {
    if (!confirm("Delete this session?")) return;
    try {
      await deleteSession.mutateAsync(id);
      toast({ title: "Session deleted" });
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="text-primary animate-spin" size={32} />
        <p className="text-sm text-gray-500 font-medium">Loading sessions...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-red-500">
        <AlertCircle size={32} />
        <p className="text-sm font-medium">Failed to load attendance sessions</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Attendance</h1>
          <p className="text-[13px] text-gray-500 mt-1 flex items-center gap-1.5 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            {sessions?.length || 0} sessions
          </p>
        </div>
        <div className="flex items-center gap-3 flex-1 max-w-2xl justify-end">
          <div className="relative flex-1 max-w-md">
            <Input
              placeholder="Search sessions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-4 h-10 rounded-xl border-gray-200"
            />
          </div>
          <Button onClick={() => setNewDialog(true)} className="gap-2 h-10 px-5 rounded-xl font-bold text-sm">
            <Plus size={16} strokeWidth={3} /> New Session
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
            <ClipboardList size={40} strokeWidth={1.5} />
            <p className="text-sm font-medium">No attendance sessions yet</p>
            <Button size="sm" onClick={() => setNewDialog(true)} className="gap-1.5 rounded-xl mt-1">
              <Plus size={14} /> Create first session
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 hover:bg-transparent">
                <TableHead className="px-6 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Session</TableHead>
                <TableHead className="px-4 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Location</TableHead>
                <TableHead className="px-4 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Date</TableHead>
                <TableHead className="px-4 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Participants</TableHead>
                <TableHead className="px-4 py-4 text-right w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow
                  key={s.id}
                  className="cursor-pointer hover:bg-gray-50/60 transition-colors"
                  onClick={() => setActiveId(s.id)}
                >
                  <TableCell className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <FileSpreadsheet size={15} className="text-primary" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-gray-900">{s.title}</div>
                        {s.organization && (
                          <div className="text-xs text-gray-400 font-medium">{s.organization}</div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-4 text-sm text-gray-600">{s.location || "—"}</TableCell>
                  <TableCell className="px-4 py-4 text-sm text-gray-600">
                    {new Date(s.date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="px-4 py-4">
                    <Badge variant="secondary" className="font-semibold">
                      {s.records?.length || 0}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost" size="icon"
                        className="h-8 w-8 rounded-lg text-gray-400 hover:text-gray-700"
                        onClick={() => setActiveId(s.id)}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-8 w-8 rounded-lg text-gray-400 hover:text-red-500"
                        onClick={() => handleDelete(s.id)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <SessionDialog open={newDialog} onClose={() => setNewDialog(false)} />
    </div>
  );
}
