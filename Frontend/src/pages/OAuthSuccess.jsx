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
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-700 font-semibold">Logging you in...</p>
    </div>
  );
};

export default OAuthSuccess;
