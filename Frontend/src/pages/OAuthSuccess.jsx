import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const OAuthSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");

    if (token) {
      sessionStorage.setItem("token", token);

      // Decode JWT to get user info (id, name, email, role) so vendor sees Vendor Dashboard
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        const user = {
          id: payload.id,
          name: payload.name,
          email: payload.email,
          role: payload.role || "user",
        };
        sessionStorage.setItem("user", JSON.stringify(user));

        // Redirect vendor to Vendor Dashboard, admin to Admin Dashboard
        if (payload.role === "vendor") {
          navigate("/vendor-dashboard");
          return;
        }
        if (payload.role === "admin") {
          navigate("/admin-dashboard");
          return;
        }
      } catch (e) {
        console.error("Failed to decode token");
      }

      navigate("/");
    } else {
      navigate("/login");
    }
  }, [navigate, searchParams]);

  return (
    <div className="lumina-page flex items-center justify-center">
      <div className="lumina-card w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#1E40AF] border-t-transparent" />
        <p className="text-lg font-semibold text-slate-800">Completing your login...</p>
        <p className="mt-2 text-sm text-slate-600">Please wait while we redirect you.</p>
      </div>
    </div>
  );
};

export default OAuthSuccess;
