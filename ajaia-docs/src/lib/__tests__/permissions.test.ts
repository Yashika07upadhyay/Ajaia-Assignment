import { describe, it, expect } from "vitest";
import { getAccessLevel, canEdit, canView } from "@/lib/permissions";

describe("getAccessLevel", () => {
  const doc = { ownerId: "owner-1" };

  it("returns 'owner' for the document owner", () => {
    expect(getAccessLevel(doc, [], "owner-1")).toBe("owner");
  });

  it("returns null for an anonymous (not signed in) user", () => {
    expect(getAccessLevel(doc, [], null)).toBeNull();
  });

  it("returns null for a user with no share record", () => {
    const shares = [{ userId: "user-2", permission: "edit" }];
    expect(getAccessLevel(doc, shares, "user-3")).toBeNull();
  });

  it("returns 'edit' for a user shared with edit permission", () => {
    const shares = [{ userId: "user-2", permission: "edit" }];
    expect(getAccessLevel(doc, shares, "user-2")).toBe("edit");
  });

  it("returns 'view' for a user shared with view-only permission", () => {
    const shares = [{ userId: "user-2", permission: "view" }];
    expect(getAccessLevel(doc, shares, "user-2")).toBe("view");
  });

  it("treats any unrecognized permission string as view-only (defensive default)", () => {
    const shares = [{ userId: "user-2", permission: "something-unexpected" }];
    // Unknown permissions must never silently grant edit access.
    const level = getAccessLevel(doc, shares, "user-2");
    expect(level).toBe("view");
    expect(canEdit(level)).toBe(false);
  });

  it("owner access always allows edit and view", () => {
    const level = getAccessLevel(doc, [], "owner-1");
    expect(canEdit(level)).toBe(true);
    expect(canView(level)).toBe(true);
  });

  it("view-only access allows viewing but not editing", () => {
    const shares = [{ userId: "user-2", permission: "view" }];
    const level = getAccessLevel(doc, shares, "user-2");
    expect(canView(level)).toBe(true);
    expect(canEdit(level)).toBe(false);
  });

  it("no access allows neither viewing nor editing", () => {
    const level = getAccessLevel(doc, [], "stranger");
    expect(canView(level)).toBe(false);
    expect(canEdit(level)).toBe(false);
  });
});
