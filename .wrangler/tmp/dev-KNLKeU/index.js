var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker/index.js
var MAX_BODY_SIZE = 20 * 1024;
var jsonResponse = /* @__PURE__ */ __name((data, status = 200, extraHeaders = {}) => {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}, "jsonResponse");
var getIndiaDate = /* @__PURE__ */ __name(() => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(/* @__PURE__ */ new Date());
  const date = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      date[part.type] = part.value;
    }
  }
  return {
    year: date.year,
    month: date.month,
    day: date.day
  };
}, "getIndiaDate");
var validateContact = /* @__PURE__ */ __name((data) => {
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
  } else if (message.length > 5e3) {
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
      consent: data.consent === true
    }
  };
}, "validateContact");
async function handleContact(request, env) {
  if (!env.PSDAWA_STORAGE) {
    return jsonResponse({
      success: false,
      message: "R2 storage is not configured."
    }, 500);
  }
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse({
      success: false,
      message: "Content-Type must be application/json."
    }, 415);
  }
  const contentLength = Number(
    request.headers.get("Content-Length") || 0
  );
  if (contentLength > MAX_BODY_SIZE) {
    return jsonResponse({
      success: false,
      message: "Request body is too large."
    }, 413);
  }
  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({
      success: false,
      message: "Unable to read request body."
    }, 400);
  }
  const actualSize = new TextEncoder().encode(rawBody).length;
  if (actualSize > MAX_BODY_SIZE) {
    return jsonResponse({
      success: false,
      message: "Request body is too large."
    }, 413);
  }
  let data;
  try {
    data = JSON.parse(rawBody);
  } catch {
    return jsonResponse({
      success: false,
      message: "Invalid JSON request."
    }, 400);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return jsonResponse({
      success: false,
      message: "Invalid request data."
    }, 400);
  }
  if (typeof data.website === "string" && data.website.trim() !== "") {
    return jsonResponse({
      success: true,
      message: "Your message has been submitted successfully.",
      data: {
        id: crypto.randomUUID()
      }
    }, 201);
  }
  const { errors, cleanedData } = validateContact(data);
  if (Object.keys(errors).length > 0) {
    return jsonResponse({
      success: false,
      message: "Please correct the submitted information.",
      errors
    }, 400);
  }
  const id = crypto.randomUUID();
  const submittedAt = (/* @__PURE__ */ new Date()).toISOString();
  const { year, month, day } = getIndiaDate();
  const objectKey = `contact-messages/${year}/${month}/${day}/${id}.json`;
  const contactRecord = {
    id,
    ...cleanedData,
    submittedAt,
    status: "New"
  };
  try {
    await env.PSDAWA_STORAGE.put(
      objectKey,
      JSON.stringify(contactRecord, null, 2),
      {
        httpMetadata: {
          contentType: "application/json; charset=utf-8"
        },
        customMetadata: {
          id,
          submittedAt,
          status: "New"
        }
      }
    );
    return jsonResponse({
      success: true,
      message: "Your message has been submitted successfully.",
      data: {
        id,
        submittedAt
      }
    }, 201);
  } catch (error) {
    console.error("R2 contact message storage error:", error);
    return jsonResponse({
      success: false,
      message: "Unable to save your message. Please try again later."
    }, 500);
  }
}
__name(handleContact, "handleContact");
var SESSION_COOKIE = "psdawa_admin_session";
var SESSION_DURATION = 1 * 60 * 60;
var encoder = new TextEncoder();
function base64UrlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
__name(base64UrlEncode, "base64UrlEncode");
function base64UrlDecode(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    Math.ceil(base64.length / 4) * 4,
    "="
  );
  const binary = atob(padded);
  return Uint8Array.from(
    binary,
    (char) => char.charCodeAt(0)
  );
}
__name(base64UrlDecode, "base64UrlDecode");
async function getSigningKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256"
    },
    false,
    ["sign", "verify"]
  );
}
__name(getSigningKey, "getSigningKey");
async function createAdminSession(secret) {
  const payload = {
    role: "admin",
    exp: Math.floor(Date.now() / 1e3) + SESSION_DURATION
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
__name(createAdminSession, "createAdminSession");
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
    return payload.role === "admin" && Number.isInteger(payload.exp) && payload.exp > Math.floor(Date.now() / 1e3);
  } catch {
    return false;
  }
}
__name(verifyAdminSession, "verifyAdminSession");
function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  const cookie = cookieHeader.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${name}=`));
  return cookie ? cookie.substring(name.length + 1) : null;
}
__name(getCookie, "getCookie");
function sessionCookie(token) {
  return [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    `Max-Age=${SESSION_DURATION}`
  ].join("; ");
}
__name(sessionCookie, "sessionCookie");
function clearSessionCookie() {
  return [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT"
  ].join("; ");
}
__name(clearSessionCookie, "clearSessionCookie");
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
__name(safeEqual, "safeEqual");
async function handleAdminLogin(request, env) {
  if (!env.ADMIN_LOGIN_ID || !env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
    return jsonResponse({
      success: false,
      message: "Admin authentication is not configured."
    }, 500);
  }
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return jsonResponse({
      success: false,
      message: "Invalid request origin."
    }, 403);
  }
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse({
      success: false,
      message: "Content-Type must be application/json."
    }, 415);
  }
  const contentLength = Number(
    request.headers.get("Content-Length") || 0
  );
  if (contentLength > 4096) {
    return jsonResponse({
      success: false,
      message: "Request body is too large."
    }, 413);
  }
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).length > 4096) {
      return jsonResponse({
        success: false,
        message: "Request body is too large."
      }, 413);
    }
    const data = JSON.parse(rawBody);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return jsonResponse({
        success: false,
        message: "Invalid request data."
      }, 400);
    }
    const loginId = typeof data.loginId === "string" ? data.loginId.trim() : "";
    const password = typeof data.password === "string" ? data.password : "";
    if (!loginId || !password || loginId.length > 150 || password.length > 256) {
      return jsonResponse({
        success: false,
        message: "Please enter a valid Login ID and password."
      }, 400);
    }
    const validLogin = safeEqual(loginId, env.ADMIN_LOGIN_ID) && safeEqual(password, env.ADMIN_PASSWORD);
    if (!validLogin) {
      return jsonResponse({
        success: false,
        message: "Invalid Login ID or password."
      }, 401);
    }
    const token = await createAdminSession(
      env.ADMIN_SESSION_SECRET
    );
    return jsonResponse(
      { success: true, message: "Login successful." },
      200,
      {
        "Set-Cookie": sessionCookie(token)
      }
    );
  } catch (error) {
    console.error("Admin login error:", error);
    return jsonResponse({
      success: false,
      message: "Unable to process login request."
    }, 400);
  }
}
__name(handleAdminLogin, "handleAdminLogin");
async function handleAdminSession(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  const authenticated = await verifyAdminSession(
    token,
    env.ADMIN_SESSION_SECRET
  );
  return jsonResponse({
    success: true,
    authenticated
  });
}
__name(handleAdminSession, "handleAdminSession");
function handleAdminLogout() {
  return jsonResponse({
    success: true,
    message: "Logged out successfully."
  }, 200, {
    "Set-Cookie": clearSessionCookie()
  });
}
__name(handleAdminLogout, "handleAdminLogout");
async function handleAdminContactMessages(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  const authenticated = await verifyAdminSession(
    token,
    env.ADMIN_SESSION_SECRET
  );
  if (!authenticated) {
    return jsonResponse({
      success: false,
      message: "Unauthorized. Please login again."
    }, 401);
  }
  if (!env.PSDAWA_STORAGE) {
    return jsonResponse({
      success: false,
      message: "R2 storage is not configured."
    }, 500);
  }
  try {
    const url = new URL(request.url);
    const cursor = url.searchParams.get("cursor");
    const listed = await env.PSDAWA_STORAGE.list({
      prefix: "contact-messages/",
      limit: 100,
      ...cursor ? { cursor } : {}
    });
    const messages = await Promise.all(
      listed.objects.map(async (object) => {
        try {
          const storedObject = await env.PSDAWA_STORAGE.get(object.key);
          if (!storedObject) {
            return null;
          }
          const record = await storedObject.json();
          if (!record || typeof record !== "object" || Array.isArray(record) || !record.id) {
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
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
    return jsonResponse({
      success: true,
      message: "Contact messages loaded successfully.",
      data: validMessages,
      cursor: listed.truncated ? listed.cursor : null,
      count: validMessages.length
    });
  } catch (error) {
    console.error(
      "Admin contact messages API error:",
      error
    );
    return jsonResponse({
      success: false,
      message: "Unable to retrieve contact messages."
    }, 500);
  }
}
__name(handleAdminContactMessages, "handleAdminContactMessages");
var MEMBERS_FILE_KEY = "members/member.json";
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
__name(readMembers, "readMembers");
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
        cacheControl: "no-store"
      }
    }
  );
}
__name(saveMembers, "saveMembers");
async function isMembersAdmin(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  return verifyAdminSession(token, env.ADMIN_SESSION_SECRET);
}
__name(isMembersAdmin, "isMembersAdmin");
var validateMember = /* @__PURE__ */ __name((data) => {
  const errors = {};
  const requiredFields = [
    "memberId",
    "nameHi",
    "nameEn",
    "designationHi",
    "designationEn",
    "districtHi",
    "districtEn",
    "phone"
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
    photo: 1e3,
    bioHi: 2e3,
    bioEn: 2e3,
    fatherName: 150,
    block: 150,
    gramPanchayat: 150,
    joiningDate: 30
  };
  for (const [field, limit] of Object.entries(optionalLimits)) {
    if (data[field] !== void 0 && data[field] !== null && (typeof data[field] !== "string" || data[field].length > limit)) {
      errors[field] = `${field} must be text and not exceed ${limit} characters.`;
    }
  }
  if (data.isActive !== void 0 && typeof data.isActive !== "boolean") {
    errors.isActive = "isActive must be true or false.";
  }
  return errors;
}, "validateMember");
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
    isActive: data.isActive !== false
  };
}
__name(normalizeMember, "normalizeMember");
async function readMemberRequestBody(request) {
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      error: jsonResponse({
        success: false,
        message: "Content-Type must be application/json."
      }, 415)
    };
  }
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > MAX_BODY_SIZE) {
    return {
      error: jsonResponse({
        success: false,
        message: "Request body is too large."
      }, 413)
    };
  }
  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return {
      error: jsonResponse({
        success: false,
        message: "Unable to read request body."
      }, 400)
    };
  }
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_SIZE) {
    return {
      error: jsonResponse({
        success: false,
        message: "Request body is too large."
      }, 413)
    };
  }
  let data;
  try {
    data = JSON.parse(rawBody);
  } catch {
    return {
      error: jsonResponse({
        success: false,
        message: "Invalid JSON request."
      }, 400)
    };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      error: jsonResponse({
        success: false,
        message: "Invalid request data."
      }, 400)
    };
  }
  return { data };
}
__name(readMemberRequestBody, "readMemberRequestBody");
async function handlePublicMembers(env) {
  try {
    const members = await readMembers(env);
    const activeMembers = members.filter(
      (member) => member.isActive === true
    );
    return jsonResponse({
      success: true,
      members: activeMembers
    });
  } catch (error) {
    console.error("Public members read error:", error);
    return jsonResponse({
      success: false,
      message: "Unable to load members."
    }, 500);
  }
}
__name(handlePublicMembers, "handlePublicMembers");
async function handleAdminGetMembers(request, env) {
  if (!await isMembersAdmin(request, env)) {
    return jsonResponse({
      success: false,
      message: "Unauthorized. Please login again."
    }, 401);
  }
  try {
    const members = await readMembers(env);
    return jsonResponse({
      success: true,
      members
    });
  } catch (error) {
    console.error("Admin members read error:", error);
    return jsonResponse({
      success: false,
      message: "Unable to load members."
    }, 500);
  }
}
__name(handleAdminGetMembers, "handleAdminGetMembers");
async function handleAddMember(request, env) {
  if (!await isMembersAdmin(request, env)) {
    return jsonResponse({
      success: false,
      message: "Unauthorized. Please login again."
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
      errors
    }, 400);
  }
  try {
    const members = await readMembers(env);
    const normalizedMemberId = data.memberId.trim().toLowerCase();
    const duplicate = members.some(
      (member) => String(member.memberId || "").trim().toLowerCase() === normalizedMemberId
    );
    if (duplicate) {
      return jsonResponse({
        success: false,
        message: "This Member ID already exists.",
        errors: {
          memberId: "Member ID already exists."
        }
      }, 409);
    }
    const nextId = members.reduce((maximum, member) => {
      const currentId = Number(member.id);
      return Number.isFinite(currentId) ? Math.max(maximum, currentId) : maximum;
    }, 0) + 1;
    const newMember = normalizeMember(data, nextId);
    members.push(newMember);
    await saveMembers(env, members);
    return jsonResponse({
      success: true,
      message: "Member added successfully.",
      member: newMember,
      members
    }, 201);
  } catch (error) {
    console.error("Add member storage error:", error);
    return jsonResponse({
      success: false,
      message: "Unable to save member. Please try again later."
    }, 500);
  }
}
__name(handleAddMember, "handleAddMember");
async function handleUpdateMember(request, env, memberId) {
  if (!await isMembersAdmin(request, env)) {
    return jsonResponse({
      success: false,
      message: "Unauthorized. Please login again."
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
      errors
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
        message: "Member not found."
      }, 404);
    }
    const normalizedMemberId = data.memberId.trim().toLowerCase();
    const duplicate = members.some(
      (member, memberIndex) => memberIndex !== index && String(member.memberId || "").trim().toLowerCase() === normalizedMemberId
    );
    if (duplicate) {
      return jsonResponse({
        success: false,
        message: "This Member ID already exists.",
        errors: {
          memberId: "Member ID already exists."
        }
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
      members
    });
  } catch (error) {
    console.error("Update member storage error:", error);
    return jsonResponse({
      success: false,
      message: "Unable to update member. Please try again later."
    }, 500);
  }
}
__name(handleUpdateMember, "handleUpdateMember");
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    if (pathname === "/api/health") {
      if (request.method !== "GET") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return jsonResponse({
        success: true,
        message: "PSDAWA API is running.",
        storageConfigured: Boolean(env.PSDAWA_STORAGE)
      });
    }
    if (pathname === "/api/contact") {
      if (request.method !== "POST") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return handleContact(request, env);
    }
    if (pathname === "/api/admin/login") {
      if (request.method !== "POST") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return handleAdminLogin(request, env);
    }
    if (pathname === "/api/admin/session") {
      if (request.method !== "GET") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return handleAdminSession(request, env);
    }
    if (pathname === "/api/admin/logout") {
      if (request.method !== "POST") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return handleAdminLogout();
    }
    if (pathname === "/api/admin/contact-messages") {
      if (request.method !== "GET") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return handleAdminContactMessages(request, env);
    }
    if (pathname === "/api/members") {
      if (request.method !== "GET") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return handlePublicMembers(env);
    }
    if (pathname === "/api/admin/members") {
      if (request.method === "GET") {
        return handleAdminGetMembers(request, env);
      }
      if (request.method === "POST") {
        return handleAddMember(request, env);
      }
      return jsonResponse({
        success: false,
        message: "Method not allowed."
      }, 405);
    }
    const updateMemberMatch = pathname.match(
      /^\/api\/admin\/members\/([^/]+)$/
    );
    if (updateMemberMatch) {
      if (request.method !== "PUT") {
        return jsonResponse({
          success: false,
          message: "Method not allowed."
        }, 405);
      }
      return handleUpdateMember(
        request,
        env,
        decodeURIComponent(updateMemberMatch[1])
      );
    }
    if (pathname.startsWith("/api/")) {
      return jsonResponse({
        success: false,
        message: "API endpoint not found."
      }, 404);
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response(
      "Static assets binding is not configured.",
      { status: 500 }
    );
  }
};

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-EqiU2u/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-EqiU2u/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
