# Design: 스윙 전량 매도 기능

> Plan 문서: `docs/01-plan/features/swing-sell-all.plan.md`

## 1. 아키텍처 개요

```
┌─────────────────┐     ┌──────────────┐     ┌──────────────┐
│  detail.tsx      │────▶│ backEndApi.ts │────▶│ POST         │
│  (전량매도 버튼) │     │ sellAll()    │     │/orders/sell-all│
└─────────────────┘     └──────────────┘     └──────────────┘
         │
         ▼
   확인 Alert (2단계)
         │
    ┌────┴────┐
    │취소     확인│
    └────┬────┘
         ▼
    API 호출 → 결과 Alert
```

## 2. 변경 파일 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| `types/order.ts` | 신규 | SellAllRequest 타입 정의 |
| `contexts/backEndApi.ts` | 수정 | sellAll() API 함수 추가 |
| `app/(tabs)/swing/detail.tsx` | 수정 | 전량 매도 버튼 및 핸들러 추가 |

## 3. 상세 설계

### 3.1 타입 정의 (`types/order.ts`)

```typescript
// 전량 매도 요청 타입
export type SellAllRequest = {
    ST_CODE: string;    // 종목코드
    MRKT_CODE: string;  // 시장구분코드 (J, NX, UN, NASD)
    QTY: number;        // 매도 수량
};
```

### 3.2 API 함수 (`contexts/backEndApi.ts`)

```typescript
/**
 * 전량 매도 주문
 */
export const sellAll = async (param: SellAllRequest): Promise<any | undefined> => {
    return handleApiRequest(
        () => api.post('/orders/sell-all', param),
        '전량 매도'
    );
};
```

- 기존 `handleApiRequest` 패턴을 그대로 따름
- import에 `SellAllRequest` 타입 추가

### 3.3 전량 매도 핸들러 (`detail.tsx`)

#### 3.3.1 확인 Alert 플로우 (핵심 — 2단계 확인)

사용자의 실수로 인한 의도치 않은 매도를 방지하기 위해 **확인 Alert**을 반드시 표시한다.

```
[사용자] 전량매도 버튼 터치
        │
        ▼
┌─────────────────────────────┐
│      전량 매도 확인           │
│                             │
│  {종목명} {보유수량}주를     │
│  시장가로 전량 매도합니다.   │
│  이 작업은 취소할 수 없습니다.│
│                             │
│      [취소]    [매도]        │
│              (destructive)   │
└─────────────────────────────┘
        │
   [매도] 선택 시
        ▼
   API 호출 (POST /orders/sell-all)
        │
   ┌────┴────┐
   성공      실패
   │         │
   ▼         ▼
 성공 Alert  에러 Alert
 + 데이터    "전량 매도 중
   갱신       오류가 발생했습니다"
```

#### 3.3.2 핸들러 구현 상세

```typescript
const handleSellAll = async () => {
    if (!swingData || swingData.HLDG_QTY <= 0) return;

    Alert.alert(
        '전량 매도 확인',
        `${swingData.ST_NM} ${swingData.HLDG_QTY}주를 시장가로 전량 매도합니다.\n이 작업은 취소할 수 없습니다.`,
        [
            { text: '취소', style: 'cancel' },
            {
                text: '매도',
                style: 'destructive',
                onPress: async () => {
                    try {
                        const result = await sellAll({
                            ST_CODE: swingData.ST_CODE,
                            MRKT_CODE: (swingData as any).MRKT_CODE || mrktCode,
                            QTY: swingData.HLDG_QTY,
                        });
                        if (result) {
                            Alert.alert('매도 완료', '전량 매도 주문이 접수되었습니다.');
                            setSwingData(prev => prev ? {
                                ...prev,
                                HLDG_QTY: 0,
                                EVLU_AMT: 0,
                                EVLU_PFLS_AMT: 0,
                                EVLU_PFLS_RT: 0,
                            } : null);
                        }
                    } catch (error) {
                        Alert.alert('오류', '전량 매도 중 오류가 발생했습니다.');
                    }
                },
            },
        ]
    );
};
```

**핵심 설계 포인트:**
- `style: 'destructive'`로 매도 버튼을 빨간색으로 표시 (iOS)
- Alert 메시지에 **종목명 + 수량 + "취소 불가" 경고** 명시
- 보유수량 0 이하일 때 핸들러 early return

#### 3.3.3 MRKT_CODE 처리

swingData에 MRKT_CODE가 포함되지 않을 수 있으므로, 현재 화면의 `mrktCode` (useMarketStore)를 fallback으로 사용한다. 단, detail.tsx에서 `useMarketStore`를 현재 import하지 않으므로 추가 필요.

```typescript
import { useMarketStore } from '../../../utils/useMarketStore';
// ...
const mrktCode = useMarketStore((s) => s.mrktCode);
```

### 3.4 UI 설계 (`detail.tsx` bottomActions)

#### 3.4.1 버튼 배치

```
┌───────────────────────────────────────────────┐
│  [백테스트]   [전량매도]   [활성화/비활성화]   │
│   flex: 1      flex: 1       flex: 1.5        │
│  secondary    warning       primary           │
│  #4A90E2      #FF9500       #4ECDC4/#E74C3C   │
└───────────────────────────────────────────────┘
```

#### 3.4.2 전량매도 버튼 스타일

```typescript
// 새로운 스타일 추가
sellButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#FF9500',  // 주황색 — 경고성 액션
},
sellButtonDisabled: {
    backgroundColor: '#D1D5DB',  // 회색 — 비활성화
},
sellButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
},
```

#### 3.4.3 보유수량 0일 때 비활성화

```typescript
<TouchableOpacity
    style={[
        styles.sellButton,
        swingData.HLDG_QTY <= 0 && styles.sellButtonDisabled,
    ]}
    onPress={handleSellAll}
    disabled={swingData.HLDG_QTY <= 0}
>
    <Ionicons name="cash-outline" size={18} color="#FFFFFF" />
    <Text style={styles.sellButtonText}>전량매도</Text>
</TouchableOpacity>
```

## 4. 기존 스타일 조정

버튼이 2개 → 3개로 증가하므로 flex 비율 조정:

| 버튼 | 기존 flex | 변경 flex |
|------|----------|----------|
| 백테스트 | 1 | 1 |
| 전량매도 | — | 1 (신규) |
| 활성화/비활성화 | 1.5 | 1.5 |

## 5. 예외 처리

| 상황 | 처리 방법 |
|------|----------|
| 보유수량 0 | 버튼 disabled + 회색 처리 |
| API 실패 (네트워크) | `handleApiRequest` 내부 에러 처리 → Alert |
| API 실패 (장 마감 등) | 백엔드 에러 메시지 → Alert |
| swingData null | `handleSellAll` early return |

## 6. 구현 순서

1. `types/order.ts` 생성 — `SellAllRequest` 타입 정의
2. `contexts/backEndApi.ts` 수정 — `sellAll()` 함수 추가
3. `app/(tabs)/swing/detail.tsx` 수정:
   - `useMarketStore` import 추가
   - `handleSellAll` 핸들러 추가
   - bottomActions에 전량매도 버튼 추가
   - 스타일 추가 (`sellButton`, `sellButtonDisabled`, `sellButtonText`)
