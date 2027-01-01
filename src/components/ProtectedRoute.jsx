import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute({ role }) {
  if (
    sessionStorage.getItem("role") !== role ||
    !sessionStorage.getItem("token")
  ) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
