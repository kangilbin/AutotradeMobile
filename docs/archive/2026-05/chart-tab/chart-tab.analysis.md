# Analysis: chart-tab (Gap 분석 보고서)

> **Feature**: chart-tab (스윙 차트 탭 플랫 리디자인)
> **Phase**: Check (PDCA 3/4)
> **Analysis Date**: 2026-05-24
> **Design Doc**: `docs/02-design/features/chart-tab.design.md`
> **Implementation**: `components/swing/ChartTab.tsx`
> **Entry Point**: `app/(tabs)/swing/detail.tsx` (lines 308-311)

---

## Overall Scores

| Category | Score | Status |
|----------|:-----:|:------:|
| Design Match (Visual / Structure) | 100% | ✅ |
| Functional Preservation | 100% | ✅ |
| Convention Compliance (RN/TS) | 100% | ✅ |
| Entry Point Stability | 100% | ✅ |
| **Overall Match Rate** | **100%** | ✅ |

---

## Section-by-Section Verification

### §3.1 Container Structure — ✅ MATCH

| Design Spec | Impl Location | Status |
|---|---|---|
| Root: `View` (not ScrollView) | ChartTab.tsx:58 | ✅ |
| `ScrollView` import removed | ChartTab.tsx:2 (only `View, Text, StyleSheet, ActivityIndicator`) | ✅ |
| 3 children: `legendBar` → `chartArea` → `statsBar` | ChartTab.tsx:60, 78, 101 | ✅ |
| `content` wrapper removed | confirmed absent | ✅ |

### §3.2 Style Definitions — ✅ MATCH (line-by-line)

| Token | Design | Impl Line | Status |
|---|---|---|---|
| `container.flex: 1` | ✓ | ChartTab.tsx:124 | ✅ |
| `container.backgroundColor: Colors.cardBackground` | ✓ | ChartTab.tsx:125 | ✅ |
| `legendBar.height: 36` | ✓ | ChartTab.tsx:134 | ✅ |
| `legendBar.borderBottomWidth: 1` + `borderBottomColor: Colors.border` | ✓ | ChartTab.tsx:136-137 | ✅ |
| `legendBar.gap: Spacing.lg` (=16) | ✓ | ChartTab.tsx:133 | ✅ |
| `legendBar.paddingHorizontal: Spacing.lg` | ✓ | ChartTab.tsx:135 | ✅ |
| `legendDot.width/height: 8` (axis: 10→8) | ✓ | ChartTab.tsx:145-146 | ✅ |
| `legendDot.borderRadius: 4` (원형 dot, 카드 효과 아님) | ✓ | ChartTab.tsx:147 | ✅ |
| `legendText.fontSize: FontSizes.sm` (=12) | ✓ | ChartTab.tsx:150 | ✅ |
| `chartArea.flex: 1` | ✓ | ChartTab.tsx:157 | ✅ |
| `chartArea.position: 'relative'` | ✓ | ChartTab.tsx:158 | ✅ |
| `statsBar.height: 56` | ✓ | ChartTab.tsx:179 | ✅ |
| `statsBar.borderTopWidth: 1` + `borderTopColor: Colors.border` | ✓ | ChartTab.tsx:180-181 | ✅ |
| `statsBar` — shadow/radius/elevation 0개 | ✓ | ChartTab.tsx:177-183 (clean) | ✅ |
| `statDivider.width: 1` | ✓ | ChartTab.tsx:190 | ✅ |
| `statDivider.marginVertical: Spacing.sm` (=8) | ✓ | ChartTab.tsx:192 | ✅ |
| `statValue.fontSize: FontSizes.lg` (=16, axis: 20→16) | ✓ | ChartTab.tsx:195 | ✅ |
| `statValue.fontWeight: '700'` + `color: Colors.textPrimary` | ✓ | ChartTab.tsx:196-197 | ✅ |
| `statLabel.fontSize: FontSizes.xs` (=10) | ✓ | ChartTab.tsx:200 | ✅ |
| `statLabel.marginTop: 2` | ✓ | ChartTab.tsx:203 | ✅ |
| Loading 스타일 유지 | ✓ | ChartTab.tsx:207-216 | ✅ |
| `loadingMoreOverlay` & `loadingMoreText` 유지 | ✓ | ChartTab.tsx:160-174 | ✅ |

### §3.3 JSX Structure — ✅ MATCH

| Design Element | Impl Line | Status |
|---|---|---|
| Legend bar: 매수/매도 + conditional 20EMA | ChartTab.tsx:60-75 | ✅ |
| `lineOverlays.length > 0` gate on EMA legend | ChartTab.tsx:69 | ✅ |
| `chartArea` wrap with `priceCandles.length > 0` gate | ChartTab.tsx:78-79 | ✅ |
| `StockChart` props 동일 (data/markers/chartType/lineOverlays/onVisibleRangeChange/webViewRef) | ChartTab.tsx:81-88 | ✅ |
| `loadingMore` overlay nested inside chartArea | ChartTab.tsx:89-94 | ✅ |
| `stats &&` conditional rendering of `statsBar` | ChartTab.tsx:100 | ✅ |
| stat items 순서: total_count → buy_count → sell_count | ChartTab.tsx:102-115 | ✅ |
| `buy_count` colored `Colors.profit`, `sell_count` colored `Colors.loss` | ChartTab.tsx:108, 113 | ✅ |

---

## §5 Acceptance — Visual Verification

| Criterion | Verification | Status |
|---|---|---|
| 좌우 패딩 0 | container/chartArea 모두 `padding*` 속성 없음 | ✅ |
| 범례 ↔ 차트 1px 보더 | `legendBar.borderBottomWidth: 1` (line 136) | ✅ |
| 차트 ↔ 통계 1px 보더 | `statsBar.borderTopWidth: 1` (line 180) | ✅ |
| `borderRadius`/`shadow`/`elevation` 0개 in container/chart/stats | line 147의 `legendDot.borderRadius: 4`만 존재 (원형 dot 용도이며 카드 효과 아님). `shadow*`, `elevation`, `Shadows.*` import 모두 부재 | ✅ |
| 통계 내부 divider 위아래 마진 | `statDivider.marginVertical: Spacing.sm` (line 192) | ✅ |

## §5 Acceptance — Functional Preservation

| Criterion | Impl Evidence | Status |
|---|---|---|
| 로딩 인디케이터 | ChartTab.tsx:48-55 (early-return on `loading`) | ✅ |
| `loadEarlierData` 정상 동작 | ChartTab.tsx:41-43 (`range.fromIdx <= 5 && hasEarlierData && !loadingMore`) | ✅ |
| `handleVisibleRangeChange` 정상 동작 | ChartTab.tsx:38-44, wired to StockChart line 86 | ✅ |
| `stats` fetch 후 하단 바 반영 | ChartTab.tsx:31-36 (useEffect on `swingData?.SWING_ID`) | ✅ |
| `lineOverlays` 빈 경우 EMA 숨김 | ChartTab.tsx:69 (`lineOverlays.length > 0 &&`) | ✅ |

## §5 Acceptance — Regression Prevention

| Criterion | Impl Evidence | Status |
|---|---|---|
| stats 미수신 시 차트가 statsBar 영역까지 확장 | `statsBar`가 `{stats && …}`로 조건부 렌더 (line 100); null 시 `chartArea` (flex:1)가 남은 공간을 자동으로 차지 | ✅ |
| iOS/Android 동일 렌더링 | `Platform.select` 없음, 네이티브 특화 스타일 없음, 순수 flex+border 레이아웃 | ✅ |

## Entry Point Stability — ✅ MATCH

`app/(tabs)/swing/detail.tsx` lines 308-311:
```tsx
) : activeTab === 1 ? (
    <View style={{ flex: 1 }}>
        <ChartTab swingData={swingData} />
    </View>
```
디자인 계약 "**변경 없음**" 부합 — 부모 wrapper `<View style={{ flex: 1 }}>` 유지, ChartTab은 내부적으로 자체 `flex:1` 처리.

---

## Differences Found

### Missing Features (Design O, Implementation X)
없음.

### Added Features (Design X, Implementation O)
없음.

### Changed Features (Design ≠ Implementation)
없음.

---

## Convention Compliance (Phase 2)

| Category | Check | Status |
|---|---|---|
| Component naming (PascalCase) | `ChartTab` | ✅ |
| File naming (PascalCase.tsx) | `ChartTab.tsx` | ✅ |
| Import order | external (react, react-native, webview) → internal (types, components, hooks, contexts, constants) | ✅ |
| Hook usage | `useRef`, `useCallback`, `useState`, `useEffect`, `useTradeHistory` rules of hooks 준수 | ✅ |
| `useCallback` for stable handler | `handleVisibleRangeChange` 적절히 메모이제이션 (line 38-44) | ✅ |
| TypeScript types | `ChartTabProps`, `TradeStats`, `VisibleRange` 명시적 타입 | ✅ |
| Constants used (no magic numbers) | Spacing/FontSizes/Colors from `../../constants` | ✅ |

---

## Recommended Actions

### Immediate Actions
없음. 구현이 디자인 스펙과 1:1 일치.

### Documentation Update
없음.

---

## Conclusion

**Match Rate: 100%** — `components/swing/ChartTab.tsx` 구현이 `chart-tab.design.md`의 모든 스펙을 충실히 따름:

- 모든 구조 변경 (ScrollView → View, `content` wrapper 제거, 3-block flex layout)
- 모든 시각 변경 (플랫 레이아웃, 1px 보더만 사용, 카드에 shadow/radius/elevation 0개)
- 모든 사이징 변경 (`legendDot` 10→8, `statValue` FontSizes.xxl→lg)
- 모든 기능 보존 (loading, pagination, range tracking, stats fetch, conditional EMA legend)
- 진입점 `detail.tsx:308-311` 미변경 요구사항 충족

**Next Step**: Match Rate ≥ 90% 충족 → `/pdca report chart-tab` 진행 권장.
