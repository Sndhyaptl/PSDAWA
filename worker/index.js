
const MAX_BODY_SIZE = 20 * 1024;

const jsonResponse = (data, status = 200) => {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
        },
    });
};

const getIndiaDate = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const date = {};

    for (const part of parts) {
        if (part.type !== "literal") {
            date[part.type] = part.value;
        }
    }

    return {
        year: date.year,
        month: date.month,
        day: date.day,
    };
};

const validateContact = (data) => {
    const errors = {};

    const name = typeof data.name === "string" ? data.name.trim() : "";
    const mobile = typeof data.mobile === "string" ? data.mobile.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim() : "";
    const subject = typeof data.subject === "string" ? data.subject.trim() : "";
    const message = typeof data.message === "string" ? data.message.trim() : "";

    if (!name) {
        errors.name = "Name is required.";
    } else if (name.length > 100) {
        errors.name = "Name must not exceed 100 characters.";
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
        errors.mobile = "Please enter a valid 10-digit Indian mobile number.";
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Please enter a valid email address.";
    } else if (email.length > 150) {
        errors.email = "Email must not exceed 150 characters.";
    }

    if (!subject) {
        errors.subject = "Subject is required.";
    } else if (subject.length > 150) {
        errors.subject = "Subject must not exceed 150 characters.";
    }

    if (!message) {
        errors.message = "Message is required.";
    } else if (message.length > 5000) {
        errors.message = "Message must not exceed 5000 characters.";
    }

    if (data.consent !== true) {
        errors.consent = "Consent is required.";
    }

    return {
        errors,
        cleanedData: {
            name,
            mobile,
            email,
            subject,
            message,
            consent: data.consent === true,
        },
    };
};

async function handleContact(request, env) {
    // Check R2 binding
    if (!env.CONTACT_STORAGE) {
        return jsonResponse(
            {
                success: false,
                message: "R2 storage is not configured.",
            },
            500
        );
    }

    // Validate content type
    const contentType = request.headers.get("Content-Type") || "";

    if (!contentType.toLowerCase().includes("application/json")) {
        return jsonResponse(
            {
                success: false,
                message: "Content-Type must be application/json.",
            },
            415
        );
    }

    // Check declared request size
    const contentLength = Number(
        request.headers.get("Content-Length") || 0
    );

    if (contentLength > MAX_BODY_SIZE) {
        return jsonResponse(
            {
                success: false,
                message: "Request body is too large.",
            },
            413
        );
    }

    // Read request body
    let rawBody;

    try {
        rawBody = await request.text();
    } catch {
        return jsonResponse(
            {
                success: false,
                message: "Unable to read request body.",
            },
            400
        );
    }

    // Check actual request size
    const actualSize = new TextEncoder().encode(rawBody).length;

    if (actualSize > MAX_BODY_SIZE) {
        return jsonResponse(
            {
                success: false,
                message: "Request body is too large.",
            },
            413
        );
    }

    // Parse JSON
    let data;

    try {
        data = JSON.parse(rawBody);
    } catch {
        return jsonResponse(
            {
                success: false,
                message: "Invalid JSON request.",
            },
            400
        );
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return jsonResponse(
            {
                success: false,
                message: "Invalid request data.",
            },
            400
        );
    }

    // Honeypot spam protection
    // Return a generic success response without saving the message.
    if (
        typeof data.website === "string" &&
        data.website.trim() !== ""
    ) {
        return jsonResponse(
            {
                success: true,
                message: "Your message has been submitted successfully.",
                data: {
                    id: crypto.randomUUID(),
                },
            },
            201
        );
    }

    // Validate submitted fields
    const { errors, cleanedData } = validateContact(data);

    if (Object.keys(errors).length > 0) {
        return jsonResponse(
            {
                success: false,
                message: "Please correct the submitted information.",
                errors,
            },
            400
        );
    }

    // Generate unique message ID and timestamp
    const id = crypto.randomUUID();
    const submittedAt = new Date().toISOString();

    // Organize R2 objects by Indian calendar date
    const { year, month, day } = getIndiaDate();

    const objectKey =
        `contact-messages/${year}/${month}/${day}/${id}.json`;

    // Prepare stored record
    const contactRecord = {
        id,
        ...cleanedData,
        submittedAt,
        status: "New",
    };

    try {
        // Save one JSON file per contact submission
        await env.CONTACT_STORAGE.put(
            objectKey,
            JSON.stringify(contactRecord, null, 2),
            {
                httpMetadata: {
                    contentType: "application/json; charset=utf-8",
                },
                customMetadata: {
                    id,
                    submittedAt,
                    status: "New",
                },
            }
        );

        return jsonResponse(
            {
                success: true,
                message: "Your message has been submitted successfully.",
                data: {
                    id,
                    submittedAt,
                },
            },
            201
        );
    } catch (error) {
        console.error("R2 contact message storage error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Unable to save your message. Please try again later.",
            },
            500
        );
    }
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const pathname = url.pathname;

        // API health check
        if (pathname === "/api/health") {
            if (request.method !== "GET") {
                return jsonResponse(
                    {
                        success: false,
                        message: "Method not allowed.",
                    },
                    405
                );
            }

            return jsonResponse({
                success: true,
                message: "PSDAWA API is running.",
                storageConfigured: Boolean(env.PADAWA_STORAGE),
            });
        }

        // Contact form API
        if (pathname === "/api/contact") {
            if (request.method !== "POST") {
                return jsonResponse(
                    {
                        success: false,
                        message: "Method not allowed.",
                    },
                    405
                );
            }

            return handleContact(request, env);
        }

        // Unknown API endpoint
        if (pathname.startsWith("/api/")) {
            return jsonResponse(
                {
                    success: false,
                    message: "API endpoint not found.",
                },
                404
            );
        }

        // Serve React/Vite static assets
        if (env.ASSETS) {
            return env.ASSETS.fetch(request);
        }

        return new Response("Static assets binding is not configured.", {
            status: 500,
        });
    },
};
