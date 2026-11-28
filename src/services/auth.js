
const parseResponse = async (response) => {
    const text = await response.text();

    let result = {};

    if (text) {
        try {
            result = JSON.parse(text);
        } catch {
            throw new Error(
                `Server returned an invalid response. HTTP ${response.status}`
            );
        }
    }

    if (!response.ok) {
        throw new Error(
            result.message || `Request failed. HTTP ${response.status}`
        );
    }

    return result;
};

export const adminLogin = async (loginId, password) => {
    try {
        const response = await fetch("/api/admin/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
                loginId: loginId.trim(),
                password,
            }),
        });

        return await parseResponse(response);
    } catch (error) {
        throw new Error(
            error.message || "Unable to connect to the server."
        );
    }
};

export const checkAdminSession = async () => {
    const response = await fetch("/api/admin/session", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
    });

    return await parseResponse(response);
};

export const adminLogout = async () => {
    const response = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include",
    });

    return await parseResponse(response);
};
