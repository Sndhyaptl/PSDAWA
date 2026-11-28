
import { useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    Mail,
    Phone,
    Calendar,
    MessageSquare,
    Eye,
    X,
    User,
    Inbox,
    ChevronDown,
} from "lucide-react";

import { getContactMessages } from "../../services/contactMessages";
import "../../styles/admin-contact-messages.css";

const ContactMessages = () => {
    const [messages, setMessages] = useState([]);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [nextCursor, setNextCursor] = useState(null);

    const loadMessages = async (cursor = "", append = false) => {
        try {
            if (append) {
                setLoadingMore(true);
            } else {
                setLoading(true);
                setError("");
            }

            const result = await getContactMessages(cursor);

            setMessages((previous) =>
                append
                    ? [...previous, ...(result.data || [])]
                    : result.data || []
            );

            setNextCursor(result.cursor || null);
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    useEffect(() => {
        loadMessages();
    }, []);

    const filteredMessages = useMemo(() => {
        return messages.filter((item) => {
            const term = search.toLowerCase();

            const matchesSearch =
                !term ||
                item.name?.toLowerCase().includes(term) ||
                item.mobile?.includes(term) ||
                item.email?.toLowerCase().includes(term) ||
                item.subject?.toLowerCase().includes(term) ||
                item.message?.toLowerCase().includes(term);

            const matchesStatus =
                statusFilter === "All" ||
                (item.status || "New") === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [messages, search, statusFilter]);

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const newCount = messages.filter(
        (item) => (item.status || "New") === "New"
    ).length;

    return (
        <div className="admin-contact-page">

            <div className="contact-page-header">
                <div>
                    <span className="contact-eyebrow">COMMUNICATION</span>
                    <h1>Contact Queries</h1>
                    <p>View and manage messages submitted through your website.</p>
                </div>

                <button
                    className="contact-refresh-btn"
                    onClick={() => loadMessages()}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="contact-stats-grid">
                <div className="contact-stat-card">
                    <div className="contact-stat-icon blue">
                        <Inbox size={21} />
                    </div>
                    <div>
                        <span>Total Queries</span>
                        <h2>{messages.length}</h2>
                    </div>
                </div>

                <div className="contact-stat-card">
                    <div className="contact-stat-icon orange">
                        <Mail size={21} />
                    </div>
                    <div>
                        <span>New Queries</span>
                        <h2>{newCount}</h2>
                    </div>
                </div>

                <div className="contact-stat-card">
                    <div className="contact-stat-icon green">
                        <MessageSquare size={21} />
                    </div>
                    <div>
                        <span>Other Queries</span>
                        <h2>{messages.length - newCount}</h2>
                    </div>
                </div>
            </div>

            <div className="contact-content-card">

                <div className="contact-toolbar">
                    <div className="contact-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search name, phone, email or subject..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="All">All Queries</option>
                        <option value="New">New</option>
                        <option value="Read">Read</option>
                        <option value="Replied">Replied</option>
                    </select>
                </div>

                {error && (
                    <div className="contact-error">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="contact-loading">
                        <RefreshCw className="contact-spinner" size={25} />
                        <p>Loading contact queries...</p>
                    </div>
                ) : filteredMessages.length === 0 ? (
                    <div className="contact-empty">
                        <Inbox size={42} />
                        <h3>No queries found</h3>
                        <p>
                            {messages.length === 0
                                ? "Contact form submissions will appear here."
                                : "Try changing your search or filter."}
                        </p>
                    </div>
                ) : (
                    <div className="contact-table-wrapper">
                        <table className="contact-table">
                            <thead>
                                <tr>
                                    <th>Visitor</th>
                                    <th>Contact Details</th>
                                    <th>Subject</th>
                                    <th>Submitted On</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredMessages.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="contact-visitor">
                                                <div className="contact-avatar">
                                                    {(item.name || "?")
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>
                                                <strong>{item.name}</strong>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="contact-detail">
                                                <span>
                                                    <Phone size={13} />
                                                    {item.mobile}
                                                </span>
                                                {item.email && (
                                                    <span>
                                                        <Mail size={13} />
                                                        {item.email}
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        <td>
                                            <span className="contact-subject">
                                                {item.subject || "General Query"}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="contact-date">
                                                {formatDate(item.submittedAt)}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`contact-status ${(item.status || "New").toLowerCase()}`}>
                                                {item.status || "New"}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                className="contact-view-btn"
                                                onClick={() => setSelectedMessage(item)}
                                                title="View message"
                                            >
                                                <Eye size={16} />
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {nextCursor && !loading && (
                    <div className="contact-load-more">
                        <button
                            onClick={() => loadMessages(nextCursor, true)}
                            disabled={loadingMore}
                        >
                            {loadingMore ? "Loading..." : "Load More"}
                            {!loadingMore && <ChevronDown size={16} />}
                        </button>
                    </div>
                )}
            </div>

            {selectedMessage && (
                <div
                    className="contact-modal-overlay"
                    onClick={() => setSelectedMessage(null)}
                >
                    <div
                        className="contact-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="contact-modal-header">
                            <div>
                                <span>CONTACT SUBMISSION</span>
                                <h2>Query Details</h2>
                            </div>

                            <button
                                onClick={() => setSelectedMessage(null)}
                                aria-label="Close"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="contact-modal-body">
                            <div className="contact-modal-person">
                                <div className="contact-avatar large">
                                    {(selectedMessage.name || "?")
                                        .charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3>{selectedMessage.name}</h3>
                                    <p>Website visitor</p>
                                </div>
                            </div>

                            <div className="contact-modal-info">
                                <div>
                                    <Phone size={17} />
                                    <span>
                                        <small>Mobile Number</small>
                                        <strong>{selectedMessage.mobile || "—"}</strong>
                                    </span>
                                </div>

                                <div>
                                    <Mail size={17} />
                                    <span>
                                        <small>Email Address</small>
                                        <strong>{selectedMessage.email || "Not provided"}</strong>
                                    </span>
                                </div>

                                <div>
                                    <Calendar size={17} />
                                    <span>
                                        <small>Submitted On</small>
                                        <strong>{formatDate(selectedMessage.submittedAt)}</strong>
                                    </span>
                                </div>
                            </div>

                            <div className="contact-message-section">
                                <label>Subject</label>
                                <h4>{selectedMessage.subject || "General Query"}</h4>
                            </div>

                            <div className="contact-message-section">
                                <label>Message</label>
                                <p>{selectedMessage.message}</p>
                            </div>

                            <div className="contact-modal-footer">
                                <span className={`contact-status ${(selectedMessage.status || "New").toLowerCase()}`}>
                                    {selectedMessage.status || "New"}
                                </span>

                                {selectedMessage.mobile && (
                                    <a href={`tel:${selectedMessage.mobile}`}>
                                        <Phone size={15} />
                                        Call Visitor
                                    </a>
                                )}

                                {selectedMessage.email && (
                                    <a href={`mailto:${selectedMessage.email}`}>
                                        <Mail size={15} />
                                        Reply by Email
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default ContactMessages;
