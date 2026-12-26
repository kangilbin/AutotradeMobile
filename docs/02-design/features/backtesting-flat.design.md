# Design: backtesting-flat (백테스팅 결과 화면 플랫 리디자인)

> **Feature**: backtesting-flat
> **Phase**: Design (PDCA 2/4)
> **Created**: 2026-05-24
> **Target File**: `app/(tabs)/swing/backtesting.tsx`
> **Reference**: chart-tab 플랫 디자인 원칙 적용 (archive/2026-05/chart-tab/)

---

## 1. 배경 (Why)

### 현재 문제점
`backtesting.tsx`는 5개의 카드 블록으로 구성되어 chart-tab과 동일한 "AI 생성 느낌" 문제를 가진다.

| 카드 | 현재 스타일 |
|------|------------|
| `strategyCard` | `borderRadius: xl(20) + padding: xxl(24) + Shadows.medium` |
| `returnHighlightCard` | `borderRadius: xl + padding: xxl + Shadows.large` (가장 무거움) |
| `chartSection` | `borderRadius: xl + padding: xxl + Shadows.medium + alignItems: center` |
| `statsCard` | `borderRadius: xl + padding: xxl + Shadows.medium` + 내부 statItem도 `borderRadius: md + background` (이중 카드) |
| `stockBadge` | 별도 `borderRadius: xl` 뱃지 |

- 5개 카드 모두 그림자 + 둥근 모서리 → 시각적 우선순위 사라짐
- `statItem`이 카드 안에 또 카드(이중 중첩) → 정보 밀도 대비 시각 무게 과다
- `contentContainerStyle: padding xl(20)` → 좌우 20px씩 화면 손실
- 차트가 카드 내부에 갇혀 좌우 패딩으로 폭 협소

### 목표
1. **5개 카드 → 3개 평면 섹션**: 헤더(전략+수익률 통합), 차트, 통계
2. **모든 그림자/borderRadius 제거**: 1px `Colors.border` 보더로만 영역 구분
3. **차트 풀블리드**: 좌우 패딩 제거, 화면 폭 100% 사용
4. **이중 카드 제거**: statItem의 background+radius 제거

---

## 2. 디자인 컨셉 (How)

### 레이아웃 구조

```
┌────────────────────────────────────────┐
│ ←            백테스팅 결과              │  ← 기존 헤더 유지
├────────────────────────────────────────┤
│ [005930] 삼성전자                       │
│ 일봉 이평선 전략                          │
│ 2025.01.01 ~ 2025.12.31                  │
│                                        │  ← 헤더 섹션
│            +24.5%                       │     (전략+수익률 통합)
│                                        │
│  초기 1,000  │  최종 1,245  │  +245      │
├────────────────────────────────────────┤
│ ● 매수   ● 매도   ● 20EMA                │  ← 범례 바 (h:36, 1px border)
├────────────────────────────────────────┤
│                                        │
│                                        │
│        Chart Full Bleed                 │  ← 차트 (좌우 패딩 0)
│                                        │
├────────────────────────────────────────┤
│   12    │   8    │   4    │   67%       │  ← 통계 바 (h:64)
│  총거래  │  매수  │  매도  │  승률        │
├────────────────────────────────────────┤
│  매매 내역                                │
│  ┌──── TradeHistoryItem ────┐           │
│  ┌──── TradeHistoryItem ────┐           │
│  ...                                    │
└────────────────────────────────────────┘
```

### 카드→섹션 매핑

| Before (5 cards) | After (3 sections) |
|------------------|--------------------|
| strategyCard + returnHighlightCard | **headerSection** (전략 + 수익률 통합) |
| chartSection | **legendBar + chartArea** (풀블리드) |
| statsCard | **statsBar** (가로 4컬럼 플랫) |

---

## 3. 상세 스펙

### 3.1 헤더 섹션 (전략 + 수익률 통합)

```ts
headerSection: {
    backgroundColor: Colors.cardBackground,
    paddingHorizontal: Spacing.xl,   // 20
    paddingVertical: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    // ❌ borderRadius, shadow 모두 제거
},
// 상단: 종목 정보
stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
},
stockCode: {                          // 뱃지 → 텍스트로 평면화
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.badgeText,          // #1976D2 유지
    // ❌ background, padding, borderRadius 제거
},
stockName: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
    flex: 1,
},
strategyMeta: {                       // 전략명 + 기간 한 줄
    fontSize: FontSizes.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
},

// 가운데: 수익률 강조
returnValue: {
    fontSize: FontSizes.title,        // 32, 가장 큰 시선 집중
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
},
returnLabel: {
    fontSize: FontSizes.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
},

// 하단: 자본 가로 3분할 (초기/최종/손익)
capitalRow: {
    flexDirection: 'row',
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
},
capitalCol: {
    flex: 1,
    alignItems: 'center',
},
capitalDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.xs,
},
capitalLabel: {
    fontSize: FontSizes.xs,
    color: Colors.textSecondary,
    marginBottom: 2,
},
capitalValue: {
    fontSize: FontSizes.md,
    fontWeight: '700',
    color: Colors.textPrimary,
},
```

### 3.2 차트 영역 (chart-tab과 동일 패턴)

```ts
legendBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    height: 36,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
},
legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
},
legendDot: {
    width: 8,                         // chart-tab과 동일: 10→8
    height: 8,
    borderRadius: 4,                  // 원형 dot만 radius 허용
},
legendText: {
    fontSize: FontSizes.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
},

chartArea: {
    backgroundColor: Colors.cardBackground,
    // 좌우 패딩 0, alignItems 제거
    // 높이는 차트 자체가 결정 (StockChart의 기본 높이 사용)
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
},
```

> **Note**: `backtesting.tsx`는 ScrollView 대신 FlatList의 `ListHeaderComponent`를 사용한다. 따라서 chart-tab처럼 `flex:1`로 영역 전체를 차지하지 않고 **차트 자체 높이만큼 표시**된다. 풀블리드(좌우 패딩 0)는 적용하되, 세로는 StockChart의 기본 height를 따른다.

### 3.3 통계 바 (가로 4컬럼 플랫)

```ts
statsBar: {
    flexDirection: 'row',
    height: 64,                       // 4 items에 라벨까지 → chart-tab(56) 보다 약간 큼
    backgroundColor: Colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    // ❌ borderRadius, padding xxl, shadow, statItem 내부 카드 모두 제거
},
statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    // ❌ backgroundColor, borderRadius, paddingVertical, marginHorizontal 제거
},
statDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
},
statValue: {
    fontSize: FontSizes.lg,           // FontSizes.xxl(20) → lg(16)
    fontWeight: '700',
    color: Colors.textPrimary,
},
statLabel: {
    fontSize: FontSizes.xs,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginTop: 2,
},
```

### 3.4 매매 내역 섹션

```ts
tradesSection: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.cardBackground,
},
sectionTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    // ❌ marginBottom 제거 (섹션 내 단독 라벨)
},
```

매매 내역 아이템(`TradeHistoryItem`)은 별도 컴포넌트이므로 본 작업에서는 변경하지 않는다. 단, FlatList의 `contentContainerStyle`에서 좌우 padding을 제거하여 아이템이 본 작업의 다른 섹션과 동일하게 좌우 0에서 시작하게 한다 (아이템 내부 padding은 컴포넌트가 자체 결정).

### 3.5 컨테이너 / FlatList

```ts
container: {
    flex: 1,
    backgroundColor: Colors.cardBackground,    // background→cardBackground로 통일
},
content: {
    // padding 제거. 섹션별 padding으로 위임
    paddingBottom: 0,
},
listFooter: {
    height: 40,
},
```

### 3.6 헤더 (기존 유지)

`header`, `headerTitle`, `placeholder`는 변경하지 않는다. 이미 borderBottom 1px 패턴이라 일관성 유지.

---

## 4. JSX 구조 변경

### Before
```tsx
<ListHeader>
  <strategyCard />         ← 카드 1
  <returnHighlightCard />  ← 카드 2
  <chartSection />         ← 카드 3 (legend+chart 포함)
  <statsCard />            ← 카드 4 (이중 statItem 카드 포함)
  <tradesSection />        ← 매매 내역 타이틀
</ListHeader>
```

### After
```tsx
<ListHeader>
  <headerSection>          ← 통합 헤더 (종목+전략+수익률+자본)
    <stockRow>
    <strategyMeta>
    <returnValue>
    <returnLabel>
    <capitalRow>           (초기 | 최종 | 손익)
  </headerSection>
  <legendBar>              ← 차트 위 범례 (조건부: priceCandles.length > 0)
  <chartArea>              ← 풀블리드 차트
  <statsBar>               ← 4컬럼 통계
  <tradesSection>
</ListHeader>
```

### 헤더 섹션 JSX 상세

```tsx
<View style={styles.headerSection}>
    <View style={styles.stockRow}>
        <Text style={styles.stockCode}>{result.parameters.ST_CODE}</Text>
        <Text style={styles.stockName}>{stockName}</Text>
    </View>
    <Text style={styles.strategyMeta}>
        {result.strategy_name} · {formatDate(result.start_date)} ~ {formatDate(result.end_date)}
    </Text>

    <Text style={styles.returnLabel}>총 수익률</Text>
    <Text style={[styles.returnValue, { color: getProfitLossColor(totalReturnPct) }]}>
        {formatProfitRate(totalReturnPct)}
    </Text>

    <View style={styles.capitalRow}>
        <View style={styles.capitalCol}>
            <Text style={styles.capitalLabel}>초기 자본금</Text>
            <Text style={styles.capitalValue}>
                {formatAmountWithUnit(result.initial_capital, mrktCode)}
            </Text>
        </View>
        <View style={styles.capitalDivider} />
        <View style={styles.capitalCol}>
            <Text style={styles.capitalLabel}>최종 자본금</Text>
            <Text style={[styles.capitalValue, { color: getProfitLossColor(profitLoss) }]}>
                {formatAmountWithUnit(result.final_capital, mrktCode)}
            </Text>
        </View>
        <View style={styles.capitalDivider} />
        <View style={styles.capitalCol}>
            <Text style={styles.capitalLabel}>손익</Text>
            <Text style={[styles.capitalValue, { color: getProfitLossColor(profitLoss) }]}>
                {formatSignedAmountWithUnit(profitLoss, mrktCode)}
            </Text>
        </View>
    </View>
</View>
```

### 통계 바 JSX 상세

```tsx
<View style={styles.statsBar}>
    <View style={styles.statItem}>
        <Text style={styles.statValue}>{result.total_trades}</Text>
        <Text style={styles.statLabel}>총 거래</Text>
    </View>
    <View style={styles.statDivider} />
    <View style={styles.statItem}>
        <Text style={[styles.statValue, { color: Colors.profit }]}>{stats.buyCount}</Text>
        <Text style={styles.statLabel}>매수</Text>
    </View>
    <View style={styles.statDivider} />
    <View style={styles.statItem}>
        <Text style={[styles.statValue, { color: Colors.loss }]}>{stats.sellCount}</Text>
        <Text style={styles.statLabel}>매도</Text>
    </View>
    <View style={styles.statDivider} />
    <View style={styles.statItem}>
        <Text style={[styles.statValue, { color: stats.winRate >= 50 ? Colors.profit : Colors.loss }]}>
            {stats.winRate.toFixed(0)}%
        </Text>
        <Text style={styles.statLabel}>승률</Text>
    </View>
</View>
```

---

## 5. 영향 범위

### 수정 파일
- `app/(tabs)/swing/backtesting.tsx` (스타일 시트 + JSX 구조 리팩토링)

### 영향 없는 항목
- `StockChart`, `TradeHistoryItem`, `LoadingIndicator` 컴포넌트 변경 없음
- `useBacktesting` 커스텀 훅 로직 변경 없음
- `backtesting()` API, `useMarketStore`, `format` 유틸 변경 없음
- 진입점(`detail.tsx`의 `handleBacktesting` 라우터 호출) 변경 없음

### Import 정리
- `Shadows`, `BorderRadius` import 제거 가능 여부 검토 (혹시 다른 곳에서 사용하지 않으면 제거)
- 단, `BorderRadius`는 `legendDot.borderRadius: 4`에 매직 넘버 대신 명시적 사용 가능 → 일단 import 유지

---

## 6. 검증 기준 (Acceptance)

### 시각 검증
- [ ] 컨테이너에 `Shadows.*`, `borderRadius: BorderRadius.*` 0개 (legendDot의 `borderRadius: 4`만 예외)
- [ ] `strategyCard`, `returnHighlightCard`, `chartSection`, `statsCard`, `stockBadge` 클래스 모두 삭제됨
- [ ] 차트가 화면 좌우 끝까지 닿는다 (좌우 패딩 0)
- [ ] 각 섹션 사이가 1px `Colors.border` 보더로만 구분
- [ ] 통계 statItem 내부에 background/radius 없음

### 기능 검증 (기존 기능 유지)
- [ ] 백테스팅 API 호출 / 로딩 인디케이터 정상
- [ ] `result` 미수신 시 빈 상태 메시지 표시
- [ ] 에러 시 Alert 정상 표출
- [ ] 차트 마커(매수/매도) 정상 표시
- [ ] 20EMA 라인 오버레이 조건부 렌더 (`lineOverlays.length > 0`)
- [ ] 통계 4개(총거래/매수/매도/승률) 정상 계산
- [ ] 매매 내역 FlatList 가상화 유지
- [ ] 손익 부호에 따라 색상 변경 (`getProfitLossColor`)

### 회귀 방지
- [ ] iOS/Android 양쪽 동일 렌더링
- [ ] FlatList `ListHeaderComponent` 메모이제이션 유지 → 매매 내역 스크롤 성능 영향 없음
- [ ] `priceCandles.length === 0` 시 legendBar + chartArea 모두 숨김

---

## 7. 구현 순서 (Do Phase 가이드)

1. `backtesting.tsx` 직접 수정
2. JSX: ListHeader 내부 5개 카드를 3개 섹션(headerSection + legendBar/chartArea + statsBar)으로 재구성
3. 매매 내역 타이틀(`tradesSection`)은 별도 섹션으로 유지
4. StyleSheet: 기존 `strategyCard`, `returnHighlightCard`, `chartSection`, `statsCard`, `stockBadge` 등 제거하고 새 스타일 작성
5. `contentContainerStyle: { padding: xl }` → `paddingBottom: 0` 으로 변경
6. iOS 시뮬레이터 시각 확인
7. `result` null, `priceCandles.length === 0` 케이스 확인

---

## 8. 위험과 고려사항

| 위험 | 대응 |
|------|------|
| `headerSection`의 종목코드 뱃지 → 텍스트로 평면화 시 인지도 하락 | `Colors.badgeText(#1976D2)` 색만 유지하여 시각적 구분 보존 |
| 차트가 카드 안에 있던 시각 경계 제거 | 상하 1px 보더 + legendBar로 영역 구분 명확화 |
| 통계 statItem 내부 카드 제거 → 가독성 영향 | `statDivider`로 4컬럼 명확히 분할, label/value 정렬로 가독성 유지 |
| FlatList contentContainer padding 제거 → TradeHistoryItem 좌우 여백 사라짐 | 매매 내역 컨테이너(tradesSection)에 paddingHorizontal 부여하여 의도된 여백 유지. TradeHistoryItem은 그대로 |

---

## 9. PDCA 다음 단계

- **Do**: `backtesting.tsx` 직접 수정 진행
- **Check**: `/pdca analyze backtesting-flat` (gap-detector 호출)
- **Report**: Match Rate ≥ 90% 도달 시 완료 보고서 작성