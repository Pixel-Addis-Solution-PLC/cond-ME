import { useState, useEffect } from "react";
import { X, User, KeyRound, Loader2, Camera } from "lucide-react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Button } from "../ui/button";
import { useUpdateUser, useChangePassword } from "../../hooks/useUsers";
import { useToast } from "../../hooks/use-toast";
import { getInitials } from "../../lib/utils";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function ProfileSheet({ isOpen, onClose }: Props) {
  const { toast } = useToast();
  const updateUser = useUpdateUser();
  const changePassword = useChangePassword();

  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  const [name, setName] = useState(currentUser.name || "");
  const [email, setEmail] = useState(currentUser.email || "");
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  useEffect(() => {
    if (isOpen) {
      const u = JSON.parse(localStorage.getItem("user") || "{}");
      setName(u.name || "");
      setEmail(u.email || "");
      setCurPw(""); setNewPw(""); setConfirmPw("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser.id) return;
    updateUser.mutate({ id: currentUser.id, name, email }, {
      onSuccess: (updated) => {
        const merged = { ...currentUser, name: updated.name, email: updated.email };
        localStorage.setItem("user", JSON.stringify(merged));
        toast({ title: "Profile updated" });
      },
      onError: (err: any) => toast({ title: err.response?.data?.message || "Failed to update", variant: "destructive" }),
    });
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (newPw !== confirmPw) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (newPw.length < 4) {
      toast({ title: "Password must be at least 4 characters", variant: "destructive" });
      return;
    }
    changePassword.mutate({ id: currentUser.id, currentPassword: curPw, newPassword: newPw }, {
      onSuccess: () => {
        setCurPw(""); setNewPw(""); setConfirmPw("");
        toast({ title: "Password changed successfully" });
      },
      onError: (err: any) => toast({ title: err.response?.data?.message || "Incorrect current password", variant: "destructive" }),
    });
  }

  const inputCls = "h-10 border border-gray-200 rounded-lg bg-gray-50/50 focus:border-primary focus:bg-white transition-all text-sm";

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 w-[400px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-base font-bold text-gray-900">My Profile</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Avatar section */}
          <div className="flex flex-col items-center py-8 border-b border-gray-100 bg-gray-50/30">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-primary text-white flex items-center justify-center text-2xl font-bold shadow-md">
                {getInitials(name || "U")}
              </div>
              <button className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center text-gray-500 hover:text-primary transition-colors shadow-sm">
                <Camera size={13} />
              </button>
            </div>
            <div className="mt-3 text-center">
              <div className="text-sm font-bold text-gray-900">{currentUser.name}</div>
              <div className="text-xs text-gray-400 mt-0.5">{currentUser.role?.name || "User"}</div>
            </div>
          </div>

          {/* Profile form */}
          <form onSubmit={handleProfileSave} className="px-6 py-6 space-y-4 border-b border-gray-100">
            <div className="flex items-center gap-2 mb-4">
              <User size={15} className="text-primary" />
              <h3 className="text-sm font-bold text-gray-800">Personal information</h3>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-500">Full name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="Your name" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-500">Email address</Label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} placeholder="your@email.com" />
            </div>
            <Button type="submit" disabled={updateUser.isPending} className="w-full h-10 rounded-lg font-semibold gap-2">
              {updateUser.isPending && <Loader2 size={14} className="animate-spin" />}
              Save profile
            </Button>
          </form>

          {/* Password form */}
          <form onSubmit={handlePasswordChange} className="px-6 py-6 space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <KeyRound size={15} className="text-primary" />
              <h3 className="text-sm font-bold text-gray-800">Change password</h3>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-500">Current password</Label>
              <Input type="password" value={curPw} onChange={e => setCurPw(e.target.value)} className={inputCls} placeholder="••••••••" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-500">New password</Label>
              <Input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} className={inputCls} placeholder="Min. 4 characters" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-500">Confirm new password</Label>
              <Input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} className={inputCls} placeholder="••••••••" />
            </div>
            <Button type="submit" disabled={changePassword.isPending} variant="outline" className="w-full h-10 rounded-lg font-semibold gap-2 border-primary text-primary hover:bg-primary hover:text-white transition-all">
              {changePassword.isPending && <Loader2 size={14} className="animate-spin" />}
              Change password
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
