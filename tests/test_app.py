"""독서 스킬트리 핵심 흐름 자동 테스트 (브라우저 저장 모드).

실행:
    pip install pytest playwright && python -m playwright install chromium
    python -m pytest tests -q

외부 CDN(pdf.js, epub.js)에 접속할 수 없는 환경이면 LIB_DIR에 node_modules 경로를 주세요.
    LIB_DIR=/path/to/node_modules python -m pytest tests -q
"""
import functools
import http.server
import json
import os
import re
import threading
from pathlib import Path

import pytest
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
HERE = Path(__file__).resolve().parent
LIB_DIR = os.environ.get("LIB_DIR")
LIBS = {
    "jszip.min.js": "jszip/dist/jszip.min.js",
    "epub.min.js": "epubjs/dist/epub.min.js",
    "pdf.min.js": "pdfjs-dist/build/pdf.min.js",
    "pdf.worker.min.js": "pdfjs-dist/build/pdf.worker.min.js",
}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


@pytest.fixture(scope="session")
def base_url():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{srv.server_port}/index.html"
    srv.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def page(browser, base_url, monkeypatch):
    ctx = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))

    def route(r):
        u = r.request.url
        if LIB_DIR:
            for k, v in LIBS.items():
                if u.endswith("/" + k):
                    return r.fulfill(path=os.path.join(LIB_DIR, v), content_type="application/javascript")
        if "127.0.0.1" in u or not LIB_DIR:
            return r.continue_()
        return r.fulfill(body="", status=200)

    pg.route("**/*", route)
    # config.js를 비워 브라우저 저장 모드로 실행
    pg.route("**/config.js", lambda r: r.fulfill(body="window.RST_CONFIG={};", content_type="application/javascript"))
    pg.goto(base_url)
    pg.wait_for_selector("#stats .chip")
    pg.errors = errors
    yield pg
    assert not errors, errors
    ctx.close()


def tab(pg, name):
    pg.click(f"a[data-tab={name}]")


def add_book(pg, title):
    tab(pg, "shelf")
    pg.fill("#bTitle", title)
    pg.click("#bForm .btn")
    expect(pg.locator("#shelfGrid")).to_contain_text(title)


def add_note(pg, text, kind="insight"):
    tab(pg, "forest")
    pg.click("#kQ" if kind == "quote" else "#kI")
    pg.fill("#fText", text)
    pg.click("#save")


def seed(pg, state):
    pg.evaluate("s=>localStorage.setItem('rst-v2',s)", json.dumps(state))
    pg.reload()
    pg.wait_for_selector("#stats .chip")


STATE = {
    "books": [{"id": "b1", "title": "명상록", "author": "아우렐리우스", "cover": ""}, {"id": "b2", "title": "돈의 심리", "author": "x", "cover": ""}],
    "notes": [
        {"id": "n1", "bookId": "b1", "kind": "insight", "text": "바꿀 수 없는 일에 화내지 않기", "date": "2026-10-01"},
        {"id": "n2", "bookId": "b1", "kind": "insight", "text": "아침에 하루를 미리 그려 보기", "date": "2026-10-10"},
        {"id": "n3", "bookId": "b2", "kind": "insight", "text": "손절 기준은 매수 전에 적는다", "date": "2026-11-03"},
    ],
    "tree": {"forests": [
        {"id": "f1", "name": "마음", "branches": [{"id": "r1", "name": "마음 다스리기", "summary": "", "nodes": [{"id": "n1", "tier": 1, "title": "내려놓기"}, {"id": "n2", "tier": 2, "title": "미리 보기"}]}]},
        {"id": "f2", "name": "주식", "branches": [{"id": "r2", "name": "매매 심리", "summary": "", "nodes": [{"id": "n3", "tier": 2, "title": "미리 쓴 손절"}]}]}],
        "links": [{"from": "n1", "to": "n3", "type": "융합", "why": "통제 가능한 것에 집중"}]},
}


def test_demo_map_and_forest(page):
    expect(page.locator("#demo")).to_be_visible()
    assert page.locator(".island").count() == 3
    page.locator(".island").first.click()
    assert page.locator(".node").count() >= 3


def test_record_grow_and_persist(page):
    add_book(page, "돈의 원칙")
    add_note(page, "손절 기준을 미리 정하면 감정에 덜 흔들린다")
    add_note(page, "분산 투자는 모르는 것에 대한 겸손이다")
    page.click("#grow")
    expect(page.locator("#tabs")).to_contain_text("돈의 원칙")
    page.reload()
    expect(page.locator("#stats")).to_contain_text("기록 2개")


def test_duplicate_warning(page):
    seed(page, STATE)
    add_note(page, "바꿀 수 없는 일에 화내지 않기!")
    expect(page.locator("#mbox")).to_contain_text("비슷한 기록이 이미 있어요")
    page.click("#dupNo")
    expect(page.locator("#stats")).to_contain_text("기록 3개")


def test_edit_and_undo_delete(page):
    seed(page, STATE)
    page.click("#tabs button:has-text('마음')")
    page.locator(".node").first.click()
    page.click("[data-tedit]")
    page.fill("#teText", "바꿀 수 없는 일은 내려놓는다")
    page.click("[data-tsave]")
    expect(page.locator("#drawer .quote")).to_contain_text("내려놓는다")
    page.click("[data-ndel]")
    expect(page.locator("#undo")).to_be_visible()
    expect(page.locator("#stats")).to_contain_text("기록 2개")
    page.click("#undoBtn")
    expect(page.locator("#stats")).to_contain_text("기록 3개")


def test_link_reason_and_reject(page):
    seed(page, STATE)
    page.click("#tabs button:has-text('마음')")
    page.locator(".node[data-id=n1]").click()
    expect(page.locator("#drawer")).to_contain_text("통제 가능한 것에 집중")
    page.click("[data-lno]")
    expect(page.locator("#stats")).to_contain_text("융합 0개")
    tree = page.evaluate("()=>JSON.parse(localStorage.getItem('rst-v2')).tree")
    assert "n1|n3" in tree["rejected"]


def test_book_edit_and_delete(page):
    seed(page, STATE)
    tab(page, "shelf")
    page.click("#shelfGrid [data-book=b2]")
    page.fill("#ebTitle", "돈의 심리학")
    page.click("[data-bsave]")
    expect(page.locator("#shelfGrid")).to_contain_text("돈의 심리학")
    page.click("[data-bdel]")
    page.click("#delBookOk")
    expect(page.locator("#stats")).to_contain_text("책 1권")


def test_export_import_roundtrip(page, tmp_path):
    seed(page, STATE)
    tab(page, "me")
    with page.expect_download() as d:
        page.click("#exJson")
    path = tmp_path / "backup.json"
    d.value.save_as(path)
    data = json.loads(path.read_text())
    assert len(data["notes"]) == 3
    with page.expect_download() as d2:
        page.click("#exCsv")
    assert "손절" in d2.value.path().read_text(encoding="utf-8-sig")
    with page.expect_download() as d3:
        page.click("#exMd")
    assert "## 마음" in d3.value.path().read_text()
    page.evaluate("()=>localStorage.clear()")
    page.reload()
    tab(page, "me")
    page.set_input_files("#imFile", str(path))
    page.click("#impOk")
    expect(page.locator("#stats")).to_contain_text("기록 3개")


def test_tree_tools(page):
    seed(page, STATE)
    page.click("#tabs button:has-text('마음')")
    page.click("#zIn")
    expect(page.locator("#zReset")).to_have_text("120%")
    page.locator("[data-bcol]").first.click()
    assert page.locator(".node").count() == 0
    page.locator("[data-bcol]").first.click()
    page.fill("#treeQ", "아침")
    page.wait_for_timeout(300)
    assert page.locator(".node.dim").count() == 1


def test_write_lv4(page):
    seed(page, STATE)
    tab(page, "write")
    page.click("[data-wformat=principle]")
    page.fill("#wTitle", "통제할 것만 통제한다")
    page.fill("#wBody", "바꿀 수 없는 것은 내려놓고 기준을 미리 적는다.")
    page.click("#wSave")
    expect(page.locator("#mbox")).to_contain_text("Lv4 통합 스킬 달성")


@pytest.mark.skipif(not LIB_DIR and os.environ.get("NO_NET") == "1", reason="CDN 없음")
def test_reader_pdf_and_epub(page):
    tab(page, "read")
    page.set_input_files("#readFile", str(HERE / "test.pdf"))
    page.wait_for_selector(".textLayer span", timeout=30000)
    page.evaluate("()=>{const s=document.querySelector('.textLayer span');const r=document.createRange();r.selectNodeContents(s);getSelection().removeAllRanges();getSelection().addRange(r)}")
    expect(page.locator("#selBar")).to_be_visible(timeout=5000)
    page.click("#selQuote")
    expect(page.locator("#rPos")).to_contain_text("기록 1")
    page.set_input_files("#readFile", str(HERE / "test.epub"))
    page.wait_for_selector("#rView iframe", timeout=30000)
    expect(page.locator("#rPos")).to_have_text(re.compile(r"\d+ / \d+"))


def test_mark_done_bookshelf(page):
    seed(page, STATE)
    tab(page, "shelf")
    page.click("[data-bdone=b1]")
    page.fill("#dnLine", "통제할 수 있는 것에만 마음을 쓴다")
    page.click("#dnOk")
    expect(page.locator("#doneWrap .spine")).to_have_count(1)
    expect(page.locator("#doneWrap")).to_contain_text("1권")
    assert page.locator("#shelfGrid [data-book=b1]").count() == 0
    expect(page.locator("#stats")).to_contain_text("기록 4개")
    page.click("#doneWrap .spine")
    expect(page.locator("#drawer")).to_contain_text("완독")
    page.click("[data-close]")
    page.click("[data-shelfcard]")
    expect(page.locator(".cardimg")).to_be_visible(timeout=5000)


def test_quick_record_with_page(page):
    seed(page, STATE)
    tab(page, "discover")
    expect(page.locator("#fab")).to_be_visible()
    page.click("#fab")
    page.fill("#qPage", "42쪽")
    page.click("#qkQ")
    page.fill("#qText", "고요는 바깥이 아니라 안에서 온다")
    page.click("#qSave")
    expect(page.locator("#stats")).to_contain_text("기록 4개")
    tab(page, "forest")
    note = page.evaluate("()=>JSON.parse(localStorage.getItem('rst-v2')).notes.pop()")
    assert note["kind"] == "quote" and note["loc"]["page"] == "42"
    page.click("#tabs button:has-text('연결 전')")
    page.locator(".node").first.click()
    expect(page.locator("#drawer")).to_contain_text("42쪽")


def test_tabs_and_theme(page):
    seed(page, STATE)
    for name, sel in [("shelf", "#shelf"), ("read", "#readerBand"), ("write", "#writeBand"), ("discover", "#search"), ("me", "#dataBand"), ("forest", ".board")]:
        tab(page, name)
        expect(page.locator(sel)).to_be_visible()
        assert page.evaluate("location.hash") == "#" + name
    page.goto(page.url.split("#")[0] + "#shelf")
    expect(page.locator("#shelf")).to_be_visible()
    tab(page, "me")
    page.click("[data-theme-set=dark]")
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    page.click("[data-theme-set=light]")
    assert page.evaluate("document.documentElement.dataset.theme") == "light"
    tab(page, "forest")


FAKE_GROUPS = """() => {
  const db = {groups: [], members: [], posts: [], likes: []}; let n = 0;
  const me = 'u1';
  const g = (x) => JSON.parse(JSON.stringify(x));
  B.name = 'supabase'; B.me = () => me; B.canAI = () => true;
  B.ai = async (prompt) => { window.__lastPrompt = prompt; return {
    common: [{text: '통제할 수 있는 것에 집중하자', posts: ['p1', 'p2']}],
    different: [{topic: '감정은 버려야 할까', views: [{text: '감정을 눌러야 한다', posts: ['p1']}, {text: '감정도 신호다', posts: ['p2']}]}],
    questions: ['내가 통제할 수 있는 건 무엇일까?', '화는 쓸모가 있을까?', '오늘 무엇을 내려놓을까?'],
    highlight: {post: 'p2', why: '감정을 다르게 본다'}}; };
  B.grp = {
    list: async () => db.members.filter(m => m.user_id === me).map(m => ({...db.groups.find(x => x.id === m.group_id), myNick: m.nickname, myRole: m.role})),
    create: async (o) => { const x = {id: 'g' + (++n), name: o.name, code: 'ABC123', owner: me, book_title: o.title, book_author: o.author, cover: '', summary: null};
      db.groups.push(x); db.members.push({group_id: x.id, user_id: me, nickname: o.nick, role: 'host'});
      db.members.push({group_id: x.id, user_id: 'u2', nickname: '별빛', role: 'member'});
      db.posts.push({id: 'q' + (++n), group_id: x.id, user_id: 'u2', kind: 'insight', text: '감정도 나에게 보내는 신호 같았다', page: '12', created_at: new Date().toISOString()});
      return g(x); },
    join: async () => { throw new Error('초대 코드를 찾지 못했어요'); },
    load: async (gid) => g({group: db.groups.find(x => x.id === gid), members: db.members.filter(m => m.group_id === gid), posts: db.posts.filter(p => p.group_id === gid), likes: db.likes}),
    post: async (gid, o) => { const p = {id: 'q' + (++n), group_id: gid, user_id: me, kind: o.kind, text: o.text, page: o.page, created_at: new Date().toISOString()}; db.posts.push(p); return p; },
    delPost: async (id) => { db.posts = db.posts.filter(p => p.id !== id); },
    like: async (pid, on) => { db.likes = db.likes.filter(l => !(l.post_id === pid && l.user_id === me)); if (on) db.likes.push({post_id: pid, user_id: me}); },
    setSummary: async (gid, s) => { const x = db.groups.find(x => x.id === gid); x.summary = s; x.summarized_at = new Date().toISOString(); },
    leave: async () => {}, remove: async (gid) => { db.groups = db.groups.filter(x => x.id !== gid); db.members = db.members.filter(m => m.group_id !== gid); },
    subscribe: () => () => {},
  };
}"""


def test_group_local_notice(page):
    tab(page, "group")
    expect(page.locator("#groupView")).to_contain_text("배포 사이트에서만")


def test_group_flow(page):
    seed(page, STATE)
    page.evaluate(FAKE_GROUPS)
    tab(page, "group")
    expect(page.locator("#gCreate")).to_be_visible()
    page.fill("#gcName", "화요 북클럽")
    page.select_option("#gcBook", "b1")
    page.fill("#gcNick", "책벌레")
    page.click("#gCreate .btn")
    expect(page.locator(".gcode b")).to_have_text("ABC123")
    expect(page.locator(".chips")).to_contain_text("별빛")
    # 감상 올리기 + 내 기록 가져오기
    page.click("[data-gk=question]")
    page.fill("#gpText", "화를 내지 않는 게 늘 좋은 걸까?")
    page.click("#gPost .btn:not(.ghost)")
    expect(page.locator(".gpost")).to_have_count(2)
    page.click("#gFromMine")
    page.locator(".picklist input").first.check()
    page.click("#pmGo")
    expect(page.locator(".gpost")).to_have_count(3)
    # 공감
    page.locator("[data-glike]").last.click()
    expect(page.locator("[data-glike]").last).to_have_text("공감 1")
    # 생각 지도
    page.click("#gSum")
    expect(page.locator(".gcols")).to_contain_text("통제할 수 있는 것에 집중하자")
    expect(page.locator(".gcol.c3 li")).to_have_count(3)
    expect(page.locator(".gradial")).to_be_visible()
    assert "별빛" in page.evaluate("window.__lastPrompt")
    # 다른 사람 감상을 내 숲으로
    other = page.locator(".gpost", has_text="감정도 나에게")
    other.locator("[data-gtake]").click()
    page.fill("#tkText", "화도 무언가를 알려 주는 신호로 읽어 보자")
    page.click("#tkGo")
    note = page.evaluate("S.notes.find(n=>n.group)")
    assert note["group"]["nick"] == "별빛" and note["bookId"] == "b1" and note["src"].startswith("감정도")
    # 서랍에 출처 표시
    page.evaluate("id=>openNote(id)", note["id"])
    expect(page.locator("#drawer")).to_contain_text("모임에서 얻은 깨달음")
    expect(page.locator("#drawer")).to_contain_text("별빛, ‘화요 북클럽’ 모임")
    page.click("#drawer [data-close]")
    # 목록으로 돌아가기
    page.click("#gBack")
    expect(page.locator(".gitem")).to_contain_text("화요 북클럽")


def test_group_tab_mobile(browser, base_url):
    ctx = browser.new_context(viewport={"width": 390, "height": 800})
    pg = ctx.new_page()
    pg.route("**/config.js", lambda r: r.fulfill(body="window.RST_CONFIG={};", content_type="application/javascript"))
    pg.goto(base_url + "#group")
    expect(pg.locator("#groupView")).to_contain_text("독서 모임")
    expect(pg.locator(".tabbar a[data-tab=group]")).to_be_visible()
    box = pg.locator(".tabbar").bounding_box()
    assert box["y"] > 700
    assert len(pg.locator(".tabbar a").all()) == 6
    ctx.close()


def test_login_hash_kept(browser, base_url):
    ctx = browser.new_context()
    pg = ctx.new_page()
    pg.route("**/config.js", lambda r: r.fulfill(body="window.RST_CONFIG={};", content_type="application/javascript"))
    pg.goto(base_url + "#access_token=abc&refresh_token=def&type=magiclink")
    pg.wait_for_selector("#stats .chip")
    assert "access_token=abc" in pg.evaluate("location.hash")
    pg = ctx.new_page()
    pg.route("**/config.js", lambda r: r.fulfill(body="window.RST_CONFIG={};", content_type="application/javascript"))
    pg.goto(base_url + "#error=access_denied&error_code=otp_expired&error_description=x")
    pg.wait_for_selector("#stats .chip")
    assert pg.evaluate("location.hash") == "#forest"
    expect(pg.locator("#toast")).to_contain_text("만료")
    ctx.close()


FAKE_SUPA = """
window.__calls = [];
window.supabase = {createClient(){
  let session = null; const subs = [];
  const auth = {
    getSession: async () => ({data: {session}}),
    onAuthStateChange: (f) => { subs.push(f); },
    signInWithPassword: async (o) => { __calls.push(['pw', o.email]);
      if (o.password !== 'goodpass1') return {error: {message: 'Invalid login credentials'}};
      return {data: {}, error: null}; },
    signUp: async (o) => { __calls.push(['signup', o.email]); return {data: {session: null}, error: null}; },
    signInWithOtp: async (o) => { __calls.push(['otp', o.email]); return {error: null}; },
  };
  return {auth, channel(){ return {on(){return this}, subscribe(){return this}}; }, removeChannel(){}};
}};
"""


def test_password_login_ui(browser, base_url):
    ctx = browser.new_context()
    pg = ctx.new_page()
    pg.route("**/config.js", lambda r: r.fulfill(body="window.RST_CONFIG={supabaseUrl:'https://x.supabase.co',supabaseAnonKey:'k'};", content_type="application/javascript"))
    pg.route("**/supabase.js", lambda r: r.fulfill(body=FAKE_SUPA, content_type="application/javascript"))
    pg.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(body=FAKE_SUPA, content_type="application/javascript") if "supabase" in r.request.url else r.abort())
    pg.goto(base_url)
    expect(pg.locator("#login")).to_be_visible()
    pg.fill("#loginEmail", "a@b.kr")
    pg.fill("#loginPw", "wrongpass")
    pg.click("#loginBtn")
    expect(pg.locator("#toast")).to_contain_text("맞지 않아요")
    pg.fill("#loginPw", "short")
    pg.click("#signupBtn")
    expect(pg.locator("#toast")).to_contain_text("8자 이상")
    pg.fill("#loginPw", "goodpass1")
    pg.click("#signupBtn")
    expect(pg.locator("#toast")).to_contain_text("가입 확인 메일")
    pg.click("#linkBtn")
    expect(pg.locator("#linkBtn")).to_contain_text("다시 보내기")
    assert [c[0] for c in pg.evaluate("__calls")] == ["pw", "signup", "otp"]
    assert pg.evaluate("localStorage.getItem('rst-email')") == "a@b.kr"
    ctx.close()
