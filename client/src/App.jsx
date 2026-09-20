import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AppLayout from "./layouts/AppLayout.jsx";
import AuthLayout from "./layouts/AuthLayout.jsx";
import Home from "./pages/Home/Home.jsx";
import Dashboard from "./pages/Dashboard/Dashboard.jsx";
import Account from "./pages/Account/Account.jsx";
import Login from "./pages/Login/Login.jsx";
import Register from "./pages/Register/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword/ResetPassword.jsx";

const WorkflowProjects = lazy(() => import("./pages/WorkflowProjects/WorkflowProjects.jsx"));
const WorkflowWorkspace = lazy(() => import("./pages/WorkflowWorkspace/WorkflowWorkspace.jsx"));

const App = () => (
  <>
    <Routes>
      <Route path="/" element={<Home />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/workflows" element={<Suspense fallback={<div className="workspace-loading">Loading workflows…</div>}><WorkflowProjects /></Suspense>} />
        <Route path="/workflows/:projectId" element={<Suspense fallback={<div className="workspace-loading">Loading workspace…</div>}><WorkflowWorkspace /></Suspense>} />
        <Route path="/account" element={<Account />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>

    <Toaster position="top-right" />
  </>
);

export default App;
