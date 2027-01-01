import { describe, expect, it } from "bun:test";
import { extractSubdomain, isTenantSubdomain } from "../subdomain";

describe("Subdomain Utility Unit Tests", () => {
  it("should extract tenant subdomain from multi-tenant localhost", () => {
    expect(extractSubdomain("distro.localhost:3000")).toBe("distro");
    expect(extractSubdomain("barbershop.localhost:3000")).toBe("barbershop");
    expect(extractSubdomain("laundry.localhost")).toBe("laundry");
  });

  it("should extract tenant subdomain from production wildcard domain", () => {
    expect(extractSubdomain("distro.onepay.test")).toBe("distro");
    expect(extractSubdomain("store-01.onepay.test")).toBe("store-01");
  });

  it("should return null for main domain or direct IP", () => {
    expect(extractSubdomain("localhost:3000")).toBeNull();
    expect(extractSubdomain("localhost")).toBeNull();
    expect(extractSubdomain("127.0.0.1:3000")).toBeNull();
    expect(extractSubdomain("onepay.test")).toBeNull();
  });

  it("should ignore reserved subdomains", () => {
    expect(extractSubdomain("www.onepay.test")).toBeNull();
    expect(extractSubdomain("app.onepay.test")).toBeNull();
    expect(extractSubdomain("api.onepay.test")).toBeNull();
    expect(extractSubdomain("admin.onepay.test")).toBeNull();
  });

  it("should correctly validate isTenantSubdomain helper", () => {
    expect(isTenantSubdomain("distro.onepay.test")).toBe(true);
    expect(isTenantSubdomain("localhost:3000")).toBe(false);
    expect(isTenantSubdomain("www.onepay.test")).toBe(false);
  });
});
