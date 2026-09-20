import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, restoring } = useAuth();
  const location = useLocation();

  if (restoring) {
    return <div className="screen-center">Restoring your session...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
};

export default ProtectedRoute;
