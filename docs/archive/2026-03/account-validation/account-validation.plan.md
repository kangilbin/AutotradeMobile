# Plan: account-validation

> 계좌 등록 전 계좌번호 유효성 검증 기능 추가

## 1. 개요

현재 `app/account/add.tsx` 화면에서 계좌번호와 보안키를 선택한 후 바로 등록(`POST /accounts`)을 진행한다.
계좌번호가 실제로 유효한지, 선택한 보안키와 매칭되는지 검증 없이 등록되므로
잘못된 계좌가 등록될 수 있다.

백엔드에 이미 `POST /accounts/verify` 엔드포인트가 존재하므로,
등록 전에 이 API를 호출하여 계좌 유효성을 확인하고,
실패 시 사용자에게 안내하는 흐름을 추가한다.

## 2. 문제 분석

### 2-1. 계좌 검증 없이 바로 등록 (심각도: 높음)
- `handleSave`에서 빈 값 체크만 수행 후 곧바로 `addAccount(form)` 호출
- 존재하지 않는 계좌번호, 잘못된 보안키 조합도 등록됨
- 이후 잔고 조회, 스윙 매매 등에서 연쇄 에러 발생 가능

### 2-2. 프론트엔드에 verify API 함수 없음 (심각도: 낮음)
- 백엔드 `POST /accounts/verify`는 이미 구현 완료
- 요청 스키마: `{ ACCOUNT_NO: string, AUTH_ID: int }` — 기존 `AddAccountRequest`와 동일
- 프론트엔드 `backEndApi.ts`에 호출 함수만 추가하면 됨

## 3. 범위

### 포함
- `contexts/backEndApi.ts` — `verifyAccount` API 함수 추가
- `app/account/add.tsx` — 등록 전 검증 로직 추가, UX 피드백 (로딩/에러)

### 제외
- 백엔드 `/accounts/verify` 수정 (이미 완성)
- 계좌 목록/삭제 등 다른 계좌 관련 화면
- 보안키 추가 모달 로직

## 4. 해결 방안

### 4-1. backEndApi.ts — verifyAccount 함수 추가

```typescript
export const verifyAccount = async (param: AddAccountRequest): Promise<boolean> => {
    const response = await api.post('/accounts/verify', param);
    return !!response;
};
```

- 기존 `AddAccountRequest` 타입 재사용 (ACCOUNT_NO, AUTH_ID)
- 성공 시 `true`, 실패 시 `handleApiError`에서 Alert 후 `undefined` → `false`

### 4-2. add.tsx — handleSave 흐름 변경

**변경 전:**
```
[등록 버튼] → addAccount() → 완료 Alert → router.back()
```

**변경 후:**
```
[등록 버튼] → verifyAccount() → 성공 → addAccount() → 완료 Alert → router.back()
                               → 실패 → "계좌번호 또는 보안키를 확인해주세요" Alert
```

### 4-3. UX 개선
- 등록 버튼 클릭 시 로딩 상태 추가 (중복 클릭 방지)
- 검증 실패 시 명확한 에러 메시지 표시

## 5. 영향 분석

| 파일 | 변경 내용 | 영향도 |
|------|----------|--------|
| `contexts/backEndApi.ts` | `verifyAccount` 함수 추가 | 낮음 (신규 함수) |
| `app/account/add.tsx` | `handleSave` 로직 변경 + 로딩 상태 | 중간 |

## 6. 기술 상세

### 백엔드 API 스펙

| 항목 | 값 |
|------|-----|
| URL | `POST /accounts/verify` |
| Request | `{ ACCOUNT_NO: string, AUTH_ID: number }` |
| 성공 응답 | `{ success: true, message: "계좌번호 검증 성공", data: {...} }` |
| 실패 응답 | 에러 응답 (handleApiError에서 처리) |

### 참조 백엔드 소스
- Router: `/Users/apple/IdeaProjects/AutoTrader/app/domain/account/router.py`
- Schema: `AccountVerifyRequest(ACCOUNT_NO: str, AUTH_ID: int)`
- Service: `service.verify_account(user_id, request.AUTH_ID, request.ACCOUNT_NO)`

## 7. 작업 목록

- [ ] `contexts/backEndApi.ts`에 `verifyAccount` 함수 추가
- [ ] `app/account/add.tsx`에 로딩 상태(`isSubmitting`) 추가
- [ ] `handleSave`에서 `addAccount` 호출 전 `verifyAccount` 선행 호출
- [ ] 검증 실패 시 Alert("계좌번호 또는 보안키를 확인해주세요") 표시
- [ ] 검증 성공 시 기존 `addAccount` → 완료 Alert → `router.back()` 유지
- [ ] 등록 버튼 로딩 중 disabled 처리
