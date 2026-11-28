import { useEffect, useMemo, useState } from "react";
import {
    Search,
    Plus,
    Pencil,
    Eye,
    UserCheck,
    UserX,
    X,
    Users,
    RotateCcw,
    RefreshCw,
} from "lucide-react";

import { useLanguage } from "../../hooks/useLanguage";
import {
    getMembers,
    addMember,
    updateMember,
} from "../../services/members";

import "../../styles/admin-members.css";

const emptyMember = {
    memberId: "",
    nameHi: "",
    nameEn: "",
    fatherName: "",
    phone: "",
    email: "",
    districtHi: "",
    districtEn: "",
    block: "",
    gramPanchayat: "",
    designationHi: "",
    designationEn: "",
    joiningDate: "",
    photo: "",
    bioHi: "",
    bioEn: "",
    isActive: true,
};

const Members = () => {
    const { language } = useLanguage();
    const isHindi = language === "hi";

    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [districtFilter, setDistrictFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    const [showForm, setShowForm] = useState(false);
    const [selectedMember, setSelectedMember] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyMember);
    const [errors, setErrors] = useState({});
    const [notice, setNotice] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const text = {
        title: isHindi ? "सदस्य प्रबंधन" : "Members Management",
        subtitle: isHindi
            ? "संगठन के सदस्यों की जानकारी प्रबंधित करें।"
            : "Manage organization member information.",
        add: isHindi ? "नया सदस्य जोड़ें" : "Add New Member",
        search: isHindi
            ? "नाम, सदस्य ID, मोबाइल या जिला खोजें..."
            : "Search name, member ID, mobile or district...",
        allDistricts: isHindi ? "सभी जिले" : "All Districts",
        allStatuses: isHindi ? "सभी स्थितियां" : "All Statuses",
        active: isHindi ? "सक्रिय" : "Active",
        inactive: isHindi ? "निष्क्रिय" : "Inactive",
        memberId: isHindi ? "सदस्य ID" : "Member ID",
        nameHi: isHindi ? "नाम (हिंदी)" : "Name (Hindi)",
        nameEn: isHindi ? "नाम (अंग्रेज़ी)" : "Name (English)",
        fatherName: isHindi ? "पिता का नाम" : "Father's Name",
        mobile: isHindi ? "मोबाइल नंबर" : "Mobile Number",
        email: isHindi ? "ईमेल" : "Email",
        districtHi: isHindi ? "जिला (हिंदी)" : "District (Hindi)",
        districtEn: isHindi ? "जिला (अंग्रेज़ी)" : "District (English)",
        block: isHindi ? "ब्लॉक" : "Block",
        gramPanchayat: isHindi ? "ग्राम पंचायत" : "Gram Panchayat",
        designationHi: isHindi ? "पदनाम (हिंदी)" : "Designation (Hindi)",
        designationEn: isHindi ? "पदनाम (अंग्रेज़ी)" : "Designation (English)",
        joiningDate: isHindi ? "सदस्यता तिथि" : "Joining Date",
        photo: isHindi ? "फोटो पथ / URL" : "Photo Path / URL",
        bioHi: isHindi ? "परिचय (हिंदी)" : "Biography (Hindi)",
        bioEn: isHindi ? "परिचय (अंग्रेज़ी)" : "Biography (English)",
        status: isHindi ? "स्थिति" : "Status",
        actions: isHindi ? "कार्यवाही" : "Actions",
        noMembers: isHindi
            ? "अभी कोई सदस्य रिकॉर्ड उपलब्ध नहीं है।"
            : "No member records are available yet.",
        noResults: isHindi
            ? "आपकी खोज से कोई सदस्य नहीं मिला।"
            : "No members match your search.",
        formAdd: isHindi ? "नया सदस्य जोड़ें" : "Add New Member",
        formEdit: isHindi ? "सदस्य जानकारी संपादित करें" : "Edit Member Details",
        view: isHindi ? "सदस्य विवरण" : "Member Details",
        save: isHindi ? "सहेजें" : "Save Member",
        update: isHindi ? "अपडेट करें" : "Update Member",
        cancel: isHindi ? "रद्द करें" : "Cancel",
        close: isHindi ? "बंद करें" : "Close",
        edit: isHindi ? "संपादित करें" : "Edit",
        activate: isHindi ? "सक्रिय करें" : "Activate",
        deactivate: isHindi ? "निष्क्रिय करें" : "Deactivate",
        required: isHindi
            ? "यह जानकारी आवश्यक है।"
            : "This field is required.",
        invalidMobile: isHindi
            ? "सही 10 अंकों का मोबाइल नंबर दर्ज करें।"
            : "Enter a valid 10-digit mobile number.",
        invalidEmail: isHindi
            ? "सही ईमेल पता दर्ज करें।"
            : "Enter a valid email address.",
        saved: isHindi
            ? "सदस्य सफलतापूर्वक जोड़ा गया।"
            : "Member added successfully.",
        updated: isHindi
            ? "सदस्य जानकारी अपडेट की गई।"
            : "Member updated successfully.",
        toggled: isHindi
            ? "सदस्य की स्थिति अपडेट की गई।"
            : "Member status updated.",
        loadError: isHindi
            ? "सदस्य रिकॉर्ड लोड नहीं हो सके।"
            : "Could not load member records.",
        saveError: isHindi
            ? "सदस्य रिकॉर्ड सेव नहीं हो सका।"
            : "Could not save member record.",
        reset: isHindi ? "फ़िल्टर साफ करें" : "Clear Filters",
        total: isHindi ? "दिखाए गए सदस्य" : "Members Shown",
        refresh: isHindi ? "रीफ्रेश करें" : "Refresh",
        loading: isHindi ? "सदस्य रिकॉर्ड लोड हो रहे हैं..." : "Loading members...",
        saving: isHindi ? "सेव हो रहा है..." : "Saving...",
        duplicate: isHindi
            ? "यह सदस्य ID पहले से मौजूद है।"
            : "This Member ID already exists.",
    };

    const loadMembers = async () => {
        setLoading(true);
        setErrorMessage("");

        try {
            const records = await getMembers();
            setMembers(records);
        } catch (error) {
            setErrorMessage(error.message || text.loadError);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMembers();
    }, []);

    const districts = useMemo(
        () =>
            [...new Set(members.map((member) =>
                isHindi ? member.districtHi : member.districtEn
            ).filter(Boolean))].sort(),
        [members, isHindi]
    );

    const filteredMembers = useMemo(() => {
        const query = search.trim().toLowerCase();

        return members.filter((member) => {
            const searchable = [
                member.memberId,
                member.nameHi,
                member.nameEn,
                member.phone,
                member.districtHi,
                member.districtEn,
                member.block,
                member.gramPanchayat,
                member.designationHi,
                member.designationEn,
            ];

            const matchesSearch =
                !query ||
                searchable.some((value) =>
                    String(value || "").toLowerCase().includes(query)
                );

            const district = isHindi
                ? member.districtHi
                : member.districtEn;

            const matchesDistrict =
                !districtFilter || district === districtFilter;

            const matchesStatus =
                statusFilter === "All" ||
                (statusFilter === "Active" && member.isActive !== false) ||
                (statusFilter === "Inactive" && member.isActive === false);

            return matchesSearch && matchesDistrict && matchesStatus;
        });
    }, [members, search, districtFilter, statusFilter, isHindi]);

    const updateField = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));
    };

    const openAddForm = () => {
        setEditingId(null);
        setForm({ ...emptyMember });
        setErrors({});
        setShowForm(true);
        setSelectedMember(null);
        setNotice("");
        setErrorMessage("");
    };

    const openEditForm = (member) => {
        setEditingId(member.id);
        setForm({ ...emptyMember, ...member });
        setErrors({});
        setShowForm(true);
        setSelectedMember(null);
        setNotice("");
        setErrorMessage("");
    };

    const validate = () => {
        const nextErrors = {};

        const requiredFields = [
            "memberId",
            "nameHi",
            "nameEn",
            "phone",
            "districtHi",
            "districtEn",
            "designationHi",
            "designationEn",
        ];

        requiredFields.forEach((field) => {
            if (!String(form[field] || "").trim()) {
                nextErrors[field] = text.required;
            }
        });

        if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
            nextErrors.phone = text.invalidMobile;
        }

        if (
            form.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
        ) {
            nextErrors.email = text.invalidEmail;
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!validate()) return;

        const duplicateId = members.some(
            (member) =>
                String(member.memberId).toLowerCase() ===
                form.memberId.trim().toLowerCase() &&
                String(member.id) !== String(editingId)
        );

        if (duplicateId) {
            setErrors((previous) => ({
                ...previous,
                memberId: text.duplicate,
            }));
            return;
        }

        setSaving(true);
        setErrorMessage("");
        setNotice("");

        const payload = {
            ...form,
            memberId: form.memberId.trim(),
            nameHi: form.nameHi.trim(),
            nameEn: form.nameEn.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            districtHi: form.districtHi.trim(),
            districtEn: form.districtEn.trim(),
            designationHi: form.designationHi.trim(),
            designationEn: form.designationEn.trim(),
            isActive: form.isActive !== false,
        };

        try {
            if (editingId !== null) {
                await updateMember(editingId, payload);
                setNotice(text.updated);
            } else {
                await addMember(payload);
                setNotice(text.saved);
            }

            setShowForm(false);
            setEditingId(null);
            setForm({ ...emptyMember });

            await loadMembers();
        } catch (error) {
            setErrorMessage(error.message || text.saveError);
        } finally {
            setSaving(false);
        }
    };

    const toggleStatus = async (member) => {
        const updated = {
            ...member,
            isActive: member.isActive === false,
        };

        setSaving(true);
        setErrorMessage("");
        setNotice("");

        try {
            await updateMember(member.id, updated);
            setNotice(text.toggled);
            await loadMembers();
        } catch (error) {
            setErrorMessage(error.message || text.saveError);
        } finally {
            setSaving(false);
        }
    };

    const clearFilters = () => {
        setSearch("");
        setDistrictFilter("");
        setStatusFilter("All");
    };

    const formatDate = (dateValue) => {
        if (!dateValue) return "-";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleDateString(isHindi ? "hi-IN" : "en-IN");
    };

    const statusLabel = (isActive) =>
        isActive === false ? text.inactive : text.active;

    const displayName = (member) =>
        isHindi ? member.nameHi : member.nameEn;

    const displayDistrict = (member) =>
        isHindi ? member.districtHi : member.districtEn;

    const displayDesignation = (member) =>
        isHindi ? member.designationHi : member.designationEn;

    const fields = [
        { name: "memberId", label: text.memberId, required: true },
        { name: "nameHi", label: text.nameHi, required: true },
        { name: "nameEn", label: text.nameEn, required: true },
        { name: "fatherName", label: text.fatherName },
        { name: "phone", label: text.mobile, required: true, type: "tel" },
        { name: "email", label: text.email, type: "email" },
        { name: "districtHi", label: text.districtHi, required: true },
        { name: "districtEn", label: text.districtEn, required: true },
        { name: "block", label: text.block },
        { name: "gramPanchayat", label: text.gramPanchayat },
        { name: "designationHi", label: text.designationHi, required: true },
        { name: "designationEn", label: text.designationEn, required: true },
        { name: "joiningDate", label: text.joiningDate, type: "date" },
        { name: "photo", label: text.photo },
        { name: "bioHi", label: text.bioHi, multiline: true },
        { name: "bioEn", label: text.bioEn, multiline: true },
    ];

    return (
        <div className="admin-members-page">
            <div className="admin-members-heading">
                <div>
                    <h1>{text.title}</h1>
                    <p>{text.subtitle}</p>
                </div>

                <div className="d-flex gap-2">
                    <button
                        type="button"
                        className="members-reset-btn"
                        onClick={loadMembers}
                        disabled={loading || saving}
                    >
                        <RefreshCw size={16} />
                        {text.refresh}
                    </button>

                    <button
                        type="button"
                        className="members-add-btn"
                        onClick={openAddForm}
                    >
                        <Plus size={18} />
                        {text.add}
                    </button>
                </div>
            </div>

            {notice && (
                <div className="members-notice" role="status">
                    {notice}
                    <button type="button" onClick={() => setNotice("")} aria-label={text.close}>
                        <X size={16} />
                    </button>
                </div>
            )}

            {errorMessage && (
                <div className="members-notice" role="alert">
                    {errorMessage}
                    <button type="button" onClick={() => setErrorMessage("")} aria-label={text.close}>
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="members-toolbar">
                <div className="members-search">
                    <Search size={18} />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={text.search}
                        aria-label={text.search}
                    />
                </div>

                <select
                    value={districtFilter}
                    onChange={(event) => setDistrictFilter(event.target.value)}
                    aria-label={text.districtHi}
                >
                    <option value="">{text.allDistricts}</option>
                    {districts.map((district) => (
                        <option key={district} value={district}>
                            {district}
                        </option>
                    ))}
                </select>

                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label={text.status}
                >
                    <option value="All">{text.allStatuses}</option>
                    <option value="Active">{text.active}</option>
                    <option value="Inactive">{text.inactive}</option>
                </select>

                <button
                    type="button"
                    className="members-reset-btn"
                    onClick={clearFilters}
                >
                    <RotateCcw size={16} />
                    {text.reset}
                </button>
            </div>

            <div className="members-count">
                {text.total}: <strong>{filteredMembers.length}</strong>
            </div>

            {showForm && (
                <div className="members-form-panel">
                    <div className="members-form-heading">
                        <h2>{editingId !== null ? text.formEdit : text.formAdd}</h2>
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            aria-label={text.close}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="row g-3">
                            {fields.map((field) => (
                                <div
                                    className={field.multiline ? "col-12" : "col-md-6"}
                                    key={field.name}
                                >
                                    <label htmlFor={`member-${field.name}`}>
                                        {field.label}
                                        {field.required && <span> *</span>}
                                    </label>

                                    {field.multiline ? (
                                        <textarea
                                            id={`member-${field.name}`}
                                            name={field.name}
                                            value={form[field.name] || ""}
                                            onChange={updateField}
                                            rows={3}
                                            className={errors[field.name] ? "is-invalid" : ""}
                                        />
                                    ) : (
                                        <input
                                            id={`member-${field.name}`}
                                            type={field.type || "text"}
                                            name={field.name}
                                            value={form[field.name] || ""}
                                            onChange={updateField}
                                            maxLength={field.name === "phone" ? 10 : undefined}
                                            className={errors[field.name] ? "is-invalid" : ""}
                                        />
                                    )}

                                    {errors[field.name] && (
                                        <small className="members-field-error">
                                            {errors[field.name]}
                                        </small>
                                    )}
                                </div>
                            ))}

                            <div className="col-md-6">
                                <label htmlFor="member-status">{text.status}</label>
                                <select
                                    id="member-status"
                                    name="isActive"
                                    value={form.isActive ? "true" : "false"}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            isActive: event.target.value === "true",
                                        }))
                                    }
                                >
                                    <option value="true">{text.active}</option>
                                    <option value="false">{text.inactive}</option>
                                </select>
                            </div>

                            <div className="col-12 members-form-actions">
                                <button
                                    type="button"
                                    className="members-cancel-btn"
                                    onClick={() => setShowForm(false)}
                                    disabled={saving}
                                >
                                    {text.cancel}
                                </button>

                                <button
                                    type="submit"
                                    className="members-save-btn"
                                    disabled={saving}
                                >
                                    {saving
                                        ? text.saving
                                        : editingId !== null
                                            ? text.update
                                            : text.save}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}

            <div className="members-table-panel">
                <div className="table-responsive">
                    <table className="table members-table align-middle">
                        <thead>
                            <tr>
                                <th>{text.memberId}</th>
                                <th>{text.nameEn}</th>
                                <th>{text.mobile}</th>
                                <th>{text.districtEn}</th>
                                <th>{text.designationEn}</th>
                                <th>{text.joiningDate}</th>
                                <th>{text.status}</th>
                                <th>{text.actions}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="members-empty">
                                        {text.loading}
                                    </td>
                                </tr>
                            ) : filteredMembers.length > 0 ? (
                                filteredMembers.map((member) => (
                                    <tr key={member.id}>
                                        <td>{member.memberId || member.id}</td>
                                        <td className="members-name-cell">
                                            {displayName(member)}
                                        </td>
                                        <td>{member.phone}</td>
                                        <td>{displayDistrict(member)}</td>
                                        <td>{displayDesignation(member)}</td>
                                        <td>{formatDate(member.joiningDate)}</td>
                                        <td>
                                            <span
                                                className={`members-status ${member.isActive === false ? "inactive" : "active"
                                                    }`}
                                            >
                                                {statusLabel(member.isActive)}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="members-row-actions">
                                                <button
                                                    type="button"
                                                    title={text.view}
                                                    onClick={() => setSelectedMember(member)}
                                                >
                                                    <Eye size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title={text.edit}
                                                    onClick={() => openEditForm(member)}
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title={
                                                        member.isActive === false
                                                            ? text.activate
                                                            : text.deactivate
                                                    }
                                                    onClick={() => toggleStatus(member)}
                                                    disabled={saving}
                                                >
                                                    {member.isActive === false ? (
                                                        <UserCheck size={17} />
                                                    ) : (
                                                        <UserX size={17} />
                                                    )}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="8" className="members-empty">
                                        <Users size={38} />
                                        <p>
                                            {members.length === 0 ? text.noMembers : text.noResults}
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedMember && (
                <div
                    className="members-modal-backdrop"
                    onClick={() => setSelectedMember(null)}
                >
                    <div
                        className="members-detail-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="member-detail-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="members-form-heading">
                            <h2 id="member-detail-title">{text.view}</h2>
                            <button
                                type="button"
                                onClick={() => setSelectedMember(null)}
                                aria-label={text.close}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {selectedMember.photo && (
                            <div className="text-center mb-3">
                                <img
                                    src={selectedMember.photo}
                                    alt={displayName(selectedMember)}
                                    style={{
                                        width: 100,
                                        height: 100,
                                        borderRadius: "50%",
                                        objectFit: "cover",
                                    }}
                                />
                            </div>
                        )}

                        <div className="members-detail-grid">
                            {[
                                [text.memberId, selectedMember.memberId],
                                [text.nameHi, selectedMember.nameHi],
                                [text.nameEn, selectedMember.nameEn],
                                [text.fatherName, selectedMember.fatherName],
                                [text.mobile, selectedMember.phone],
                                [text.email, selectedMember.email],
                                [text.districtHi, selectedMember.districtHi],
                                [text.districtEn, selectedMember.districtEn],
                                [text.block, selectedMember.block],
                                [text.gramPanchayat, selectedMember.gramPanchayat],
                                [text.designationHi, selectedMember.designationHi],
                                [text.designationEn, selectedMember.designationEn],
                                [text.joiningDate, formatDate(selectedMember.joiningDate)],
                                [text.status, statusLabel(selectedMember.isActive)],
                                [text.photo, selectedMember.photo],
                                [text.bioHi, selectedMember.bioHi],
                                [text.bioEn, selectedMember.bioEn],
                            ].map(([label, value]) => (
                                <div className="members-detail-item" key={label}>
                                    <span>{label}</span>
                                    <strong>{value || "-"}</strong>
                                </div>
                            ))}
                        </div>

                        <div className="members-form-actions">
                            <button
                                type="button"
                                className="members-cancel-btn"
                                onClick={() => setSelectedMember(null)}
                            >
                                {text.close}
                            </button>

                            <button
                                type="button"
                                className="members-save-btn"
                                onClick={() => openEditForm(selectedMember)}
                            >
                                <Pencil size={15} />
                                {text.edit}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Members;