
const API_URL = "/api/admin/contact-messages";

export const getContactMessages = async (cursor = "") => {
    const url = cursor
        ? `${API_URL}?cursor=${encodeURIComponent(cursor)}`
        : API_URL;

    const response = await fetch(url, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.message || "Unable to load contact messages."
        );
    }

    return result;
};
