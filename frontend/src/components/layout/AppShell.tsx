import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell() {
  return (
    <div className="min-h-screen bg-bg">
      <Sidebar />
      <Topbar />
      <main
        className="lg:pl-[240px] pt-[60px] min-h-screen"
        style={{ minHeight: "100vh" }}
      >
        <div className="p-4 sm:p-6 min-h-[calc(100vh-60px)]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
