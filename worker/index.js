
const MAX_BODY_SIZE = 20 * 1024;

// ==========================================
// COMMON JSON RESPONSE
// ==========================================

const jsonResponse = (data, status = 200, extraHeaders = {}) => {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            ...extraHeaders,
        },
    });
};

// ==========================================
// INDIA DATE
// ==========================================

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

// ==========================================
// CONTACT FORM VALIDATION
// ==========================================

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

// ==========================================
// CONTACT FORM API
// ==========================================

async function handleContact(request, env) {

    if (!env.PSDAWA_STORAGE) {
        return jsonResponse({
            success: false,
            message: "R2 storage is not configured.",
        }, 500);
    }

    const contentType = request.headers.get("Content-Type") || "";

    if (!contentType.toLowerCase().includes("application/json")) {
        return jsonResponse({
            success: false,
            message: "Content-Type must be application/json.",
        }, 415);
    }

    const contentLength = Number(
        request.headers.get("Content-Length") || 0
    );

    if (contentLength > MAX_BODY_SIZE) {
        return jsonResponse({
            success: false,
            message: "Request body is too large.",
        }, 413);
    }

    let rawBody;

    try {
        rawBody = await request.text();
    } catch {
        return jsonResponse({
            success: false,
            message: "Unable to read request body.",
        }, 400);
    }

    const actualSize = new TextEncoder().encode(rawBody).length;

    if (actualSize > MAX_BODY_SIZE) {
        return jsonResponse({
            success: false,
            message: "Request body is too large.",
        }, 413);
    }

    let data;

    try {
        data = JSON.parse(rawBody);
    } catch {
        return jsonResponse({
            success: false,
            message: "Invalid JSON request.",
        }, 400);
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return jsonResponse({
            success: false,
            message: "Invalid request data.",
        }, 400);
    }

    // Honeypot spam protection
    if (
        typeof data.website === "string" &&
        data.website.trim() !== ""
    ) {
        return jsonResponse({
            success: true,
            message: "Your message has been submitted successfully.",
            data: {
                id: crypto.randomUUID(),
            },
        }, 201);
    }

    const { errors, cleanedData } = validateContact(data);

    if (Object.keys(errors).length > 0) {
        return jsonResponse({
            success: false,
            message: "Please correct the submitted information.",
            errors,
        }, 400);
    }

    const id = crypto.randomUUID();
    const submittedAt = new Date().toISOString();

    const { year, month, day } = getIndiaDate();

    const objectKey =
        `contact-messages/${year}/${month}/${day}/${id}.json`;

    const contactRecord = {
        id,
        ...cleanedData,
        submittedAt,
        status: "New",
    };

    try {
        await env.PSDAWA_STORAGE.put(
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

        return jsonResponse({
            success: true,
            message: "Your message has been submitted successfully.",
            data: {
                id,
                submittedAt,
            },
        }, 201);

    } catch (error) {
        console.error("R2 contact message storage error:", error);

        return jsonResponse({
            success: false,
            message: "Unable to save your message. Please try again later.",
        }, 500);
    }
}

// ==========================================
// ADMIN AUTHENTICATION CONFIGURATION
// ==========================================

const SESSION_COOKIE = "psdawa_admin_session";
const SESSION_DURATION = 1 * 60 * 60; // 1 hour

const encoder = new TextEncoder();

// ==========================================
// BASE64 URL ENCODING
// ==========================================

function base64UrlEncode(bytes) {
    let binary = "";

    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }

    return btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");
}

function base64UrlDecode(value) {
    const base64 = value
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const padded = base64.padEnd(
        Math.ceil(base64.length / 4) * 4,
        "="
    );

    const binary = atob(padded);

    return Uint8Array.from(binary, (char) =>
        char.charCodeAt(0)
    );
}

// ==========================================
// SESSION SIGNING KEY
// ==========================================

async function getSigningKey(secret) {
    return crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        {
            name: "HMAC",
            hash: "SHA-256",
        },
        false,
        ["sign", "verify"]
    );
}

// ==========================================
// CREATE ADMIN SESSION
// ==========================================

async function createAdminSession(secret) {
    const payload = {
        role: "admin",
        exp: Math.floor(Date.now() / 1000) + SESSION_DURATION,
    };

    const payloadEncoded = base64UrlEncode(
        encoder.encode(JSON.stringify(payload))
    );

    const key = await getSigningKey(secret);

    const signature = await crypto.subtle.sign(
        "HMAC",
        key,
        encoder.encode(payloadEncoded)
    );

    return `${payloadEncoded}.${base64UrlEncode(
        new Uint8Array(signature)
    )}`;
}

// ==========================================
// VERIFY ADMIN SESSION
// ==========================================

async function verifyAdminSession(token, secret) {
    try {
        if (!token || !secret) {
            return false;
        }

        const parts = token.split(".");

        if (parts.length !== 2) {
            return false;
        }

        const [payloadEncoded, signatureEncoded] = parts;

        const key = await getSigningKey(secret);

        const validSignature = await crypto.subtle.verify(
            "HMAC",
            key,
            base64UrlDecode(signatureEncoded),
            encoder.encode(payloadEncoded)
        );

        if (!validSignature) {
            return false;
        }

        const payload = JSON.parse(
            new TextDecoder().decode(
                base64UrlDecode(payloadEncoded)
            )
        );

        return (
            payload.role === "admin" &&
            Number.isInteger(payload.exp) &&
            payload.exp > Math.floor(Date.now() / 1000)
        );

    } catch {
        return false;
    }
}

// ==========================================
// GET COOKIE
// ==========================================

function getCookie(request, name) {
    const cookieHeader = request.headers.get("Cookie") || "";

    const cookie = cookieHeader
        .split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith(`${name}=`));

    return cookie
        ? cookie.substring(name.length + 1)
        : null;
}

// ==========================================
// SESSION COOKIE
// ==========================================

function sessionCookie(token) {
    return [
        `${SESSION_COOKIE}=${token}`,
        "Path=/",
        "HttpOnly",
        "Secure",
        "SameSite=Strict",
        `Max-Age=${SESSION_DURATION}`,
    ].join("; ");
}

function clearSessionCookie() {
    return [
        `${SESSION_COOKIE}=`,
        "Path=/",
        "HttpOnly",
        "Secure",
        "SameSite=Strict",
        "Max-Age=0",
        "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    ].join("; ");
}

// ==========================================
// CONSTANT-TIME STRING COMPARISON
// ==========================================

function safeEqual(a, b) {
    const left = encoder.encode(a);
    const right = encoder.encode(b);

    if (left.length !== right.length) {
        return false;
    }

    let difference = 0;

    for (let i = 0; i < left.length; i++) {
        difference |= left[i] ^ right[i];
    }

    return difference === 0;
}

// ==========================================
// ADMIN LOGIN API
// ==========================================

async function handleAdminLogin(request, env) {

    if (
        !env.ADMIN_LOGIN_ID ||
        !env.ADMIN_PASSWORD ||
        !env.ADMIN_SESSION_SECRET
    ) {
        return jsonResponse({
            success: false,
            message: "Admin authentication is not configured.",
        }, 500);
    }

    const origin = request.headers.get("Origin");

    if (origin && origin !== new URL(request.url).origin) {
        return jsonResponse({
            success: false,
            message: "Invalid request origin.",
        }, 403);
    }

    const contentType = request.headers.get("Content-Type") || "";

    if (!contentType.toLowerCase().includes("application/json")) {
        return jsonResponse({
            success: false,
            message: "Content-Type must be application/json.",
        }, 415);
    }

    const contentLength = Number(
        request.headers.get("Content-Length") || 0
    );

    if (contentLength > 4096) {
        return jsonResponse({
            success: false,
            message: "Request body is too large.",
        }, 413);
    }

    try {
        const rawBody = await request.text();

        if (new TextEncoder().encode(rawBody).length > 4096) {
            return jsonResponse({
                success: false,
                message: "Request body is too large.",
            }, 413);
        }

        const data = JSON.parse(rawBody);

        if (!data || typeof data !== "object" || Array.isArray(data)) {
            return jsonResponse({
                success: false,
                message: "Invalid request data.",
            }, 400);
        }

        const loginId = typeof data.loginId === "string"
            ? data.loginId.trim()
            : "";

        const password = typeof data.password === "string"
            ? data.password
            : "";

        if (
            !loginId ||
            !password ||
            loginId.length > 150 ||
            password.length > 256
        ) {
            return jsonResponse({
                success: false,
                message: "Please enter a valid Login ID and password.",
            }, 400);
        }

        const validLogin =
            safeEqual(loginId, env.ADMIN_LOGIN_ID) &&
            safeEqual(password, env.ADMIN_PASSWORD);

        if (!validLogin) {
            return jsonResponse({
                success: false,
                message: "Invalid Login ID or password.",
            }, 401);
        }

        const token = await createAdminSession(
            env.ADMIN_SESSION_SECRET
        );

        return jsonResponse(
            { success: true, message: "Login successful." },
            200,
            {
                "Set-Cookie": sessionCookie(token),
            }
        );

    } catch (error) {
        console.error("Admin login error:", error);

        return jsonResponse({
            success: false,
            message: "Unable to process login request.",
        }, 400);
    }
}

// ==========================================
// CHECK ADMIN SESSION API
// ==========================================

async function handleAdminSession(request, env) {
    const token = getCookie(request, SESSION_COOKIE);

    const authenticated = await verifyAdminSession(
        token,
        env.ADMIN_SESSION_SECRET
    );

    return jsonResponse({
        success: true,
        authenticated,
    });
}

// ==========================================
// ADMIN LOGOUT API
// ==========================================

function handleAdminLogout() {
    return jsonResponse({
        success: true,
        message: "Logged out successfully.",
    }, 200, {
        "Set-Cookie": clearSessionCookie(),
    });
}

// ==========================================
// ADMIN GET CONTACT MESSAGES API
// ==========================================

async function handleAdminContactMessages(request, env) {

    // Verify admin session
    const token = getCookie(request, SESSION_COOKIE);

    const authenticated = await verifyAdminSession(
        token,
        env.ADMIN_SESSION_SECRET
    );

    if (!authenticated) {
        return jsonResponse({
            success: false,
            message: "Unauthorized. Please login again.",
        }, 401);
    }

    if (!env.PSDAWA_STORAGE) {
        return jsonResponse({
            success: false,
            message: "R2 storage is not configured.",
        }, 500);
    }

    try {
        const url = new URL(request.url);
        const cursor = url.searchParams.get("cursor");

        const listed = await env.PSDAWA_STORAGE.list({
            prefix: "contact-messages/",
            limit: 100,
            ...(cursor ? { cursor } : {}),
        });

        const messages = await Promise.all(
            listed.objects.map(async (object) => {
                try {
                    const storedObject =
                        await env.PSDAWA_STORAGE.get(object.key);

                    if (!storedObject) {
                        return null;
                    }

                    const record = await storedObject.json();

                    if (
                        !record ||
                        typeof record !== "object" ||
                        Array.isArray(record) ||
                        !record.id
                    ) {
                        return null;
                    }

                    return record;

                } catch (error) {
                    console.error(
                        "Contact record read error:",
                        object.key,
                        error
                    );

                    return null;
                }
            })
        );

        const validMessages = messages.filter(Boolean);

        validMessages.sort((a, b) => {
            return (
                new Date(b.submittedAt).getTime() -
                new Date(a.submittedAt).getTime()
            );
        });

        return jsonResponse({
            success: true,
            message: "Contact messages loaded successfully.",
            data: validMessages,
            cursor: listed.truncated ? listed.cursor : null,
            count: validMessages.length,
        });

    } catch (error) {
        console.error(
            "Admin contact messages API error:",
            error
        );

        return jsonResponse({
            success: false,
            message: "Unable to retrieve contact messages.",
        }, 500);
    }
}

// ==========================================
// MEMBERS STORAGE + VALIDATION
// ==========================================

const MEMBERS_FILE_KEY = "members/member.json";

async function readMembers(env) {
    if (!env.PSDAWA_STORAGE) {
        throw new Error("R2 storage is not configured.");
    }

    const object = await env.PSDAWA_STORAGE.get(MEMBERS_FILE_KEY);

    if (!object) {
        return [];
    }

    const contents = await object.text();

    if (!contents.trim()) {
        return [];
    }

    const members = JSON.parse(contents);

    if (!Array.isArray(members)) {
        throw new Error("Members storage data is invalid.");
    }

    return members;
}

async function saveMembers(env, members) {
    if (!env.PSDAWA_STORAGE) {
        throw new Error("R2 storage is not configured.");
    }

    await env.PSDAWA_STORAGE.put(
        MEMBERS_FILE_KEY,
        JSON.stringify(members, null, 2),
        {
            httpMetadata: {
                contentType: "application/json; charset=utf-8",
                cacheControl: "no-store",
            },
        }
    );
}

async function isMembersAdmin(request, env) {
    const token = getCookie(request, SESSION_COOKIE);

    return verifyAdminSession(token, env.ADMIN_SESSION_SECRET);
}

const validateMember = (data) => {
    const errors = {};

    const requiredFields = [
        "memberId",
        "nameHi",
        "nameEn",
        "designationHi",
        "designationEn",
        "districtHi",
        "districtEn",
        "phone",
    ];

    for (const field of requiredFields) {
        if (typeof data[field] !== "string" || !data[field].trim()) {
            errors[field] = `${field} is required.`;
        } else if (data[field].trim().length > 150) {
            errors[field] = `${field} must not exceed 150 characters.`;
        }
    }

    const phone = typeof data.phone === "string" ? data.phone.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim() : "";

    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
        errors.phone = "Please enter a valid 10-digit Indian mobile number.";
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Please enter a valid email address.";
    } else if (email.length > 150) {
        errors.email = "Email must not exceed 150 characters.";
    }

    const optionalLimits = {
        photo: 1000,
        bioHi: 2000,
        bioEn: 2000,
        fatherName: 150,
        block: 150,
        gramPanchayat: 150,
        joiningDate: 30,
    };

    for (const [field, limit] of Object.entries(optionalLimits)) {
        if (
            data[field] !== undefined &&
            data[field] !== null &&
            (typeof data[field] !== "string" || data[field].length > limit)
        ) {
            errors[field] = `${field} must be text and not exceed ${limit} characters.`;
        }
    }

    if (
        data.isActive !== undefined &&
        typeof data.isActive !== "boolean"
    ) {
        errors.isActive = "isActive must be true or false.";
    }

    return errors;
};

function normalizeMember(data, id) {
    return {
        id,
        memberId: data.memberId.trim(),
        nameHi: data.nameHi.trim(),
        nameEn: data.nameEn.trim(),
        designationHi: data.designationHi.trim(),
        designationEn: data.designationEn.trim(),
        districtHi: data.districtHi.trim(),
        districtEn: data.districtEn.trim(),
        phone: data.phone.trim(),
        photo: typeof data.photo === "string" ? data.photo.trim() : "",
        bioHi: typeof data.bioHi === "string" ? data.bioHi.trim() : "",
        bioEn: typeof data.bioEn === "string" ? data.bioEn.trim() : "",
        fatherName: typeof data.fatherName === "string" ? data.fatherName.trim() : "",
        email: typeof data.email === "string" ? data.email.trim() : "",
        block: typeof data.block === "string" ? data.block.trim() : "",
        gramPanchayat: typeof data.gramPanchayat === "string" ? data.gramPanchayat.trim() : "",
        joiningDate: typeof data.joiningDate === "string" ? data.joiningDate.trim() : "",
        isActive: data.isActive !== false,
    };
}

async function readMemberRequestBody(request) {
    const contentType = request.headers.get("Content-Type") || "";

    if (!contentType.toLowerCase().includes("application/json")) {
        return {
            error: jsonResponse({
                success: false,
                message: "Content-Type must be application/json.",
            }, 415),
        };
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);

    if (contentLength > MAX_BODY_SIZE) {
        return {
            error: jsonResponse({
                success: false,
                message: "Request body is too large.",
            }, 413),
        };
    }

    let rawBody;

    try {
        rawBody = await request.text();
    } catch {
        return {
            error: jsonResponse({
                success: false,
                message: "Unable to read request body.",
            }, 400),
        };
    }

    if (new TextEncoder().encode(rawBody).length > MAX_BODY_SIZE) {
        return {
            error: jsonResponse({
                success: false,
                message: "Request body is too large.",
            }, 413),
        };
    }

    let data;

    try {
        data = JSON.parse(rawBody);
    } catch {
        return {
            error: jsonResponse({
                success: false,
                message: "Invalid JSON request.",
            }, 400),
        };
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return {
            error: jsonResponse({
                success: false,
                message: "Invalid request data.",
            }, 400),
        };
    }

    return { data };
}

// ==========================================
// PUBLIC MEMBERS API
// ==========================================

async function handlePublicMembers(env) {
    try {
        const members = await readMembers(env);

        const activeMembers = members.filter(
            (member) => member.isActive === true
        );

        return jsonResponse({
            success: true,
            members: activeMembers,
        });

    } catch (error) {
        console.error("Public members read error:", error);

        return jsonResponse({
            success: false,
            message: "Unable to load members.",
        }, 500);
    }
}

// ==========================================
// ADMIN GET MEMBERS API
// ==========================================

async function handleAdminGetMembers(request, env) {
    if (!(await isMembersAdmin(request, env))) {
        return jsonResponse({
            success: false,
            message: "Unauthorized. Please login again.",
        }, 401);
    }

    try {
        const members = await readMembers(env);

        return jsonResponse({
            success: true,
            members,
        });

    } catch (error) {
        console.error("Admin members read error:", error);

        return jsonResponse({
            success: false,
            message: "Unable to load members.",
        }, 500);
    }
}

// ==========================================
// ADMIN ADD MEMBER API
// ==========================================

async function handleAddMember(request, env) {
    if (!(await isMembersAdmin(request, env))) {
        return jsonResponse({
            success: false,
            message: "Unauthorized. Please login again.",
        }, 401);
    }

    const { data, error: bodyError } = await readMemberRequestBody(request);

    if (bodyError) {
        return bodyError;
    }

    const errors = validateMember(data);

    if (Object.keys(errors).length > 0) {
        return jsonResponse({
            success: false,
            message: "Please correct the submitted member information.",
            errors,
        }, 400);
    }

    try {
        const members = await readMembers(env);

        const normalizedMemberId = data.memberId.trim().toLowerCase();

        const duplicate = members.some(
            (member) =>
                String(member.memberId || "").trim().toLowerCase() === normalizedMemberId
        );

        if (duplicate) {
            return jsonResponse({
                success: false,
                message: "This Member ID already exists.",
                errors: {
                    memberId: "Member ID already exists.",
                },
            }, 409);
        }

        const nextId = members.reduce((maximum, member) => {
            const currentId = Number(member.id);

            return Number.isFinite(currentId)
                ? Math.max(maximum, currentId)
                : maximum;
        }, 0) + 1;

        const newMember = normalizeMember(data, nextId);

        members.push(newMember);

        await saveMembers(env, members);

        return jsonResponse({
            success: true,
            message: "Member added successfully.",
            member: newMember,
            members,
        }, 201);

    } catch (error) {
        console.error("Add member storage error:", error);

        return jsonResponse({
            success: false,
            message: "Unable to save member. Please try again later.",
        }, 500);
    }
}

// ==========================================
// ADMIN UPDATE MEMBER API
// ==========================================

async function handleUpdateMember(request, env, memberId) {
    if (!(await isMembersAdmin(request, env))) {
        return jsonResponse({
            success: false,
            message: "Unauthorized. Please login again.",
        }, 401);
    }

    const { data, error: bodyError } = await readMemberRequestBody(request);

    if (bodyError) {
        return bodyError;
    }

    const errors = validateMember(data);

    if (Object.keys(errors).length > 0) {
        return jsonResponse({
            success: false,
            message: "Please correct the submitted member information.",
            errors,
        }, 400);
    }

    try {
        const members = await readMembers(env);

        const index = members.findIndex(
            (member) => String(member.id) === String(memberId)
        );

        if (index === -1) {
            return jsonResponse({
                success: false,
                message: "Member not found.",
            }, 404);
        }

        const normalizedMemberId = data.memberId.trim().toLowerCase();

        const duplicate = members.some(
            (member, memberIndex) =>
                memberIndex !== index &&
                String(member.memberId || "").trim().toLowerCase() === normalizedMemberId
        );

        if (duplicate) {
            return jsonResponse({
                success: false,
                message: "This Member ID already exists.",
                errors: {
                    memberId: "Member ID already exists.",
                },
            }, 409);
        }

        const updatedMember = normalizeMember(
            data,
            members[index].id
        );

        members[index] = updatedMember;

        await saveMembers(env, members);

        return jsonResponse({
            success: true,
            message: "Member updated successfully.",
            member: updatedMember,
            members,
        });

    } catch (error) {
        console.error("Update member storage error:", error);

        return jsonResponse({
            success: false,
            message: "Unable to update member. Please try again later.",
        }, 500);
    }
}

// ==========================================
// MAIN WORKER ROUTER
// ==========================================

export default {
    async fetch(request, env) {

        const url = new URL(request.url);
        const pathname = url.pathname;

        // ======================================
        // API HEALTH CHECK
        // ======================================

        if (pathname === "/api/health") {
            if (request.method !== "GET") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return jsonResponse({
                success: true,
                message: "PSDAWA API is running.",
                storageConfigured: Boolean(env.PSDAWA_STORAGE),
            });
        }

        // ======================================
        // CONTACT FORM API
        // ======================================

        if (pathname === "/api/contact") {
            if (request.method !== "POST") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return handleContact(request, env);
        }

        // ======================================
        // ADMIN LOGIN API
        // ======================================

        if (pathname === "/api/admin/login") {
            if (request.method !== "POST") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return handleAdminLogin(request, env);
        }

        // ======================================
        // ADMIN SESSION API
        // ======================================

        if (pathname === "/api/admin/session") {
            if (request.method !== "GET") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return handleAdminSession(request, env);
        }

        // ======================================
        // ADMIN LOGOUT API
        // ======================================

        if (pathname === "/api/admin/logout") {
            if (request.method !== "POST") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return handleAdminLogout();
        }

        // ======================================
        // ADMIN CONTACT MESSAGES API
        // ======================================

        if (pathname === "/api/admin/contact-messages") {
            if (request.method !== "GET") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return handleAdminContactMessages(request, env);
        }

        // ======================================
        // PUBLIC MEMBERS API
        // ======================================

        if (pathname === "/api/members") {
            if (request.method !== "GET") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return handlePublicMembers(env);
        }

        // ======================================
        // ADMIN MEMBERS API
        // ======================================

        if (pathname === "/api/admin/members") {

            if (request.method === "GET") {
                return handleAdminGetMembers(request, env);
            }

            if (request.method === "POST") {
                return handleAddMember(request, env);
            }

            return jsonResponse({
                success: false,
                message: "Method not allowed.",
            }, 405);
        }

        // ======================================
        // ADMIN UPDATE MEMBER API
        // ======================================

        const updateMemberMatch = pathname.match(
            /^\/api\/admin\/members\/([^/]+)$/
        );

        if (updateMemberMatch) {
            if (request.method !== "PUT") {
                return jsonResponse({
                    success: false,
                    message: "Method not allowed.",
                }, 405);
            }

            return handleUpdateMember(
                request,
                env,
                decodeURIComponent(updateMemberMatch[1])
            );
        }

        // ======================================
        // UNKNOWN API ENDPOINT
        // ======================================

        if (pathname.startsWith("/api/")) {
            return jsonResponse({
                success: false,
                message: "API endpoint not found.",
            }, 404);
        }

        // ======================================
        // REACT / VITE STATIC ASSETS
        // ======================================

        if (env.ASSETS) {
            return env.ASSETS.fetch(request);
        }

        return new Response(
            "Static assets binding is not configured.",
            { status: 500 }
        );
    },
};
