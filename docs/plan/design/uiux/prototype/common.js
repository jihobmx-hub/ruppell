/* =========================================================
   루펠 온라인 코칭 프로토타입 공통 스크립트
   - 예시 데이터 (모두 "예시". 실존 인물·실제 손님 아님)
   - 화면 이동 + 데이터 전달 (브라우저 저장. 저장이 막혀도 화면은 정상)
   - 공통 부품 (Web Components): proto-bar, app-header, app-footer, app-sticky-cta, tbd-chip
   ========================================================= */
(function (global) {
  "use strict";

  /* ---------- 화면 목록 (uiux.md 0-1 범위, 앱 단계 제외) ---------- */
  var SCREENS = [
    { file: "00-목차.html",        code: "목차", name: "목차",               group: "안내" },
    { file: "01-첫화면.html",      code: "S1",   name: "첫 화면",            group: "사이트" },
    { file: "02-신청서.html",      code: "S2",   name: "신청서",             group: "사이트" },
    { file: "03-접수완료.html",    code: "S3",   name: "접수 완료",          group: "사이트" },
    { file: "04-준비한장.html",    code: "K1",   name: "보내기 전 준비 한 장", group: "카톡 카드" },
    { file: "05-결제전알릴것.html", code: "K3",  name: "결제 전 알릴 것",     group: "카톡 카드" },
    { file: "06-계약내용.html",    code: "K4",   name: "계약 내용 (+K6)",     group: "카톡 카드" },
    { file: "07-답장카드.html",    code: "K2",   name: "\"이것 하나\" 답장 카드 (+K2-a·b·c, K5)", group: "카톡 카드" },
    { file: "08-신청탭.html",      code: "G1",   name: "신청 탭",            group: "코치 시트" },
    { file: "09-건수장부탭.html",  code: "G2",   name: "건수 장부 탭",        group: "코치 시트" },
    { file: "10-동의탭.html",      code: "G3",   name: "동의 탭",            group: "코치 시트" },
    { file: "11-지표탭.html",      code: "G4",   name: "지표 탭",            group: "코치 시트" }
  ];

  /* ---------- 사이트 실제 값 (루펠 온라인 코칭/site/index.html PRODUCTS, 읽기만) ---------- */
  var PRODUCTS = [
    { id: "one",   name: "1건 피드백",      en: "SINGLE",        price: 18000,  count: 1,  period: null,
      desc: "영상 1건 정밀 피드백. 처음이라면 가볍게 시작." },
    { id: "three", name: "3건 묶음",        en: "PACK OF 3",     price: 45000,  count: 3,  period: "결제한 날부터 1개월",
      desc: "교정 → 재촬영 → 재확인. 변화를 직접 확인하는 구성. 1개월 안에 사용." },
    { id: "five",  name: "5건 묶음",        en: "PACK OF 5",     price: 69000,  count: 5,  period: "결제한 날부터 2개월",
      desc: "기술 하나를 완성까지. 2개월 안에 사용." },
    { id: "daily", name: "1개월 매일 코칭", en: "DAILY 1 MONTH", price: 149000, count: 0,  period: "시작일부터 1개월 (주말 포함 매일 1건)",
      desc: "1개월간 주말 포함 매일 1건. 보완점 1개 + 맞춤 연습 방법 1개로 매일 교정.", badge: "월 5명 한정" }
  ];
  var SEASON_FINE = "비시즌 특가는 2027년 2월 28일까지 신청한 분께 적용되며, 2027년 3월 1일 시즌 시작부터 시즌 정가로 바뀝니다. (사이트 문구 그대로)";

  var DISCIPLINES = [
    { name: "MTB 평지 트릭",   skills: ["스탠딩", "홉핑", "바니홉", "메뉴얼", "윌리", "베이직 에어"] },
    { name: "BMX 프리스타일", skills: ["기본기 (펌핑·메뉴얼·바니홉)", "베이직 에어·쿼터 에어", "회전 기술 (360·Backflip)", "중급 기술 (Barspin·Tailwhip)", "대회 런 구성·콤보"] },
    { name: "BMX 레이싱",     skills: ["펌핑·평지 기본기", "점프·메뉴얼", "게이트", "대회 분석·보완점"] },
    { name: "기타",           skills: [] }
  ];

  var STATUSES = ["대기", "확인", "카톡 연결됨", "결제 대기", "진행 중", "대기 명단", "쉼", "멈춤", "환불", "끝남", "취소"];
  var STATUS_CLASS = { "대기": "st-wait", "확인": "st-wait", "카톡 연결됨": "st-wait", "결제 대기": "st-wait", "대기 명단": "st-wait",
    "진행 중": "st-go", "쉼": "st-stop", "멈춤": "st-stop", "환불": "st-stop", "끝남": "st-stop", "취소": "st-stop" };

  /* ---------- 예시 손님 (가상. 화면 사이 같은 값) ---------- */
  var SAMPLE = {
    isSample: true,
    no: "R-0007",
    card: "C-0012",
    receivedAt: "2026-12-○○",
    name: "김루펠",
    phone: "010-1234-5678",
    target: "본인",
    childName: "",
    childAge: "",
    ageBand: "만 19세 이상",
    sport: "BMX 프리스타일",
    exp: "6개월 ~ 1년",
    skills: ["기본기 (펌핑·메뉴얼·바니홉)"],
    productId: "three",
    source: "인스타그램",
    status: "진행 중"
  };

  /* ---------- 브라우저 저장 도구 (실패해도 조용히 넘어감) ---------- */
  var mem = {};
  function storeGet(key) {
    try { var v = global.localStorage.getItem(key); return v === null ? (key in mem ? mem[key] : null) : v; }
    catch (e) { return key in mem ? mem[key] : null; }
  }
  function storeSet(key, val) {
    mem[key] = val;
    try { global.localStorage.setItem(key, val); return true; } catch (e) { return false; }
  }
  function storeRemove(key) {
    delete mem[key];
    try { global.localStorage.removeItem(key); } catch (e) { /* 저장 막힘: 무시 */ }
  }
  function readJSON(key) { try { var v = storeGet(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function writeJSON(key, obj) { try { return storeSet(key, JSON.stringify(obj)); } catch (e) { return false; } }

  var K_PAGE = "ruppell.proto.pageData";
  var K_APP = "ruppell.proto.application";

  function navigateTo(file, data) {
    if (data !== undefined) writeJSON(K_PAGE, data);
    global.location.href = file;
  }
  function getPageData() { return readJSON(K_PAGE); }
  function clearPageData() { storeRemove(K_PAGE); }

  function saveFormData(formId) {
    var f = document.getElementById(formId); if (!f) return;
    var out = {};
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name || el.type === "submit" || el.type === "button") return;
      if (el.type === "radio") { if (el.checked) out[el.name] = el.value; }
      else if (el.type === "checkbox") { out[el.name] = out[el.name] || []; if (el.checked) out[el.name].push(el.value); }
      else out[el.name] = el.value;
    });
    writeJSON("ruppell.proto.form." + formId, out);
  }
  function restoreFormData(formId) {
    var f = document.getElementById(formId); var d = readJSON("ruppell.proto.form." + formId);
    if (!f || !d) return null;
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name || !(el.name in d)) return;
      var v = d[el.name];
      if (el.type === "radio") el.checked = (el.value === v);
      else if (el.type === "checkbox") el.checked = Array.isArray(v) && v.indexOf(el.value) > -1;
      else el.value = v;
    });
    return d;
  }
  function clearFormData(formId) { storeRemove("ruppell.proto.form." + formId); }

  /* 신청서로 접수한 값이 있으면 그것을, 없으면 예시 손님을 씀 */
  function saveApplication(app) { return writeJSON(K_APP, app); }
  function getCustomer() {
    var a = readJSON(K_APP);
    if (!a) return Object.assign({}, SAMPLE);
    return Object.assign({}, SAMPLE, a, { isSample: false, no: SAMPLE.no, card: SAMPLE.card, receivedAt: SAMPLE.receivedAt });
  }
  function resetDemo() { storeRemove(K_APP); storeRemove(K_PAGE); clearFormData("apply-form"); }

  function product(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0] || PRODUCTS[1]; }
  function won(n) { return Number(n).toLocaleString("ko-KR") + "원"; }
  function maskPhone(p) { var d = String(p || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(0, 3) + "-****-" + d.slice(-4) : "(가림)"; }
  /* 장부: 결제 +건수, 첫 영상 -1 (카드 번호) → 남은 건수 */
  function ledger(c) {
    var p = product(c.productId);
    if (p.id === "daily") return { type: "기간권", rows: [
      { no: 1, date: "2026-12-○○", kind: "결제", amount: "기간권", why: "1개월 매일 코칭 결제", card: "", video: "", start: "2026-12-○○", end: "2027-01-○○" },
      { no: 2, date: "2026-12-○○", kind: "-1", amount: "-", why: "첫 영상 (기간권은 차감 없이 기록만)", card: c.card, video: c.no + "_01", start: "", end: "" }
    ], remainText: "끝날 2027-01-○○" };
    var rows = [
      { no: 1, date: "2026-12-○○", kind: "결제", amount: "+" + p.count, why: p.name + " 결제", card: "", video: "", start: "", end: "" },
      { no: 2, date: "2026-12-○○", kind: "-1", amount: "-1", why: "첫 영상", card: c.card, video: c.no + "_01", start: "", end: "" }
    ];
    return { type: "건수권", rows: rows, used: 1, remain: p.count - 1, remainText: (p.count - 1) + "건" };
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function currentFile() {
    try { return decodeURIComponent(global.location.pathname.split("/").pop() || ""); } catch (e) { return ""; }
  }

  /* ---------- 공통 부품 ---------- */
  function define(name, cls) { if (global.customElements && !customElements.get(name)) customElements.define(name, cls); }

  /* 프로토타입 길 안내 띠: 목차 · 지금 화면 · 이전/다음 */
  define("proto-bar", class extends HTMLElement {
    connectedCallback() {
      var file = currentFile();
      var i = SCREENS.map(function (s) { return s.file; }).indexOf(file);
      var cur = SCREENS[i] || { code: "", name: document.title };
      var prev = i > 0 ? SCREENS[i - 1] : null, next = i > -1 && i < SCREENS.length - 1 ? SCREENS[i + 1] : null;
      this.innerHTML =
        '<a class="skip" href="#main">본문으로 바로 가기</a>' +
        '<nav class="pbar" aria-label="프로토타입 화면 이동"><div class="wrap">' +
        '<span class="tag">PROTOTYPE</span>' +
        (i !== 0 ? '<a href="00-목차.html" data-nav="toc">목차</a>' : "") +
        '<span class="cur" aria-current="page">' + (cur.code === cur.name ? esc(cur.name) : esc(cur.code) + " " + esc(cur.name)) + "</span>" +
        '<span class="sp">' +
        (prev ? '<a href="' + prev.file + '" data-nav="prev" aria-label="이전 화면: ' + esc(prev.code + " " + prev.name) + '">← 이전</a>' : "") +
        (next ? '<a href="' + next.file + '" data-nav="next" aria-label="다음 화면: ' + esc(next.code + " " + next.name) + '">다음 →</a>' : "") +
        "</span></div></nav>";
    }
  });

  /* 사이트 맨 위 띠: 로고 · 코치 · 오프라인 강습 ↗ · 신청 */
  define("app-header", class extends HTMLElement {
    connectedCallback() {
      var cur = this.getAttribute("current") || "";
      this.innerHTML =
        '<nav class="nav" aria-label="주요 메뉴"><div class="wrap">' +
        '<a href="01-첫화면.html" aria-label="루펠 온라인 코칭 첫 화면"' + (cur === "S1" ? ' aria-current="page"' : "") + '><img src="assets/logo.png" alt="RUPPELL BMX TEAM" width="124" height="18"></a>' +
        "<ul>" +
        '<li class="hide-m"><a href="01-첫화면.html#price">가격</a></li>' +
        '<li><a href="01-첫화면.html#coach">코치</a></li>' +
        '<li><a href="https://jihobmx-hub.github.io/ruppell/" target="_blank" rel="noopener" data-offline>강습 ↗<span class="sr-only"> (오프라인 강습, 새 창)</span></a></li>' +
        '<li><a class="cta-s" href="02-신청서.html"' + (cur === "S2" ? ' aria-current="page"' : "") + ">신청</a></li>" +
        "</ul></div></nav>";
    }
  });

  /* 바닥글: 문의 · 인스타 · 오프라인 강습 · [맞출 것] 사업자 정보 · 처리방침 */
  define("app-footer", class extends HTMLElement {
    connectedCallback() {
      this.innerHTML =
        '<footer class="foot" role="contentinfo"><div class="wrap">' +
        "<p>RUPPELL BMX ACADEMY · 루펠 온라인 코칭 · Instagram " +
        '<a href="https://www.instagram.com/ruppell_bmx_team/" target="_blank" rel="noopener">@ruppell_bmx_team</a></p>' +
        '<p>대표 이지호 · 사업자등록번호 675-54-01021 · 연락처 <a href="tel:01074858084">010-7485-8084</a></p>' +
        '<p>사업자 정보 6가지 중 나머지 <span class="tbd">대표 확인 필요</span><span class="match">맞출 것</span> · ' +
        '개인정보 처리방침 <span class="tbd">대표 확인 필요</span><span class="match">맞출 것</span></p>' +
        '<p><a href="https://jihobmx-hub.github.io/ruppell/" target="_blank" rel="noopener">오프라인 강습 ↗</a></p>' +
        "</div></footer>";
    }
  });

  /* 휴대폰 아래 고정 신청 띠 (신청서 칸에 들어가면 숨김) */
  define("app-sticky-cta", class extends HTMLElement {
    connectedCallback() {
      this.innerHTML = '<div class="sticky-cta"><a class="btn" href="02-신청서.html" data-cta="sticky">신청하기 <span class="arr" aria-hidden="true">→</span></a></div>';
      var bar = this.firstChild, hideFor = this.getAttribute("hide-when");
      var target = hideFor ? document.querySelector(hideFor) : null;
      if (target && "IntersectionObserver" in global) {
        new IntersectionObserver(function (es) { es.forEach(function (e) { bar.classList.toggle("hide", e.isIntersecting); }); }).observe(target);
      }
    }
  });

  /* [미정 n] 자리 알약 */
  define("tbd-chip", class extends HTMLElement {
    connectedCallback() {
      var n = this.getAttribute("n"), t = this.getAttribute("text");
      var label = t || ("미정 " + n);
      this.innerHTML = '<span class="tbd" title="대표 결정 대기">[' + esc(label) + "]</span>";
    }
  });

  global.RP = {
    SCREENS: SCREENS, PRODUCTS: PRODUCTS, SEASON_FINE: SEASON_FINE, DISCIPLINES: DISCIPLINES,
    STATUSES: STATUSES, STATUS_CLASS: STATUS_CLASS, SAMPLE: SAMPLE,
    navigateTo: navigateTo, getPageData: getPageData, clearPageData: clearPageData,
    saveFormData: saveFormData, restoreFormData: restoreFormData, clearFormData: clearFormData,
    saveApplication: saveApplication, getCustomer: getCustomer, resetDemo: resetDemo,
    product: product, won: won, maskPhone: maskPhone, ledger: ledger, esc: esc,
    storeGet: storeGet, storeSet: storeSet
  };
})(window);
