import React, { useState, useEffect } from 'react';

import {
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  View,
  ListRenderItem,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { useAuth } from '../../context/authContext';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';
import { TouchableOpacity } from 'react-native';

import AttendanceLogCard from '../../components/attendance/AttendanceLogCard';
import AttendanceFilters from '../../components/attendance/AttendanceFilters';
import { API_URL } from '../../constants/Config';
// ======================================
// TYPES
// ======================================

type LogItem = {
  id: string;
  date: string;
  clockIn: string;
  clockOut: string;
  workingHours: string;
  status: string;
  lateMinutes: number;
};

//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://172.29.65.172:5000';
// ======================================
// COMPONENT
// ======================================

export default function EmployeeAttendanceLogs() {
  const { user, loading: authLoading } = useAuth();
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportingCSV, setExportingCSV] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);

  // ======================================
  // FETCH
  // ======================================

  useEffect(() => {
    if (authLoading || !user) return;
    fetchAttendanceLogs();
  }, [authLoading, user, selectedStatus, searchText]);

  const fetchAttendanceLogs = async () => {
    try {
      setLoading(true);
      if (!user) return;

      const token = await user.getIdToken(true);
      const response = await fetch(
        `${API_URL}/api/attendance/logs/my?status=${selectedStatus}&search=${searchText}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await response.json();

      if (data.success) {
        const formattedLogs = data.logs.map((item: any) => ({
          id: item.id,
          date: new Date(item.date).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          clockIn: item.clock_in
            ? new Date(item.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '--',
          clockOut: item.clock_out
            ? new Date(item.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '--',
          workingHours: `${item.working_hours || 0} hrs`,
          status: item.status,
          lateMinutes: item.late_minutes || 0,
        }));
        setLogs(formattedLogs);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load attendance logs.');
    } finally {
      setLoading(false);
    }
  };

  // ======================================
  // STATS
  // ======================================

  const stats = {
    present: logs.filter((x) => x.status === 'present').length,
    absent: logs.filter((x) => x.status === 'absent').length,
    halfDay: logs.filter((x) => x.status === 'half-day').length,
    onTime: logs.filter((x) => x.status === 'present' && x.lateMinutes === 0).length,
  };

  // ======================================
  // EXPORT CSV
  // ======================================

  const exportCSV = async () => {
    if (logs.length === 0) {
      Alert.alert('No Data', 'There are no records to export.');
      return;
    }

    try {
      setExportingCSV(true);

      await exportToCSV(
        ['Date', 'Clock In', 'Clock Out', 'Working Hours', 'Status', 'Late (mins)'],
        logs.map((log) => [log.date, log.clockIn, log.clockOut, log.workingHours, log.status, log.lateMinutes]),
        `my_attendance_${new Date().toISOString().split('T')[0]}`
      );
    } catch (error) {
      console.error(error);
      Alert.alert('Export Failed', 'Could not export CSV. Please try again.');
    } finally {
      setExportingCSV(false);
    }
  };

  // ======================================
  // EXPORT PDF
  // ======================================

  const exportPDF = async () => {
    if (logs.length === 0) {
      Alert.alert('No Data', 'There are no records to export.');
      return;
    }

    try {
      setExportingPDF(true);

      const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
      const sColor = (s: string) => s === 'present' ? '#065F46' : s === 'absent' ? '#7F1D1D' : '#78350F';
      const sBg    = (s: string) => s === 'present' ? '#D1FAE5' : s === 'absent' ? '#FEE2E2' : '#FEF3C7';

      const tableRows = logs.map((log, idx) => `
        <tr style="background:${idx % 2 === 0 ? '#F8F7FD' : '#FFFFFF'}">
          <td style="padding:10px 14px;font-size:13px;color:#374151">${log.date}</td>
          <td style="padding:10px 14px;font-size:13px;text-align:center">${log.clockIn}</td>
          <td style="padding:10px 14px;font-size:13px;text-align:center">${log.clockOut}</td>
          <td style="padding:10px 14px;font-size:13px;text-align:center">${log.workingHours}</td>
          <td style="padding:10px 14px;text-align:center">
            <span style="background:${sBg(log.status)};color:${sColor(log.status)};padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase">${log.status}</span>
          </td>
          <td style="padding:10px 14px;font-size:13px;color:${log.lateMinutes > 0 ? '#F59E0B' : '#10B981'};font-weight:600;text-align:center">
            ${log.lateMinutes > 0 ? `${log.lateMinutes} min` : 'On time'}
          </td>
        </tr>`).join('');

      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
        <style>
          *{margin:0;padding:0;box-sizing:border-box}
          body{font-family:-apple-system,Helvetica,Arial,sans-serif;background:#F0EEF8}
          .hdr{background:linear-gradient(135deg,#1A0F3C,#4B2ABB);color:#fff;padding:32px 40px 28px}
          .eyebrow{font-size:10px;font-weight:700;letter-spacing:2px;color:rgba(255,255,255,.5);text-transform:uppercase;margin-bottom:8px}
          .title{font-size:28px;font-weight:700;color:#fff;margin-bottom:4px}
          .sub{font-size:13px;color:rgba(255,255,255,.6)}
          .stats{display:flex;gap:14px;padding:24px 40px 0}
          .sc{flex:1;background:#fff;border-radius:14px;padding:16px;border:.5px solid rgba(75,42,187,.1)}
          .sv{font-size:26px;font-weight:700;color:#1A0F3C}
          .sl{font-size:11px;color:#9CA3AF;font-weight:500;margin-top:2px;text-transform:uppercase;letter-spacing:.5px}
          .tw{margin:20px 40px 40px;background:#fff;border-radius:16px;overflow:hidden;border:.5px solid rgba(75,42,187,.1)}
          table{width:100%;border-collapse:collapse}
          thead{background:linear-gradient(135deg,#1A0F3C,#4B2ABB)}
          thead th{padding:12px 14px;color:rgba(255,255,255,.85);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.8px;text-align:left}
          .ft{text-align:center;padding:16px;color:#9CA3AF;font-size:11px}
        </style></head><body>
        <div class="hdr">
          <div class="eyebrow">Reports</div>
          <div class="title">My Attendance Logs</div>
          <div class="sub">Generated on ${today} &nbsp;·&nbsp; ${logs.length} records</div>
        </div>
        <div class="stats">
          <div class="sc"><div class="sv">${stats.present}</div><div class="sl">Present</div></div>
          <div class="sc"><div class="sv">${stats.absent}</div><div class="sl">Absent</div></div>
          <div class="sc"><div class="sv">${stats.halfDay}</div><div class="sl">Half Day</div></div>
          <div class="sc"><div class="sv">${stats.onTime}</div><div class="sl">On Time</div></div>
        </div>
        <div class="tw"><table>
          <thead><tr>
            <th>Date</th>
            <th style="text-align:center">Clock In</th><th style="text-align:center">Clock Out</th>
            <th style="text-align:center">Hours</th><th style="text-align:center">Status</th>
            <th style="text-align:center">Punctuality</th>
          </tr></thead>
          <tbody>${tableRows}</tbody>
        </table></div>
        <div class="ft">Auto-generated by HRMS</div>
      </body></html>`;

      await exportToPDF(html, `my_attendance_${new Date().toISOString().split('T')[0]}`);
    } catch (error) {
      console.error(error);
      Alert.alert('Export Failed', 'Could not export PDF. Please try again.');
    } finally {
      setExportingPDF(false);
    }
  };

  // ======================================
  // RENDER ITEM
  // ======================================

  const renderItem: ListRenderItem<LogItem> = ({ item }) => (
    <AttendanceLogCard
      date={item.date}
      clockIn={item.clockIn}
      clockOut={item.clockOut}
      workingHours={item.workingHours}
      status={item.status}
      lateMinutes={item.lateMinutes}
    />
  );

  // ======================================
  // RENDER
  // ======================================

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        ListHeaderComponent={
          <>
            {/* HEADER */}
            <LinearGradient
              colors={['#1A0F3C', '#4B2ABB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.header}
            >
              <Text style={styles.subHeading}>REPORTS</Text>
              <Text style={styles.heading}>My Attendance Logs</Text>
              <Text style={styles.description}>
                Track your attendance, working hours, and punctuality records.
              </Text>

              {/* HEADER STATS */}
              <View style={styles.headerStats}>
                <HeaderStat label="Present"  value={stats.present}  color="#10B981" />
                <View style={styles.statDivider} />
                <HeaderStat label="Absent"   value={stats.absent}   color="#EF4444" />
                <View style={styles.statDivider} />
                <HeaderStat label="Half Day" value={stats.halfDay}  color="#F59E0B" />
                <View style={styles.statDivider} />
                <HeaderStat label="On Time"  value={stats.onTime}   color="#A78BFA" />
              </View>
            </LinearGradient>

            {/* FILTERS */}
            <AttendanceFilters
              selectedStatus={selectedStatus}
              setSelectedStatus={setSelectedStatus}
              searchText={searchText}
              setSearchText={setSearchText}
            />

            <View style={{ height: 16 }} />

            {/* EXPORT BUTTONS */}
            <View style={styles.exportRow}>
              <TouchableOpacity
                style={[styles.exportBtn, exportingCSV && styles.exportBtnDisabled]}
                activeOpacity={0.8}
                onPress={exportCSV}
                disabled={exportingCSV || exportingPDF}
              >
                {exportingCSV ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="download-outline" size={15} color="#FFFFFF" />
                )}
                <Text style={styles.exportText}>
                  {exportingCSV ? 'Exporting…' : 'Export CSV'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.exportBtn, exportingPDF && styles.exportBtnDisabled]}
                activeOpacity={0.8}
                onPress={exportPDF}
                disabled={exportingCSV || exportingPDF}
              >
                {exportingPDF ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="document-text-outline" size={15} color="#FFFFFF" />
                )}
                <Text style={styles.exportText}>
                  {exportingPDF ? 'Exporting…' : 'Export PDF'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* RECORD COUNT */}
            {logs.length > 0 && (
              <View style={styles.recordCount}>
                <Text style={styles.recordCountText}>
                  {logs.length} record{logs.length !== 1 ? 's' : ''} found
                </Text>
              </View>
            )}

            {/* SPACER */}
            <View style={{ height: 8 }} />

            {/* EMPTY STATE */}
            {!loading && logs.length === 0 && (
              <View style={styles.emptyWrap}>
                <View style={styles.emptyIconWrap}>
                  <Ionicons name="document-outline" size={36} color="#C4B5FD" />
                </View>
                <Text style={styles.emptyTitle}>No records found</Text>
                <Text style={styles.emptySub}>
                  Try adjusting your filters or search keywords.
                </Text>
              </View>
            )}
          </>
        }
      />
    </SafeAreaView>
  );
}

// ======================================
// HEADER STAT
// ======================================

function HeaderStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.headerStatItem}>
      <Text style={[styles.headerStatValue, { color }]}>{value}</Text>
      <Text style={styles.headerStatLabel}>{label}</Text>
    </View>
  );
}

// ======================================
// STYLES
// ======================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0EEF8',
  },

  header: {
    paddingTop: 60,
    paddingBottom: 28,
    paddingHorizontal: 20,
  },

  subHeading: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '700',
    letterSpacing: 1.6,
    marginBottom: 6,
    textTransform: 'uppercase',
  },

  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 32,
  },

  description: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.6)',
    maxWidth: '85%',
  },

  headerStats: {
    flexDirection: 'row',
    marginTop: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.15)',
  },

  headerStatItem: {
    flex: 1,
    alignItems: 'center',
  },

  headerStatValue: {
    fontSize: 22,
    fontWeight: '700',
  },

  headerStatLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.55)',
    fontWeight: '500',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  statDivider: {
    width: 0.5,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },

  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  exportRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },

  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4B2ABB',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    gap: 7,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },

  exportBtnDisabled: {
    opacity: 0.7,
  },

  exportText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.2,
  },

  recordCount: {
    marginBottom: 8,
    paddingHorizontal: 4,
  },

  recordCountText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },

  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
    paddingHorizontal: 30,
  },

  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A0F3C',
    marginBottom: 8,
  },

  emptySub: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 13,
    lineHeight: 20,
  },
});