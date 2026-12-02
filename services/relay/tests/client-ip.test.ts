import { describe, expect, test } from "bun:test";
import { clientIp } from "../src/client-ip";

describe("clientIp", () => {
  test("uses the socket address when no proxy header is trusted", () => {
    const headers = new Headers({ "x-forwarded-for": "1.2.3.4" });
    expect(clientIp(headers, "10.0.0.1", undefined)).toBe("10.0.0.1");
    expect(clientIp(headers, "10.0.0.1", "  ")).toBe("10.0.0.1");
  });

  test("reads the trusted header, case-insensitively", () => {
    const headers = new Headers({ "Fly-Client-IP": "1.2.3.4" });
    expect(clientIp(headers, "10.0.0.1", "fly-client-ip")).toBe("1.2.3.4");
  });

  test("takes the first X-Forwarded-For entry, trimmed", () => {
    const headers = new Headers({
      "X-Forwarded-For": " 1.2.3.4 , 5.6.7.8, 10.0.0.1",
    });
    expect(clientIp(headers, "10.0.0.1", "X-Forwarded-For")).toBe("1.2.3.4");
  });

  test("falls back to the socket address when the header is missing or empty", () => {
    expect(clientIp(new Headers(), "10.0.0.1", "X-Forwarded-For")).toBe(
      "10.0.0.1",
    );
    const empty = new Headers({ "X-Forwarded-For": " , 5.6.7.8" });
    expect(clientIp(empty, "10.0.0.1", "X-Forwarded-For")).toBe("10.0.0.1");
    expect(clientIp(new Headers(), undefined, "X-Forwarded-For")).toBe(
      "unknown",
    );
  });
});
