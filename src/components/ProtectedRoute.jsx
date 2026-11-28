
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

function ProtectedRoute({ children }) {
    const [authenticated, setAuthenticated] = useState(null);

    useEffect(() => {
        let active = true;

        const verifySession = async () => {
            try {
                const response = await fetch("/api/admin/session", {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store",
                });

                if (!response.ok) {
                    throw new Error("Session verification failed.");
                }

                const result = await response.json();

                if (active) {
                    setAuthenticated(result.authenticated === true);
                }

            } catch (error) {
                console.error("Admin authentication error:", error);

                if (active) {
                    setAuthenticated(false);
                }
            }
        };


        verifySession();

        return () => {
            active = false;
        };
    }, []);

    // Wait until Cloudflare verifies the session
    if (authenticated === null) {
        return (
            <div className="admin-auth-loading">
                <div className="admin-auth-loading-card">
                    <ShieldCheck size={35} />

                    <h4>Verifying Admin Session</h4>

                    <p>Please wait while we verify your access.</p>

                    <div className="admin-auth-spinner"></div>
                </div>
            </div>
        );
    }

    // Redirect only if the actual Cloudflare session is invalid
    if (!authenticated) {
        return <Navigate to="/admin/login" replace />;
    }

    return children;
}

export default ProtectedRoute;
