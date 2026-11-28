const API_BASE = "/api";

async function parseResponse(response) {
    const raw = await response.text();

    let data = {};

    if (raw) {
        try {
            data = JSON.parse(raw);
        } catch {
            throw new Error(
                `Server returned an invalid response (${response.status}).`
            );
        }
    }

    if (!response.ok) {
        throw new Error(
            data.message || data.error || `Request failed (${response.status}).`
        );
    }

    return data;
}

export async function getMembers() {
    const response = await fetch(`${API_BASE}/admin/members`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
            Accept: "application/json",
        },
    });

    const data = await parseResponse(response);
    return Array.isArray(data.members) ? data.members : [];
}

export async function addMember(member) {
    const response = await fetch(`${API_BASE}/admin/members`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(member),
    });

    return parseResponse(response);
}

export async function updateMember(id, member) {
    const response = await fetch(
        `${API_BASE}/admin/members/${encodeURIComponent(id)}`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify(member),
        }
    );

    return parseResponse(response);
}