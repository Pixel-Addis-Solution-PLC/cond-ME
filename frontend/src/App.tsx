import { Routes, Route, Navigate } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Logframe from "./pages/Logframe";
import DataEntry from "./pages/DataEntry";
import Forms from "./pages/Forms";
import FormDesign from "./pages/FormDesign";
import FormRecords from "./pages/FormRecords";
import Settings from "./pages/Settings";
import Activities from "./pages/Activities";
import ActivityDetail from "./pages/ActivityDetail";
import Analytics from "./pages/Analytics";
import PublicForm from "./pages/PublicForm";

export default function App() {
  return (
    <Routes>
      <Route path="/p/:slug" element={<PublicForm />} />
      <Route path="/" element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="projects/:id/activities" element={<Activities />} />
        <Route path="projects/:id/activities/:activityId" element={<ActivityDetail />} />
        <Route path="projects/logframe" element={<Logframe />} />
        <Route path="projects/:id/logframe" element={<Logframe />} />
        <Route path="projects/:id/data-entry" element={<DataEntry />} />
        
        {/* Forms Module */}
        <Route path="forms" element={<Forms />} />
        <Route path="forms/:id/design" element={<FormDesign />} />
        <Route path="forms/:id/records" element={<FormRecords />} />
        
        {/* Analytics Module */}
        <Route path="analytics" element={<Analytics />} />
        
        {/* Settings */}
        <Route path="settings" element={<Settings />} />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
