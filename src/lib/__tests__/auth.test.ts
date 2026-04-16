import { beforeEach, describe, expect, it, vi } from "vitest";

// Ensure the JWT secret is set before importing the module under test
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

// In-memory cookie map used by the mocked `cookies()` implementation
const cookieMap = new Map<string, string>();

const cookieStore = {
  set(name: string, value: string, _opts?: any) {
    cookieMap.set(name, value);
  },
  get(name: string) {
    const v = cookieMap.get(name);
    return v ? { value: v } : undefined;
  },
  delete(name: string) {
    cookieMap.delete(name);
  },
};

// Mock next/headers cookies() to return our in-memory store
vi.mock("next/headers", () => ({
  cookies: vi.fn(() => cookieStore),
}));

// Import module under test after mocks and env are in place
import { createSession, deleteSession, getSession, verifySession } from "../auth";

beforeEach(() => {
  cookieMap.clear();
  vi.clearAllMocks();
});

describe("auth.ts session helpers", () => {
  it("creates, reads, verifies and deletes a session", async () => {
    await createSession("user-1", "user1@example.com");

    // cookie should have been set
    expect(cookieMap.has("auth-token")).toBe(true);

    const session = await getSession();
    expect(session).not.toBeNull();
    expect(session?.userId).toBe("user-1");
    expect(session?.email).toBe("user1@example.com");

    // verifySession using a NextRequest-like object
    const token = cookieMap.get("auth-token")!;
    const fakeReq = { cookies: { get: (_: string) => ({ value: token }) } } as any;
    const verified = await verifySession(fakeReq);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe("user-1");

    // delete the session and ensure it's gone
    await deleteSession();
    expect(await getSession()).toBeNull();
  });

  it("getSession returns null when no cookie is present", async () => {
    expect(await getSession()).toBeNull();
  });

  it("verifySession returns null for invalid token", async () => {
    const fakeReq = { cookies: { get: () => ({ value: "invalid.token" }) } } as any;
    expect(await verifySession(fakeReq)).toBeNull();
  });
});
import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = new Map<string, string>();

const cookieStore = {
  get: (name: string) => (storage.has(name) ? { value: storage.get(name) } : undefined),
  set: (name: string, value: string) => storage.set(name, value),
  delete: (name: string) => storage.delete(name),
};

vi.mock("next/headers", () => ({
  cookies: () => cookieStore,
}));

vi.mock("jose", () => {
  return {
    SignJWT: function (this: any, _payload: any) {
      return {
        setProtectedHeader: () => ({
          setExpirationTime: () => ({
            setIssuedAt: () => ({
              sign: async () => "signed-token",
            }),
          }),
        }),
      };
    },
    jwtVerify: async (_token: string, _secret: any) => ({
      payload: { userId: "u1", email: "a@b", expiresAt: new Date() },
    }),
  };
});

import { createSession, getSession, deleteSession, verifySession } from "../auth";

describe("auth.ts", () => {
  beforeEach(() => {
    storage.clear();
    vi.resetAllMocks();
  });

  it("createSession sets cookie", async () => {
    await createSession("u1", "a@b");
    const stored = cookieStore.get("auth-token");
    expect(stored).toBeDefined();
    expect(stored?.value).toBe("signed-token");
  });

  it("getSession returns payload", async () => {
    storage.set("auth-token", "signed-token");
    const session = await getSession();
    expect(session).toEqual(expect.objectContaining({ userId: "u1", email: "a@b" }));
  });

  it("deleteSession removes cookie", async () => {
    storage.set("auth-token", "signed-token");
    await deleteSession();
    expect(storage.has("auth-token")).toBe(false);
  });

  it("verifySession reads from request cookies", async () => {
    const fakeReq = { cookies: { get: (_: string) => ({ value: "signed-token" }) } } as any;
    const session = await verifySession(fakeReq);
    expect(session).toEqual(expect.objectContaining({ userId: "u1", email: "a@b" }));
  });
});
