# Gap Analysis: swing-sell-all (스윙 전량 매도)

> 분석일: 2026-05-10 (v2 — UI 위치 변경 반영)
> 설계 문서: `docs/02-design/features/swing-sell-all.design.md`

## Overall Score

| Category | Score | Status |
|----------|:-----:|:------:|
| Design Match | 95% | PASS |
| Architecture Compliance | 100% | PASS |
| Convention Compliance | 98% | PASS |
| **Overall** | **97%** | **PASS** |

## 의도적 변경 (사용자 피드백, Gap 아님)

| # | 설계 | 구현 | 사유 |
|---|------|------|------|
| 1 | bottomActions에 버튼 배치 | SettingsTab 컨텐츠 내부 "주문" 섹션 | UX: 활성화 버튼과 분리 |
| 2 | disabled + 회색 비활성화 | 보유수량 0이면 섹션 숨김 | UX: 깔끔한 UI |
| 3 | 버튼에 수량 표시 | "전량 매도" (수량 미표시) | UX: 위에 이미 수량 표시 |
| 4 | SettingsTab에 prop 없음 | onSellAll prop 추가 | 변경 #1에 따른 필수 조치 |

## 비교 항목 (7개)

| # | 항목 | 결과 | 비고 |
|---|------|:----:|------|
| 1 | 타입 정의 (SellAllRequest) | MATCH | 필드 3개 일치 |
| 2 | API 함수 (sellAll) | MATCH | 에러 패턴은 코드베이스 컨벤션 준수 |
| 3 | 확인 Alert 플로우 | MATCH | 종목명+수량+경고+destructive |
| 4 | 핸들러 구현 (handleSellAll) | MATCH | early return, 데이터 갱신 4필드 |
| 5 | MRKT_CODE 처리 | MATCH | useMarketStore fallback |
| 6 | UI 스타일 | MATCH | #FF9500 주황색, 아이콘 cash-outline |
| 7 | 예외 처리 | MATCH | null 체크, API 실패 Alert |

## 구현 파일 (4개)

| 파일 | 변경 내용 |
|------|----------|
| `types/order.ts` | SellAllRequest 타입 정의 (신규) |
| `contexts/backEndApi.ts` | sellAll() API 함수 + import 추가 |
| `app/(tabs)/swing/detail.tsx` | handleSellAll 핸들러, onSellAll prop 전달 |
| `components/swing/SettingsTab.tsx` | "주문" 섹션 + 전량매도 버튼 UI |

## 결론

Match Rate **97%** >= 90% 기준 충족. 코드 변경 불필요.