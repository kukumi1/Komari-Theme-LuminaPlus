import { describe, expect, it } from "vitest";
import { routeDetail } from "@/components/node/ReturnRouteStrip";

const base = { city: "四川", carrier: "电信", line: "163", tier: 1, confidence: "confirmed", evidence: "经 163 骨干（202.97）入境", chain: ["4134(163)", "4134"] };

describe("return route detail", () => {
  it("reads as the panel's: verdict, evidence, then the AS chain", () => {
    expect(routeDetail(base)).toBe("四川电信 · 普通线路 · 确认\n经 163 骨干（202.97）入境\n4134(163) → 4134");
  });

  it("says where a route is handed to another carrier", () => {
    const r = { ...base, line: "CN2 GIA", tier: 3, confidence: "inferred", entry: "电信", handoff: "联通", chain: [] };
    expect(routeDetail(r)).toBe("四川电信 · 精品线路 · 推测\n经 163 骨干（202.97）入境\n从电信入境，国内转给联通");
  });

  it("does not show a failed trace's error to visitors", () => {
    expect(routeDetail({ ...base, error: "dial 192.0.2.1: timeout" })).toBe("四川电信 · 这次没测成，下一轮会重试");
  });
});
