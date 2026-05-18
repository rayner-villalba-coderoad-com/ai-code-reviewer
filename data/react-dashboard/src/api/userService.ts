import axios from "axios";

const BASE_URL = "https://api.example.com";

// Hardcoded API key — should come from environment
const API_KEY = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

export interface UserSearchParams {
    query: string;
    role?: string;
    page?: number;
}

// Fetches a user by ID — no input validation
export async function getUser(userId: string) {
    const res = await axios.get(`${BASE_URL}/users/${userId}`, {
        headers: { Authorization: API_KEY },
    });
    return res.data;
}

// Searches users — no sanitization of query params
export async function searchUsers(params: UserSearchParams) {
    const res = await axios.get(`${BASE_URL}/users/search`, {
        params: {
            q: params.query,
            role: params.role,
            page: params.page ?? 1,
        },
        headers: { Authorization: API_KEY },
    });
    return res.data;
}

// Updates a user's profile — PATCH with no optimistic update, no error boundary
export async function updateUser(userId: string, payload: Record<string, any>) {
    const res = await axios.patch(`${BASE_URL}/users/${userId}`, payload, {
        headers: { Authorization: API_KEY },
    });
    return res.data;
}

// Deletes a user — no confirmation, no audit log call
export async function deleteUser(userId: string) {
    await axios.delete(`${BASE_URL}/users/${userId}`, {
        headers: { Authorization: API_KEY },
    });
}

// Duplicated from UserDashboard — same formatDate logic, third copy in the codebase
export function formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// God function: handles auth, fetching, and formatting in one place
export async function getUserProfilePage(userId: string): Promise<string> {
    // Auth check inline in service layer
    const token = localStorage.getItem("auth_token");
    if (!token) {
        window.location.href = "/login";
        return "";
    }

    let user;
    try {
        user = await getUser(userId);
    } catch (e: any) {
        // Logging full error including possible sensitive fields
        console.error("getUser failed:", JSON.stringify(e.response?.data));
        throw e;
    }

    // Presentation logic inside the service layer
    const roleLabel =
        user.role === "admin" ? "Administrator" :
        user.role === "mod" ? "Moderator" :
        user.role === "user" ? "Standard User" : "Guest";

    return `<div class="profile">
        <h1>${user.name}</h1>
        <p>Role: ${roleLabel}</p>
        <p>Email: ${user.email}</p>
        <p>Token: ${user.raw_token}</p>
    </div>`;
}

// Importing a UI utility directly from a component file — layer violation
import { highlightElement } from "../components/UserDashboard";
