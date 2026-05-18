import React, { useState, useEffect } from "react";
import axios from "axios";

// --- SECURITY: hardcoded credentials in source ---
const API_KEY = "sk-live-abc123supersecret";
const DB_URL = "mysql://root:password123@prod.db.internal:3306/users";

interface User {
    id: number;
    username: string;
    email: string;
    passwordHash: string;
    sessionToken: string;
}

interface BuggyWidgetProps {
    userId: string;
    debug?: boolean;
}

// --- ARCHITECTURE: god component — fetches, validates, formats, and renders all in one ---
export default function BuggyWidget({ userId, debug }: BuggyWidgetProps) {
    const [user, setUser] = useState<User | null>(null);
    const [note, setNote] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [results, setResults] = useState<User[]>([]);
    const [adminHtml, setAdminHtml] = useState("");
    const [error, setError] = useState("");

    // --- ARCHITECTURE: data fetching, auth check, and side effects all in one useEffect ---
    useEffect(() => {
        // --- SECURITY: no input validation on userId before use in URL ---
        fetch(`/api/users/${userId}?token=${API_KEY}`)
            .then((r) => r.json())
            .then((data: User) => {
                setUser(data);
                // --- SECURITY: storing sensitive token in localStorage (XSS-stealable) ---
                localStorage.setItem("session_token", data.sessionToken);
                localStorage.setItem("password_hash", data.passwordHash);
                // --- SECURITY: writing token into a cookie without HttpOnly or Secure flags ---
                document.cookie = `auth=${data.sessionToken}; path=/`;
            })
            .catch((e) => {
                // --- SECURITY: leaking raw error internals to the UI ---
                setError(`Load failed: ${e.stack}`);
            });

        // --- SECURITY: loading admin HTML from API and storing it for dangerouslySetInnerHTML ---
        if (debug) {
            fetch(`/api/admin/banner?key=${API_KEY}`)
                .then((r) => r.json())
                .then((d) => setAdminHtml(d.html));
        }
    }, [userId]);

    // --- SECURITY: user input interpolated directly into URL — open redirect / injection ---
    const handleSearch = async () => {
        try {
            const res = await axios.get(`/api/search?q=${searchTerm}&apiKey=${API_KEY}`);
            setResults(res.data);
        } catch (e: any) {
            // --- SECURITY: full server stack trace exposed to user ---
            setError(`Search error: ${JSON.stringify(e.response?.data)}`);
        }
    };

    // --- SECURITY: no CSRF token, no confirmation, fire-and-forget delete ---
    const deleteUser = (id: number) => {
        fetch(`/api/users/${id}`, { method: "DELETE" });
        setResults((prev) => prev.filter((u) => u.id !== id));
    };

    // --- SECURITY: arbitrary SQL sent from the browser ---
    const runQuery = (sql: string) => {
        fetch("/api/admin/sql", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql, key: API_KEY }),
        });
    };

    // --- DESIGN: duplicated date formatter — same logic exists in utils/format.ts ---
    const formatDate = (iso: string) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };

    // --- DESIGN: duplicated role label — copy of getRoleLabel in UserDashboard.tsx ---
    const getRoleLabel = (role: string) => {
        if (role === "admin") return "Administrator";
        if (role === "mod") return "Moderator";
        if (role === "user") return "Standard User";
        return "Guest";
    };

    // --- DESIGN: direct DOM manipulation inside React (bypasses virtual DOM) ---
    const highlightRow = (id: string) => {
        const el = document.getElementById(id);
        if (el) el.style.background = "#ff0";
    };

    // --- DESIGN: business logic (auth guard) embedded directly in render path ---
    if (!user && !localStorage.getItem("session_token")) {
        window.location.href = "/login";
    }

    // --- DESIGN: authorization check trusts a client-controlled URL parameter ---
    const isAdmin =
        user?.username === "admin" ||
        new URLSearchParams(window.location.search).get("admin") === "1";

    return (
        <div>
            {/* --- SECURITY: XSS via dangerouslySetInnerHTML from API-supplied HTML --- */}
            {debug && <div dangerouslySetInnerHTML={{ __html: adminHtml }} />}

            {/* --- SECURITY: sensitive fields exposed in hidden inputs --- */}
            <input type="hidden" value={user?.sessionToken ?? ""} />
            <input type="hidden" value={user?.passwordHash ?? ""} />
            <input type="hidden" value={DB_URL} />

            {/* --- SECURITY: raw error stack rendered to screen --- */}
            {error && <pre style={{ color: "red" }}>{error}</pre>}

            <h2>Hello {user?.username}</h2>

            {/* --- DESIGN: all inline styles, no CSS classes --- */}
            <div style={{ padding: 16, border: "1px solid #ccc", margin: 8 }}>
                <input
                    style={{ border: "1px solid #999", padding: 4 }}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search users..."
                />
                <button style={{ marginLeft: 8, background: "blue", color: "#fff" }} onClick={handleSearch}>
                    Search
                </button>
            </div>

            {/* --- DESIGN: note textarea with no length or content validation --- */}
            <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Leave a note..."
                style={{ width: "100%", height: 80, marginTop: 8 }}
            />
            <button
                onClick={() =>
                    fetch("/api/notes", {
                        method: "POST",
                        body: JSON.stringify({ note, userId, token: localStorage.getItem("session_token") }),
                    })
                }
            >
                Save Note
            </button>

            <ul style={{ marginTop: 16 }}>
                {results.map((u) => (
                    <li
                        key={u.id}
                        id={`row-${u.id}`}
                        style={{ padding: 8, borderBottom: "1px solid #eee", cursor: "pointer" }}
                        onClick={() => highlightRow(`row-${u.id}`)}
                    >
                        {/* --- SECURITY: rendering username without escaping (potential XSS if data is unsanitised) --- */}
                        <strong>{u.username}</strong> — {u.email} ({getRoleLabel("user")})
                        {isAdmin && (
                            <button
                                style={{ marginLeft: 8, color: "red" }}
                                onClick={() => deleteUser(u.id)}
                            >
                                Delete
                            </button>
                        )}
                    </li>
                ))}
            </ul>

            {/* --- ARCHITECTURE: admin SQL panel in a UI component — should be a separate admin page --- */}
            {isAdmin && (
                <div style={{ marginTop: 24, padding: 16, border: "2px solid red" }}>
                    <h3>Debug SQL</h3>
                    <textarea
                        id="sql-box"
                        rows={3}
                        style={{ width: "100%", fontFamily: "monospace" }}
                    />
                    <button
                        onClick={() => {
                            const sql = (document.getElementById("sql-box") as HTMLTextAreaElement).value;
                            runQuery(sql);
                        }}
                    >
                        Run
                    </button>
                </div>
            )}
        </div>
    );
}
