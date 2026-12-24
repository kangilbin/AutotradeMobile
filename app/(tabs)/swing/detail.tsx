import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    ScrollView,
    Alert
} from 'react-native';
import AppTouchable from '../../../components/common/AppTouchable';
import AppButton from '../../../components/common/AppButton';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SwingItem } from '../../../types/swing';
import { Ionicons } from '@expo/vector-icons';
import { updateSwingSettings, deleteSwing, sellAll } from '../../../contexts/backEndApi';
import { AddStockAutoRequest } from '../../../types/stock';
import SettingsTab from '../../../components/swing/SettingsTab';
import ChartTab from '../../../components/swing/ChartTab';
import HistoryTab from '../../../components/swing/HistoryTab';
import { useAccountStore } from '../../../stores/useAccountStore';
import { useMarketStore } from '../../../utils/useMarketStore';
import { MarketCode, isOverseasMarket } from '../../../types/market';

export default function SwingDetailScreen() {
    const params = useLocalSearchParams();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState(0);
    const [swingData, setSwingData] = useState<SwingItem | null>(null);
    const account = useAccountStore((state) => state.account);
    const mrktCode = useMarketStore((s) => s.mrktCode);
    // 목록 조회가 만료(ACCOUNT_EXPIRED)를 알려준 계좌 — 활성화만 막는다 (비활성화·삭제·조회는 그대로)
    const accountExpired = params.accountExpired === 'Y';

    // 실제 매도 주문은 Alert 확인 버튼 안에서 나간다.
    // 즉 AppButton/AppTouchable 의 재진입 가드는 "Alert 을 여는 것"까지만 막아주고
    // 주문 전송 자체는 감싸지 못한다. backEndApi 의 중복 요청 차단도 본문이 같을 때만
    // 걸리는데, 그 사이 보유수량이 바뀌면 본문이 달라져 빠져나간다.
    // 가장 위험한 동작이라 주문 전송 구간을 여기서 직접 잠근다.
    const sellingRef = useRef(false);

    // 통화 표시 기준: 스윙에 저장된 시장 코드 우선, 없으면 전역 마켓 토글 값
    // (전역 토글과 무관하게 해당 스윙의 실제 시장 기준으로 표시하기 위함)
    const swingMrktCode: MarketCode = useMemo(
        () => swingData?.MRKT_CODE || mrktCode,
        [swingData?.MRKT_CODE, mrktCode]
    );

    useEffect(() => {
        // 실제로는 API에서 데이터를 가져와야 함
        // 임시로 params에서 받은 데이터 사용
        if (params.swingData) {
            try {
                const parsedData = JSON.parse(params.swingData as string);
                setSwingData(parsedData);
            } catch (error) {
                console.error('스윙 데이터 파싱 오류:', error);
            }
        }
    }, [params.swingData]);

    const tabs = [
        { id: 0, title: '설정', icon: 'settings-outline' },
        { id: 1, title: '차트', icon: 'trending-up-outline' },
        { id: 2, title: '거래내역', icon: 'time-outline' }
    ];

    const handleTabPress = (tabId: number) => {
        setActiveTab(tabId);
    };

    const handleStatusChange = (updatedData: Partial<SwingItem>) => {
        setSwingData(prev => prev ? { ...prev, ...updatedData } : null);
    };

    const handleSwingActivation = async () => {
        if (!swingData) return;

        if (accountExpired && swingData.USE_YN !== 'Y') {
            Alert.alert('활성화 불가', '모의투자 기간이 끝난 계좌의 스윙은 활성화할 수 없습니다.');
            return;
        }

        const action = swingData.USE_YN === 'Y' ? '비활성화' : '활성화';
        const newActiveYn = swingData.USE_YN === 'Y' ? 'N' : 'Y';
        
        Alert.alert(
            '스윙 상태 변경',
            `스윙을 ${action}하시겠습니까?`,
            [
                {
                    text: '취소',
                    style: 'cancel',
                },
                {
                    text: '확인',
                    onPress: async () => {
                        try {
                            await updateSwingSettings(swingData.SWING_ID, {
                                USE_YN: newActiveYn,
                            });
                            setSwingData(prev => prev ? { ...prev, USE_YN: newActiveYn } : null);
                            Alert.alert('성공', `스윙이 ${action}되었습니다.`, [{ text: '확인' }]);
                        } catch (error) {
                            // 서버가 사유를 주는 거부(예: 모의투자 기간 만료 계좌 활성화)는 그 메시지를 보여 준다
                            const serverMessage = (error as any)?.response?.data?.message;
                            Alert.alert('오류', serverMessage || '스윙 상태 변경 중 오류가 발생했습니다.', [{ text: '확인' }]);
                        }
                    },
                },
            ]
        );
    };

    const handleDeleteSwing = () => {
        if (!swingData) return;

        Alert.alert(
            '스윙 삭제',
            `${swingData.ST_NM} 스윙을 삭제하시겠습니까?\n삭제된 데이터는 복구할 수 없습니다.`,
            [
                {
                    text: '취소',
                    style: 'cancel',
                },
                {
                    text: '삭제',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const success = await deleteSwing(swingData.SWING_ID, swingData.SWING_TYPE);
                            if (success) {
                                Alert.alert(
                                    '삭제 완료',
                                    '스윙이 삭제되었습니다.',
                                    [{
                                        text: '확인',
                                        onPress: () => {
                                            router.back();
                                        }
                                    }]
                                );
                            }
                        } catch (error) {
                            Alert.alert('오류', '스윙 삭제 중 오류가 발생했습니다.');
                        }
                    },
                },
            ]
        );
    };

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
                        if (sellingRef.current) return;
                        sellingRef.current = true;
                        try {
                            const result = await sellAll({
                                ST_CODE: swingData.ST_CODE,
                                MRKT_CODE: swingMrktCode,
                                QTY: swingData.HLDG_QTY,
                                SWING_ID: swingData.SWING_ID,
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
                        } finally {
                            sellingRef.current = false;
                        }
                    },
                },
            ]
        );
    };

    const handleBacktesting = async () => {
        if (!swingData) return;

        Alert.alert(
            '백트레이딩 실행',
            '설정한 조건으로 2년간의 과거 데이터를 분석하여 예상 수익률을 확인하시겠습니까?',
            [
                {
                    text: '취소',
                    style: 'cancel',
                },
                {
                    text: '실행',
                    onPress: async () => {
                        try {
                            // 스윙 데이터를 백트레이딩 파라미터로 변환
                            // 스윙에는 배정금이 없다(0) — 백테스트는 가상의 투자금이 필요하므로 시장별 기준 금액을 쓴다
                            //   (수익률은 금액과 무관하고, 실전의 풀 사이징과는 별개의 단일 종목 시뮬레이션이다)
                            const backtestingParams: AddStockAutoRequest = {
                                ST_CODE: swingData.ST_CODE,
                                MRKT_CODE: swingData.MRKT_CODE || '',
                                ACCOUNT_NO: account?.ACCOUNT_NO as string,
                                INIT_AMOUNT: swingData.INIT_AMOUNT > 0
                                    ? swingData.INIT_AMOUNT
                                    : (isOverseasMarket(swingData.MRKT_CODE || mrktCode) ? 10_000 : 10_000_000),
                                SWING_TYPE: swingData.SWING_TYPE,
                                FULL_ENTRY_YN: swingData.FULL_ENTRY_YN || 'N',
                            };
                            
                            // 백트레이딩 결과 화면으로 이동
                            router.push({
                                pathname: '/swing/backtesting',
                                params: {
                                    stockName: swingData.ST_NM,
                                    ...backtestingParams
                                }
                            });
                        } catch (error) {
                            console.error('백트레이딩 실행 오류:', error);
                            Alert.alert(
                                '오류',
                                '백트레이딩 실행 중 오류가 발생했습니다.',
                                [{ text: '확인' }]
                            );
                        }
                    },
                },
            ]
        );
    };

    const renderTabContent = () => {
        switch (activeTab) {
            case 0:
                return <SettingsTab
                    swingData={swingData}
                    onStatusChange={handleStatusChange}
                    onSellAll={handleSellAll}
                />;
            default:
                return null;
        }
    };

    if (!swingData) {
        return (
            <View style={styles.container}>
                <Text>로딩 중...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* 헤더 */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.stockName}>{swingData.ST_NM}</Text>
                    <Text style={styles.stockCode}>{swingData.ST_CODE}</Text>
                </View>
                <View style={styles.headerRight}>
                    <View style={[
                        styles.statusBadge,
                        swingData.USE_YN === 'Y' ? styles.statusActive : styles.statusInactive
                    ]}>
                        <View style={[
                            styles.statusDot,
                            { backgroundColor: swingData.USE_YN === 'Y' ? '#4ECDC4' : '#95A5A6' }
                        ]} />
                        <Text style={[
                            styles.statusText,
                            { color: swingData.USE_YN === 'Y' ? '#4ECDC4' : '#95A5A6' }
                        ]}>
                            {swingData.USE_YN === 'Y' ? '활성' : '비활성'}
                        </Text>
                    </View>
                    <AppTouchable
                        style={styles.deleteButton}
                        onPress={handleDeleteSwing}
                    >
                        <Ionicons name="trash-outline" size={20} color="#E74C3C" />
                    </AppTouchable>
                </View>
            </View>

            {/* 상단 탭 */}
            <View style={styles.tabContainer}>
                {tabs.map((tab) => (
                    <AppTouchable
                        key={tab.id}
                        style={[
                            styles.tab,
                            activeTab === tab.id && styles.activeTab
                        ]}
                        onPress={() => handleTabPress(tab.id)}
                        // 선택 컨트롤 — 빠른 정정(눌렀다 바로 다른 값 선택)까지 삼키면 안 되므로 쿨다운 없음
                        cooldownMs={0}
                    >
                        <Ionicons 
                            name={tab.icon as any} 
                            size={20} 
                            color={activeTab === tab.id ? '#4ECDC4' : '#666'} 
                        />
                        <Text style={[
                            styles.tabText,
                            activeTab === tab.id && styles.activeTabText
                        ]}>
                            {tab.title}
                        </Text>
                    </AppTouchable>
                ))}
            </View>

            {/* 탭 컨텐츠 */}
            {activeTab === 0 ? (
                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    {renderTabContent()}
                </ScrollView>
            ) : activeTab === 1 ? (
                <View style={{ flex: 1 }}>
                    <ChartTab swingData={swingData} mrktCode={swingMrktCode} />
                </View>
            ) : (
                <View style={{ flex: 1 }}>
                    <HistoryTab swingData={swingData} mrktCode={swingMrktCode} />
                </View>
            )}

            {/* 설정 탭일 때만 하단에 액션 버튼들 표시 */}
            {activeTab === 0 && (
                <View style={styles.bottomActions}>
                    <AppButton
                        style={styles.secondaryButton}
                        textStyle={styles.secondaryButtonText}
                        onPress={handleBacktesting}
                        title="백테스트"
                        icon={
                            <Ionicons
                                name="analytics-outline"
                                size={18}
                                color="#4A90E2"
                            />
                        }
                    />

                    <AppButton
                        style={[
                            styles.primaryButton,
                            { backgroundColor: swingData.USE_YN === 'Y' ? '#E74C3C' : accountExpired ? '#95A5A6' : '#4ECDC4' }
                        ]}
                        textStyle={styles.primaryButtonText}
                        onPress={handleSwingActivation}
                        disabled={accountExpired && swingData.USE_YN !== 'Y'}
                        title={swingData.USE_YN === 'Y' ? '비활성화' : accountExpired ? '기간 만료' : '활성화'}
                        icon={
                            <Ionicons
                                name={swingData.USE_YN === 'Y' ? 'pause-circle' : 'play-circle'}
                                size={18}
                                color="#FFFFFF"
                            />
                        }
                    />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    content: {
        padding: 20,
        paddingBottom: 80,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E8F4F8',
    },
    headerLeft: {
        flex: 1,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    deleteButton: {
        padding: 8,
    },
    stockName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A202C',
        marginBottom: 2,
    },
    stockCode: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '500',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    statusActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    statusInactive: {
        backgroundColor: 'rgba(149, 165, 166, 0.12)',
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E8F4F8',
        position: 'relative',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 10,
    },
    activeTab: {
        backgroundColor: '#F0F9FF',
        borderBottomWidth: 3,
        borderBottomColor: '#4ECDC4',
    },
    tabText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#64748B',
    },
    activeTabText: {
        color: '#4ECDC4',
        fontWeight: '700',
    },
    bottomActions: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        gap: 12,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#E8F4F8',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 4,
    },
    secondaryButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#4A90E2',
        backgroundColor: '#FFFFFF',
    },
    secondaryButtonText: {
        color: '#4A90E2',
        fontSize: 15,
        fontWeight: '600',
    },
    primaryButton: {
        flex: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 14,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
    },
}); 