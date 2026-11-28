
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    Mail,
    Phone,
    CalendarDays,
    MessageSquare,
    X,
    Eye,
    Inbox,
    LoaderCircle,
} from "lucide-react";

import { getContactMessages } from "../../services/contactMessages";
import "../../styles/admin-contact-messages.css";

const ContactMessages = () => {
    const [messages, setMessages] = useState([]);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [cursor, setCursor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");

    const loadMessages = useCallback(async (nextCursor = null) => {
        try {
            if (nextCursor) {
                setLoadingMore(true);
            } else {
                setLoading(true);
                setError("");
            }

            const result = await getContactMessages(nextCursor || "");

            setMessages((previous) =>
                nextCursor
                    ? [...previous, ...(result.data || [])]
                    : result.data || []
            );

            setCursor(result.cursor || null);
        } catch (err) {
            setError(err.message || "Unable to load contact messages.");
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, []);

    useEffect(() => {
        loadMessages();
    }, [loadMessages]);

    const filteredMessages = useMemo(() => {
        return messages.filter((item) => {
            const matchesFilter =
                filter === "All" ||
                (item.status || "New") === filter;

            const searchText = [
                item.name,
                item.mobile,
                item.email,
                item.subject,
                item.message,
            ]
                .join(" ")
                .toLowerCase();

            return (
                matchesFilter &&
                searchText.includes(search.toLowerCase().trim())
            );
        });
    }, [messages, search, filter]);

    const newCount = messages.filter(
        (item) => (item.status || "New") === "New"
    ).length;

    const otherCount = messages.length - newCount;

    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "N/A";

        return parsedDate.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    return (
        <div className="admin-contact-page">

            <div className="admin-contact-header">
                <div>
                    <span className="admin-contact-eyebrow">
                        ADMINISTRATION
                    </span>

                    <h1>Contact Queries</h1>

                    <p>
                        Manage and respond to messages received through
                        the website contact form.
                    </p>
                </div>

                <button
                    type="button"
                    className="contact-refresh-btn"
                    onClick={() => loadMessages()}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="contact-stats-grid">

                <div className="contact-stat-card">
                    <div className="contact-stat-icon total">
                        <Inbox size={22} />
                    </div>

                    <div>
                        <span>Total Queries</span>
                        <h2>{messages.length}</h2>
                    </div>
                </div>

                <div className="contact-stat-card">
                    <div className="contact-stat-icon new">
                        <Mail size={22} />
                    </div>

                    <div>
                        <span>New Queries</span>
                        <h2>{newCount}</h2>
                    </div>
                </div>

                <div className="contact-stat-card">
                    <div className="contact-stat-icon other">
                        <MessageSquare size={22} />
                    </div>

                    <div>
                        <span>Other Queries</span>
                        <h2>{otherCount}</h2>
                    </div>
                </div>

            </div>

            <div className="contact-toolbar">

                <div className="contact-search">
                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search name, mobile, email or subject..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                <div className="contact-filters">
                    {["All", "New", "Read", "Replied"].map((status) => (
                        <button
                            type="button"
                            key={status}
                            className={filter === status ? "active" : ""}
                            onClick={() => setFilter(status)}
                        >
                            {status}
                        </button>
                    ))}
                </div>

            </div>

            {error && (
                <div className="contact-error">
                    {error}
                </div>
            )}

            <div className="contact-table-card">

                <div className="contact-table-heading">
                    <div>
                        <h3>Received Messages</h3>
                        <p>
                            {filteredMessages.length} messages displayed
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="contact-loading">
                        <LoaderCircle className="contact-spinner" size={30} />
                        <p>Loading contact queries...</p>
                    </div>
                ) : filteredMessages.length === 0 ? (
                    <div className="contact-empty">
                        <Inbox size={42} />
                        <h3>No messages found</h3>
                        <p>
                            Contact form submissions will appear here.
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
                                    <th>Submitted At</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredMessages.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <strong>{item.name}</strong>
                                        </td>

                                        <td>
                                            <div className="contact-detail">
                                                <Phone size={14} />
                                                {item.mobile}
                                            </div>

                                            {item.email && (
                                                <div className="contact-detail">
                                                    <Mail size={14} />
                                                    {item.email}
                                                </div>
                                            )}
                                        </td>

                                        <td>{item.subject}</td>

                                        <td>
                                            <div className="contact-detail">
                                                <CalendarDays size={14} />
                                                {formatDate(item.submittedAt)}
                                            </div>
                                        </td>

                                        <td>
                                            <span
                                                className={`contact-status ${(item.status || "New").toLowerCase()
                                                    }`}
                                            >
                                                {item.status || "New"}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="contact-view-btn"
                                                onClick={() =>
                                                    setSelectedMessage(item)
                                                }
                                                title="View message"
                                            >
                                                <Eye size={17} />
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && cursor && (
                    <div className="contact-load-more">
                        <button
                            type="button"
                            onClick={() => loadMessages(cursor)}
                            disabled={loadingMore}
                        >
                            {loadingMore ? "Loading..." : "Load More"}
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
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="contact-modal-header">
                            <div>
                                <span>CONTACT MESSAGE</span>
                                <h2>Query Details</h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedMessage(null)}
                                aria-label="Close"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="contact-modal-body">

                            <div className="contact-modal-info">
                                <span>Name</span>
                                <strong>{selectedMessage.name}</strong>
                            </div>

                            <div className="contact-modal-info">
                                <span>Mobile</span>
                                <strong>{selectedMessage.mobile}</strong>
                            </div>

                            <div className="contact-modal-info">
                                <span>Email</span>
                                <strong>
                                    {selectedMessage.email || "Not provided"}
                                </strong>
                            </div>

                            <div className="contact-modal-info">
                                <span>Subject</span>
                                <strong>{selectedMessage.subject}</strong>
                            </div>

                            <div className="contact-modal-info">
                                <span>Submitted At</span>
                                <strong>
                                    {formatDate(selectedMessage.submittedAt)}
                                </strong>
                            </div>

                            <div className="contact-message-content">
                                <span>Message</span>
                                <p>{selectedMessage.message}</p>
                            </div>

                        </div>

                        <div className="contact-modal-footer">
                            <a href={`tel:${selectedMessage.mobile}`}>
                                <Phone size={16} />
                                Call
                            </a>

                            {selectedMessage.email && (
                                <a href={`mailto:${selectedMessage.email}`}>
                                    <Mail size={16} />
                                    Reply by Email
                                </a>
                            )}

                            <button
                                type="button"
                                onClick={() => setSelectedMessage(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default ContactMessages;
