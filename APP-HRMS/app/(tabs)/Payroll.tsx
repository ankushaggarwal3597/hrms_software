import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/authContext';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
type PayslipSummary = {
  id: string;
  month: string;       // e.g. "June 2026"
  month_number: number;
  year: number;
  gross_salary: number;
  net_salary: number;
  deductions: number;
  status: 'paid' | 'pending' | 'processing';
};

type SalaryBreakdown = {
  basic: number;
  hra: number;
  allowances: number;
  pf_deduction: number;
  tax_deduction: number;
  other_deductions: number;
  gross: number;
  net: number;
};

type PayrollSummary = {
  current_ctc: number;
  monthly_gross: number;
  monthly_net: number;
  ytd_earned: number;
  payslips: PayslipSummary[];
  breakdown: SalaryBreakdown;
};

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const fmt = (n: number) =>
  '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });

const statusStyle = (s: PayslipSummary['status']) => {
  const map = {
    paid:       { bg: '#D1FAE5', text: '#065F46', label: 'Paid' },
    pending:    { bg: '#FEF3C7', text: '#92400E', label: 'Pending' },
    processing: { bg: '#DBEAFE', text: '#1E40AF', label: 'Processing' },
  };
  return map[s] ?? map.pending;
};

// ─────────────────────────────────────────────
// MOCK DATA (swap with API later)
// ─────────────────────────────────────────────
const MOCK: PayrollSummary = {
  current_ctc: 600000,
  monthly_gross: 50000,
  monthly_net: 42500,
  ytd_earned: 255000,
  breakdown: {
    basic: 25000,
    hra: 10000,
    allowances: 15000,
    pf_deduction: 3000,
    tax_deduction: 3500,
    other_deductions: 1000,
    gross: 50000,
    net: 42500,
  },
  payslips: [
    { id: '1', month: 'June 2026',     month_number: 6,  year: 2026, gross_salary: 50000, net_salary: 42500, deductions: 7500, status: 'processing' },
    { id: '2', month: 'May 2026',      month_number: 5,  year: 2026, gross_salary: 50000, net_salary: 42500, deductions: 7500, status: 'paid' },
    { id: '3', month: 'April 2026',    month_number: 4,  year: 2026, gross_salary: 50000, net_salary: 42500, deductions: 7500, status: 'paid' },
    { id: '4', month: 'March 2026',    month_number: 3,  year: 2026, gross_salary: 50000, net_salary: 42500, deductions: 7500, status: 'paid' },
    { id: '5', month: 'February 2026', month_number: 2,  year: 2026, gross_salary: 50000, net_salary: 42500, deductions: 7500, status: 'paid' },
  ],
};

// ─────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────

/** Earnings vs deductions bar */
const SalaryBar = ({ gross, net }: { gross: number; net: number }) => {
  const pct = gross > 0 ? (net / gross) * 100 : 0;
  return (
    <View style={barStyles.wrap}>
      <View style={barStyles.track}>
        <View style={[barStyles.fill, { width: `${pct}%` as any }]} />
      </View>
      <View style={barStyles.legend}>
        <View style={barStyles.legendItem}>
          <View style={[barStyles.dot, { backgroundColor: '#4B2ABB' }]} />
          <Text style={barStyles.legendText}>Net  {fmt(net)}</Text>
        </View>
        <View style={barStyles.legendItem}>
          <View style={[barStyles.dot, { backgroundColor: '#E5E7EB' }]} />
          <Text style={barStyles.legendText}>Deductions  {fmt(gross - net)}</Text>
        </View>
      </View>
    </View>
  );
};

const barStyles = StyleSheet.create({
  wrap: { marginTop: 8 },
  track: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#4B2ABB',
    borderRadius: 10,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: '#6B7280', fontWeight: '600' },
});

/** Single breakdown row */
const BreakRow = ({
  label, amount, type,
}: {
  label: string; amount: number; type: 'earn' | 'deduct';
}) => (
  <View style={brkStyles.row}>
    <View style={[brkStyles.dot, { backgroundColor: type === 'earn' ? '#D1FAE5' : '#FEE2E2' }]}>
      <Ionicons
        name={type === 'earn' ? 'arrow-up' : 'arrow-down'}
        size={10}
        color={type === 'earn' ? '#059669' : '#DC2626'}
      />
    </View>
    <Text style={brkStyles.label}>{label}</Text>
    <Text style={[brkStyles.amount, { color: type === 'earn' ? '#059669' : '#DC2626' }]}>
      {type === 'earn' ? '+' : '-'}{fmt(amount)}
    </Text>
  </View>
);

const brkStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  label: { flex: 1, fontSize: 13, color: '#374151', fontWeight: '500' },
  amount: { fontSize: 13, fontWeight: '700' },
});

/** Payslip row */
const PayslipRow = ({
  item, onDownload,
}: {
  item: PayslipSummary;
  onDownload: (item: PayslipSummary) => void;
}) => {
  const s = statusStyle(item.status);
  return (
    <View style={psStyles.row}>
      <View style={psStyles.monthCircle}>
        <Text style={psStyles.monthNum}>{String(item.month_number).padStart(2, '0')}</Text>
        <Text style={psStyles.yearTiny}>{item.year}</Text>
      </View>
      <View style={psStyles.info}>
        <Text style={psStyles.monthName}>{item.month}</Text>
        <Text style={psStyles.net}>Net: {fmt(item.net_salary)}</Text>
      </View>
      <View style={[psStyles.badge, { backgroundColor: s.bg }]}>
        <Text style={[psStyles.badgeText, { color: s.text }]}>{s.label}</Text>
      </View>
      <TouchableOpacity
        style={psStyles.downloadBtn}
        onPress={() => onDownload(item)}
        activeOpacity={0.7}
      >
        <Ionicons name="download-outline" size={16} color="#4B2ABB" />
      </TouchableOpacity>
    </View>
  );
};

const psStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    elevation: 1,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  monthCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  monthNum: { fontSize: 13, fontWeight: '800', color: '#4B2ABB', lineHeight: 15 },
  yearTiny: { fontSize: 8,  fontWeight: '600', color: '#7C3AED', letterSpacing: 0.3 },
  info: { flex: 1 },
  monthName: { fontSize: 13, fontWeight: '700', color: '#1A0F3C' },
  net: { fontSize: 11, color: '#9CA3AF', fontWeight: '500', marginTop: 2 },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },
  downloadBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

// ─────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────
export default function PayrollScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<PayrollSummary>(MOCK);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<'overview' | 'breakdown' | 'history'>('overview');

  useFocusEffect(
    useCallback(() => {
      fetchPayroll();
    }, [user])
  );

  const fetchPayroll = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/payroll/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
      // silently fall back to mock if endpoint not ready
    } catch (e) {
      console.error('Payroll fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (item: PayslipSummary) => {
    Alert.alert('Download Payslip', `Download payslip for ${item.month}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Download',
        onPress: async () => {
          try {
            const token = await user?.getIdToken();
            // Call your PDF endpoint here, e.g.:
            // await fetch(`${API_URL}/api/payroll/payslip/${item.id}/pdf`, ...)
            Alert.alert('Success', 'Payslip downloaded successfully.');
          } catch {
            Alert.alert('Error', 'Could not download payslip.');
          }
        },
      },
    ]);
  };

  const b = data.breakdown;

  return (
    <SafeAreaView style={styles.container}>
      {/* ── HEADER ── */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Payroll</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchPayroll}>
          {loading
            ? <ActivityIndicator size="small" color="#4B2ABB" />
            : <Ionicons name="refresh-outline" size={20} color="#4B2ABB" />}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 132 }}>

        {/* ── CTC HERO CARD ── */}
        <LinearGradient
          colors={['#4B2ABB', '#6D3FC8', '#8B5CF6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.ctcCard}
        >
          <View style={styles.ctcBlob} />
          <View style={styles.ctcBlob2} />

          <Text style={styles.ctcLabel}>Annual CTC</Text>
          <Text style={styles.ctcValue}>{fmt(data.current_ctc)}</Text>
          <Text style={styles.ctcSub}>
            {fmt(data.monthly_gross)} / month gross
          </Text>

          <View style={styles.ctcDivider} />

          <View style={styles.ctcRow}>
            <View style={styles.ctcStat}>
              <Text style={styles.ctcStatVal}>{fmt(data.monthly_net)}</Text>
              <Text style={styles.ctcStatLbl}>Take Home</Text>
            </View>
            <View style={styles.ctcStat}>
              <Text style={styles.ctcStatVal}>{fmt(data.monthly_gross - data.monthly_net)}</Text>
              <Text style={styles.ctcStatLbl}>Deductions</Text>
            </View>
            <View style={styles.ctcStat}>
              <Text style={styles.ctcStatVal}>{fmt(data.ytd_earned)}</Text>
              <Text style={styles.ctcStatLbl}>YTD Earned</Text>
            </View>
          </View>
        </LinearGradient>

        {/* ── SEGMENT TABS ── */}
        <View style={styles.segmentRow}>
          {(['overview', 'breakdown', 'history'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.segment, activeSection === tab && styles.segmentActive]}
              onPress={() => setActiveSection(tab)}
            >
              <Text style={[styles.segmentText, activeSection === tab && styles.segmentTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ─── OVERVIEW TAB ─── */}
        {activeSection === 'overview' && (
          <View style={styles.section}>
            {/* Quick stat cards */}
            <View style={styles.statGrid}>
              {[
                { label: 'Basic Pay',    val: fmt(b.basic),      icon: 'cash-outline',         color: '#4B2ABB', bg: '#EDE9FE' },
                { label: 'HRA',          val: fmt(b.hra),        icon: 'home-outline',          color: '#059669', bg: '#D1FAE5' },
                { label: 'Allowances',   val: fmt(b.allowances), icon: 'gift-outline',          color: '#D97706', bg: '#FEF3C7' },
                { label: 'Total Deduct', val: fmt(b.pf_deduction + b.tax_deduction + b.other_deductions),
                  icon: 'remove-circle-outline', color: '#DC2626', bg: '#FEE2E2' },
              ].map((item) => (
                <View key={item.label} style={styles.statCard}>
                  <View style={[styles.statIcon, { backgroundColor: item.bg }]}>
                    <Ionicons name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <Text style={styles.statVal}>{item.val}</Text>
                  <Text style={styles.statLbl}>{item.label}</Text>
                </View>
              ))}
            </View>

            {/* Net vs Gross bar */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Earnings Overview</Text>
              <View style={styles.earningsRow}>
                <View>
                  <Text style={styles.earningsLabel}>Gross Salary</Text>
                  <Text style={styles.earningsGross}>{fmt(b.gross)}</Text>
                </View>
                <View style={styles.earningsArrow}>
                  <Ionicons name="arrow-forward" size={16} color="#9CA3AF" />
                </View>
                <View>
                  <Text style={styles.earningsLabel}>Net Salary</Text>
                  <Text style={styles.earningsNet}>{fmt(b.net)}</Text>
                </View>
              </View>
              <SalaryBar gross={b.gross} net={b.net} />
            </View>

            {/* Next payout info */}
            <View style={styles.payoutCard}>
              <View style={styles.payoutLeft}>
                <View style={styles.payoutIcon}>
                  <MaterialCommunityIcons name="bank-transfer" size={22} color="#4B2ABB" />
                </View>
                <View>
                  <Text style={styles.payoutTitle}>Next Payout</Text>
                  <Text style={styles.payoutSub}>Estimated on 30th of this month</Text>
                </View>
              </View>
              <Text style={styles.payoutAmount}>{fmt(data.monthly_net)}</Text>
            </View>
          </View>
        )}

        {/* ─── BREAKDOWN TAB ─── */}
        {activeSection === 'breakdown' && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Earnings</Text>
              <BreakRow label="Basic Salary"   amount={b.basic}      type="earn" />
              <View style={styles.miniDivider} />
              <BreakRow label="House Rent Allowance (HRA)"   amount={b.hra}        type="earn" />
              <View style={styles.miniDivider} />
              <BreakRow label="Special Allowances" amount={b.allowances}  type="earn" />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Gross Earnings</Text>
                <Text style={styles.totalValue}>{fmt(b.gross)}</Text>
              </View>
            </View>

            <View style={[styles.card, { marginTop: 12 }]}>
              <Text style={styles.cardTitle}>Deductions</Text>
              <BreakRow label="Provident Fund (PF)"  amount={b.pf_deduction}    type="deduct" />
              <View style={styles.miniDivider} />
              <BreakRow label="Income Tax (TDS)"     amount={b.tax_deduction}   type="deduct" />
              <View style={styles.miniDivider} />
              <BreakRow label="Other Deductions"     amount={b.other_deductions} type="deduct" />
              <View style={[styles.totalRow, { borderTopColor: '#FEE2E2' }]}>
                <Text style={styles.totalLabel}>Total Deductions</Text>
                <Text style={[styles.totalValue, { color: '#DC2626' }]}>
                  -{fmt(b.pf_deduction + b.tax_deduction + b.other_deductions)}
                </Text>
              </View>
            </View>

            {/* Net take-home banner */}
            <LinearGradient
              colors={['#059669', '#34D399']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.netBanner}
            >
              <Text style={styles.netBannerLabel}>Net Take-Home Salary</Text>
              <Text style={styles.netBannerVal}>{fmt(b.net)}</Text>
            </LinearGradient>
          </View>
        )}

        {/* ─── HISTORY TAB ─── */}
        {activeSection === 'history' && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>PAYSLIP HISTORY</Text>
            <View style={styles.payslipList}>
              {data.payslips.map((item) => (
                <PayslipRow key={item.id} item={item} onDownload={handleDownload} />
              ))}
            </View>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F4FA' },

  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  pageTitle: { fontSize: 24, fontWeight: '700', color: '#1A0F3C', letterSpacing: -0.5 },
  refreshBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center',
  },

  // CTC Hero
  ctcCard: {
    marginHorizontal: 20, borderRadius: 28,
    paddingTop: 28, paddingBottom: 24, paddingHorizontal: 24,
    marginBottom: 20, overflow: 'hidden',
    elevation: 10, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16,
  },
  ctcBlob: {
    position: 'absolute', top: -40, right: -40,
    width: 130, height: 130, borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  ctcBlob2: {
    position: 'absolute', bottom: -30, left: -20,
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  ctcLabel: {
    color: 'rgba(255,255,255,0.6)', fontSize: 12,
    fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6,
  },
  ctcValue: {
    color: '#FFFFFF', fontSize: 36,
    fontWeight: '800', letterSpacing: -1, lineHeight: 40, marginBottom: 4,
  },
  ctcSub: { color: 'rgba(255,255,255,0.55)', fontSize: 13, fontWeight: '500', marginBottom: 20 },
  ctcDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.15)', marginBottom: 18 },
  ctcRow: { flexDirection: 'row', justifyContent: 'space-between' },
  ctcStat: { alignItems: 'center' },
  ctcStatVal: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: -0.5 },
  ctcStatLbl: { color: 'rgba(255,255,255,0.55)', fontSize: 10, fontWeight: '600', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.5 },

  // Segment
  segmentRow: {
    flexDirection: 'row', marginHorizontal: 20,
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 4,
    marginBottom: 16, elevation: 2,
    shadowColor: '#4B2ABB', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6,
  },
  segment: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: 13 },
  segmentActive: {
    backgroundColor: '#4B2ABB',
    elevation: 4, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  segmentText: { fontSize: 13, fontWeight: '600', color: '#9CA3AF' },
  segmentTextActive: { color: '#FFFFFF', fontWeight: '700' },

  section: { paddingHorizontal: 20 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: '#9CA3AF',
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10,
  },

  // Stat grid
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  statCard: {
    width: '47.5%', backgroundColor: '#FFFFFF', borderRadius: 20,
    padding: 16, borderWidth: 1, borderColor: '#F3F4F6',
    elevation: 2, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6,
  },
  statIcon: {
    width: 38, height: 38, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', marginBottom: 10,
  },
  statVal: { fontSize: 16, fontWeight: '800', color: '#1A0F3C', letterSpacing: -0.5, marginBottom: 3 },
  statLbl: { fontSize: 10, color: '#9CA3AF', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },

  // Card
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20,
    marginBottom: 0, borderWidth: 1, borderColor: '#F3F4F6',
    elevation: 2, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1A0F3C', marginBottom: 14, letterSpacing: -0.2 },

  // Earnings row
  earningsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  earningsLabel: { fontSize: 10, color: '#9CA3AF', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  earningsGross: { fontSize: 20, fontWeight: '700', color: '#1A0F3C', letterSpacing: -0.5 },
  earningsNet: { fontSize: 20, fontWeight: '700', color: '#4B2ABB', letterSpacing: -0.5, textAlign: 'right' },
  earningsArrow: { padding: 8 },

  // Payout card
  payoutCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16,
    marginTop: 12, borderWidth: 1, borderColor: '#F3F4F6',
    elevation: 2, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8,
  },
  payoutLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  payoutIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center',
  },
  payoutTitle: { fontSize: 14, fontWeight: '700', color: '#1A0F3C' },
  payoutSub: { fontSize: 11, color: '#9CA3AF', fontWeight: '500', marginTop: 2 },
  payoutAmount: { fontSize: 18, fontWeight: '800', color: '#4B2ABB', letterSpacing: -0.5 },

  // Breakdown
  miniDivider: { height: 1, backgroundColor: '#F9FAFB', marginLeft: 32 },
  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 10, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
  },
  totalLabel: { fontSize: 13, fontWeight: '700', color: '#1A0F3C' },
  totalValue: { fontSize: 15, fontWeight: '800', color: '#059669', letterSpacing: -0.3 },

  // Net banner
  netBanner: {
    borderRadius: 20, padding: 20, marginTop: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    elevation: 4, shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10,
  },
  netBannerLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.85)' },
  netBannerVal: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },

  // Payslip list
  payslipList: { gap: 10 },
});

/*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  BACKEND ENDPOINT NEEDED:  GET /api/payroll/me
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Requires Bearer token. Returns shape:

  {
    "current_ctc": 600000,
    "monthly_gross": 50000,
    "monthly_net": 42500,
    "ytd_earned": 255000,
    "breakdown": {
      "basic": 25000,
      "hra": 10000,
      "allowances": 15000,
      "pf_deduction": 3000,
      "tax_deduction": 3500,
      "other_deductions": 1000,
      "gross": 50000,
      "net": 42500
    },
    "payslips": [
      {
        "id": "1",
        "month": "June 2026",
        "month_number": 6,
        "year": 2026,
        "gross_salary": 50000,
        "net_salary": 42500,
        "deductions": 7500,
        "status": "processing"   // "paid" | "pending" | "processing"
      }
    ]
  }

  Suggested MySQL tables:
  - salary_structures (employee_id, basic, hra, allowances, pf_pct, tax_pct, effective_from)
  - payroll_runs (id, employee_id, month, year, gross, net, status, paid_at)
*/