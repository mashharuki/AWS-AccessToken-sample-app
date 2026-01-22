import { describe, it, expect } from "vitest";
import {
  resolveApiBaseUrl,
  resolveRouterBase,
} from "../config/runtime-config.js";

describe("runtime config", () => {
  describe("resolveApiBaseUrl", () => {
    it("should prefer explicit env value", () => {
      const result = resolveApiBaseUrl({
        envValue: "https://api.example.com",
        windowOrigin: "https://app.example.com",
      });

      expect(result).toBe("https://api.example.com");
    });

    it("should fallback to window origin when env is missing", () => {
      const result = resolveApiBaseUrl({
        envValue: "",
        windowOrigin: "https://app.example.com",
      });

      expect(result).toBe("https://app.example.com");
    });

    it("should fallback to local default when nothing is available", () => {
      const result = resolveApiBaseUrl({
        envValue: "",
        windowOrigin: "",
      });

      expect(result).toBe("http://localhost:3001");
    });
  });

  describe("resolveRouterBase", () => {
    it("should normalize empty base to root", () => {
      expect(resolveRouterBase("")).toBe("/");
    });

    it("should normalize Vite relative base to root", () => {
      expect(resolveRouterBase("./")).toBe("/");
    });

    it("should strip trailing slash from base url", () => {
      expect(resolveRouterBase("/app/")).toBe("/app");
    });
  });
});
