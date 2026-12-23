# Design: account-validation

> 계좌 등록 전 계좌번호 유효성 검증 기능 설계

## 1. 설계 개요

Plan 문서(`account-validation.plan.md`) 기반으로 2개 파일을 수정한다.
백엔드 `POST /accounts/verify` API를 호출하는 함수를 추가하고,
계좌 등록 흐름에 검증 단계를 삽입한다.

## 2. 변경 파일 목록

| # | 파일 | 변경 유형 | 설명 |
|---|------|----------|------|
| 1 | `contexts/backEndApi.ts` | 함수 추가 | `verifyAccount` API 함수 |
| 2 | `app/account/add.tsx` | 로직 수정 | 검증 흐름 + 로딩 상태 |

## 3. 상세 설계

### 3-1. `contexts/backEndApi.ts` — verifyAccount 함수

기존 `addAccount` 패턴을 따른다.

```typescript
// 계좌 검증
export const verifyAccount = async (param: AddAccountRequest): Promise<boolean> => {
    try {
        const response = await api.post('/accounts/verify', param);
        return !!response.data;
    } catch (error: unknown) {
        handleApiError(error, '계좌 검증');
        return false;
    }
};
```

**설계 결정:**
- 반환 타입을 `boolean`으로 단순화 (검증 결과만 필요)
- `AddAccountRequest` 타입 재사용 (`ACCOUNT_NO`, `AUTH_ID` — 백엔드 `AccountVerifyRequest`와 동일)
- 실패 시 `handleApiError`가 Alert 표시 → `false` 반환

### 3-2. `app/account/add.tsx` — handleSave 흐름 변경

#### 상태 추가

```typescript
const [isSubmitting, setIsSubmitting] = useState(false);
```

#### handleSave 변경

```typescript
const handleSave = async () => {
    if (!form.ACCOUNT_NO) return (acctRef.current as TextInput)?.focus();
    if (!form.AUTH_ID) return Alert.alert('알림', '보안 키를 선택하세요.');

    setIsSubmitting(true);
    try {
        // Step 1: 계좌 검증
        const isValid = await verifyAccount(form);
        if (!isValid) {
            Alert.alert('검증 실패', '계좌번호 또는 보안키를 확인해주세요.');
            return;
        }

        // Step 2: 계좌 등록
        await addAccount(form);
        Alert.alert('완료', '계좌가 추가되었습니다.');
        router.back();
    } finally {
        setIsSubmitting(false);
    }
};
```

#### 등록 버튼 변경

```tsx
<TouchableOpacity
    style={[styles.submitButton, isFormValid && !isSubmitting ? styles.submitEnabled : styles.submitDisabled]}
    disabled={!isFormValid || isSubmitting}
    onPress={handleSave}
    activeOpacity={0.8}
>
    <Ionicons
        name={isSubmitting ? "hourglass-outline" : "checkmark-circle-outline"}
        size={20}
        color={Colors.textWhite}
        style={styles.submitIcon}
    />
    <Text style={styles.submitText}>{isSubmitting ? '검증 중...' : '계좌 등록'}</Text>
</TouchableOpacity>
```

## 4. 시퀀스 다이어그램

```
사용자          add.tsx              backEndApi.ts         백엔드
  |                |                      |                  |
  |-- [등록 클릭] ->|                      |                  |
  |                |-- setIsSubmitting --->|                  |
  |                |-- verifyAccount() -->|                  |
  |                |                      |-- POST /verify ->|
  |                |                      |<-- 200 OK -------|
  |                |<-- true -------------|                  |
  |                |-- addAccount() ----->|                  |
  |                |                      |-- POST /accounts>|
  |                |                      |<-- 200 OK -------|
  |                |<-- AccountStatus ----|                  |
  |<- Alert 완료 --|                      |                  |
  |<- router.back--|                      |                  |
  |                |                      |                  |
  | [검증 실패 시]  |                      |                  |
  |                |                      |-- POST /verify ->|
  |                |                      |<-- 4xx Error ----|
  |                |<-- false ------------|                  |
  |<- Alert 실패 --|                      |                  |
```

## 5. import 변경

```typescript
// app/account/add.tsx
import {
    addAccount,
    AddAccountRequest,
    addAuth,
    deleteAuth,
    getAuthList,
    verifyAccount,  // 추가
} from "../../contexts/backEndApi";
```

## 6. 구현 순서

1. `contexts/backEndApi.ts`에 `verifyAccount` 함수 추가
2. `app/account/add.tsx`에 `verifyAccount` import 추가
3. `isSubmitting` 상태 추가
4. `handleSave` 로직 변경 (verify → add)
5. 등록 버튼 UI 변경 (로딩 표시 + disabled)
