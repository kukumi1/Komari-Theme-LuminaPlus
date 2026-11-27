import { memo, useEffect, useRef, useState } from "react";
import { Route } from "lucide-react";
import type { NodeReturnRoutes, ReturnRoute } from "@/services/api";
import { useNodeReturnRoutes } from "@/hooks/useReturnRoutes";
import { supportsFineHover } from "@/utils/mediaQuery";

// 与 fluxlite 面板「线路质量」页同一套口径：tier 3 精品、2 优质、1 普通、0 未识别；
// 推测出来的结论画虚线框，证据不足按未识别处理。
const TIER_CLASS = ["is-unknown", "is-ordinary", "is-quality", "is-premium"] as const;
const TIER_LABEL = ["未识别", "普通线路", "优质线路", "精品线路"] as const;
const CONFIDENCE_LABEL: Record<string, string> = { confirmed: "确认", inferred: "推测", insufficient: "证据不足" };

function routeClass(r: ReturnRoute): string {
  if (r.error) return "return-pill is-failed";
  const tier = r.confidence === "insufficient" ? "is-unknown" : TIER_CLASS[r.tier] ?? "is-unknown";
  return `return-pill ${tier}${r.confidence === "inferred" ? " is-inferred" : ""}`;
}

export function routeDetail(r: ReturnRoute): string {
  if (r.error) return `${r.city}${r.carrier} · 这次没测成，下一轮会重试`;
  const parts = [`${r.city}${r.carrier} · ${TIER_LABEL[r.tier] ?? ""} · ${CONFIDENCE_LABEL[r.confidence] ?? ""}`, r.evidence];
  if (r.handoff) parts.push(`从${r.entry ?? ""}入境，国内转给${r.handoff}`);
  if (r.chain.length) parts.push(r.chain.join(" → "));
  return parts.filter(Boolean).join("\n");
}

function routeLabel(r: ReturnRoute): string {
  if (r.error) return "失败";
  return r.handoff ? `${r.line} →${r.handoff}` : r.line || "未识别";
}

function checkedText(at: number): string {
  if (!at) return "";
  const d = new Date(at * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function groupByCity(routes: ReturnRoute[]): Array<[string, ReturnRoute[]]> {
  const out: Array<[string, ReturnRoute[]]> = [];
  for (const r of routes) {
    const last = out[out.length - 1];
    if (last && last[0] === r.city) last[1].push(r);
    else out.push([r.city, [r]]);
  }
  return out;
}

// 三网回程一行：每个运营商一个小标签，鼠标停留或手指点一下看详情。
export const ReturnRouteStrip = memo(function ReturnRouteStrip({
  uuid,
  className,
}: {
  uuid: string;
  className?: string;
}) {
  const data = useNodeReturnRoutes(uuid);
  if (!data || data.routes.length === 0) return null;
  return <ReturnRouteRow data={data} className={className} />;
});

function ReturnRouteRow({ data, className }: { data: NodeReturnRoutes; className?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const groups = groupByCity(data.routes);
  const showCity = groups.length > 1;
  const checked = checkedText(data.checked_at);

  // 点开的详情在点到别处时收起，手机上没有「移开鼠标」。
  useEffect(() => {
    if (open == null) return;
    const close = (event: PointerEvent) => {
      if (!rowRef.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  let index = -1;
  return (
    <div ref={rowRef} className={`return-strip${className ? ` ${className}` : ""}`}>
      <span className="return-strip-label" title={checked ? `回程检测于 ${checked}，每 6 小时一次` : undefined}>
        <Route size={12} strokeWidth={2} />
        回程
      </span>
      <span className="return-strip-pills">
        {groups.map(([city, routes]) => (
          <span key={city} className="return-strip-group">
            {showCity && <span className="return-strip-city">{city}</span>}
            {routes.map((r) => {
              index += 1;
              const i = index;
              const detail = routeDetail(r);
              return (
                <span key={`${r.city}${r.carrier}`} className="return-pill-wrap">
                  <button
                    type="button"
                    className={routeClass(r)}
                    aria-expanded={open === i}
                    aria-label={detail.replace(/\n/g, "，")}
                    onMouseEnter={() => supportsFineHover() && setOpen(i)}
                    onMouseLeave={() => supportsFineHover() && setOpen(null)}
                    onBlur={() => setOpen(null)}
                    onClick={(event) => {
                      event.stopPropagation();
                      event.preventDefault();
                      // 有鼠标时停留已经打开了详情，点击不该把它关掉；触屏上点一下开、再点一下关。
                      setOpen((cur) => (supportsFineHover() || cur !== i ? i : null));
                    }}
                  >
                    <span className="return-pill-carrier">{r.carrier.slice(0, 1)}</span>
                    {routeLabel(r)}
                  </button>
                  {open === i && (
                    <span className="return-pill-detail" role="tooltip">
                      {detail}
                      {checked && <small>检测于 {checked}</small>}
                    </span>
                  )}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </div>
  );
}
