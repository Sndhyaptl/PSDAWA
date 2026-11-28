
import { useState } from "react";
import {
    MapPin,
    Phone,
    Mail,
    Clock,
    Send,
    MessageSquare,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";

import { useLanguage } from "../../hooks/useLanguage";
import contactInfo from "../../data/contactInfo";

import "../../styles/contact.css";

const initialForm = {
    name: "",
    mobile: "",
    email: "",
    subject: "",
    message: "",
    consent: false,
    website: "",
};

const Contact = () => {
    const { language } = useLanguage();
    const isHindi = language === "hi";

    const [form, setForm] = useState(initialForm);
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState("");

    const content = {
        title: isHindi ? "संपर्क करें" : "Contact Us",

        subtitle: isHindi
            ? "पंचायत सहायक संगठन, उत्तर प्रदेश से संपर्क करने के लिए नीचे दिया गया फॉर्म भरें।"
            : "Get in touch with Panchayat Sahayak Cum Data Entry Operator Welfare Association, Uttar Pradesh.",

        address: isHindi
            ? "कार्यालय का अस्थाई पता"
            : "Office Temporary Address",

        permanentaddress: isHindi
            ? "कार्यालय का स्थाई पता"
            : "Office Permanent Address",

        phone: isHindi ? "फोन नंबर" : "Phone Number",
        email: isHindi ? "ईमेल पता" : "Email Address",
        hours: isHindi ? "कार्यालय समय" : "Office Hours",

        unavailable: isHindi
            ? "आधिकारिक जानकारी अभी उपलब्ध नहीं है।"
            : "Official contact information is not available yet.",

        formTitle: isHindi ? "हमें संदेश भेजें" : "Send Us a Message",

        formSubtitle: isHindi
            ? "अपना प्रश्न या सुझाव हमें भेजें।"
            : "Send us your question, feedback, or suggestion.",

        name: isHindi ? "पूरा नाम" : "Full Name",
        mobile: isHindi ? "मोबाइल नंबर" : "Mobile Number",
        emailLabel: isHindi ? "ईमेल (वैकल्पिक)" : "Email (Optional)",
        subject: isHindi ? "संदेश का विषय" : "Subject",
        message: isHindi ? "आपका संदेश" : "Your Message",

        namePlaceholder: isHindi
            ? "अपना नाम लिखें"
            : "Enter your name",

        mobilePlaceholder: isHindi
            ? "10 अंकों का मोबाइल नंबर"
            : "10-digit mobile number",

        emailPlaceholder: "example@email.com",

        subjectPlaceholder: isHindi
            ? "विषय चुनें"
            : "Select a subject",

        messagePlaceholder: isHindi
            ? "अपना संदेश यहां लिखें..."
            : "Write your message here...",

        subjects: isHindi
            ? [
                "सदस्यता संबंधी जानकारी",
                "संगठन संबंधी जानकारी",
                "शिकायत",
                "सुझाव",
                "अन्य",
            ]
            : [
                "Membership Information",
                "Organization Information",
                "Complaint",
                "Suggestion",
                "Other",
            ],

        consent: isHindi
            ? "मैं पुष्टि करता/करती हूं कि दी गई जानकारी सही है।"
            : "I confirm that the information provided is correct.",

        send: isHindi ? "संदेश भेजें" : "Send Message",

        saving: isHindi
            ? "संदेश भेजा जा रहा है..."
            : "Sending Message...",

        successTitle: isHindi
            ? "संदेश सफलतापूर्वक भेजा गया!"
            : "Message Sent Successfully!",

        successMessage: isHindi
            ? "आपका संदेश हमें प्राप्त हो गया है। हमारी टीम जल्द ही आपसे संपर्क करेगी।"
            : "Your message has been received successfully. Our team will get in touch with you soon.",

        reset: isHindi ? "नया संदेश लिखें" : "Write Another Message",

        required: isHindi
            ? "यह जानकारी आवश्यक है।"
            : "This field is required.",

        invalidMobile: isHindi
            ? "कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।"
            : "Please enter a valid 10-digit mobile number.",

        invalidEmail: isHindi
            ? "कृपया सही ईमेल पता दर्ज करें।"
            : "Please enter a valid email address.",

        consentError: isHindi
            ? "कृपया घोषणा स्वीकार करें।"
            : "Please accept the declaration.",

        serverError: isHindi
            ? "संदेश भेजने में समस्या हुई। कृपया कुछ समय बाद पुनः प्रयास करें।"
            : "Unable to send your message. Please try again later.",

        mapTitle: isHindi ? "हमारा कार्यालय" : "Our Office",

        mapMessage: isHindi
            ? "सत्यापित कार्यालय का पता उपलब्ध होने पर यहां मानचित्र जोड़ा जाएगा।"
            : "A map will be displayed here once the official office address is verified.",
    };

    // Update form fields
    const updateField = (event) => {
        const { name, value, type, checked } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setServerError("");
    };

    // Validate form
    const validateForm = () => {
        const newErrors = {};

        if (!form.name.trim()) {
            newErrors.name = content.required;
        }

        if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) {
            newErrors.mobile = content.invalidMobile;
        }

        if (
            form.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
        ) {
            newErrors.email = content.invalidEmail;
        }

        if (!form.subject) {
            newErrors.subject = content.required;
        }

        if (!form.message.trim()) {
            newErrors.message = content.required;
        }

        if (!form.consent) {
            newErrors.consent = content.consentError;
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    // Submit contact form to Cloudflare Worker
    const handleSubmit = async (event) => {
        event.preventDefault();

        setServerError("");

        if (!validateForm()) {
            return;
        }

        // Prevent duplicate submissions
        if (submitting) {
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch("/api/contact", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name: form.name.trim(),
                    mobile: form.mobile.trim(),
                    email: form.email.trim(),
                    subject: form.subject,
                    message: form.message.trim(),
                    consent: form.consent,
                    website: form.website,
                }),
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    result.message || result.error || content.serverError
                );
            }

            setSubmitted(true);
            setErrors({});
        } catch (error) {
            console.error("Contact submission failed:", error);

            setServerError(
                error.message === "Failed to fetch"
                    ? content.serverError
                    : error.message || content.serverError
            );
        } finally {
            setSubmitting(false);
        }
    };

    // Reset form
    const resetForm = () => {
        setForm(initialForm);
        setErrors({});
        setServerError("");
        setSubmitted(false);
        setSubmitting(false);
    };

    // Contact information
    const hasAddress = isHindi
        ? contactInfo.officeAddressHi
        : contactInfo.officeAddressEn;

    const hasPermanentAddress = isHindi
        ? contactInfo.officepermanentAddressHi
        : contactInfo.officepermanentAddressEn;

    const hasHours = isHindi
        ? contactInfo.officeHoursHi
        : contactInfo.officeHoursEn;

    return (
        <div className="contact-page">

            {/* Page Banner */}
            <section className="contact-banner">
                <div className="container">
                    <span className="contact-banner-label">
                        {isHindi ? "हमसे जुड़ें" : "GET IN TOUCH"}
                    </span>

                    <h1>{content.title}</h1>
                    <p>{content.subtitle}</p>
                </div>
            </section>

            {/* Contact Content */}
            <section className="container contact-content">
                <div className="row g-4">

                    {/* Contact Information */}
                    <div className="col-lg-5">
                        <div className="contact-info-panel">

                            <h2>
                                {isHindi
                                    ? "संपर्क जानकारी"
                                    : "Contact Information"}
                            </h2>

                            <p className="contact-info-intro">
                                {isHindi
                                    ? "संगठन से संबंधित जानकारी और सहायता के लिए संपर्क करें।"
                                    : "Contact the organization for information and assistance."}
                            </p>

                            <div className="contact-info-list">

                                {/* Temporary Address */}
                                <div className="contact-info-item">
                                    <div className="contact-icon">
                                        <MapPin size={21} />
                                    </div>

                                    <div>
                                        <h3>{content.address}</h3>
                                        <p>
                                            {hasAddress || content.unavailable}
                                        </p>
                                    </div>
                                </div>

                                {/* Permanent Address */}
                                <div className="contact-info-item">
                                    <div className="contact-icon">
                                        <MapPin size={21} />
                                    </div>

                                    <div>
                                        <h3>{content.permanentaddress}</h3>
                                        <p>
                                            {hasPermanentAddress || content.unavailable}
                                        </p>
                                    </div>
                                </div>

                                {/* Phone */}
                                <div className="contact-info-item">
                                    <div className="contact-icon">
                                        <Phone size={21} />
                                    </div>

                                    <div>
                                        <h3>{content.phone}</h3>

                                        {contactInfo.phone ? (
                                            <a href={`tel:${contactInfo.phone}`}>
                                                {contactInfo.phone}
                                            </a>
                                        ) : (
                                            <p>{content.unavailable}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Email */}
                                <div className="contact-info-item">
                                    <div className="contact-icon">
                                        <Mail size={21} />
                                    </div>

                                    <div>
                                        <h3>{content.email}</h3>

                                        {contactInfo.email ? (
                                            <a href={`mailto:${contactInfo.email}`}>
                                                {contactInfo.email}
                                            </a>
                                        ) : (
                                            <p>{content.unavailable}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Office Hours */}
                                <div className="contact-info-item">
                                    <div className="contact-icon">
                                        <Clock size={21} />
                                    </div>

                                    <div>
                                        <h3>{content.hours}</h3>
                                        <p>{hasHours || content.unavailable}</p>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>

                    {/* Contact Form */}
                    <div className="col-lg-7">
                        <div className="contact-form-panel">

                            {!submitted ? (
                                <>
                                    <div className="contact-form-heading">

                                        <div className="contact-form-heading-icon">
                                            <MessageSquare size={23} />
                                        </div>

                                        <div>
                                            <h2>{content.formTitle}</h2>
                                            <p>{content.formSubtitle}</p>
                                        </div>

                                    </div>

                                    <form onSubmit={handleSubmit} noValidate>

                                        {/* Honeypot spam protection field */}
                                        <div
                                            aria-hidden="true"
                                            style={{
                                                position: "absolute",
                                                left: "-9999px",
                                                width: "1px",
                                                height: "1px",
                                                overflow: "hidden",
                                            }}
                                        >
                                            <label htmlFor="contact-website">
                                                Website
                                            </label>

                                            <input
                                                id="contact-website"
                                                type="text"
                                                name="website"
                                                value={form.website}
                                                onChange={updateField}
                                                tabIndex="-1"
                                                autoComplete="off"
                                            />
                                        </div>

                                        {/* Server Error */}
                                        {serverError && (
                                            <div
                                                className="contact-server-error"
                                                role="alert"
                                            >
                                                <AlertCircle size={18} />
                                                <span>{serverError}</span>
                                            </div>
                                        )}

                                        <div className="row g-3">

                                            {/* Name */}
                                            <div className="col-md-6">
                                                <label htmlFor="contact-name">
                                                    {content.name} <span>*</span>
                                                </label>

                                                <input
                                                    id="contact-name"
                                                    type="text"
                                                    name="name"
                                                    value={form.name}
                                                    onChange={updateField}
                                                    placeholder={content.namePlaceholder}
                                                    autoComplete="name"
                                                    maxLength={100}
                                                    className={
                                                        errors.name ? "is-invalid" : ""
                                                    }
                                                />

                                                {errors.name && (
                                                    <small className="contact-error">
                                                        {errors.name}
                                                    </small>
                                                )}
                                            </div>

                                            {/* Mobile */}
                                            <div className="col-md-6">
                                                <label htmlFor="contact-mobile">
                                                    {content.mobile} <span>*</span>
                                                </label>

                                                <input
                                                    id="contact-mobile"
                                                    type="tel"
                                                    name="mobile"
                                                    value={form.mobile}
                                                    onChange={updateField}
                                                    maxLength={10}
                                                    inputMode="numeric"
                                                    autoComplete="tel"
                                                    placeholder={content.mobilePlaceholder}
                                                    className={
                                                        errors.mobile ? "is-invalid" : ""
                                                    }
                                                />

                                                {errors.mobile && (
                                                    <small className="contact-error">
                                                        {errors.mobile}
                                                    </small>
                                                )}
                                            </div>

                                            {/* Email */}
                                            <div className="col-md-6">
                                                <label htmlFor="contact-email">
                                                    {content.emailLabel}
                                                </label>

                                                <input
                                                    id="contact-email"
                                                    type="email"
                                                    name="email"
                                                    value={form.email}
                                                    onChange={updateField}
                                                    placeholder={content.emailPlaceholder}
                                                    autoComplete="email"
                                                    maxLength={150}
                                                    className={
                                                        errors.email ? "is-invalid" : ""
                                                    }
                                                />

                                                {errors.email && (
                                                    <small className="contact-error">
                                                        {errors.email}
                                                    </small>
                                                )}
                                            </div>

                                            {/* Subject */}
                                            <div className="col-md-6">
                                                <label htmlFor="contact-subject">
                                                    {content.subject} <span>*</span>
                                                </label>

                                                <select
                                                    id="contact-subject"
                                                    name="subject"
                                                    value={form.subject}
                                                    onChange={updateField}
                                                    className={
                                                        errors.subject ? "is-invalid" : ""
                                                    }
                                                >
                                                    <option value="">
                                                        {content.subjectPlaceholder}
                                                    </option>

                                                    {content.subjects.map((subject) => (
                                                        <option
                                                            key={subject}
                                                            value={subject}
                                                        >
                                                            {subject}
                                                        </option>
                                                    ))}
                                                </select>

                                                {errors.subject && (
                                                    <small className="contact-error">
                                                        {errors.subject}
                                                    </small>
                                                )}
                                            </div>

                                            {/* Message */}
                                            <div className="col-12">
                                                <label htmlFor="contact-message">
                                                    {content.message} <span>*</span>
                                                </label>

                                                <textarea
                                                    id="contact-message"
                                                    name="message"
                                                    rows="5"
                                                    value={form.message}
                                                    onChange={updateField}
                                                    placeholder={content.messagePlaceholder}
                                                    maxLength={5000}
                                                    className={
                                                        errors.message ? "is-invalid" : ""
                                                    }
                                                />

                                                {errors.message && (
                                                    <small className="contact-error">
                                                        {errors.message}
                                                    </small>
                                                )}
                                            </div>

                                            {/* Consent */}
                                            <div className="col-12">
                                                <label className="contact-consent">
                                                    <input
                                                        type="checkbox"
                                                        name="consent"
                                                        checked={form.consent}
                                                        onChange={updateField}
                                                    />

                                                    <span>{content.consent}</span>
                                                </label>

                                                {errors.consent && (
                                                    <small className="contact-error">
                                                        {errors.consent}
                                                    </small>
                                                )}
                                            </div>

                                            {/* Submit */}
                                            <div className="col-12">
                                                <button
                                                    type="submit"
                                                    className="contact-submit-btn"
                                                    disabled={submitting}
                                                >
                                                    <Send size={17} />

                                                    {submitting
                                                        ? content.saving
                                                        : content.send}
                                                </button>
                                            </div>

                                        </div>
                                    </form>
                                </>
                            ) : (

                                /* Success Message */
                                <div className="contact-success">
                                    <CheckCircle2 size={55} />

                                    <h2>{content.successTitle}</h2>
                                    <p>{content.successMessage}</p>

                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="contact-submit-btn"
                                    >
                                        {content.reset}
                                    </button>
                                </div>

                            )}

                        </div>
                    </div>

                </div>
            </section>
        </div>
    );
};

export default Contact;
