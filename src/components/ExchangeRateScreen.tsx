import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getLatestRates, getHistoricalRates } from '../services/currencyApi';

interface ExchangeRateScreenProps {
  onNavigateBack?: () => void;
}

const BASE_CURRENCIES = ['EUR', 'USD', 'GBP', 'CNY'];

const CURRENCY_META: Record<string, { country: string; flag: string }> = {
  USD: { country: 'АҚШ доллары', flag: '🇺🇸' },
  EUR: { country: 'Еуро', flag: '🇪🇺' },
  GBP: { country: 'Британ фунты', flag: '🇬🇧' },
  JPY: { country: 'Жапон иенасы', flag: '🇯🇵' },
  KRW: { country: 'Оңтүстік Корея воны', flag: '🇰🇷' },
  CNY: { country: 'Қытай юані', flag: '🇨🇳' },
  CAD: { country: 'Канада доллары', flag: '🇨🇦' },
  AUD: { country: 'Австралия доллары', flag: '🇦🇺' },
  CHF: { country: 'Швейцария франкі', flag: '🇨🇭' },
};

export default function ExchangeRateScreen({ onNavigateBack }: ExchangeRateScreenProps) {
  const [activeTab, setActiveTab] = useState<'latest' | 'history'>('latest');
  const [baseCurrency, setBaseCurrency] = useState<string>('EUR');
  const [amount, setAmount] = useState<string>('100');

  // Ағымдағы бағамдар күйі
  const [rawRates, setRawRates] = useState<Record<string, number>>({});
  const [lastUpdated, setLastUpdated] = useState<string>('');

  // Тарихи бағамдар күйі (start_date..end_date)
  const [historyRates, setHistoryRates] = useState<Record<string, Record<string, number>>>({});
  const [dateRangeLabel, setDateRangeLabel] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'latest') {
      loadLatest(baseCurrency);
    } else {
      loadHistory(baseCurrency);
    }
  }, [baseCurrency, activeTab]);

  const loadLatest = async (base: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getLatestRates(base);
      setRawRates(data.rates);
      setLastUpdated(data.date);
    } catch (err) {
      setError('API-ден дерек алу сәтсіз аяқталды.');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (base: string) => {
    try {
      setLoading(true);
      setError(null);
      // Соңғы 10 күннің аралығын есептеу (YYYY-MM-DD)
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 10);

      const startStr = start.toISOString().split('T')[0];
      const endStr = end.toISOString().split('T')[0];

      const symbols = ['USD', 'GBP', 'JPY', 'CAD', 'CHF']
        .filter((s) => s !== base)
        .join(',');

      const data = await getHistoricalRates(startStr, endStr, base, symbols);
      setHistoryRates(data.rates);
      setDateRangeLabel(`${data.start_date} .. ${data.end_date}`);
    } catch (err) {
      setError('Тарихи бағамдарды жүктеу сәтсіз аяқталды.');
    } finally {
      setLoading(false);
    }
  };

  const numericAmount = parseFloat(amount) || 1;

  const formattedLatest = Object.keys(CURRENCY_META)
    .filter((code) => code !== baseCurrency && rawRates[code] !== undefined)
    .map((code) => {
      const rate = rawRates[code];
      return {
        code,
        country: CURRENCY_META[code].country,
        flag: CURRENCY_META[code].flag,
        buy: (rate * 0.99).toFixed(3),
        sell: (rate * 1.01).toFixed(3),
        converted: (numericAmount * rate).toFixed(2),
      };
    });

  // Тарихи даталарды кері ретпен (жаңасынан ескісіне) сұрыптау
  const sortedDates = Object.keys(historyRates).sort((a, b) => (a < b ? 1 : -1));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safeArea}>
        {/* Жоғарғы тақырып */}
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={onNavigateBack}>
            <Ionicons name="chevron-back" size={24} color="#1A202C" />
          </TouchableOpacity>
          <View style={styles.titleWrapper}>
            <Text style={styles.headerTitle}>Валюта бағамдары</Text>
            <Text style={styles.dateSubtitle}>
              {activeTab === 'latest'
                ? `Frankfurter API • ${lastUpdated}`
                : `Кезең: ${dateRangeLabel}`}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => (activeTab === 'latest' ? loadLatest(baseCurrency) : loadHistory(baseCurrency))}
            style={styles.refreshButton}
          >
            <Ionicons name="refresh" size={20} color="#5C3BFF" />
          </TouchableOpacity>
        </View>

        {/* Режим таңдау (Ағымдағы / Тарих) */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'latest' && styles.tabBtnActive]}
            onPress={() => setActiveTab('latest')}
          >
            <Text style={[styles.tabText, activeTab === 'latest' && styles.tabTextActive]}>
              Ағымдағы бағам
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'history' && styles.tabBtnActive]}
            onPress={() => setActiveTab('history')}
          >
            <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
              Бағамдар тарихы
            </Text>
          </TouchableOpacity>
        </View>

        {/* Базалық валютаны таңдау */}
        <View style={styles.baseSelectorRow}>
          {BASE_CURRENCIES.map((curr) => {
            const isActive = baseCurrency === curr;
            return (
              <TouchableOpacity
                key={curr}
                style={[styles.baseChip, isActive && styles.baseChipActive]}
                onPress={() => setBaseCurrency(curr)}
              >
                <Text style={[styles.baseChipText, isActive && styles.baseChipTextActive]}>
                  1 {curr}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Тек "Ағымдағы бағам" қойындысында конвертер мен кесте басы көрсетіледі */}
        {activeTab === 'latest' && (
          <>
            <View style={styles.converterBox}>
              <Text style={styles.converterLabel}>Айырбастау сомасы ({baseCurrency}):</Text>
              <TextInput
                style={styles.converterInput}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor="#A0AEC0"
              />
            </View>

            <View style={styles.tableHeader}>
              <Text style={styles.columnHeaderCountry}>Валюта</Text>
              <View style={styles.rightHeaderGroup}>
                <Text style={styles.columnHeaderBuy}>Сатып алу</Text>
                <Text style={styles.columnHeaderSell}>Сату</Text>
                <Text style={styles.columnHeaderConv}>{numericAmount} {baseCurrency}</Text>
              </View>
            </View>
          </>
        )}
      </SafeAreaView>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#5C3BFF" />
          <Text style={styles.loaderText}>API-ден деректер жүктелуде...</Text>
        </View>
      ) : error ? (
        <View style={styles.loaderContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : activeTab === 'latest' ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {formattedLatest.map((item) => (
            <View key={item.code} style={styles.rowItem}>
              <View style={styles.countryContainer}>
                <Text style={styles.flagText}>{item.flag}</Text>
                <View>
                  <Text style={styles.currencyCode}>{item.code}</Text>
                  <Text style={styles.rowCountry}>{item.country}</Text>
                </View>
              </View>
              <View style={styles.rightRowGroup}>
                <Text style={styles.rowBuy}>{item.buy}</Text>
                <Text style={styles.rowSell}>{item.sell}</Text>
                <Text style={styles.rowConverted}>{item.converted}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        /* БАҒАМДАР ТАРИХЫ (start_date..end_date JSON деректері) */
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {sortedDates.map((dateKey) => {
            const dayRates = historyRates[dateKey];
            return (
              <View key={dateKey} style={styles.historyCard}>
                <View style={styles.historyDateHeader}>
                  <Ionicons name="calendar-outline" size={16} color="#5C3BFF" />
                  <Text style={styles.historyDateText}>{dateKey}</Text>
                  <Text style={styles.historyBaseBadge}>Base: 1 {baseCurrency}</Text>
                </View>
                <View style={styles.historyRatesGrid}>
                  {Object.entries(dayRates).map(([code, val]) => (
                    <View key={code} style={styles.historyPill}>
                      <Text style={styles.historyPillCode}>{code}:</Text>
                      <Text style={styles.historyPillVal}>{val.toFixed(4)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7FAFC' },
  safeArea: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  backButton: { marginRight: 12 },
  titleWrapper: { flex: 1 },
  headerTitle: { color: '#1A202C', fontSize: 18, fontWeight: '700' },
  dateSubtitle: { fontSize: 11, color: '#5C3BFF', fontWeight: '600', marginTop: 2 },
  refreshButton: { padding: 8, backgroundColor: '#EEECFF', borderRadius: 10 },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: { fontSize: 13, fontWeight: '600', color: '#718096' },
  tabTextActive: { color: '#5C3BFF', fontWeight: '700' },
  baseSelectorRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 8,
  },
  baseChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  baseChipActive: { backgroundColor: '#5C3BFF' },
  baseChipText: { fontSize: 13, fontWeight: '700', color: '#4A5568' },
  baseChipTextActive: { color: '#FFFFFF' },
  converterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  converterLabel: { fontSize: 13, fontWeight: '600', color: '#4A5568' },
  converterInput: {
    width: 100,
    height: 36,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E0',
    paddingHorizontal: 10,
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
    textAlign: 'right',
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 9,
    backgroundColor: '#FAFAFA',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  columnHeaderCountry: { fontSize: 12, fontWeight: '600', color: '#A0AEC0' },
  rightHeaderGroup: { flexDirection: 'row', width: 200, justifyContent: 'space-between' },
  columnHeaderBuy: { fontSize: 12, fontWeight: '600', color: '#A0AEC0', textAlign: 'right', width: 62 },
  columnHeaderSell: { fontSize: 12, fontWeight: '600', color: '#A0AEC0', textAlign: 'right', width: 62 },
  columnHeaderConv: { fontSize: 12, fontWeight: '700', color: '#5C3BFF', textAlign: 'right', width: 68 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  loaderText: { marginTop: 10, fontSize: 13, color: '#718096' },
  errorText: { fontSize: 14, color: '#E53E3E', textAlign: 'center' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 30, paddingTop: 10 },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 8,
    elevation: 1,
  },
  countryContainer: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  flagText: { fontSize: 22, marginRight: 10 },
  currencyCode: { fontSize: 14, fontWeight: '700', color: '#1A202C' },
  rowCountry: { fontSize: 11, color: '#718096' },
  rightRowGroup: { flexDirection: 'row', width: 200, justifyContent: 'space-between', alignItems: 'center' },
  rowBuy: { fontSize: 13, color: '#718096', textAlign: 'right', width: 62 },
  rowSell: { fontSize: 13, fontWeight: '600', color: '#2D3748', textAlign: 'right', width: 62 },
  rowConverted: { fontSize: 14, fontWeight: '700', color: '#5C3BFF', textAlign: 'right', width: 68 },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#EDF2F7',
  },
  historyDateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  historyDateText: { fontSize: 14, fontWeight: '700', color: '#1A202C', marginLeft: 6, flex: 1 },
  historyBaseBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5C3BFF',
    backgroundColor: '#EEECFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  historyRatesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  historyPill: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  historyPillCode: { fontSize: 12, fontWeight: '700', color: '#4A5568', marginRight: 4 },
  historyPillVal: { fontSize: 12, fontWeight: '700', color: '#5C3BFF' },
});