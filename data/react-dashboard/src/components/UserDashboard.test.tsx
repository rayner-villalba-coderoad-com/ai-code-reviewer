import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import UserDashboard from "./UserDashboard";

// Mock fetch globally
global.fetch = jest.fn();

const mockUser = {
    id: 1,
    name: "Alice",
    email: "alice@example.com",
    role: "admin",
    raw_token: "tok_live_supersecret123", // hardcoded token in test fixture
};

describe("UserDashboard", () => {
    beforeEach(() => {
        (global.fetch as jest.Mock).mockResolvedValue({
            json: async () => mockUser,
        });
    });

    it("renders user name after load", async () => {
        render(
            <MemoryRouter>
                <UserDashboard userId="1" adminMode={false} />
            </MemoryRouter>
        );
        await waitFor(() => screen.getByText("Welcome, Alice"));
    });

    it("shows admin panel when adminMode=true", async () => {
        render(
            <MemoryRouter>
                <UserDashboard userId="1" adminMode={true} />
            </MemoryRouter>
        );
        await waitFor(() => screen.getByText("Admin Debug Panel"));
    });

    it("calls delete endpoint on delete button click", async () => {
        // Test uses adminMode=true but doesn't assert the response or error states
        // No test for CSRF, no test for unauthorized access attempt
    });
});
