
const MAX_REQUEST_SIZE = 20 * 1024;

function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
        }
    });
}

function getIndiaDateParts(date) {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    return Object.fromEntries(
        parts
            .filter(part => part.type !== "literal")
            .map(part => [part.type, part.value])
    );
}

function validateEmail(email) {
    if (!email) return true;

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateMobile(mobile) {
    const digits = mobile.replace(/\D/g, "");

    // Accept Indian 10-digit numbers or numbers with country code 91.
    const normalized = digits.startsWith("91") && digits.length === 12
        ? digits.slice(2)
        : digits;

    return /^[6-9]\d{9}$/.test(normalized);
}

export async function onRequest(context) {
    const { request, env } = context;

    // Only POST requests are allowed.
    if (request.method !== "POST") {
        return jsonResponse(
            {
                success: false,
                message: "Method not allowed."
            },
            405
        );
    }

    try {
        // Check R2 binding.
        if (!env.CONTACT_STORAGE) {
            console.error("CONTACT_STORAGE binding is missing.");

            return jsonResponse(
                {
                    success: false,
                    message: "Storage service is unavailable."
                },
                500
            );
        }

        // Validate content type.
        const contentType = request.headers.get("Content-Type") || "";

        if (!contentType.toLowerCase().includes("application/json")) {
            return jsonResponse(
                {
                    success: false,
                    message: "Invalid content type."
                },
                415
            );
        }

        // Check request size.
        const contentLength = Number(
            request.headers.get("Content-Length") || 0
        );

        if (contentLength > MAX_REQUEST_SIZE) {
            return jsonResponse(
                {
                    success: false,
                    message: "Request is too large."
                },
                413
            );
        }

        const rawBody = await request.text();

        if (new TextEncoder().encode(rawBody).length > MAX_REQUEST_SIZE) {
            return jsonResponse(
                {
                    success: false,
                    message: "Request is too large."
                },
                413
            );
        }

        let body;

        try {
            body = JSON.parse(rawBody);
        } catch {
            return jsonResponse(
                {
                    success: false,
                    message: "Invalid JSON request."
                },
                400
            );
        }

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return jsonResponse(
                {
                    success: false,
                    message: "Invalid request data."
                },
                400
            );
        }

        // Honeypot field for basic bot detection.
        // Real users should leave this field empty.
        if (body.website) {
            return jsonResponse(
                {
                    success: false,
                    message: "Invalid submission."
                },
                400
            );
        }

        // Read and sanitize input.
        const name = typeof body.name === "string"
            ? body.name.trim()
            : "";

        const mobile = typeof body.mobile === "string"
            ? body.mobile.trim()
            : "";

        const email = typeof body.email === "string"
            ? body.email.trim().toLowerCase()
            : "";

        const subject = typeof body.subject === "string"
            ? body.subject.trim()
            : "";

        const message = typeof body.message === "string"
            ? body.message.trim()
            : "";

        const consent = body.consent === true;

        // Required field validation.
        if (!name || !mobile || !subject || !message) {
            return jsonResponse(
                {
                    success: false,
                    message: "Please fill in all required fields."
                },
                400
            );
        }

        // Length validation.
        if (name.length > 100) {
            return jsonResponse(
                { success: false, message: "Name is too long." },
                400
            );
        }

        if (mobile.length > 20 || !validateMobile(mobile)) {
            return jsonResponse(
                { success: false, message: "Invalid mobile number." },
                400
            );
        }

        if (email.length > 254 || !validateEmail(email)) {
            return jsonResponse(
                { success: false, message: "Invalid email address." },
                400
            );
        }

        if (subject.length > 150) {
            return jsonResponse(
                { success: false, message: "Subject is too long." },
                400
            );
        }

        if (message.length > 5000) {
            return jsonResponse(
                { success: false, message: "Message is too long." },
                400
            );
        }

        if (!consent) {
            return jsonResponse(
                {
                    success: false,
                    message: "Please accept the consent statement."
                },
                400
            );
        }

        // Generate unique submission ID.
        const id = crypto.randomUUID();

        // Generate server-side timestamp.
        const now = new Date();
        const submittedAt = now.toISOString();

        // Organize storage folders using Indian date.
        const dateParts = getIndiaDateParts(now);

        const year = dateParts.year;
        const month = dateParts.month;
        const day = dateParts.day;

        // Create individual JSON record.
        const contactData = {
            id,
            name,
            mobile,
            email,
            subject,
            message,
            consent,
            submittedAt,
            status: "New"
        };

        // R2 object key.
        const fileKey =
            `contact-messages/${year}/${month}/${day}/${id}.json`;

        // Save JSON file in Cloudflare R2.
        await env.CONTACT_STORAGE.put(
            fileKey,
            JSON.stringify(contactData, null, 2),
            {
                httpMetadata: {
                    contentType: "application/json; charset=utf-8"
                },
                customMetadata: {
                    recordId: id,
                    status: "New"
                }
            }
        );

        // Return successful response.
        return jsonResponse(
            {
                success: true,
                message: "Your message has been submitted successfully.",
                data: {
                    id,
                    submittedAt
                }
            },
            201
        );

    } catch (error) {
        console.error("Contact API Error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Unable to submit your message. Please try again later."
            },
            500
        );
    }
}
