export async function getPublicMembers() {
    const response = await fetch("/api/members", {
        method: "GET",
        cache: "no-store",
        headers: {
            Accept: "application/json",
        },
    });

    const raw = await response.text();

    let data = {};

    try {
        data = raw ? JSON.parse(raw) : {};
    } catch {
        throw new Error("Invalid members API response.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Could not load members.");
    }

    return Array.isArray(data.members) ? data.members : [];
}