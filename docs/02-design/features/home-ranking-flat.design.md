# Design: home-ranking-flat (홈 랭킹 화면 플랫 리디자인)

> **Feature**: home-ranking-flat
> **Phase**: Design (PDCA 2/4)
> **Created**: 2026-05-30
> **Target Files**: `app/(tabs)/home.tsx`, `components/ranking/RankingListItem.tsx`, `components/ranking/RankingTopCards.tsx`(제거)
> **Reference**: chart-tab / backtesting-flat 플랫 디자인 원칙 적용

---

## 1. 배경 (Why)

### 현재 문제점

홈 랭킹 화면은 두 가지 전형적인 "AI 생성 느낌" 패턴을 가진다.

| 요소 | 현재 스타일 | 문제 |
|------|------------|------|
| **`RankingTopCards`** | 1위 = 큰 금색 카드(`Shadows.medium` + `primaryLight`), 2·3위 = 은/동 뱃지 소형 카드 2개 | 상위 3개를 "포디움(시상대)"으로 분리 → AI가 만든 쇼케이스 느낌의 핵심 |
| **`RankingListItem`** (각 행) | 행마다 `Shadows.small` + `borderRadius: md` + `marginHorizontal: lg` + `marginBottom: sm` | 리스트가 **~30개의 떠 있는 카드 박스**가 됨 → "세션을 나눠 하나씩 구분" → 시각적 노이즈, 산만함 |
| `rankCircle` | 28×28 원형 배경 뱃지 | 행마다 장식 원 → 시선 분산 |
| `rateBadge` | 등락률에 배경색 박스(`profitBg`/`lossBg`) | 행마다 작은 색 박스 → 노이즈 가중 |

- 사용자 피드백: *"랭킹 리스트가 세션을 나눠 하나씩 구분돼서 볼 때 어지럽다."*
- 실제 증권 앱(토스증권, 네이버 증권 급등주 순위)은 **연속된 테이블형 리스트**: 1px 구분선, 떠 있는 카드 없음, 그림자 없음.

### 목표

1. **포디움 카드 완전 제거**: `RankingTopCards` 삭제. 1~N위 모두 동일한 행.
2. **카드형 행 → 평면 행**: 행의 그림자/둥근 모서리/좌우·하단 마진 제거. 1px 하단 보더로만 구분.
3. **장식 요소 평면화**: `rankCircle`(원형 뱃지) → 고정폭 숫자 텍스트, `rateBadge`(배경 박스) → 색상 텍스트.
4. **정보는 100% 보존**: 종목명/코드/현재가/등락률/등락액/거래지표/체결강도 바 모두 유지.

---

## 2. 디자인 컨셉 (How)

### 레이아웃 구조 (선택: 완전 평면 단일 리스트)

```
┌────────────────────────────────────────┐
│   등락률   │   거래량   │   체결강도      │  ← RankingTabSelector (기존 유지)
├────────────────────────────────────────┤
│ [오늘의 대장주] [어제보다 급등] ...        │  ← RankingFilterChips (기존 유지, ListHeader)
├────────────────────────────────────────┤
│ 1   삼성전자                  82,400원   │
│     005930        ▲ +5.2%  +4,100        │  ← 평면 행 (하단 1px border)
├────────────────────────────────────────┤
│ 2   SK하이닉스               178,000원   │
│     000660        ▲ +3.8%  +6,500        │
├────────────────────────────────────────┤
│ 3   카카오                    48,200원   │
│     035720        ▲ +2.1%  +1,000        │
├────────────────────────────────────────┤
│ 4   NAVER                   215,000원   │
│ ...                                     │
└────────────────────────────────────────┘
```

- Top3와 4위 이하의 시각적 차이 = **없음**. 순위 숫자만 다름.
- 행 사이는 그림자/마진/라운드 없이 **1px `Colors.border`** 하단선으로만 구분.

### Before → After 매핑

| Before | After |
|--------|-------|
| `RankingTopCards` (1위 대형 + 2·3위 소형 카드) | **삭제** (렌더 제거, 파일 삭제) |
| `home.tsx`의 `top3`/`restData` 분리, `data={restData}` | `data={allData}` (전체 단일 리스트) |
| `ListHeader = <FilterChips> + <RankingTopCards>` | `ListHeader = <FilterChips>` 만 |
| `RankingListItem` 카드(shadow+radius+margin) | 평면 행(하단 1px border, 좌우 padding만) |
| `rankCircle` 원형 뱃지 | 고정폭 숫자 텍스트 |
| `rateBadge` 배경 박스 | 색상 텍스트 (배경 제거) |

---

## 3. 상세 스펙

### 3.1 `home.tsx` 변경

**Import 제거**
```ts
// ❌ 제거
import RankingTopCards from '../../components/ranking/RankingTopCards';
```

**top3 / restData 분리 제거**
```ts
// ❌ 제거 (139~140행)
const top3 = useMemo(() => allData.slice(0, 3), [allData]);
const restData = useMemo(() => allData.slice(3), [allData]);
```

**ListHeader 단순화 (246~251행)**
```tsx
const ListHeader = useMemo(() => (
    <RankingFilterChips {...filterChipsProps} />
), [filterChipsProps]);
```
> `RankingFilterChips`는 단일 루트(`<View style={styles.wrapper}>`)를 반환하므로 Fragment(`<>...</>`)는 불필요. 단, JSX 일관성을 위해 Fragment 유지해도 무방.

**FlatList data 변경 (277행)**
```tsx
<FlatList
    style={{ opacity: isLoading ? 0.5 : 1 }}
    data={allData}          // ← restData → allData
    renderItem={renderItem}
    keyExtractor={keyExtractor}
    ListHeaderComponent={ListHeader}
    showsVerticalScrollIndicator={false}
    removeClippedSubviews
    refreshControl={...}
/>
```

**변경 없음**: 탭 셀렉터, 필터 칩, 모의투자 배너, 로딩/빈 상태, 모든 데이터 훅(`useFluctuationRank` 등), 필터 상태/이펙트, `renderItem` 내부 로직(metric 계산 등), `keyExtractor`.

### 3.2 `RankingListItem.tsx` 변경 (스타일만 평면화)

JSX 구조는 **거의 유지**하고 스타일과 2개 요소만 평면화한다.

#### 3.2.1 `card` → 평면 행

```ts
// Before
card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.md,        // ❌ 제거
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginHorizontal: Spacing.lg,         // ❌ 제거
    marginBottom: Spacing.sm,             // ❌ 제거
},
// + style={[styles.card, Shadows.small]} 에서 Shadows.small ❌ 제거

// After
card: {
    backgroundColor: Colors.cardBackground,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,                 // ✅ 추가: 행 구분선
    borderBottomColor: Colors.border,
},
```
```tsx
// JSX: Shadows 제거
<TouchableOpacity style={styles.card} onPress={...} activeOpacity={0.7}>
```

#### 3.2.2 `rankCircle` 원형 뱃지 → 고정폭 숫자

```ts
// Before
rankCircle: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.background,
    alignItems: 'center', justifyContent: 'center',
},
rankText: { fontSize: FontSizes.sm, fontWeight: 'bold', color: Colors.textSecondary },

// After
rankNumber: {
    width: 28,                     // 고정폭 유지 → 종목명 좌측 정렬 일치
    textAlign: 'center',
    fontSize: FontSizes.md,
    fontWeight: '700',
    color: Colors.textSecondary,
},
```
```tsx
// Before
<View style={styles.rankCircle}>
    <Text style={styles.rankText}>{rank}</Text>
</View>
// After
<Text style={styles.rankNumber}>{rank}</Text>
```

#### 3.2.3 `rateBadge` 배경 박스 → 색상 텍스트

```ts
// Before
rateBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
rateText: { fontSize: FontSizes.md, fontWeight: '600' },

// After
rateText: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    // 색상은 인라인 signColor 유지
},
```
```tsx
// Before
<View style={[styles.rateBadge, { backgroundColor: signBg }]}>
    <Text style={[styles.rateText, { color: signColor }]}>{displayRate}%</Text>
</View>
// After
<Text style={[styles.rateText, { color: signColor }]}>{displayRate}%</Text>
```
> `signBg` / `getSignBgColor` 는 더 이상 사용하지 않으므로 제거. `signColor`, `signPrefix` 는 유지.

#### 3.2.4 유지 항목

- `topRow` / `infoContainer` / `subRow` / `priceContainer` 레이아웃 구조 그대로.
- `name`, `code`, `changeAmount`, `price`, `metric` 스타일 그대로.
- `VolumePowerBar` (체결강도 탭) 렌더 그대로 — 단, 행 카드 안이 아니라 평면 행 안에 위치하므로 시각적으로 자연스럽게 이어짐.
- `import` 에서 `Shadows`, `BorderRadius` 가 더 이상 쓰이지 않으면 제거. (`VolumePowerBar` 등 다른 사용처 확인 후 정리)

### 3.3 `RankingTopCards.tsx`

- **파일 삭제**. (`home.tsx` 외 사용처 없음 — Do 단계에서 grep 확인)
- 연관 미사용 색상(`rankGold`/`rankSilver`/`rankBronze`)은 `theme.ts`에 남겨두되 본 작업에서 제거하지 않음(타 화면 영향 방지).

---

## 4. 영향 범위

### 수정 파일
- `app/(tabs)/home.tsx` — import/분리로직/ListHeader/FlatList data 변경
- `components/ranking/RankingListItem.tsx` — 스타일 평면화 + rankCircle/rateBadge 평면화
- `components/ranking/RankingTopCards.tsx` — **삭제**

### 영향 없는 항목
- `RankingTabSelector`, `RankingFilterChips`, `VolumePowerBar` 컴포넌트 변경 없음
- `useRanking` 훅들, `useMarketStore`, `useAccountStore`, `format` 유틸 변경 없음
- 종목 상세 이동(`handleItemPress` → `/stock/price`) 변경 없음
- 모의투자 배너 / 비활성 탭 로직 변경 없음

---

## 5. 검증 기준 (Acceptance)

### 시각 검증
- [ ] 화면에 포디움 카드(1위 대형 + 2·3위 소형)가 더 이상 없다.
- [ ] 1위와 30위 행의 시각 스타일이 동일하다 (순위 숫자만 차이).
- [ ] `RankingListItem`에 `Shadows.*`, `borderRadius`, `marginHorizontal`, `marginBottom` 0개.
- [ ] 행 사이가 1px `Colors.border` 하단선으로만 구분된다.
- [ ] 순위가 원형 뱃지가 아닌 숫자 텍스트로 표시된다.
- [ ] 등락률에 배경 박스가 없고 색상 텍스트로만 표시된다.

### 기능 검증 (기존 기능 유지)
- [ ] 등락률/거래량/체결강도 탭 전환 정상, 데이터 정상 표시.
- [ ] 필터 칩 변경 시 재조회 정상.
- [ ] 마켓(국내/해외) 변경 시 재조회 정상.
- [ ] 모의투자 시 거래량/체결강도 탭 비활성 + 배너 표시.
- [ ] 행 탭 시 `/stock/price`로 정상 이동.
- [ ] 거래량 탭 metric(거래대금/회전율/거래량) 정상 표시.
- [ ] 체결강도 탭 `VolumePowerBar` 정상 표시.
- [ ] Pull-to-refresh / 로딩 인디케이터 / 빈 상태 정상.

### 회귀 방지
- [ ] iOS/Android 동일 렌더링.
- [ ] `RankingTopCards` import/사용 잔여 0개 (grep 확인).
- [ ] FlatList 가상화 유지 (`data={allData}` 전체 렌더링 성능 영향 없음, `removeClippedSubviews` 유지).
- [ ] `top3`/`restData`/`getSignBgColor` 등 미사용 코드 잔여 없음.

---

## 6. 구현 순서 (Do Phase 가이드)

1. `components/ranking/RankingListItem.tsx` 스타일 평면화 (card / rankCircle→rankNumber / rateBadge 제거).
2. `app/(tabs)/home.tsx`: `RankingTopCards` import·`top3`·`restData` 제거, `ListHeader`에서 `RankingTopCards` 제거, `data={allData}`로 변경.
3. `grep -r RankingTopCards`로 잔여 참조 확인 후 `RankingTopCards.tsx` 삭제.
4. 미사용 import(`Shadows`, `BorderRadius`, `getSignBgColor`) 정리.
5. iOS 시뮬레이터에서 3개 탭 + 필터 + 빈/로딩 상태 확인.

---

## 7. 위험과 고려사항

| 위험 | 대응 |
|------|------|
| 포디움 제거로 "1위 강조" 시각 단서 상실 | 사용자 명시 요청(완전 평면). 순위 숫자 `fontWeight: 700`로 가독성 보강 |
| 카드 마진 제거로 행이 화면 끝까지 붙음 | `paddingHorizontal: Spacing.lg`로 콘텐츠 인셋 유지, 구분은 하단 border |
| `RankingTopCards` 삭제 시 타 화면 참조 누락 | Do 단계 grep으로 단일 사용처(home.tsx) 확인 후 삭제 |
| `Shadows`/`BorderRadius` import 제거 후 빌드 에러 | 제거 전 파일 내 다른 사용처 확인 |

---

## 8. PDCA 다음 단계

- **Do**: 위 구현 순서대로 직접 수정
- **Check**: `/pdca analyze home-ranking-flat` (gap-detector 호출)
- **Report**: Match Rate ≥ 90% 도달 시 완료 보고서 작성
