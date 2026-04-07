import { useState } from "react";
import { 
  Users, 
  ShieldCheck, 
  Settings as SettingsIcon, 
  Plus, 
  Search, 
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Mail,
  Shield,
  Loader2,
  AlertCircle,
  List,
  Download,
  Upload,
  Palette,
  Hash,
  Type,
  Image as ImageIcon
} from "lucide-react";
import { useUsers, useCreateUser, useUpdateUser, useDeleteUser } from "../hooks/useUsers";
import { useRoles, useCreateRole, useUpdateRole, useDeleteRole } from "../hooks/useRoles";
import { usePermissions } from "../hooks/usePermissions";
import { useSystemLists, useCreateSystemList, useUpdateSystemList, useDeleteSystemList } from "../hooks/useSystemLists";
import { cn } from "../lib/utils";
import type { User, Role, Permission, SystemList, SystemListItem } from "../types";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Label } from "../components/ui/label";
import { Checkbox } from "../components/ui/checkbox";
import { Textarea } from "../components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";

type Tab = "users" | "roles" | "lists" | "general";

export default function Settings() {
  const [activeTab, setActiveTab] = useState<Tab>("users");

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your workspace, users, and permissions.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        <TabButton 
          active={activeTab === "users"} 
          onClick={() => setActiveTab("users")}
          icon={Users}
          label="Users"
        />
        <TabButton 
          active={activeTab === "roles"} 
          onClick={() => setActiveTab("roles")}
          icon={ShieldCheck}
          label="Roles"
        />
        <TabButton 
          active={activeTab === "lists"} 
          onClick={() => setActiveTab("lists")}
          icon={List}
          label="System lists"
        />
        <TabButton 
          active={activeTab === "general"} 
          onClick={() => setActiveTab("general")}
          icon={SettingsIcon}
          label="General"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden min-h-[500px]">
        {activeTab === "users" && <UserManagement />}
        {activeTab === "roles" && <RoleManagement />}
        {activeTab === "lists" && <SystemListManagement />}
        {activeTab === "general" && (
          <div className="p-12 text-center space-y-3">
            <SettingsIcon className="mx-auto text-gray-300" size={48} />
            <h3 className="text-lg font-bold text-gray-700">General settings</h3>
            <p className="text-sm text-gray-400 max-w-xs mx-auto">Workspace configuration and general platform preferences will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) {
  return (
    <Button
      variant="ghost" 
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold transition-all h-9",
        active 
          ? "bg-white text-primary shadow-sm hover:bg-white" 
          : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
      )}
    >
      <Icon size={16} />
      {label}
    </Button>
  );
}

function UserManagement() {
  const { data: users, isLoading, isError, error } = useUsers();
  const { data: roles } = useRoles();
  const deleteUser = useDeleteUser();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  
  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");

  const handleOpenCreate = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setRoleId(roles?.[0]?.id || "");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setRoleId(user.roleId || "");
    setIsDrawerOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      updateUser.mutate({ id: editingUser.id, name, email, roleId }, {
        onSuccess: () => setIsDrawerOpen(false)
      });
    } else {
      createUser.mutate({ name, email, roleId }, {
        onSuccess: () => setIsDrawerOpen(false)
      });
    }
  };

  const filteredUsers = users?.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <LoadingState message="Loading users..." />;
  if (isError) return <ErrorState message={(error as any)?.message || "Failed to load users"} />;

  return (
    <div className="flex flex-col h-full relative">
      <div className="p-6 border-b border-gray-50 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md group">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" />
          <Input 
            type="text"
            placeholder="Search users by name or email..."
            className="w-full pl-10 pr-4 h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-medium text-gray-700"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button 
          onClick={handleOpenCreate}
          variant="default"
          className="flex items-center gap-2 h-11 px-6 rounded-xl shadow-md transition-all font-bold"
        >
          <Plus size={16} />
          Add user
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50 border-b border-gray-100">
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400">User</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400">Role</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400">Status</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400">Joined</th>
              <th className="px-6 py-4 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredUsers?.map(user => (
              <tr key={user.id} className="hover:bg-gray-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs border border-primary/20">
                      {user.avatar ? <img src={user.avatar} className="w-full h-full rounded-full object-cover" /> : user.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-800">{user.name}</div>
                      <div className="text-[11px] text-gray-400 font-medium flex items-center gap-1">
                        <Mail size={10} />
                        {user.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg text-[11px] font-bold w-fit">
                    <Shield size={12} />
                    {user.role?.name || "No role"}
                  </div>
                </td>
                <td className="px-6 py-4">
                  {user.isActive ? (
                    <span className="flex items-center gap-1.5 text-success text-[11px] font-bold">
                      <CheckCircle2 size={12} />
                      Active
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-gray-400 text-[11px] font-bold">
                      <XCircle size={12} />
                      Inactive
                    </span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="text-[11px] text-gray-400 font-bold">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(user)}
                      className="h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-white transition-all shadow-sm p-0"
                    >
                      <Edit2 size={14} />
                    </Button>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (confirm(`Delete user ${user.name}?`)) deleteUser.mutate(user.id);
                      }}
                      className="h-9 w-9 rounded-lg text-gray-400 hover:text-red-500 hover:bg-white transition-all shadow-sm p-0"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers?.length === 0 && (
          <div className="p-20 text-center">
            <Users className="mx-auto text-gray-200 mb-3" size={40} />
            <p className="text-sm text-gray-400 font-medium">No users found matching your search.</p>
          </div>
        )}
      </div>

      {/* Drawer Overlay */}
      {isDrawerOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setIsDrawerOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-[400px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right overflow-hidden">
            <div className="flex items-stretch border-b border-gray-100 bg-white h-20 shrink-0">
               <Button
                variant="ghost"
                onClick={() => setIsDrawerOpen(false)}
                className="w-20 h-full rounded-none flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors shrink-0 p-0"
              >
                <XCircle size={28} />
              </Button>
              <div className="flex flex-col justify-center px-8">
                <h2 className="text-xl font-bold text-primary tracking-tight leading-tight">{editingUser ? "Edit user" : "Add new user"}</h2>
                <p className="text-[10px] text-gray-400 font-bold mt-0.5">Workspace access management</p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-thin">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Full name</Label>
                  <Input 
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-bold text-gray-700"
                    placeholder="e.g. John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Email address</Label>
                  <Input 
                    required
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-bold text-gray-700"
                    placeholder="e.g. john@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Assign role</Label>
                  <Select required value={roleId} onValueChange={(val) => setRoleId(val || "")}>
                    <SelectTrigger className="h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-bold text-gray-700 bg-white">
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles?.map(role => (
                        <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="pt-6">
                  <Button 
                    type="submit"
                    variant="default"
                    disabled={createUser.isPending || updateUser.isPending}
                    className="w-full h-12 rounded-xl shadow-md flex items-center justify-center gap-2 font-bold transition-all"
                  >
                    {(createUser.isPending || updateUser.isPending) ? <Loader2 className="animate-spin" size={18} /> : (editingUser ? "Save changes" : "Invite user")}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function RoleManagement() {
  const { data: roles, isLoading, isError, error } = useRoles();
  const { data: permissions } = usePermissions();
  const deleteRole = useDeleteRole();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([]);

  const handleOpenCreate = () => {
    setEditingRole(null);
    setName("");
    setDescription("");
    setSelectedPermissionIds([]);
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (role: Role) => {
    setEditingRole(role);
    setName(role.name);
    setDescription(role.description || "");
    setSelectedPermissionIds(role.permissions?.map(p => p.id) || []);
    setIsDrawerOpen(true);
  };

  const togglePermission = (id: string) => {
    setSelectedPermissionIds(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name, description, permissionIds: selectedPermissionIds };
    if (editingRole) {
      updateRole.mutate({ id: editingRole.id, ...payload }, { onSuccess: () => setIsDrawerOpen(false) });
    } else {
      createRole.mutate(payload, { onSuccess: () => setIsDrawerOpen(false) });
    }
  };

  if (isLoading) return <LoadingState message="Loading roles..." />;
  if (isError) return <ErrorState message={(error as any)?.message || "Failed to load roles"} />;

  return (
    <div className="flex flex-col h-full relative">
      <div className="p-6 border-b border-gray-50 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-gray-800">User roles</h3>
          <p className="text-xs text-gray-400 mt-0.5 font-medium">Define access levels and assign permissions to roles.</p>
        </div>
        <Button
          variant="default"
          onClick={handleOpenCreate}
          className="flex items-center gap-2 h-10 px-5 rounded-xl shadow-sm font-bold transition-all"
        >
          <Plus size={16} />
          Create role
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6 bg-gray-50/30">
        {roles?.map(role => (
          <div key={role.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Shield size={20} />
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(role)} className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-50 transition-all p-0">
                  <Edit2 size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => { if (confirm(`Delete role ${role.name}?`)) deleteRole.mutate(role.id); }}
                  className="h-8 w-8 rounded-lg text-gray-400 hover:text-red-500 hover:bg-gray-50 transition-all p-0"
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
            <h4 className="font-bold text-gray-800 text-base">{role.name}</h4>
            <p className="text-xs text-gray-400 mt-1 line-clamp-2 min-h-[32px]">{role.description || "No description provided."}</p>
            <div className="mt-5 pt-5 border-t border-gray-50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400">Permissions</span>
                <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">{role.permissions?.length || 0}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions?.slice(0, 3).map(p => (
                  <span key={p.id} className="text-[9px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{p.name.split('.').pop()}</span>
                ))}
                {(role.permissions?.length || 0) > 3 && (
                  <span className="text-[9px] font-bold text-gray-400 px-1 py-0.5">+{role.permissions.length - 3} more</span>
                )}
                {(role.permissions?.length || 0) === 0 && (
                  <span className="text-[9px] font-medium text-gray-300 italic">No permissions assigned</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Role Drawer */}
      {isDrawerOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setIsDrawerOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-[420px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right overflow-hidden">
            <div className="flex items-stretch border-b border-gray-100 bg-white h-20 shrink-0">
              <Button
                variant="ghost"
                onClick={() => setIsDrawerOpen(false)}
                className="w-20 h-full rounded-none flex items-center justify-center text-gray-400 hover:text-gray-600 shrink-0 p-0"
              >
                <XCircle size={28} />
              </Button>
              <div className="flex flex-col justify-center px-8">
                <h2 className="text-xl font-bold text-primary tracking-tight leading-tight">{editingRole ? "Edit role" : "Create role"}</h2>
                <p className="text-[10px] text-gray-400 font-bold mt-0.5">Access level configuration</p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-thin">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Role name *</Label>
                  <Input
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 font-bold text-gray-700"
                    placeholder="e.g. Field Officer"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Description</Label>
                  <Textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="border-2 border-gray-100 rounded-xl focus:border-primary/30 font-medium text-gray-700 resize-none"
                    placeholder="Describe what this role can do..."
                    rows={3}
                  />
                </div>
                <div className="space-y-3">
                  <Label className="text-[11px] font-bold text-gray-400">Permissions</Label>
                  <div className="space-y-2">
                    {permissions?.map(p => (
                      <div
                        key={p.id}
                        onClick={() => togglePermission(p.id)}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all select-none",
                          selectedPermissionIds.includes(p.id)
                            ? "bg-primary/5 border-primary/20 text-primary"
                            : "bg-white border-gray-100 text-gray-500 hover:border-gray-200"
                        )}
                      >
                        <div className={cn(
                          "w-4 h-4 rounded-sm border-2 shrink-0 flex items-center justify-center transition-all",
                          selectedPermissionIds.includes(p.id)
                            ? "bg-primary border-primary"
                            : "border-gray-300 bg-white"
                        )}>
                          {selectedPermissionIds.includes(p.id) && (
                            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                              <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-bold">{p.name}</div>
                          {p.description && <div className="text-[10px] text-gray-400">{p.description}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            </div>
            <div className="p-8 border-t border-gray-100 bg-gray-50/50 flex gap-4">
              <Button variant="outline" onClick={() => setIsDrawerOpen(false)} className="flex-1 h-12 rounded-xl border-2 border-gray-100 text-gray-500 font-bold">
                Cancel
              </Button>
              <Button
                variant="default"
                onClick={handleSubmit}
                disabled={createRole.isPending || updateRole.isPending}
                className="flex-[2] h-12 rounded-xl shadow-md flex items-center justify-center gap-2 font-bold"
              >
                {(createRole.isPending || updateRole.isPending) ? <Loader2 className="animate-spin" size={18} /> : (editingRole ? "Save changes" : "Create role")}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SystemListManagement() {
  const { data: lists, isLoading, isError, error } = useSystemLists();
  const createList = useCreateSystemList();
  const updateList = useUpdateSystemList();
  const deleteList = useDeleteSystemList();

  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingList, setEditingList] = useState<SystemList | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [isDisaggregation, setIsDisaggregation] = useState(false);
  const [hasIcon, setHasIcon] = useState(false);
  const [hasColor, setHasColor] = useState(true);
  const [hasNumericValue, setHasNumericValue] = useState(false);
  const [hasAbbreviation, setHasAbbreviation] = useState(false);
  const [items, setItems] = useState<SystemListItem[]>([]);

  const handleOpenCreate = () => {
    setEditingList(null);
    setName("");
    setIsDisaggregation(false);
    setHasIcon(false);
    setHasColor(true);
    setHasNumericValue(false);
    setHasAbbreviation(false);
    setItems([{ name: "" }]);
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (list: SystemList) => {
    setEditingList(list);
    setName(list.name);
    setIsDisaggregation(list.isDisaggregation);
    setHasIcon(list.hasIcon);
    setHasColor(list.hasColor);
    setHasNumericValue(list.hasNumericValue);
    setHasAbbreviation(list.hasAbbreviation);
    setItems(list.items.length > 0 ? [...list.items] : [{ name: "" }]);
    setIsDrawerOpen(true);
  };

  const handleAddItem = () => {
    setItems([...items, { name: "", color: hasColor ? "#3B82F6" : null }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof SystemListItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { 
      name, 
      isDisaggregation, 
      hasIcon, 
      hasColor, 
      hasNumericValue, 
      hasAbbreviation,
      items: items.filter(i => i.name.trim() !== "")
    };

    if (editingList) {
      updateList.mutate({ id: editingList.id, ...payload }, {
        onSuccess: () => setIsDrawerOpen(false)
      });
    } else {
      createList.mutate(payload, {
        onSuccess: () => setIsDrawerOpen(false)
      });
    }
  };

  const filteredLists = lists?.filter(l => 
    l.name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <LoadingState message="Loading system lists..." />;
  if (isError) return <ErrorState message={(error as any)?.message || "Failed to load system lists"} />;

  return (
    <div className="flex flex-col h-full relative">
       <div className="p-6 border-b border-gray-50 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md group">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" />
          <Input 
            type="text"
            placeholder="Search lists by name..."
            className="w-full pl-10 pr-4 h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-medium text-gray-700"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline"
            className="flex items-center gap-2 text-primary text-[10px] font-bold border-2 border-primary/10 px-4 h-10 rounded-xl hover:bg-primary/5 transition-all"
          >
            <Download size={14} />
            Import history
          </Button>
          <Button 
            onClick={handleOpenCreate}
            variant="default"
            size="icon"
            className="w-10 h-10 flex items-center justify-center rounded-full shadow-md p-0"
          >
            <Plus size={20} />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50 border-b border-gray-100">
              <th className="px-8 py-4 text-[11px] font-bold text-gray-400">Name</th>
              <th className="px-8 py-4 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredLists?.map(list => (
              <tr key={list.id} className="hover:bg-gray-50/30 transition-colors group">
                <td className="px-8 py-5">
                  <div className="text-sm font-bold text-gray-700">{list.name}</div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-[11px] text-gray-400 font-bold">
                      {list.items?.length || 0} items
                    </span>
                    {list.isDisaggregation && (
                      <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-bold">
                        Disaggregation
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-8 py-5 text-right">
                   <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-white transition-all shadow-sm p-0">
                      <Download size={15} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-white transition-all shadow-sm p-0">
                      <Upload size={15} />
                    </Button>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(list)}
                      className="h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-white transition-all shadow-sm p-0"
                    >
                      <Edit2 size={15} />
                    </Button>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (confirm(`Delete system list "${list.name}"?`)) deleteList.mutate(list.id);
                      }}
                      className="h-9 w-9 rounded-lg text-gray-400 hover:text-red-500 hover:bg-white transition-all shadow-sm p-0"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredLists?.length === 0 && (
          <div className="p-32 text-center">
            <List className="mx-auto text-gray-200 mb-4" size={48} />
            <p className="text-sm text-gray-400 font-bold">No lists found</p>
          </div>
        )}
      </div>

      {/* Edit Drawer */}
      {isDrawerOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-[500px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right overflow-hidden">
            <div className="flex items-stretch border-b border-gray-100 bg-white h-20 shrink-0">
               <Button
                variant="ghost"
                onClick={() => setIsDrawerOpen(false)}
                className="w-20 h-full rounded-none flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors shrink-0 p-0"
              >
                <XCircle size={28} />
              </Button>
              <div className="flex flex-col justify-center px-8">
                <h2 className="text-xl font-bold text-primary tracking-tight leading-tight">{editingList ? "Edit list items" : "Create new list"}</h2>
                <p className="text-[10px] text-gray-400 font-bold mt-0.5">Custom data collection assets</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 scrollbar-thin">
              <form onSubmit={handleSubmit} className="space-y-10">
                <section className="space-y-6">
                  <div className="space-y-2.5">
                    <Label className="text-[11px] font-bold text-gray-400">Title *</Label>
                    <Input 
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-bold text-gray-700"
                      placeholder="e.g. Activity types"
                    />
                    <div className="mt-1.5 text-right text-[10px] text-gray-300 font-bold">
                      {name.length} / 255 characters
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-[11px] font-bold text-gray-400 border-b border-gray-50 pb-2">List settings</h3>
                    <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl border border-gray-100 transition-all hover:bg-gray-100/50">
                      <Checkbox 
                        id="isDisaggregation"
                        checked={isDisaggregation}
                        onCheckedChange={(checked) => setIsDisaggregation(checked as boolean)}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary/20 transition-all"
                      />
                      <label htmlFor="isDisaggregation" className="text-xs font-bold text-gray-600 select-none cursor-pointer">
                        Usable as a disaggregation in indicators
                      </label>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-[11px] font-bold text-gray-400 border-b border-gray-50 pb-2">Items settings</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <SettingToggle active={hasIcon} onChange={setHasIcon} icon={ImageIcon} label="Assign an icon" />
                      <SettingToggle active={hasColor} onChange={setHasColor} icon={Palette} label="Assign a color" />
                      <SettingToggle active={hasNumericValue} onChange={setHasNumericValue} icon={Hash} label="Assign a numeric value" />
                      <SettingToggle active={hasAbbreviation} onChange={setHasAbbreviation} icon={Type} label="Assign an abbreviation" />
                    </div>
                  </div>
                </section>

                <section className="space-y-6">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <h3 className="text-[11px] font-bold text-gray-400">Items</h3>
                    <span className="text-[10px] font-bold text-primary bg-primary/5 px-2 py-0.5 rounded">{items.length} total</span>
                  </div>

                   <div className="space-y-3">
                    {items.map((item, index) => (
                      <div key={index} className="flex items-center gap-3 animate-fade-in group/item">
                        {hasColor && (
                          <div className="relative w-10 h-10 shrink-0">
                            <input 
                              type="color" 
                              value={item.color || "#3B82F6"}
                              onChange={e => handleItemChange(index, "color", e.target.value)}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            />
                            <div className="w-full h-full rounded-xl border-2 border-gray-100 p-0.5" style={{ backgroundColor: item.color || "#3B82F6" }}>
                               <div className="w-full h-full rounded-lg border border-white/20" />
                            </div>
                          </div>
                        )}
                        <Input 
                          required
                          value={item.name}
                          onChange={e => handleItemChange(index, "name", e.target.value)}
                          className="flex-1 h-10 border-2 border-gray-50 rounded-xl focus:border-primary/20 transition-all font-bold text-gray-700"
                          placeholder="Item name"
                        />
                        <Button 
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveItem(index)}
                          className="h-10 w-10 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all p-0"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    ))}
                    
                    <Button 
                      variant="outline"
                      onClick={handleAddItem}
                      className="flex items-center gap-2 text-primary text-[10px] font-bold px-4 h-12 rounded-xl border-2 border-dashed border-primary/20 w-full justify-center hover:bg-primary/5 transition-all mt-4"
                    >
                      <Plus size={14} />
                      Add item
                    </Button>
                  </div>
                </section>
              </form>
            </div>

            <div className="p-8 border-t border-gray-100 bg-gray-50/50 flex gap-4">
              <Button 
                variant="outline"
                onClick={() => setIsDrawerOpen(false)}
                className="flex-1 h-12 rounded-xl border-2 border-gray-100 text-gray-500 font-bold text-sm hover:bg-white transition-all p-0"
              >
                Cancel
              </Button>
              <Button 
                variant="default"
                onClick={handleSubmit}
                disabled={updateList.isPending || createList.isPending}
                className="flex-[2] h-12 rounded-xl shadow-md flex items-center justify-center gap-2 font-bold transition-all p-0"
              >
                {(updateList.isPending || createList.isPending) ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  editingList ? "Save changes" : "Create list"
                )}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SettingToggle({ active, onChange, icon: Icon, label }: { active: boolean, onChange: (v: boolean) => void, icon: any, label: string }) {
  return (
     <div 
      onClick={() => onChange(!active)}
      className={cn(
        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl border-2 cursor-pointer transition-all select-none",
        active 
          ? "bg-primary/5 border-primary/20 text-primary shadow-sm" 
          : "bg-white border-gray-50 text-gray-400 hover:border-gray-100 hover:bg-gray-50"
      )}
    >
      <Checkbox 
        checked={active}
        onCheckedChange={(checked) => onChange(checked as boolean)}
        className="h-3.5 w-3.5 border-gray-300 rounded focus:ring-0 shrink-0"
      />
      <Icon size={14} className={cn("shrink-0", active ? "text-primary" : "text-gray-300")} />
      <span className="text-[10px] font-bold truncate">{label}</span>
    </div>
  );
}

function LoadingState({ message }: { message: string }) {
  return (
    <div className="p-24 flex flex-col items-center justify-center gap-3 text-gray-400">
      <Loader2 className="animate-spin" size={32} />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="p-24 flex flex-col items-center justify-center gap-3 text-red-500">
      <AlertCircle size={32} />
      <p className="text-sm font-bold tracking-wider">Error occurred</p>
      <p className="text-xs text-red-400">{message}</p>
    </div>
  );
}
