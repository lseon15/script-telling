# 기기 간 동기화 설정 (Supabase)

폰과 맥북이 같은 '동기화 코드'로 학습 진도를 자동으로 맞추게 하는 설정이다. 한 번만 해두면 된다. 무료이고 로그인도 없다.

소요 시간 약 5분. 준비물: Supabase 무료 계정.

---

## 1. Supabase 프로젝트 만들기

1. https://supabase.com 접속 → **Start your project** → GitHub나 이메일로 가입.
2. **New project** 클릭.
   - Name: 아무거나 (예: `script-telling`)
   - Database Password: 아무 비밀번호나 입력하고 **따로 적어둘 필요 없다**(이 앱은 안 씀).
   - Region: `Northeast Asia (Seoul)` 또는 가까운 곳.
3. **Create new project** → 1~2분 기다리면 준비됨.

## 2. 저장소 만들기 (SQL 한 번 붙여넣기)

1. 왼쪽 메뉴에서 **SQL Editor** 클릭 → **New query**.
2. 아래 전체를 복사해 붙여넣고 오른쪽 아래 **Run** (또는 Ctrl/Cmd+Enter).

```sql
create table if not exists public.st_sync (
  code_hash  text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.st_sync enable row level security;
-- 정책을 하나도 두지 않아 테이블에 직접 접근은 전부 차단된다.
-- 아래 함수(코드를 아는 사람만 동작)를 통해서만 읽고 쓴다.

create or replace function public.sync_pull(p_code text)
returns table(data jsonb, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select s.data, s.updated_at from public.st_sync s
  where s.code_hash = encode(sha256(convert_to(p_code, 'UTF8')), 'hex');
$$;

create or replace function public.sync_push(p_code text, p_data jsonb)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare ts timestamptz := now();
begin
  insert into public.st_sync(code_hash, data, updated_at)
  values (encode(sha256(convert_to(p_code, 'UTF8')), 'hex'), p_data, ts)
  on conflict (code_hash) do update set data = excluded.data, updated_at = ts;
  return ts;
end;
$$;

revoke all on function public.sync_pull(text)        from public;
revoke all on function public.sync_push(text, jsonb) from public;
grant execute on function public.sync_pull(text)        to anon, authenticated;
grant execute on function public.sync_push(text, jsonb) to anon, authenticated;
```

`Success. No rows returned` 이 뜨면 성공이다.

## 3. 주소와 키 복사

가장 쉬운 방법: 프로젝트 화면 맨 위에 있는 **Connect** 버튼을 누르면 두 값이 한 번에 보인다.

- **Project URL** — `https://xxxxxxxx.supabase.co` 형태. 복사.
- **Publishable key** — `sb_publishable_...` 로 시작하는 문자열. 복사.

Connect 버튼이 안 보이면 왼쪽 메뉴 맨 아래 **Project Settings**(톱니) → **API Keys** 로 가면 Publishable key가 있다. 예전 방식의 `anon` 키(`eyJhbGci...`)는 같은 화면의 **Legacy API Keys** 탭에 있는데, 이걸 넣어도 된다. 둘 중 하나만 있으면 된다.

**주의: 같은 화면의 Secret key(`sb_secret_...`)나 `service_role` 키는 절대 넣지 말 것.** 이건 모든 권한을 가진 키라 공개되면 안 된다. 앱도 이 키는 받지 않게 막아뒀다.

(Publishable/anon 키는 공개용으로 설계된 키라 앱에 넣어도 안전하다. 위 2번 설정 덕분에 '동기화 코드'를 모르면 아무것도 읽거나 쓸 수 없다.)

## 4. 앱에 입력 (두 기기 모두)

1. 폰에서 Script-telling을 열고, 홈 화면 제목 아래 **"기기 간 동기화 꺼짐 · 설정"** 칩을 누른다.
2. 세 칸을 채운다.
   - 프로젝트 URL: 3번의 Project URL
   - Publishable key: 3번의 Publishable key (또는 anon 키)
   - 동기화 코드: **생성** 버튼을 눌러 코드를 하나 만든다 (예: `R62H-E2AJ-QELX-EBDF`). **이 코드를 메모해 둔다.**
3. **저장하고 연결**. "동기화됨"으로 바뀌면 끝. "동기화 실패"가 뜨면 칩을 눌러 원인을 확인하고 아래 **문제 해결**을 본다.
4. **맥북에서도** 같은 주소로 앱을 열고(아래 **맥북에서 열기**) → 같은 칩을 눌러 → **URL·키는 동일하게, 동기화 코드도 폰과 똑같이** 입력(또는 붙여넣기) → 저장하고 연결.

이제 두 기기가 같은 코드를 공유하므로 진도가 자동으로 맞춰진다.

---

## 맥북에서 열기

1. 앱 주소를 확인한다. GitHub 저장소 → **Settings → Pages** 맨 위 "Your site is live at …"에 나오는 주소다 (예: `https://아이디.github.io/저장소이름/`).
2. 맥북의 Safari나 Chrome 주소창에 그 주소를 입력한다.
3. 앱처럼 쓰려면:
   - **Safari** (macOS Sonoma 이상): 메뉴 막대 **파일 → Dock에 추가**
   - **Chrome**: 주소창 오른쪽의 설치 아이콘, 또는 **⋮ → 전송, 저장 및 공유 → 페이지를 앱으로 설치**
4. Dock(또는 Launchpad)의 Script-telling 아이콘으로 실행한 뒤 위 4번처럼 동기화를 연결한다.

키와 코드를 맥북으로 옮길 때는 폰 메모에 적어 AirDrop으로 보내거나, 맥북에서 Supabase에 직접 로그인해 Connect 버튼으로 키를 다시 복사하면 편하다.

---

## 문제 해결

칩을 누르면 실패 원인과 오류 내용이 보인다. 설정 화면 맨 위의 **앱 버전**(예: `앱 v9`)도 함께 확인한다.

**1. 앱이 최신 버전이 아닐 때** — 앱 버전이 안 보이거나 최신이 아니면, GitHub에 새 `index.html`과 `sw.js`를 올렸는지 확인하고 앱을 **완전히 닫았다가 다시 여는 것을 두 번** 한다. (v9부터는 한 번만 열어도 최신 버전이 뜬다.)

**2. "동기화 함수가 없어" / "권한 문제" / "SQL이 예전 버전"** — Supabase SQL Editor에서 2단계 SQL을 한 번 더 실행한 다음, 아래도 실행한다.

```sql
grant usage on schema public to anon, authenticated;
grant execute on function public.sync_pull(text)        to anon, authenticated;
grant execute on function public.sync_push(text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
```

DB 쪽이 정상인지 확인하려면 아래를 실행해서 날짜·시간이 나오면 정상이다.

```sql
select public.sync_push('TEST-0000', '{"scripts":[]}'::jsonb);
delete from public.st_sync where code_hash = encode(sha256(convert_to('TEST-0000','UTF8')),'hex');
```

**3. "키가 맞지 않아"** — Publishable key 전체(`sb_publishable_`부터 끝까지)를 정확히 복사했는지 확인한다. Supabase의 **Connect** 버튼에서 다시 복사해 붙여넣는 게 가장 확실하다.

**4. "서버에 연결이 안 돼"** — 프로젝트 URL이 `https://xxxx.supabase.co` 형태로 정확한지 확인한다. Supabase 무료 프로젝트는 오래 안 쓰면 일시정지되는데, 그 경우 Supabase 대시보드에서 **Restore** 하면 된다.

그래도 안 되면 칩을 눌렀을 때 나오는 **오류 내용** 줄을 그대로 알려주면 된다.

---

## 작동 방식 · 알아둘 점

- 앱을 열거나 다시 돌아올 때마다 자동으로 원격을 확인하고, 학습하면 몇 초 뒤 자동으로 올라간다. 홈 화면 칩에 상태(동기화됨 / 변경됨·곧 동기화 / 오프라인)가 보인다.
- **한 번에 한 기기에서** 공부하면 충돌이 없다. 양쪽을 동시에 켜두고 번갈아 바꾸면, 나중에 저장된 쪽 진도가 이긴다(스크립트 자체는 양쪽 것이 합쳐져 사라지지 않는다).
- 동기화 코드는 사실상 비밀번호다. 노출되면 그 코드를 아는 사람이 데이터를 볼 수 있으니, 공유하지 말 것. 바꾸고 싶으면 두 기기에서 새 코드로 다시 저장하면 된다(이전 데이터는 한쪽에서 한 번 더 올리면 새 코드로 옮겨진다).
- 동기화를 꺼도 기기 안 데이터는 그대로 남는다. 설정 화면의 **연결 해제**로 언제든 끌 수 있다.
- 기존 백업(내보내기/불러오기) 기능도 그대로 있다. 동기화와 별개의 안전장치로 가끔 써도 좋다.
