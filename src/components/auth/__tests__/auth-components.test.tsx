import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthDialog } from "../AuthDialog";
import { SignInForm } from "../SignInForm";
import { SignUpForm } from "../SignUpForm";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock anon-work-tracker
vi.mock("@/lib/anon-work-tracker", () => ({
  getAnonWorkData: vi.fn(() => null),
  clearAnonWork: vi.fn(),
}));

// Mock server actions
vi.mock("@/actions", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/actions/get-projects", () => ({
  getProjects: vi.fn(() => Promise.resolve([])),
}));

vi.mock("@/actions/create-project", () => ({
  createProject: vi.fn(() => Promise.resolve({ id: "new-project-1" })),
}));

// Mock useAuth hook so we control signIn/signUp behavior directly
const mockSignIn = vi.fn();
const mockSignUp = vi.fn();
let mockIsLoading = false;

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    signIn: mockSignIn,
    signUp: mockSignUp,
    isLoading: mockIsLoading,
  }),
}));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mockIsLoading = false;
  mockSignIn.mockResolvedValue({ success: true });
  mockSignUp.mockResolvedValue({ success: true });
});

// ─── SignInForm ──────────────────────────────────────────────────────────────

describe("SignInForm", () => {
  it("renders email and password fields with submit button", () => {
    render(<SignInForm />);
    // getByX throws if not found — presence is asserted implicitly
    expect(screen.getByLabelText(/email/i)).toBeTruthy();
    expect(screen.getByLabelText(/password/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeTruthy();
  });

  it("calls signIn with entered credentials on submit", async () => {
    render(<SignInForm />);

    await userEvent.type(screen.getByLabelText(/email/i), "user@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "secret123");
    fireEvent.submit(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith("user@example.com", "secret123");
    });
  });

  it("calls onSuccess after successful sign-in", async () => {
    const onSuccess = vi.fn();
    render(<SignInForm onSuccess={onSuccess} />);

    await userEvent.type(screen.getByLabelText(/email/i), "user@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "secret123");
    fireEvent.submit(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it("shows error message on failed sign-in", async () => {
    mockSignIn.mockResolvedValue({ success: false, error: "Invalid credentials" });

    render(<SignInForm />);
    await userEvent.type(screen.getByLabelText(/email/i), "bad@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "wrongpass");
    fireEvent.submit(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Invalid credentials")).toBeTruthy();
    });
  });

  it("shows fallback error when no error message is provided", async () => {
    mockSignIn.mockResolvedValue({ success: false });

    render(<SignInForm />);
    await userEvent.type(screen.getByLabelText(/email/i), "bad@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "wrongpass");
    fireEvent.submit(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Failed to sign in")).toBeTruthy();
    });
  });

  it("disables inputs and button while loading", () => {
    mockIsLoading = true;
    render(<SignInForm />);

    expect((screen.getByLabelText(/email/i) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText(/password/i) as HTMLInputElement).disabled).toBe(true);
    const btn = screen.getByRole("button") as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toMatch(/signing in/i);
  });
});

// ─── SignUpForm ──────────────────────────────────────────────────────────────

describe("SignUpForm", () => {
  it("renders email, password, and confirm-password fields", () => {
    render(<SignUpForm />);
    expect(screen.getByLabelText(/^email$/i)).toBeTruthy();
    expect(screen.getByLabelText(/^password$/i)).toBeTruthy();
    expect(screen.getByLabelText(/confirm password/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /sign up/i })).toBeTruthy();
  });

  it("shows error when passwords do not match", async () => {
    render(<SignUpForm />);

    await userEvent.type(screen.getByLabelText(/^email$/i), "user@example.com");
    await userEvent.type(screen.getByLabelText(/^password$/i), "password1");
    await userEvent.type(screen.getByLabelText(/confirm password/i), "password2");
    fireEvent.submit(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText("Passwords do not match")).toBeTruthy();
    });
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it("calls signUp with credentials when passwords match", async () => {
    render(<SignUpForm />);

    await userEvent.type(screen.getByLabelText(/^email$/i), "new@example.com");
    await userEvent.type(screen.getByLabelText(/^password$/i), "password123");
    await userEvent.type(screen.getByLabelText(/confirm password/i), "password123");
    fireEvent.submit(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith("new@example.com", "password123");
    });
  });

  it("calls onSuccess after successful sign-up", async () => {
    const onSuccess = vi.fn();
    render(<SignUpForm onSuccess={onSuccess} />);

    await userEvent.type(screen.getByLabelText(/^email$/i), "new@example.com");
    await userEvent.type(screen.getByLabelText(/^password$/i), "password123");
    await userEvent.type(screen.getByLabelText(/confirm password/i), "password123");
    fireEvent.submit(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it("shows error message on failed sign-up", async () => {
    mockSignUp.mockResolvedValue({ success: false, error: "Email already exists" });

    render(<SignUpForm />);
    await userEvent.type(screen.getByLabelText(/^email$/i), "dupe@example.com");
    await userEvent.type(screen.getByLabelText(/^password$/i), "password123");
    await userEvent.type(screen.getByLabelText(/confirm password/i), "password123");
    fireEvent.submit(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText("Email already exists")).toBeTruthy();
    });
  });

  it("disables inputs and button while loading", () => {
    mockIsLoading = true;
    render(<SignUpForm />);

    expect((screen.getByLabelText(/^email$/i) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText(/^password$/i) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText(/confirm password/i) as HTMLInputElement).disabled).toBe(true);
    const btn = screen.getByRole("button") as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toMatch(/creating account/i);
  });
});

// ─── AuthDialog ──────────────────────────────────────────────────────────────

describe("AuthDialog", () => {
  it("does not render when closed", () => {
    render(<AuthDialog open={false} onOpenChange={vi.fn()} />);
    expect(screen.queryByText("Welcome back")).toBeNull();
  });

  it("renders sign-in content by default", () => {
    render(<AuthDialog open={true} onOpenChange={vi.fn()} />);
    expect(screen.getByText("Welcome back")).toBeTruthy();
    expect(screen.getByText(/Sign in to your account/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /sign up/i })).toBeTruthy();
  });

  it("renders sign-up content when defaultMode is 'signup'", () => {
    render(<AuthDialog open={true} onOpenChange={vi.fn()} defaultMode="signup" />);
    expect(screen.getByText("Create an account")).toBeTruthy();
    expect(screen.getByText(/Sign up to start/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeTruthy();
  });

  it("switches from sign-in to sign-up mode when link is clicked", async () => {
    render(<AuthDialog open={true} onOpenChange={vi.fn()} />);

    const toggleBtn = screen.getByRole("button", { name: /sign up/i });
    await userEvent.click(toggleBtn);

    expect(screen.getByText("Create an account")).toBeTruthy();
  });

  it("switches from sign-up to sign-in mode when link is clicked", async () => {
    render(<AuthDialog open={true} onOpenChange={vi.fn()} defaultMode="signup" />);

    const toggleBtn = screen.getByRole("button", { name: /sign in/i });
    await userEvent.click(toggleBtn);

    expect(screen.getByText("Welcome back")).toBeTruthy();
  });

  it("calls onOpenChange(false) after successful sign-in", async () => {
    const onOpenChange = vi.fn();
    render(<AuthDialog open={true} onOpenChange={onOpenChange} />);

    await userEvent.type(screen.getByLabelText(/email/i), "user@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "secret123");
    fireEvent.submit(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("updates mode when defaultMode prop changes", () => {
    const { rerender } = render(
      <AuthDialog open={true} onOpenChange={vi.fn()} defaultMode="signin" />
    );
    expect(screen.getByText("Welcome back")).toBeTruthy();

    rerender(<AuthDialog open={true} onOpenChange={vi.fn()} defaultMode="signup" />);
    expect(screen.getByText("Create an account")).toBeTruthy();
  });
});
