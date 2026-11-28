
import {
    BrowserRouter,
    Routes,
    Route,
    Outlet,
    Navigate
} from "react-router-dom";

// Layouts
import MainLayout from "./layouts/MainLayout";
import AdminLayout from "./layouts/AdminLayout";

// Public Pages
import Home from "./pages/public/Home";
import About from "./pages/public/About";
import StateCommittee from "./pages/public/StateCommittee";
import DistrictCommittee from "./pages/public/DistrictCommittee";
import BlockCommittee from "./pages/public/BlockCommittee";
import Notices from "./pages/public/Notices";
import Membership from "./pages/public/Membership";
import DigitalIdCard from "./pages/public/DigitalIdCard";
import Gallery from "./pages/public/Gallery";
import Contact from "./pages/public/Contact";
import HelpDeskPage from "./pages/public/HelpDesk";
import ScrollToTop from "./components/ScrollToTop";

// Admin Pages
import Dashboard from "./pages/admin/Dashboard";
import Members from "./pages/admin/Members";
import ContactMessages from "./pages/admin/ContactMessages";
import AdminLogin from "./pages/admin/AdminLogin";

// Components
import ProtectedRoute from "./components/ProtectedRoute";
import HelpDeskc from "./components/HelpDesk";
import PageBanner from "./components/PageBanner";

// Hooks
import { useLanguage } from "./hooks/useLanguage";


/* =========================================
   PLACEHOLDER PAGE
========================================= */

function PlaceholderPage({ title, titleEn }) {
    const { language } = useLanguage();

    return (
        <>
            <PageBanner
                title={title}
                titleEn={titleEn}
            />

            <section className="section-padding">
                <div className="container text-center">

                    <h2 className="section-heading">
                        {language === "hi" ? title : titleEn}
                    </h2>

                    <p className="text-muted">
                        {language === "hi"
                            ? "इस पेज का विकास आगामी चरण में किया जाएगा।"
                            : "This page will be developed in the upcoming phase."}
                    </p>

                </div>
            </section>
        </>
    );
}


/* =========================================
   ADMIN PLACEHOLDER PAGE
========================================= */

function AdminDashboardPlaceholder() {
    return (
        <div className="admin-placeholder-page">

            <h2>Coming Soon</h2>

            <p>
                This PSDAWA administration module
                will be developed in the upcoming phase.
            </p>

        </div>
    );
}


/* =========================================
   APPLICATION ROUTES
========================================= */

function AppRoutes() {

    return (
        <>
            {/* Scroll to top whenever URL changes */}
            <ScrollToTop />

            <Routes>
                {/* =====================================
                    PUBLIC WEBSITE
                ===================================== */}

                <Route element={<MainLayout />}>

                    <Route
                        path="/"
                        element={<Home />}
                    />

                    <Route
                        path="/about"
                        element={<About />}
                    />

                    <Route
                        path="/state-committee"
                        element={<StateCommittee />}
                    />

                    <Route
                        path="/district-committee"
                        element={<DistrictCommittee />}
                    />

                    <Route
                        path="/block-committee"
                        element={<BlockCommittee />}
                    />

                    <Route
                        path="/notices"
                        element={<Notices />}
                    />

                    <Route
                        path="/membership"
                        element={<Membership />}
                    />

                    <Route
                        path="/id-card"
                        element={<DigitalIdCard />}
                    />

                    <Route
                        path="/gallery"
                        element={<Gallery />}
                    />

                    <Route
                        path="/contact"
                        element={<Contact />}
                    />

                    <Route
                        path="/help-desk"
                        element={<HelpDeskPage />}
                    />

                </Route>


                {/* =====================================
                    ADMIN LOGIN
                ===================================== */}

                <Route
                    path="/admin/login"
                    element={<AdminLogin />}
                />


                {/* =====================================
                    PROTECTED ADMIN PORTAL
                ===================================== */}

                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute>
                            <AdminLayout />
                        </ProtectedRoute>
                    }
                >

                    {/* Default Admin Route */}

                    <Route
                        index
                        element={
                            <Navigate
                                to="dashboard"
                                replace
                            />
                        }
                    />


                    {/* Dashboard */}

                    <Route
                        path="dashboard"
                        element={<Dashboard />}
                    />


                    {/* Members */}

                    <Route
                        path="members"
                        element={<Members />}
                    />


                    {/* Contact Queries */}

                    <Route
                        path="contact-messages"
                        element={<ContactMessages />}
                    />


                    {/* Committees */}

                    <Route
                        path="committees"
                        element={<AdminDashboardPlaceholder />}
                    />


                    {/* Notices */}

                    <Route
                        path="notices"
                        element={<AdminDashboardPlaceholder />}
                    />


                    {/* Gallery */}

                    <Route
                        path="gallery"
                        element={<AdminDashboardPlaceholder />}
                    />


                    {/* Memberships */}

                    <Route
                        path="memberships"
                        element={<AdminDashboardPlaceholder />}
                    />


                    {/* Districts */}

                    <Route
                        path="districts"
                        element={<AdminDashboardPlaceholder />}
                    />


                    {/* Blocks */}

                    <Route
                        path="blocks"
                        element={<AdminDashboardPlaceholder />}
                    />

                </Route>


                {/* =====================================
                    FALLBACK ROUTE
                ===================================== */}

                <Route
                    path="*"
                    element={
                        <Navigate
                            to="/"
                            replace
                        />
                    }
                />

            </Routes>


            {/* GLOBAL HELP DESK */}

            <HelpDeskc />

        </>
    );
}


/* =========================================
   MAIN APP
========================================= */

function App() {

    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    );

}

export default App;
