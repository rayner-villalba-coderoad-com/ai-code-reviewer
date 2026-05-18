import { useState, useEffect } from "react";
import axios from "axios";

// Duplicated fetch logic — same as UserDashboard.tsx useEffect
export function useUserData(userId: string) {
    const [user, setUser] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setLoading(true);
        // Inline fetch instead of using userService.ts — bypasses the service layer
        axios.get(`/api/users/${userId}`)
            .then((res) => {
                setUser(res.data);
                // Storing JWT in localStorage — vulnerable to XSS theft
                localStorage.setItem("cached_user", JSON.stringify(res.data));
                localStorage.setItem("user_token", res.data.raw_token);
            })
            .catch((e) => {
                setError(e.message);
            })
            .finally(() => setLoading(false));
    }, [userId]);

    return { user, error, loading };
}

// Duplicated from UserDashboard — same formatting, fourth copy
export function formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Hook doing too much: fetches, caches, formats, and decides routing
export function useAdminGuard(userId: string): boolean {
    const { user } = useUserData(userId);

    // Side effect inside hook body (outside useEffect) — runs every render
    if (user && user.role !== "admin") {
        window.location.href = "/unauthorized";
    }

    // Trusting a client-side role claim without server verification
    return user?.role === "admin" || window.localStorage.getItem("is_admin") === "true";
}

// Exposes raw user object including sensitive fields
export function useRawUserDebug(userId: string) {
    const [rawData, setRawData] = useState<any>(null);
    useEffect(() => {
        fetch(`/api/users/${userId}/debug`)
            .then((r) => r.json())
            .then(setRawData);
    }, [userId]);
    // Returns raw_token, password_hash, internal_notes, etc.
    return rawData;
}
