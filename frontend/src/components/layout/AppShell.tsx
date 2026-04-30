import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { cn } from "../../lib/utils";

export default function AppShell() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-bg">
      <Sidebar isCollapsed={isCollapsed} toggleCollapse={() => setIsCollapsed(!isCollapsed)} />
      <Topbar isCollapsed={isCollapsed} />
      <main
        className={cn(
          "pt-[60px] min-h-screen transition-all duration-300 ease-in-out",
          isCollapsed ? "lg:pl-[80px]" : "lg:pl-[240px]"
        )}
        style={{ minHeight: "100vh" }}
      >
        <div className="p-4 sm:p-6 min-h-[calc(100vh-60px)]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
