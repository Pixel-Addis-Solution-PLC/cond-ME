import { Link, useLocation } from "react-router-dom";
import { Star, Pencil, ChevronDown, Bell, Copy, Trash2, Share2 } from "lucide-react";
import { cn } from "../../lib/utils";
import { useState } from "react";
import { Button } from "../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "../ui/dropdown-menu";

interface FormHeaderProps {
  id: string;
  title: string;
  onEditClick: () => void;
  onShareClick: () => void;
  onClone?: () => void;
  onDelete?: () => void;
}

export default function FormHeader({ 
  id, 
  title, 
  onEditClick, 
  onShareClick,
  onClone,
  onDelete
}: FormHeaderProps) {
  const location = useLocation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const navLinks = [
    { label: "Records", path: `/forms/${id}/records`, active: location.pathname.endsWith("/records") },
    { label: "Share", onClick: onShareClick, active: false }, // Handled via drawer
    { label: "Fields & sections", path: `/forms/${id}/design`, active: location.pathname.endsWith("/design") },
  ];

  return (
    <header className="bg-[#f0f2f5] border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      {/* Left Section: Title & Tools */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="text-gray-400 hover:text-yellow-400 transition-colors h-9 w-9 p-0">
          <Star size={18} />
        </Button>
        
        <div className="flex items-center gap-2 group">
          <h1 className="text-lg font-medium text-gray-700 tracking-tight">{title}</h1>
          <Button 
            variant="brand"
            size="icon"
            onClick={onEditClick}
            className="w-7 h-7 flex items-center justify-center rounded-full shadow-sm hover:translate-y-[-1px] transition-all p-0"
          >
            <Pencil size={14} fill="currentColor" />
          </Button>
        </div>
      </div>

      {/* Right Section: Navigation */}
      <nav className="flex items-center gap-8">
        <div className="flex items-center gap-4">
          {navLinks.map((link) => (
            link.path ? (
              <Link
                key={link.label}
                to={link.path}
                className={cn(
                  "text-xs font-bold transition-all hover:text-primary px-2 py-1.5 rounded-lg",
                  link.active ? "text-primary bg-primary/5" : "text-gray-500"
                )}
              >
                {link.label}
              </Link>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                key={link.label}
                onClick={link.onClick}
                className={cn(
                  "text-xs font-bold transition-all hover:text-primary h-8 px-3 rounded-lg p-0",
                  link.active ? "text-primary bg-primary/5" : "text-gray-500"
                )}
              >
                {link.label}
              </Button>
            )
          ))}
        </div>

        {/* More Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm"
              className={cn(
                "flex items-center gap-1 text-xs font-bold transition-all hover:text-primary h-8 px-3 rounded-lg p-0",
                isMoreOpen ? "text-primary bg-primary/5" : "text-gray-500"
              )}
            >
              More
              <ChevronDown size={14} className={cn("transition-transform", isMoreOpen && "rotate-180")} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 rounded-xl border border-gray-100 p-1.5 bg-white shadow-2xl">
            <DropdownMenuItem className="py-2.5 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] transition-colors cursor-pointer gap-2.5 text-xs">
               <Bell size={16} className="text-gray-400" />
               Notifications
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={onClone}
              className="py-2.5 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] transition-colors cursor-pointer gap-2.5 text-xs"
            >
               <Copy size={16} className="text-gray-400" />
               Clone
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-1.5 bg-gray-50" />
            <DropdownMenuItem 
              onClick={onDelete}
              className="py-2.5 px-3 rounded-lg font-bold text-red-500 focus:bg-red-50 focus:text-red-600 transition-colors cursor-pointer gap-2.5 text-xs"
            >
               <Trash2 size={16} />
               Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
    </header>
  );
}
