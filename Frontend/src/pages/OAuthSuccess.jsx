import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const OAuthSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");

    if (token) {
      // Save token
      sessionStorage.setItem("token", token);

      // Decode token to get user info (simple decode, not verify)
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        sessionStorage.setItem("user", JSON.stringify({
          name: payload.name,
          email: payload.email,
        }));
      } catch (e) {
        console.error("Failed to decode token");
      }

      // Go to home page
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
