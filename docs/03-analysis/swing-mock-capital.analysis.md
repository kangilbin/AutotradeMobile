# Gap Analysis: swing-mock-capital

- **Date**: 2026-06-24
- **Phase**: Check
- **Match Rate**: 95% (PASS, ≥90%)
- **Design baseline**: 백엔드 계약 변경(모의투자 한도 추적 불가 → null 필드 + `capital_tracking` 플래그) + 클라이언트 요구사항 3건. 별도 design 문서 없음.

## 검토 파일
- `types/swing.ts`
- `components/swing/SwingSummaryCard.tsx`
- `app/(tabs)/stock/add.tsx`
- `components/swing/SettingsTab.tsx`
- `app/(tabs)/swing/detail.tsx` (sweep)
- 소비처 `app/(tabs)/swing/index.tsx`, 헬퍼 `utils/format.ts`

## 타입 계약 — 일치
- `total_capital`/`available_capital` → `number | null`, `capital_tracking: boolean` 추가.
- `CASH_ASSET` → `number | null`.
- `TOTAL_INVESTMENT_AMOUNT`는 `number` 유지(모의는 보유평가만, null 아님). 정확.

## 요구사항별 상태

| # | 요구사항 | 상태 | 근거 |
|---|---------|------|------|
| REQ-1 | 가용자본 표시 (모의 미지원/ null 가드) | PASS | `add.tsx` `capitalTracked = capital_tracking === true && available_capital != null` 이중 가드. tracked일 때만 금액, 아니면 "모의투자 한도 미지원". null 산술/크래시 없음 |
| REQ-2 | 스윙 목록 현금 (null → 미지원) | PASS | `SwingSummaryCard.tsx` `formatCashAsset`: '-' / '미지원' / 포맷 분기. null 산술 없음 |
| REQ-3 | 등록/활성화 폼 한도 검증 가드 | PASS | `add.tsx` `isOverCapital = capitalTracked && ...` → 모의 경고 미발생. `SettingsTab.tsx` `effectiveAvailable` null 가드 |

## 발견된 갭

### 🔵 Low — 두 폼의 "tracked" 판정 기준 불일치
- `add.tsx`: `capital_tracking === true && available_capital != null`
- `SettingsTab.tsx`: `available_capital != null` (capital_tracking 미참조)
- 현재 백엔드가 두 필드를 함께 null 처리하므로 동작은 동일하나, 향후 분기 시 발산 가능. 공통 헬퍼로 통일 권장.

### 🟡 Info — `detail.tsx:84-88` 활성화 에러 알럿이 "원" 하드코딩
- `available_capital.toLocaleString()` + "원". null 가드(L83)는 되어 크래시는 없으나 NASD(미국) 통화 단위 오표기. `SettingsTab.tsx:152-158`은 이미 `formatAmountWithUnit(.., mrktCode)` 사용. 모의 범위 밖이나 일관성 차원 개선 여지.

## Null-safety sweep — 누락 없음
`available_capital`/`total_capital`/`CASH_ASSET`/`capital_tracking` 모든 읽기 경로 확인. 전부 가드되거나 null-safe한 `formatAmountWithUnit`(`utils/format.ts:104-105`) 경유. `total_capital`은 클라이언트 표시에 미사용(타입 전용).

## 권장 조치
1. (선택, 즉시) `SettingsTab.tsx`의 tracked 판정을 `add.tsx`와 동일하게 `capital_tracking` 기반으로 통일 + 공통 헬퍼 추출.
2. (후속, 모의 범위 밖) `detail.tsx:84-88` 알럿 포맷을 `formatAmountWithUnit(.., mrktCode)`로 교체.

## 결론
요구사항 3건 모두 충족, null-safety 누락 0건. **Match Rate 95% → PASS.** 발견 항목은 Low/Info 일관성 이슈로 핵심 동작에 영향 없음. `/pdca report swing-mock-capital` 진행 가능.
