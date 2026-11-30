/**
 * RUPPELL 반 신청 — 구글 시트 연결 장치 (v2: 장난 신청 막기)
 * 신청 페이지에서 보낸 내용을 이 시트의 "신청자" 탭에 한 줄씩 쌓음.
 *
 * 상태 칸 사용법
 *  - 대기: 새로 들어온 신청 (페이지 인원 숫자에 안 들어감)
 *  - 확인: 감독님이 전화·문자로 확인한 신청 (이것만 페이지 인원 숫자에 들어감)
 *  - 취소: 취소했거나 장난 신청
 */

var SHEET_NAME = '신청자';

// 페이지(index.html)의 반 정보와 같아야 함
var CLASSES = {
  balance13:    { name: '밸런스바이크반 1 ~ 3세', min: 5, base: 0 },
  balance47:    { name: '밸런스바이크반 4 ~ 7세', min: 3, base: 0 },
  beginner:     { name: '입문·초급반',            min: 3, base: 0 },
  intermediate: { name: '중급반',                 min: 2, base: 0 },
  elite:        { name: '엘리트반',               min: 1, base: 1 }
};

var HEAD = ['신청일시', '반', '아이 이름', '아이 나이', '보호자 이름', '연락처',
            '타 본 기간', '남긴 말', '개인정보 동의', '상태', '반 코드'];
var COL_STATUS = 10, COL_CODE = 11, COL_PHONE = 6;
var COUNTED_STATUS = '확인';

// 10분 동안 전체 신청이 이 수를 넘으면 잠시 막음 (몰아서 보내는 장난 막기)
var MAX_PER_10MIN = 8;

// 거절할 말 (띄어쓰기·기호를 빼고 비교). 필요하면 여기에 더 넣으면 됨
var BAD_WORDS = ['시발', '씨발', '씨빨', 'ㅅㅂ', '병신', 'ㅂㅅ', '좆', '존나', '보지', '자지', '섹스', '색스',
  '딜도', '발기', '오랄', '펠라', '꼽추', '애미', '느금', '니미', '개새', '새끼', '년아', '꺼져',
  '노무현', '일베', '운지', 'fuck', 'sex', 'dick', 'pussy', 'porn'];

// 타 본 기간별 최소 햇수 (나이보다 길면 말이 안 되는 신청)
var EXP_MIN_YEARS = { '처음': 0, '6개월 미만': 0, '6개월~1년': 0.5, '1~3년': 1, '3년 이상': 3 };

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME, 0);
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold').setBackground('#0A1228').setFontColor('#D9EBFD');
  }
  return sh;
}

function rows_() {
  var sh = getSheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, HEAD.length).getValues();
}

// 페이지에 보여 줄 인원: 감독님이 "확인"으로 바꾼 신청만 셈
function counts_() {
  var out = {};
  Object.keys(CLASSES).forEach(function (k) { out[k] = CLASSES[k].base; });
  rows_().forEach(function (r) {
    var code = r[COL_CODE - 1], st = String(r[COL_STATUS - 1]).trim();
    if (out.hasOwnProperty(code) && st === COUNTED_STATUS) out[code]++;
  });
  return out;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// 시트에서 수식으로 바뀌지 않게 막고, 길이를 자름
function clean_(s, max) {
  s = String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = '\x27' + s;
  return s;
}

function hasBadWord_(texts) {
  var joined = texts.join(' ').toLowerCase().replace(/[\s\.\-_~!@#$%^&*()\[\]{}<>?\/\\|\x27\x22\x60,:;0-9❤♡♥]/g, '');
  return BAD_WORDS.some(function (w) { return joined.indexOf(w) >= 0; });
}

// 이름: 한글 2~5자 또는 영문 2~20자만
function okName_(s) {
  return /^[가-힣]{2,5}$/.test(s) || /^[A-Za-z][A-Za-z ]{1,19}$/.test(s);
}

// 010-2222-2222, 010-4242-4242 같은 장난 번호 막기
function fakePhone_(phone) {
  var tail = phone.replace(/\D/g, '').slice(3);
  var distinct = tail.split('').filter(function (c, i, a) { return a.indexOf(c) === i; }).length;
  var abab = /^(\d\d)\1(\d\d)\2$/.test(tail); // 4242-4848 처럼 두 자리씩 반복
  return distinct <= 2 || abab || /^(\d{4})\1$/.test(tail) || tail === '12345678';
}

// 10분 단위 칸마다 저장된 신청 수를 셈 (거절된 시도는 세지 않음)
function bucketKey_() { return 'saved_' + Math.floor(Date.now() / 600000); }
function tooMany_() {
  return Number(CacheService.getScriptCache().get(bucketKey_()) || 0) >= MAX_PER_10MIN;
}
function countSaved_() {
  var cache = CacheService.getScriptCache(), k = bucketKey_();
  cache.put(k, String(Number(cache.get(k) || 0) + 1), 700);
}

// 페이지가 반별 인원을 물어볼 때 (이름·연락처는 절대 보내지 않음)
function doGet() {
  return json_({ ok: true, counts: counts_() });
}

// 페이지에서 신청서를 보낼 때
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var d;
    try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }

    // 사람 눈에 안 보이는 칸이 채워져 있으면 자동 프로그램으로 보고 조용히 무시
    if (d.website) return json_({ ok: true, counts: counts_() });

    if (tooMany_()) return json_({ ok: false, error: 'too_many', counts: counts_() });

    var cls = CLASSES[d.classId];
    var phone = String(d.phone || '');
    var age = Number(d.childAge);
    var childName = String(d.childName || '').trim(), parentName = String(d.parentName || '').trim();
    var experience = String(d.experience || ''), memo = String(d.memo || '');

    if (!cls || !(age >= 1 && age <= 20) || !/^01[016789]-\d{3,4}-\d{4}$/.test(phone) || d.consent !== true) {
      return json_({ ok: false, error: 'invalid', counts: counts_() });
    }
    if (!okName_(childName) || !okName_(parentName)) {
      return json_({ ok: false, error: 'name', counts: counts_() });
    }
    if (EXP_MIN_YEARS.hasOwnProperty(experience) && EXP_MIN_YEARS[experience] >= age) {
      return json_({ ok: false, error: 'experience', counts: counts_() });
    }
    if (fakePhone_(phone) || hasBadWord_([childName, parentName, memo])) {
      return json_({ ok: false, error: 'blocked', counts: counts_() });
    }

    // 같은 번호로 같은 반에 이미 신청돼 있으면 막음
    var dup = rows_().some(function (r) {
      return String(r[COL_PHONE - 1]).replace(/^\x27/, '') === phone && r[COL_CODE - 1] === d.classId &&
             String(r[COL_STATUS - 1]).trim() !== '취소';
    });
    if (dup) return json_({ ok: false, error: 'duplicate', counts: counts_() });

    getSheet_().appendRow([
      new Date(), cls.name, clean_(childName, 20), age >= 20 ? '20세 이상' : '만 ' + age + '세', clean_(parentName, 20),
      '\x27' + phone, clean_(experience, 20), clean_(memo, 300), '동의', '대기', d.classId
    ]);

    countSaved_();
    notifyNew_(cls, childName);
    return json_({ ok: true, pending: true, counts: counts_() });
  } finally {
    lock.releaseLock();
  }
}

// 새 신청이 들어오면 감독님께 메일 (원치 않으면 false로)
var NOTIFY_EVERY_SIGNUP = true;
function notifyNew_(cls, childName) {
  if (!NOTIFY_EVERY_SIGNUP) return;
  var url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
    '[RUPPELL] 새 신청 확인해 주세요: ' + cls.name,
    childName + ' 어린이가 ' + cls.name + '에 신청했어요.\n' +
    '전화나 문자로 확인한 뒤, 시트의 "상태" 칸을 "확인"으로 바꾸면 페이지 인원 숫자에 들어가요.\n' +
    '장난 신청이면 "취소"로 바꿔 주세요.\n\n신청자 명단: ' + url);
}

// 처음 한 번 실행: 신청자 탭을 만들고 권한을 받음
function setup() {
  getSheet_();
  Logger.log('준비 완료. 지금 인원: ' + JSON.stringify(counts_()));
}

// ── 취소자 자동 정리: 한 달(30일)에 한 번, 상태가 "취소"인 줄을 지움 ──
// 매일 한 번 확인해서, 마지막 정리 후 30일이 지났으면 정리함
function cleanupCanceled() {
  var props = PropertiesService.getScriptProperties();
  var last = Number(props.getProperty('lastCleanup') || 0);
  if (Date.now() - last < 30 * 24 * 3600 * 1000) return;
  var sh = getSheet_();
  var n = sh.getLastRow();
  var removed = 0;
  for (var r = n; r >= 2; r--) {
    if (String(sh.getRange(r, COL_STATUS).getValue()).trim() === '취소') { sh.deleteRow(r); removed++; }
  }
  props.setProperty('lastCleanup', String(Date.now()));
  Logger.log('취소자 ' + removed + '건 정리');
}

// 처음 한 번 실행: 오늘 바로 정리하고, 매일 확인하는 자동 실행을 켬
function startMonthlyCleanup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'cleanupCanceled') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('cleanupCanceled').timeBased().everyDays(1).atHour(4).create();
  PropertiesService.getScriptProperties().deleteProperty('lastCleanup');
  cleanupCanceled();
}
