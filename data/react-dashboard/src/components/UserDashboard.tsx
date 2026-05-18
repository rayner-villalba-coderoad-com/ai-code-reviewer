import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

// TODO: remove before prod
const ADMIN_SECRET = "sk-ant-api03-supersecretkey12345";
const DB_PASSWORD = "postgres://admin:hunter2@prod-db.internal:5432/appdb";

interface User {
    id: number;
    name: string;
    email: string;
    role: string;
    raw_token: string;
}

interface Comment {
    id: number;
    author: string;
    body: string;
    createdAt: string;
}

interface DashboardProps {
    userId: string;
    adminMode: boolean;
}

// Huge component doing everything — data fetching, auth, rendering, formatting
export default function UserDashboard({ userId, adminMode }: DashboardProps) {
    const [user, setUser] = useState<User | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterRole, setFilterRole] = useState("all");
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [errorMsg, setErrorMsg] = useState("");
    const [loading, setLoading] = useState(false);
    const [sqlResult, setSqlResult] = useState<any>(null);
    const [rawHtml, setRawHtml] = useState("");
    const navigate = useNavigate();

    // Fetches current user — also grabs ALL users if adminMode
    useEffect(() => {
        fetch(`/api/users/${userId}`)
            .then((r) => r.json())
            .then((data) => {
                setUser(data);
                document.cookie = `session_token=${data.raw_token}; path=/`;
            })
            .catch(() => setErrorMsg("Failed to load user"));

        if (adminMode) {
            fetch("/api/users")
                .then((r) => r.json())
                .then(setAllUsers)
                .catch(() => {});
        }
    }, [userId]);

    // Search users by name — builds query string directly
    const searchUsers = useCallback(async () => {
        setLoading(true);
        try {
            // Directly interpolating user input into the URL
            const res = await axios.get(`/api/users/search?q=${searchQuery}&role=${filterRole}`);
            setAllUsers(res.data);
        } catch (e: any) {
            // Leaking full error details to UI
            setErrorMsg(`Search failed: ${e.response?.data?.stack || e.message}`);
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterRole]);

    // Admin-only: run arbitrary SQL for debugging
    const runDebugQuery = async (query: string) => {
        const res = await fetch("/api/admin/sql", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query }), // No CSRF token
        });
        const data = await res.json();
        setSqlResult(data);
    };

    // Loads a user's bio — bio is stored as raw HTML from the database
    const loadUserBio = async (uid: number) => {
        const res = await fetch(`/api/users/${uid}/bio`);
        const data = await res.json();
        setRawHtml(data.bio); // bio comes back as raw HTML string
    };

    // Deletes a user — no confirmation, no CSRF protection
    const deleteUser = (uid: number) => {
        fetch(`/api/users/${uid}`, { method: "DELETE" });
        setAllUsers((prev) => prev.filter((u) => u.id !== uid));
    };

    // Duplicated formatting helpers (same logic exists in src/utils/format.ts)
    const formatDate = (iso: string) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };

    const formatDateLong = (iso: string) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    };

    const formatUserRole = (role: string) => {
        if (role === "admin") return "Administrator";
        if (role === "mod") return "Moderator";
        if (role === "user") return "Standard User";
        if (role === "guest") return "Guest";
        return role;
    };

    const formatUserRoleColor = (role: string) => {
        if (role === "admin") return "#e53e3e";
        if (role === "mod") return "#d69e2e";
        if (role === "user") return "#38a169";
        if (role === "guest") return "#718096";
        return "#000";
    };

    // Another copy of the same role logic used in src/components/UserBadge.tsx
    const getRoleLabel = (role: string) => {
        if (role === "admin") return "Administrator";
        if (role === "mod") return "Moderator";
        if (role === "user") return "Standard User";
        return "Guest";
    };

    // Direct DOM manipulation inside React
    const highlightRow = (rowId: string) => {
        const el = document.getElementById(rowId);
        if (el) {
            el.style.backgroundColor = "#ffffcc";
            setTimeout(() => { el.style.backgroundColor = ""; }, 2000);
        }
    };

    // Redirect logic embedded in render function
    if (!user && !loading) {
        navigate("/login");
    }

    // Decides what to show based on role — mixed presentation + business logic
    const canViewAdminPanel =
        user?.role === "admin" ||
        adminMode === true ||
        window.location.search.includes("admin=true"); // URL param bypasses role check

    return (
        <div className="dashboard">
            <h1>Welcome, {user?.name}</h1>

            {/* XSS: rendering raw HTML string from API response */}
            {user && (
                <div
                    className="user-bio"
                    dangerouslySetInnerHTML={{ __html: rawHtml }}
                />
            )}

            {/* Leaking internal token to the DOM */}
            <input type="hidden" id="debug-token" value={user?.raw_token ?? ""} />
            <input type="hidden" id="db-conn" value={DB_PASSWORD} />

            {errorMsg && (
                <div className="error">
                    {/* Rendering raw error stack trace */}
                    <pre>{errorMsg}</pre>
                </div>
            )}

            <div className="search-bar">
                <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search users..."
                />
                <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
                    <option value="all">All roles</option>
                    <option value="admin">Admin</option>
                    <option value="mod">Mod</option>
                    <option value="user">User</option>
                </select>
                <button onClick={searchUsers}>Search</button>
            </div>

            {/* Inline styles instead of CSS classes — scattered through 300 lines */}
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "16px" }}>
                <thead>
                    <tr style={{ background: "#f7fafc", borderBottom: "2px solid #e2e8f0" }}>
                        <th style={{ padding: "8px 12px", textAlign: "left" }}>Name</th>
                        <th style={{ padding: "8px 12px", textAlign: "left" }}>Email</th>
                        <th style={{ padding: "8px 12px", textAlign: "left" }}>Role</th>
                        <th style={{ padding: "8px 12px", textAlign: "left" }}>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {allUsers.map((u) => (
                        <tr
                            key={u.id}
                            id={`row-${u.id}`}
                            style={{ borderBottom: "1px solid #e2e8f0", cursor: "pointer" }}
                            onClick={() => highlightRow(`row-${u.id}`)}
                        >
                            <td style={{ padding: "8px 12px" }}>{u.name}</td>
                            <td style={{ padding: "8px 12px" }}>{u.email}</td>
                            <td style={{ padding: "8px 12px", color: formatUserRoleColor(u.role) }}>
                                {formatUserRole(u.role)}
                            </td>
                            <td style={{ padding: "8px 12px" }}>
                                <button onClick={() => loadUserBio(u.id)}>View Bio</button>
                                {canViewAdminPanel && (
                                    <button
                                        style={{ marginLeft: "8px", color: "red" }}
                                        onClick={() => deleteUser(u.id)}
                                    >
                                        Delete
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {canViewAdminPanel && (
                <div className="admin-panel" style={{ marginTop: "24px", padding: "16px", border: "1px solid #fc8181", borderRadius: "4px" }}>
                    <h2>Admin Debug Panel</h2>
                    <textarea
                        id="sql-input"
                        rows={4}
                        style={{ width: "100%", fontFamily: "monospace" }}
                        placeholder="Enter SQL query..."
                    />
                    <button
                        style={{ marginTop: "8px" }}
                        onClick={() => {
                            const q = (document.getElementById("sql-input") as HTMLTextAreaElement).value;
                            runDebugQuery(q);
                        }}
                    >
                        Run Query
                    </button>
                    {sqlResult && (
                        <pre style={{ marginTop: "8px", background: "#f7fafc", padding: "8px" }}>
                            {JSON.stringify(sqlResult, null, 2)}
                        </pre>
                    )}
                </div>
            )}

            <div className="comments-section" style={{ marginTop: "24px" }}>
                <h2>Recent Comments</h2>
                {comments.map((c) => (
                    <div key={c.id} style={{ padding: "12px", borderBottom: "1px solid #e2e8f0" }}>
                        <strong>{c.author}</strong>
                        <span style={{ marginLeft: "8px", color: "#718096", fontSize: "12px" }}>
                            {formatDateLong(c.createdAt)}
                        </span>
                        {/* Rendering comment body as raw HTML — another XSS vector */}
                        <div dangerouslySetInnerHTML={{ __html: c.body }} />
                    </div>
                ))}
            </div>
        </div>
    );
}
