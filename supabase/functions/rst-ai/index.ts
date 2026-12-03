// 독서 스킬트리 AI 정리 (가지 잇기, 주제로 찾기, 사진 인식, 글쓰기 코치)
// 필요한 비밀값: ANTHROPIC_API_KEY
// 선택: ALLOWED_EMAILS (쉼표로 구분, 비우면 로그인한 모든 사용자 허용)
//       RST_DAILY_LIMIT (사용자 한 명의 하루 AI 호출 횟수 상한, 비우면 제한 없음)
//       RST_MODEL / RST_MODEL_QUICK (모델 이름 바꾸기)
// 자동으로 주어지는 값: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (사용량 기록용)

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

function jwtPayload(auth: string | null): Record<string, unknown> {
  try {
    const token = (auth || "").replace(/^Bearer\s+/i, "");
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch { return {}; }
}

const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const claims = jwtPayload(req.headers.get("Authorization"));
  const userId = String(claims.sub || "");
  const email = String(claims.email || "").toLowerCase();
  if (!userId) return json({ error: "로그인이 필요해요." }, 401);

  const allowed = (Deno.env.get("ALLOWED_EMAILS") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (allowed.length && !allowed.includes(email)) return json({ error: "허용되지 않은 사용자예요." }, 403);

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "ANTHROPIC_API_KEY가 설정되지 않았어요." }, 500);

  // 하루 사용 한도 (구독 요금제별 한도로 바꿀 자리)
  const limit = parseInt(Deno.env.get("RST_DAILY_LIMIT") || "0");
  if (limit > 0 && SB_URL && SB_KEY) {
    const since = new Date(Date.now() - 864e5).toISOString();
    const r = await rest(`rst_usage?select=id&user_id=eq.${userId}&at=gte.${since}`, { headers: { Prefer: "count=exact", Range: "0-0" } });
    const used = parseInt((r.headers.get("content-range") || "*/0").split("/")[1] || "0");
    if (used >= limit) return json({ error: `오늘 AI 사용 한도(${limit}번)를 다 썼어요. 내일 다시 써 주세요.` }, 429);
  }

  let body: { prompt?: string; images?: { media_type: string; data: string }[]; tier?: string; feature?: string };
  try { body = await req.json(); } catch { return json({ error: "잘못된 요청" }, 400); }
  const prompt = String(body.prompt || "").slice(0, 200_000);
  if (!prompt) return json({ error: "prompt가 비었어요." }, 400);
  const images = (body.images || []).slice(0, 4).filter((i) => /^image\/(jpeg|png|webp|gif)$/.test(i.media_type));

  // 쉬운 작업(quick)은 빠르고 저렴한 모델로
  const model = body.tier === "quick"
    ? Deno.env.get("RST_MODEL_QUICK") || "claude-haiku-5-5"
    : Deno.env.get("RST_MODEL") || "claude-sonnet-5-5";

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: 8000,
      system: "요청한 JSON만 출력하세요. 설명이나 코드 블록 표시는 붙이지 마세요.",
      messages: [{
        role: "user",
        content: [
          ...images.map((i) => ({ type: "image", source: { type: "base64", media_type: i.media_type, data: i.data } })),
          { type: "text", text: prompt },
        ],
      }],
    }),
  });
  const out = await r.json();
  if (!r.ok) return json({ error: out?.error?.message || "AI 호출 실패" }, 502);

  // 사용량 기록 (실패해도 답은 돌려줌)
  if (SB_URL && SB_KEY) {
    try {
      await rest("rst_usage", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          user_id: userId,
          feature: String(body.feature || "").slice(0, 40),
          model,
          input_tokens: out?.usage?.input_tokens ?? null,
          output_tokens: out?.usage?.output_tokens ?? null,
        }),
      });
    } catch { /* 기록 실패는 무시 */ }
  }

  const text = (out.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  return json({ text });
});
