import { CircleUserRound, CloudOff, LayoutDashboard, LogOut, Network } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import systemApi from "../api/system.api.js";
import useAuth from "../hooks/useAuth.js";

const AppLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [serviceStatus, setServiceStatus] = useState({ state: "checking", label: "Checking services" });

  useEffect(() => {
    let active = true;
    const checkHealth = () => {
      systemApi.health()
        .then((data) => {
          if (!active) return;
          if (data.status === "ok") setServiceStatus({ state: "ready", label: "All services ready" });
          else if (data.services?.ai !== "ok") setServiceStatus({ state: "warning", label: "AI service offline" });
          else setServiceStatus({ state: "warning", label: "Service degraded" });
        })
        .catch(() => {
          if (active) setServiceStatus({ state: "offline", label: "API offline" });
        });
    };
    checkHealth();
    const interval = window.setInterval(checkHealth, 30000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink to="/dashboard" className="brand"><span className="brand-mark">F</span> FlowTwin</NavLink>
        <nav>
          <NavLink to="/dashboard"><LayoutDashboard size={17} /> Dashboard</NavLink>
          <NavLink to="/workflows"><Network size={17} /> Workflows</NavLink>
        </nav>
        <div className="app-header-meta">
          <span className={`service-state ${serviceStatus.state}`} title={serviceStatus.label}>
            {serviceStatus.state === "offline" ? <CloudOff size={14} /> : <i />}
            {serviceStatus.label}
          </span>
          <NavLink to="/account" className="user-menu" aria-label="Open account settings">
            <span>{user?.firstName?.slice(0, 1)}{user?.lastName?.slice(0, 1)}</span>
            <small>{user?.firstName || "Account"}</small>
            <CircleUserRound size={16} />
          </NavLink>
          <button type="button" className="header-logout" onClick={signOut} aria-label="Log out" title="Log out"><LogOut size={17} /></button>
        </div>
      </header>
      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
