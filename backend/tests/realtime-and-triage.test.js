import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  emitToUsers,
  registerRealtimeClient,
  unregisterRealtimeClient,
} from "../src/realtime/eventBus.js";

const app = createApp();

describe("Real-Time SSE Event Bus & Smart Issue Triage API", () => {
  it("delivers typed SSE payloads to subscribed user streams and cleans up on unregister", () => {
    const mockRes = {
      write: vi.fn(),
      flush: vi.fn(),
    };

    registerRealtimeClient(42, mockRes);
    emitToUsers([42, 99], "booking:updated", {
      booking_id: 7,
      status: "in_progress",
    });

    expect(mockRes.write).toHaveBeenCalledTimes(1);
    const written = mockRes.write.mock.calls[0][0];
    expect(written).toContain("event: booking:updated");
    expect(written).toContain('"booking_id":7');
    expect(written).toContain('"status":"in_progress"');

    unregisterRealtimeClient(42, mockRes);
    emitToUsers([42], "booking:updated", { booking_id: 7, status: "completed" });
    expect(mockRes.write).toHaveBeenCalledTimes(1);
  });

  it("blocks unauthenticated requests to /api/realtime/stream", async () => {
    const res = await request(app).get("/api/realtime/stream");
    expect(res.status).toBe(401);
  });

  it("classifies English, Bahasa Melayu, and Simplified Chinese home/auto issues and returns Klang Valley RM estimates", async () => {
    const csrfRes = await request(app).get("/api/auth/csrf");
    const csrfToken = csrfRes.body.csrfToken;
    const cookies = csrfRes.headers["set-cookie"];

    const hvacRes = await request(app)
      .post("/api/triage/analyze")
      .set("Cookie", cookies)
      .set("x-csrf-token", csrfToken)
      .send({ description: "My living room aircond is not cold and needs chemical wash" });

    expect(hvacRes.status).toBe(200);
    expect(hvacRes.body.diagnosis_key).toBe("hvac");
    expect(hvacRes.body.estimated_min_rm).toBeGreaterThan(0);
    expect(hvacRes.body.estimated_max_rm).toBeGreaterThan(hvacRes.body.estimated_min_rm);
    expect(Array.isArray(hvacRes.body.matched_providers)).toBe(true);

    const zhPlumbRes = await request(app)
      .post("/api/triage/analyze")
      .set("Cookie", cookies)
      .set("x-csrf-token", csrfToken)
      .send({ description: "厨房水管漏水而且下水道堵塞" });

    expect(zhPlumbRes.status).toBe(200);
    expect(zhPlumbRes.body.diagnosis_key).toBe("plumbing");
    expect(zhPlumbRes.body.urgency).toBe("urgent");

    const bmElecRes = await request(app)
      .post("/api/triage/analyze")
      .set("Cookie", cookies)
      .set("x-csrf-token", csrfToken)
      .send({ description: "Papan DB rumah asyik trip bila pasang kipas elektrik" });

    expect(bmElecRes.status).toBe(200);
    expect(bmElecRes.body.diagnosis_key).toBe("electrical");
  });
});
