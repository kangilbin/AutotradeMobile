# Design: chart-tab (스윙 차트 탭 플랫 리디자인)

> **Feature**: chart-tab
> **Phase**: Design (PDCA 2/4)
> **Created**: 2026-05-24
> **Target File**: `components/swing/ChartTab.tsx`
> **Entry**: `app/(tabs)/swing/detail.tsx` (activeTab === 1)

---

## 1. 배경 (Why)

### 현재 문제점
현재 `ChartTab.tsx`는 다음과 같이 "AI가 만든 듯한" 입체 위주의 카드형 레이아웃이다.

- **과한 입체감**: 차트 컨테이너와 통계 바 모두 `borderRadius: 16`, `Shadows.small` 적용으로 카드가 떠 있는 느낌
- **여백 낭비**: `content` 컨테이너에 `padding: 20` (Spacing.lg) 적용 → 좌우 16px씩 차트 폭 손실
- **시각적 무게 중복**: 범례·차트·통계 3개 블록 모두 둥근 모서리 + 그림자 사용 → 우선순위 구분 불가

### 목표
1. **화면 꽉 채우기**: 좌우 패딩 제거, 차트는 화면 폭 100% 사용
2. **플랫 + 구분 명확**: 그림자/borderRadius 제거하되 1px 얇은 보더로 영역 구분
3. **콘텐츠 우선순위 강조**: 차트가 시각적 중심, 범례·통계는 보조 정보

---

## 2. 디자인 컨셉 (How)

### 레이아웃 구조

```
┌──────────────────────────────┐
│ ● 매수  ● 매도  ● 20EMA      │  ← 상단 범례 헤더 (h: 36px, 1px bottom border)
├──────────────────────────────┤
│                              │
│                              │
│        Chart Full Fill        │  ← flex: 1, 화면 폭 100%
│                              │
│                              │
├──────────────────────────────┤
│   12       8        4         │  ← 하단 통계 바 (h: 56px, 1px top border)
│ 총거래   매수      매도        │
└──────────────────────────────┘
```

### 핵심 변경 사항

| 항목 | Before | After |
|------|--------|-------|
| **컨테이너** | ScrollView + padding 20 | View flex:1, padding 0 |
| **범례** | 차트 위, marginBottom 12 | 상단 고정 헤더 바, 1px bottom border |
| **차트** | borderRadius 16 + shadow + marginBottom 16 | flex:1, 모서리 직각, 보더 없음 (전체 영역 채움) |
| **통계** | borderRadius 16 + shadow + padding 16 | 하단 고정 바, 1px top border, 카드 효과 제거 |
| **구분선** | 통계 내부만 1px (statDivider) | 영역 경계 1px + 통계 내부 1px |

---

## 3. 상세 스펙

### 3.1 컨테이너 구조

기존 `ScrollView`를 제거하고 `View` flex 레이아웃으로 전환한다. 차트는 가로/세로 모두 가용 영역을 채워야 하므로 스크롤이 필요 없다.

```tsx
<View style={styles.container}>      {/* flex: 1, background */}
    <View style={styles.legendBar}>  {/* 상단 범례 */}
    <View style={styles.chartArea}>  {/* flex: 1, 차트 영역 */}
    <View style={styles.statsBar}>   {/* 하단 통계 */}
</View>
```

### 3.2 스타일 정의

```ts
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.cardBackground,  // #FFFFFF (배경 통일)
    },

    // 상단 범례 헤더
    legendBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.lg,            // 16
        height: 36,
        paddingHorizontal: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,  // #ECF0F1
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
    },
    legendDot: {
        width: 8,                   // 10 → 8 축소 (플랫 강조)
        height: 8,
        borderRadius: 4,
    },
    legendText: {
        fontSize: FontSizes.sm,     // 12
        color: Colors.textSecondary,
        fontWeight: '500',
    },

    // 차트 영역
    chartArea: {
        flex: 1,
        position: 'relative',
    },

    // 하단 통계 바
    statsBar: {
        flexDirection: 'row',
        height: 56,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        backgroundColor: Colors.cardBackground,
        // ❌ borderRadius, ...Shadows.small 모두 제거
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statDivider: {
        width: 1,
        backgroundColor: Colors.border,
        marginVertical: Spacing.sm,  // 위아래 8px씩 안쪽 마진
    },
    statValue: {
        fontSize: FontSizes.lg,     // 20 → 16 축소 (바 컴팩트화)
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    statLabel: {
        fontSize: FontSizes.xs,     // 10
        color: Colors.textSecondary,
        fontWeight: '500',
        marginTop: 2,
    },

    // 로딩 (기존 유지)
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: Spacing.md,
    },
    loadingText: {
        fontSize: FontSizes.md,
        color: Colors.textSecondary,
    },
    loadingMoreOverlay: {
        position: 'absolute',
        top: Spacing.sm,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    loadingMoreText: {
        fontSize: FontSizes.xs,
        color: Colors.primary,
        fontWeight: '500',
    },
});
```

### 3.3 JSX 변경

```tsx
return (
    <View style={styles.container}>
        {/* 상단 범례 헤더 */}
        <View style={styles.legendBar}>
            <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: Colors.profit }]} />
                <Text style={styles.legendText}>매수</Text>
            </View>
            <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: Colors.loss }]} />
                <Text style={styles.legendText}>매도</Text>
            </View>
            {lineOverlays.length > 0 && (
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
                    <Text style={styles.legendText}>20EMA</Text>
                </View>
            )}
        </View>

        {/* 차트 영역 (flex: 1) */}
        <View style={styles.chartArea}>
            {priceCandles.length > 0 && (
                <>
                    <StockChart
                        data={priceCandles}
                        markers={tradeMarkers}
                        chartType="candlestick"
                        lineOverlays={lineOverlays}
                        onVisibleRangeChange={handleVisibleRangeChange}
                        webViewRef={webViewRef}
                    />
                    {loadingMore && (
                        <View style={styles.loadingMoreOverlay}>
                            <ActivityIndicator size="small" color={Colors.primary} />
                            <Text style={styles.loadingMoreText}>이전 데이터 로딩중...</Text>
                        </View>
                    )}
                </>
            )}
        </View>

        {/* 하단 통계 바 */}
        {stats && (
            <View style={styles.statsBar}>
                <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.total_count}</Text>
                    <Text style={styles.statLabel}>총 거래</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: Colors.profit }]}>{stats.buy_count}</Text>
                    <Text style={styles.statLabel}>매수</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: Colors.loss }]}>{stats.sell_count}</Text>
                    <Text style={styles.statLabel}>매도</Text>
                </View>
            </View>
        )}
    </View>
);
```

---

## 4. 영향 범위

### 수정 파일
- `components/swing/ChartTab.tsx` (전체 스타일 + JSX 구조 리팩토링)

### 영향받는 파일 (상위)
- `app/(tabs)/swing/detail.tsx` (라인 308-311)
  - 기존: `<View style={{ flex: 1 }}><ChartTab /></View>`
  - **변경 없음** — ChartTab 내부에서 `flex:1`을 처리하므로 부모는 그대로 유지

### 영향 없는 항목
- `StockChart` 컴포넌트 자체는 수정하지 않음
- `useTradeHistory` 훅, API (`getTradeStats`) 수정 없음
- `Colors`, `Shadows`, `FontSizes`, `Spacing`, `BorderRadius` 상수는 그대로 사용 (일부만 선별 적용)

---

## 5. 검증 기준 (Acceptance)

### 시각 검증
- [ ] 차트 영역이 좌우 화면 끝까지 채워진다 (좌우 패딩 0)
- [ ] 범례 바와 차트 사이에 1px 보더가 보인다
- [ ] 차트와 통계 바 사이에 1px 보더가 보인다
- [ ] `borderRadius`, `shadow`, `elevation` 속성이 ChartTab 내부에 0개 존재
- [ ] 통계 바 내부 구분선이 위아래 마진을 가져 보더 안에서 떠 보인다

### 기능 검증 (기존 기능 유지)
- [ ] 로딩 인디케이터 정상 표시
- [ ] 이전 데이터 로드(`loadEarlierData`) 정상 동작
- [ ] 가시 범위 변경(`handleVisibleRangeChange`) 정상 동작
- [ ] `stats` 데이터 fetch 후 하단 바에 정상 반영
- [ ] `lineOverlays`가 비어있을 때 EMA 범례가 숨겨진다

### 회귀 방지
- [ ] iOS / Android 양쪽에서 동일하게 렌더링
- [ ] 통계 데이터 없을 때 차트가 하단까지 확장 (statsBar는 조건부 렌더)

---

## 6. 구현 순서 (Do Phase 가이드)

1. `ChartTab.tsx` 파일 백업 없이 직접 수정 (Git으로 추적)
2. 상단부 imports 정리: `ScrollView` 제거
3. JSX 루트를 `ScrollView` → `View`로 변경, `content` 래퍼 제거
4. 범례 → `legendBar` 로 클래스 변경, 헤더 바 스타일 적용
5. 차트 컨테이너 `chartContainer` → `chartArea` (flex:1) 로 변경
6. 통계 바 스타일에서 그림자/radius 제거, 보더 추가
7. iOS 시뮬레이터로 시각 확인
8. 통계 미수신 케이스 확인 (statsBar 미렌더 시 차트 확장 여부)

---

## 7. 위험과 고려사항

| 위험 | 대응 |
|------|------|
| `StockChart`(WebView 기반)가 컨테이너의 borderRadius 의존 | borderRadius 제거 시 WebView 모서리 클리핑 이슈 없음 (이미 직각 렌더링) |
| stats 미존재 시 차트가 하단 끝까지 닿아 답답함 | statsBar는 옵셔널이므로 차트가 더 넓게 보임 = 의도된 동작 |
| 다크모드 시 1px 보더가 잘 안 보일 수 있음 | 현재 다크모드 미지원이므로 추후 과제로 분리 |

---

## 8. PDCA 다음 단계

- **Do**: `/pdca do chart-tab` 또는 즉시 `ChartTab.tsx` 수정 진행
- **Check**: `/pdca analyze chart-tab` (gap-detector로 디자인 ↔ 구현 정합성 검증)
- **Report**: 매치율 ≥ 90% 도달 시 완료 보고서 작성
