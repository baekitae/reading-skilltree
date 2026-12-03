// 독서 스킬트리 책·표지 검색 (카카오 책 검색 API)
// 필요한 비밀값: KAKAO_REST_KEY (카카오디벨로퍼스 앱의 REST API 키)

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const key = Deno.env.get("KAKAO_REST_KEY");
  if (!key) return json({ error: "KAKAO_REST_KEY가 설정되지 않았어요." }, 500);

  let query = "";
  try { query = String((await req.json()).query || "").trim().slice(0, 100); } catch { /* empty */ }
  if (!query) return json({ books: [] });

  // 숫자 10·13자리면 ISBN으로 검색
  const isIsbn = /^[0-9Xx-]{10,17}$/.test(query);
  const url = new URL("https://dapi.kakao.com/v3/search/book");
  url.searchParams.set("query", isIsbn ? query.replace(/-/g, "") : query);
  url.searchParams.set("size", "10");
  if (isIsbn) url.searchParams.set("target", "isbn");

  const r = await fetch(url, { headers: { Authorization: `KakaoAK ${key}` } });
  if (!r.ok) return json({ error: "카카오 검색 실패", status: r.status }, 502);
  const data = await r.json();
  const books = (data.documents || []).map((d: Record<string, unknown>) => ({
    title: d.title,
    authors: d.authors,
    publisher: d.publisher,
    isbn: d.isbn,
    thumbnail: String(d.thumbnail || "").replace(/^http:\/\//, "https://"),
  }));
  return json({ books });
});
