import React from 'react';

import {
  View,
  Text,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// ======================================
// TYPES
// ======================================

type Props = {
  employeeName?: string;
  role?: string;
  date: string;
  clockIn: string;
  clockOut: string;
  workingHours: string;
  status: string;
  lateMinutes: number;
};

// ======================================
// STATUS CONFIG
// ======================================

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    badgeBg: string;
    badgeText: string;
    dotColor: string;
    avatarBg: string;
    avatarText: string;
    cardAccent: string;
  }
> = {
  present: {
    label: 'Present',
    badgeBg: '#D1FAE5',
    badgeText: '#065F46',
    dotColor: '#10B981',
    avatarBg: '#EDE9FE',
    avatarText: '#4B2ABB',
    cardAccent: '#10B981',
  },
  'half-day': {
    label: 'Half-day',
    badgeBg: '#FEF3C7',
    badgeText: '#78350F',
    dotColor: '#F59E0B',
    avatarBg: '#FEF3C7',
    avatarText: '#92400E',
    cardAccent: '#F59E0B',
  },
  absent: {
    label: 'Absent',
    badgeBg: '#FEE2E2',
    badgeText: '#7F1D1D',
    dotColor: '#EF4444',
    avatarBg: '#FEE2E2',
    avatarText: '#991B1B',
    cardAccent: '#EF4444',
  },
};

// ======================================
// COMPONENT
// ======================================

export default function AttendanceLogCard({
  employeeName,
  role,
  date,
  clockIn,
  clockOut,
  workingHours,
  status,
  lateMinutes,
}: Props) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG['present'];

  const initials = employeeName
    ? employeeName
        .split(' ')
        .map((x) => x[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'NA';

  return (
    <View style={styles.card}>

      {/* LEFT ACCENT BAR */}
      <View style={[styles.accentBar, { backgroundColor: config.cardAccent }]} />

      <View style={styles.inner}>

        {/* TOP ROW */}
        <View style={styles.topRow}>

          {/* AVATAR */}
          <View style={[styles.avatar, { backgroundColor: config.avatarBg }]}>
            <Text style={[styles.avatarText, { color: config.avatarText }]}>
              {initials}
            </Text>
          </View>

          {/* NAME + ROLE + DATE */}
          <View style={styles.employeeInfo}>
            <Text style={styles.employeeName} numberOfLines={1}>
              {employeeName ?? 'Employee'}
            </Text>
            <Text style={styles.role} numberOfLines={1}>
              {role ?? 'Staff'}
            </Text>
            <View style={styles.dateRow}>
              <Ionicons name="calendar-outline" size={11} color="#9CA3AF" />
              <Text style={styles.dateText}>{date}</Text>
            </View>
          </View>

          {/* STATUS BADGE */}
          <View style={[styles.badge, { backgroundColor: config.badgeBg }]}>
            <View style={[styles.dot, { backgroundColor: config.dotColor }]} />
            <Text style={[styles.badgeText, { color: config.badgeText }]}>
              {config.label}
            </Text>
          </View>

        </View>

        {/* DIVIDER */}
        <View style={styles.divider} />

        {/* METRICS ROW */}
        <View style={styles.metricsRow}>
          <MetricBox
            label="Clock In"
            value={clockIn}
            icon="log-in-outline"
            iconColor="#4B2ABB"
          />
          <View style={styles.metricDivider} />
          <MetricBox
            label="Clock Out"
            value={clockOut}
            icon="log-out-outline"
            iconColor="#6B7280"
          />
          <View style={styles.metricDivider} />
          <MetricBox
            label="Hours"
            value={workingHours}
            icon="time-outline"
            iconColor="#10B981"
          />
        </View>

        {/* DIVIDER */}
        <View style={styles.divider} />

        {/* FOOTER */}
        <View style={styles.footer}>
          {status === 'absent' ? (
            <FooterTag
              icon="ban-outline"
              color="#9CA3AF"
              text="No record today"
            />
          ) : lateMinutes > 0 ? (
            <FooterTag
              icon="alert-circle-outline"
              color="#F59E0B"
              text={`${lateMinutes} min${lateMinutes > 1 ? 's' : ''} late`}
              bg="#FFFBEB"
            />
          ) : (
            <FooterTag
              icon="checkmark-circle-outline"
              color="#10B981"
              text="On time"
              bg="#ECFDF5"
            />
          )}
        </View>

      </View>
    </View>
  );
}

// ======================================
// METRIC BOX
// ======================================

function MetricBox({
  label,
  value,
  icon,
  iconColor,
}: {
  label: string;
  value: string;
  icon: string;
  iconColor: string;
}) {
  return (
    <View style={styles.metricBox}>
      <Ionicons name={icon as any} size={13} color={iconColor} style={{ marginBottom: 4 }} />
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

// ======================================
// FOOTER TAG
// ======================================

function FooterTag({
  icon,
  color,
  text,
  bg,
}: {
  icon: string;
  color: string;
  text: string;
  bg?: string;
}) {
  return (
    <View style={[styles.footerTag, bg ? { backgroundColor: bg } : {}]}>
      <Ionicons name={icon as any} size={13} color={color} />
      <Text style={[styles.footerText, { color }]}>{text}</Text>
    </View>
  );
}

// ======================================
// STYLES
// ======================================

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 12,
    flexDirection: 'row',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(75,42,187,0.08)',
  },

  accentBar: {
    width: 4,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
  },

  inner: {
    flex: 1,
    padding: 14,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  employeeInfo: {
    flex: 1,
    gap: 2,
  },

  employeeName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 0.1,
  },

  role: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },

  dateText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#9CA3AF',
  },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 5,
  },

  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },

  divider: {
    height: 0.5,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginBottom: 12,
  },

  metricsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },

  metricBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: '#F8F7FD',
    borderRadius: 12,
  },

  metricDivider: {
    width: 6,
  },

  metricLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '500',
    marginBottom: 3,
  },

  metricValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },

  footer: {
    flexDirection: 'row',
  },

  footerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'transparent',
  },

  footerText: {
    fontSize: 11,
    fontWeight: '600',
  },
});