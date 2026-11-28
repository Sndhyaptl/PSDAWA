
import { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    Users,
    UserCheck,
    FileText,
    Image,
    MapPin,
    LogOut,
    Menu,
    Mail,
    X,
    ShieldCheck,
    ChevronRight,
    PanelLeftClose
} from "lucide-react";

import { useLanguage } from "../hooks/useLanguage";
import "../styles/admin-layout.css";

function AdminLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const { language } = useLanguage();
    const navigate = useNavigate();

    const isHindi = language === "hi";

    const adminLinks = [
        {
            title: "Dashboard",
            titleHi: "डैशबोर्ड",
            path: "/admin/dashboard",
            icon: LayoutDashboard
        },
        {
            title: "Members",
            titleHi: "सदस्य",
            path: "/admin/members",
            icon: Users
        },
        {
            title: "Committees",
            titleHi: "कार्यकारिणी",
            path: "/admin/committees",
            icon: UserCheck
        },
        {
            title: "Contact Queries",
            titleHi: "संपर्क संदेश",
            path: "/admin/contact-messages",
            icon: Mail
        },
        {
            title: "Notices",
            titleHi: "सूचनाएं",
            path: "/admin/notices",
            icon: FileText
        },
        {
            title: "Gallery",
            titleHi: "गैलरी",
            path: "/admin/gallery",
            icon: Image
        },
        {
            title: "Memberships",
            titleHi: "सदस्यता आवेदन",
            path: "/admin/memberships",
            icon: Users
        },
        {
            title: "Districts & Blocks",
            titleHi: "जिला एवं ब्लॉक",
            path: "/admin/districts",
            icon: MapPin
        }
    ];

    const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
            await fetch("/api/admin/logout", {
                method: "POST",
                credentials: "include"
            });
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            navigate("/admin/login", { replace: true });
            setLoggingOut(false);
        }
    };

    const closeSidebar = () => setSidebarOpen(false);

    return (
        <div className="admin-layout">

            {/* Mobile Overlay */}
            {sidebarOpen && (
                <button
                    type="button"
                    className="admin-sidebar-overlay"
                    onClick={closeSidebar}
                    aria-label="Close sidebar"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`admin-sidebar ${sidebarOpen ? "sidebar-open" : ""
                    }`}
            >

                {/* Brand */}
                <div className="admin-brand">

                    <div className="admin-brand-logo">
                        <span>PS</span>
                    </div>

                    <div className="admin-brand-info">
                        <h4>PSDAWA</h4>
                        <span>
                            {isHindi ? "एडमिन पोर्टल" : "ADMIN PORTAL"}
                        </span>
                    </div>

                    <button
                        className="admin-sidebar-close"
                        onClick={closeSidebar}
                        aria-label="Close menu"
                    >
                        <X size={21} />
                    </button>

                </div>

                {/* Organization Info */}
                <div className="admin-org-info">
                    <ShieldCheck size={17} />

                    <span>
                        {isHindi
                            ? "संगठन प्रबंधन प्रणाली"
                            : "Organization Management"}
                    </span>
                </div>

                {/* Navigation */}
                <div className="admin-nav-heading">
                    {isHindi ? "मुख्य मेनू" : "MAIN MENU"}
                </div>

                <nav className="admin-navigation">

                    {adminLinks.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/admin/dashboard"}
                                onClick={closeSidebar}
                                className={({ isActive }) =>
                                    `admin-nav-link ${isActive ? "active" : ""
                                    }`
                                }
                            >
                                <span className="admin-nav-icon">
                                    <Icon size={19} />
                                </span>

                                <span className="admin-nav-label">
                                    {isHindi ? item.titleHi : item.title}
                                </span>

                                <ChevronRight
                                    className="admin-nav-arrow"
                                    size={16}
                                />
                            </NavLink>
                        );
                    })}

                </nav>

                {/* Sidebar Bottom */}
                <div className="admin-sidebar-bottom">

                    <div className="admin-sidebar-security">
                        <ShieldCheck size={20} />

                        <div>
                            <strong>
                                {isHindi ? "सुरक्षित पोर्टल" : "Secure Portal"}
                            </strong>

                            <small>
                                {isHindi
                                    ? "प्रशासक पहुँच"
                                    : "Authorized Access"}
                            </small>
                        </div>
                    </div>

                    <button
                        className="admin-logout"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={18} />

                        <span>
                            {loggingOut
                                ? (isHindi ? "लॉगआउट हो रहा है..." : "Logging out...")
                                : (isHindi ? "लॉगआउट" : "Logout")}
                        </span>
                    </button>

                    <div className="admin-sidebar-footer">
                        © {new Date().getFullYear()} PSDAWA
                    </div>

                </div>

            </aside>

            {/* Main Area */}
            <div className="admin-main">

                {/* Topbar */}
                <header className="admin-topbar">

                    <div className="admin-topbar-left">

                        <button
                            className="admin-menu-toggle"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open menu"
                        >
                            <Menu size={22} />
                        </button>

                        <div className="admin-page-heading">
                            <span>
                                {isHindi
                                    ? "प्रशासन"
                                    : "ADMINISTRATION"}
                            </span>

                            <h5>PSDAWA Admin Panel</h5>
                        </div>

                    </div>

                    <div className="admin-topbar-right">

                        <div className="admin-profile">

                            <div className="admin-profile-avatar">
                                <ShieldCheck size={20} />
                            </div>

                            <div className="admin-profile-info">
                                <strong>
                                    {isHindi ? "एडमिन" : "Administrator"}
                                </strong>

                                <span>
                                    {isHindi ? "सुपर एडमिन" : "Super Admin"}
                                </span>
                            </div>

                        </div>

                    </div>

                </header>

                {/* Page Content */}
                <main className="admin-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
}

export default AdminLayout;
