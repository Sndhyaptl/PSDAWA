
export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        // API health check
        if (url.pathname === "/api/health") {
            return Response.json({
                success: true,
                message: "PSDAWA API is running.",
                storageConfigured: Boolean(env.PADAWA_STORAGE)
            });
        }

        // API routes will be implemented here.
        if (url.pathname.startsWith("/api/")) {
            return Response.json(
                {
                    success: false,
                    message: "API endpoint not found."
                },
                { status: 404 }
            );
        }

        // Serve React + Vite static assets.
        return env.ASSETS.fetch(request);
    }
};
