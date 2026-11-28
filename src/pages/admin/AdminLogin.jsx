
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    LockKeyhole,
    User,
    Eye,
    EyeOff,
    LogIn,
    ShieldCheck,
    AlertCircle,
} from "lucide-react";

import {
    adminLogin,
    checkAdminSession,
} from "../../services/auth";

import "../../styles/admin-login.css";

const AdminLogin = () => {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        loginId: "",
        password: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);

    // Check existing admin session
    useEffect(() => {
        let active = true;

        const verifySession = async () => {
            try {
                const result = await checkAdminSession();

                if (active && result.authenticated) {
                    navigate("/admin/dashboard", {
                        replace: true,
                    });
                }
            } catch (error) {
                console.error("Session verification failed:", error);
            } finally {
                if (active) {
                    setCheckingSession(false);
                }
            }
        };

        verifySession();

        return () => {
            active = false;
        };
    }, [navigate]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: "",
        }));

        setServerError("");
    };

    const validateForm = () => {
        const newErrors = {};

        if (!form.loginId.trim()) {
            newErrors.loginId = "Please enter your Login ID.";
        }

        if (!form.password.trim()) {
            newErrors.password = "Please enter your password.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setServerError("");

        if (!validateForm()) return;

        try {
            setLoading(true);

            const result = await adminLogin(
                form.loginId,
                form.password
            );

            if (result.success) {
                const session = await checkAdminSession();

                if (session.authenticated) {
                    navigate("/admin/dashboard", {
                        replace: true,
                    });
                } else {
                    setServerError(
                        "Login successful, but session could not be verified. Please try again."
                    );
                }
            } else {
                setServerError(
                    result.message || "Invalid Login ID or password."
                );
            }
        } catch (error) {
            setServerError(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (checkingSession) {
        return (
            <div className="admin-login-page">
                <div className="admin-login-card">
                    <div className="admin-login-heading">
                        <h3>Checking Session...</h3>
                        <p>Please wait.</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-login-page">
            <div className="admin-login-card">

                <div className="admin-login-logo">
                    <div className="admin-login-icon">
                        <ShieldCheck size={34} />
                    </div>

                    <h2>PSDAWA</h2>
                    <p>Admin Portal</p>
                </div>

                <div className="admin-login-heading">
                    <h3>Welcome Back</h3>
                    <p>
                        Sign in to access the administration panel.
                    </p>
                </div>

                {serverError && (
                    <div className="admin-login-error">
                        <AlertCircle size={18} />
                        <span>{serverError}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>

                    <div className="admin-form-group">
                        <label htmlFor="loginId">
                            Login ID
                        </label>

                        <div className={`admin-input-wrapper ${errors.loginId ? "has-error" : ""
                            }`}>
                            <User size={19} />

                            <input
                                type="text"
                                id="loginId"
                                name="loginId"
                                placeholder="Enter your Login ID"
                                value={form.loginId}
                                onChange={handleChange}
                                autoComplete="username"
                                disabled={loading}
                            />
                        </div>

                        {errors.loginId && (
                            <small className="admin-field-error">
                                {errors.loginId}
                            </small>
                        )}
                    </div>

                    <div className="admin-form-group">
                        <label htmlFor="password">
                            Password
                        </label>

                        <div className={`admin-input-wrapper ${errors.password ? "has-error" : ""
                            }`}>
                            <LockKeyhole size={19} />

                            <input
                                type={showPassword ? "text" : "password"}
                                id="password"
                                name="password"
                                placeholder="Enter your password"
                                value={form.password}
                                onChange={handleChange}
                                autoComplete="current-password"
                                disabled={loading}
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowPassword((prev) => !prev)
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>
                        </div>

                        {errors.password && (
                            <small className="admin-field-error">
                                {errors.password}
                            </small>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="admin-login-button"
                        disabled={loading}
                    >
                        {loading ? (
                            "Verifying..."
                        ) : (
                            <>
                                <LogIn size={19} />
                                Login to Admin Panel
                            </>
                        )}
                    </button>

                </form>

                <div className="admin-login-footer">
                    <LockKeyhole size={14} />
                    <span>
                        Authorized personnel only
                    </span>
                </div>

            </div>
        </div>
    );
};

export default AdminLogin;
