import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, FlatList,
  TouchableOpacity, Modal, TextInput, Alert,
  ActivityIndicator, ScrollView, Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFocusEffect,
  useLocalSearchParams,
  router
} from 'expo-router';
import { useAuth } from '../../context/authContext';
import { API_URL } from '../../constants/Config';
// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  role?: string;
};

type Task = {
  id: number;
  title: string;
  description?: string;
  deadline: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in-progress' | 'done';
  assignedTo: string;
  Creator?: Employee;
  Assignee?: Employee;
};

type FilterStatus = 'all' | 'todo' | 'in-progress' | 'done';

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const PRIORITY = {
  high: { color: '#EF4444', bg: '#FEE2E2', label: 'High' },
  medium: { color: '#F59E0B', bg: '#FEF3C7', label: 'Medium' },
  low: { color: '#10B981', bg: '#D1FAE5', label: 'Low' },
};

const STATUS = {
  'todo': { color: '#6B7280', bg: '#F3F4F6', label: 'To Do', icon: 'radio-button-off-outline' },
  'in-progress': { color: '#3B82F6', bg: '#DBEAFE', label: 'In Progress', icon: 'time-outline' },
  'done': { color: '#10B981', bg: '#D1FAE5', label: 'Done', icon: 'checkmark-circle-outline' },
};

const formatDeadline = (d: string) => {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return d; }
};

const isOverdue = (d: string, status: string) => {
  if (status === 'done') return false;
  return new Date(d) < new Date();
};

// ─────────────────────────────────────────────
// STAT PILL
// ─────────────────────────────────────────────
const StatPill = ({
  count, label, color, active, onPress,
}: {
  count: number; label: string; color: string; active: boolean; onPress: () => void;
}) => (
  <TouchableOpacity
    style={[styles.statPill, active && { backgroundColor: color + '22', borderColor: color }]}
    onPress={onPress}
    activeOpacity={0.75}
  >
    <Text style={[styles.statPillCount, { color: active ? color : '#6B7280' }]}>{count}</Text>
    <Text style={[styles.statPillLabel, { color: active ? color : '#9CA3AF' }]}>{label}</Text>
  </TouchableOpacity>
);

// ─────────────────────────────────────────────
// TASK CARD
// ─────────────────────────────────────────────
const TaskCard = ({
  item, isAssignee, onStatusChange,
}: {
  item: Task;
  isAssignee: boolean;
  onStatusChange: (id: number, s: string) => void;
}) => {
  const p = PRIORITY[item.priority] ?? PRIORITY.low;
  const s = STATUS[item.status] ?? STATUS['todo'];
  const overdue = isOverdue(item.deadline, item.status);

  return (
    <View style={styles.card}>
      {/* priority stripe */}
      <View style={[styles.cardStripe, { backgroundColor: p.color }]} />

      <View style={styles.cardBody}>
        {/* top row */}
        <View style={styles.cardTopRow}>
          <View style={[styles.priorityBadge, { backgroundColor: p.bg }]}>
            <View style={[styles.priorityDot, { backgroundColor: p.color }]} />
            <Text style={[styles.priorityText, { color: p.color }]}>{p.label}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
            <Ionicons name={s.icon as any} size={11} color={s.color} />
            <Text style={[styles.statusText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>

        {/* title */}
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>

        {/* description */}
        {!!item.description && (
          <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
        )}

        {/* meta */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons
              name="calendar-outline"
              size={13}
              color={overdue ? '#EF4444' : '#9CA3AF'}
            />
            <Text style={[styles.metaText, overdue && { color: '#EF4444', fontWeight: '700' }]}>
              {overdue ? 'Overdue · ' : ''}{formatDeadline(item.deadline)}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="person-outline" size={13} color="#9CA3AF" />
            <Text style={styles.metaText}>
              {isAssignee
                ? `From: ${item.Creator?.first_name ?? '—'}`
                : `To: ${item.Assignee?.first_name ?? '—'}`}
            </Text>
          </View>
        </View>

        {/* action buttons */}
        {item.status !== 'done' && isAssignee && (
          <View style={styles.actionRow}>
            {item.status === 'todo' && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#3B82F6' }]}
                onPress={() => onStatusChange(item.id, 'in-progress')}
                activeOpacity={0.8}
              >
                <Ionicons name="play-outline" size={13} color="#fff" />
                <Text style={styles.actionBtnText}>Start Work</Text>
              </TouchableOpacity>
            )}
            {item.status === 'in-progress' && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#10B981' }]}
                onPress={() => onStatusChange(item.id, 'done')}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-outline" size={13} color="#fff" />
                <Text style={styles.actionBtnText}>Mark Done</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────
// CREATE TASK MODAL
// ─────────────────────────────────────────────
const CreateTaskModal = ({
  visible, onClose, team, onSubmit, creating,
}: {
  visible: boolean;
  onClose: () => void;
  team: Employee[];
  onSubmit: (task: any) => void;
  creating: boolean;
}) => {
  const [form, setForm] = useState({
    title: '', description: '', deadline: '',
    priority: 'medium', assignedToId: '',
  });
  const [showPicker, setShowPicker] = useState(false);

  const reset = () => {
    setForm({ title: '', description: '', deadline: '', priority: 'medium', assignedToId: '' });
    setShowPicker(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = () => {
    onSubmit(form);
  };

  const selectedMember = team.find((m) => m.id === form.assignedToId);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={modal.container}>
        {/* header */}
        <View style={modal.header}>
          <TouchableOpacity style={modal.closeBtn} onPress={handleClose}>
            <Ionicons name="close" size={20} color="#6B7280" />
          </TouchableOpacity>
          <Text style={modal.title}>New Task</Text>
          <TouchableOpacity
            style={[modal.submitBtnSmall, creating && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={creating}
          >
            {creating
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={modal.submitBtnSmallText}>Assign</Text>}
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={modal.body} showsVerticalScrollIndicator={false}>

          {/* Title */}
          <Text style={modal.label}>Task Title *</Text>
          <TextInput
            style={modal.input}
            placeholder="e.g. Fix login bug"
            placeholderTextColor="#9CA3AF"
            value={form.title}
            onChangeText={(t) => setForm({ ...form, title: t })}
          />

          {/* Description */}
          <Text style={modal.label}>Description</Text>
          <TextInput
            style={[modal.input, { height: 88, textAlignVertical: 'top' }]}
            multiline
            placeholder="Task details..."
            placeholderTextColor="#9CA3AF"
            value={form.description}
            onChangeText={(t) => setForm({ ...form, description: t })}
          />

          {/* Deadline + Priority */}
          <View style={modal.row}>
            <View style={{ flex: 1 }}>
              <Text style={modal.label}>Deadline *</Text>
              <TextInput
                style={modal.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#9CA3AF"
                value={form.deadline}
                onChangeText={(t) => setForm({ ...form, deadline: t })}
              />
            </View>
            <View style={{ width: 130 }}>
              <Text style={modal.label}>Priority</Text>
              <View style={modal.prioRow}>
                {(['low', 'medium', 'high'] as const).map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      modal.prioBtn,
                      form.priority === p && { backgroundColor: PRIORITY[p].color, borderColor: PRIORITY[p].color },
                    ]}
                    onPress={() => setForm({ ...form, priority: p })}
                  >
                    <Text style={[
                      modal.prioBtnText,
                      form.priority === p && { color: '#fff' },
                    ]}>
                      {p[0].toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Assign to */}
          <Text style={modal.label}>Assign To *</Text>
          <TouchableOpacity
            style={[modal.input, modal.pickerTrigger]}
            onPress={() => setShowPicker(!showPicker)}
          >
            <View style={modal.pickerTriggerInner}>
              <View style={modal.pickerAvatar}>
                <Text style={modal.pickerAvatarText}>
                  {selectedMember
                    ? `${selectedMember.first_name[0]}${selectedMember.last_name[0]}`.toUpperCase()
                    : '?'}
                </Text>
              </View>
              <Text style={[modal.pickerTriggerText, !selectedMember && { color: '#9CA3AF' }]}>
                {selectedMember
                  ? `${selectedMember.first_name} ${selectedMember.last_name}`
                  : 'Select employee'}
              </Text>
            </View>
            <Ionicons name={showPicker ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
          </TouchableOpacity>

          {showPicker && (
            <View style={modal.pickerList}>
              {team.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    modal.pickerItem,
                    m.id === form.assignedToId && modal.pickerItemActive,
                  ]}
                  onPress={() => { setForm({ ...form, assignedToId: m.id }); setShowPicker(false); }}
                >
                  <View style={modal.pickerItemAvatar}>
                    <Text style={modal.pickerItemAvatarText}>
                      {`${m.first_name[0]}${m.last_name[0]}`.toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={modal.pickerItemName}>{m.first_name} {m.last_name}</Text>
                    <Text style={modal.pickerItemRole}>{m.role ?? 'Employee'}</Text>
                  </View>
                  {m.id === form.assignedToId && (
                    <Ionicons name="checkmark-circle" size={18} color="#4B2ABB" style={{ marginLeft: 'auto' }} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

// ─────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────
export default function TasksScreen() {
  const { user, userRole } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [assignedTasks, setAssignedTasks] = useState<Task[]>([]);
  const [activeTab, setActiveTab] = useState<'my' | 'assigned'>('my');
  const [team, setTeam] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const params = useLocalSearchParams();
  const canCreate = userRole === 'manager' || userRole === 'admin' || userRole === 'hr';
  useEffect(() => {
    if (
      params.openCreate === 'true' &&
      canCreate
    ) {

      setModalVisible(true);

      router.replace('/tasks');
    }

  }, [params.openCreate, canCreate]);
  // ── fetch ──
  const fetchTasks = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/tasks/my-tasks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok) setTasks(json.tasks ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  const fetchAssignedTasks = async () => {

    if (!user) return;

    try {

      const token = await user.getIdToken();

      const res = await fetch(
        `${API_URL}/api/tasks/assigned-by-me`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const json = await res.json();

      if (res.ok) {

        setAssignedTasks(json.tasks ?? []);

      }

    } catch (e) {

      console.error(e);

    }

  };

  const fetchTeam = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/employees/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok) setTeam(json.data ?? json);
    } catch (e) { console.error(e); }
  };

  useFocusEffect(
    useCallback(() => {

      fetchTasks();

      if (canCreate) {

        fetchTeam();

        fetchAssignedTasks();

      }

    }, [user, userRole])
  );

  // ── create ──
  const handleCreate = async (form: any) => {
    if (!form.title || !form.assignedToId || !form.deadline) {
      Alert.alert('Missing Fields', 'Please fill Title, Assignee, and Deadline.');
      return;
    }
    setCreating(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/tasks/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (res.ok) {
        Alert.alert('Success', 'Task assigned successfully!');
        setModalVisible(false);
        fetchTasks();

        fetchAssignedTasks();

      } else {
        Alert.alert('Error', json.message ?? 'Something went wrong.');
      }
    } catch { Alert.alert('Error', 'Network request failed.'); }
    finally { setCreating(false); }
  };

  // ── update status ──
  const updateStatus = async (taskId: number, newStatus: string) => {
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/tasks/update/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) fetchTasks();
    } catch (e) { console.error(e); }
  };

  // ── filter + counts ──
  const counts = {
    all: tasks.length,
    todo: tasks.filter((t) => t.status === 'todo').length,
    'in-progress': tasks.filter((t) => t.status === 'in-progress').length,
    done: tasks.filter((t) => t.status === 'done').length,
  };

  const filtered = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);

  return (
    <SafeAreaView style={styles.container}>

      {/* ── PAGE HEADER ── */}
      <LinearGradient
        colors={['#1A0F3C', '#2D1B69', '#4B2ABB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.pageHeader}
      >
        <View style={styles.headerDecBlob} />
        <View style={styles.headerRow}>

          <View>
            <Text style={styles.headerSub}>
              WORKSPACE
            </Text>

            <Text style={styles.headerTitle}>
              Task Board
            </Text>

            {canCreate && (

              <View style={styles.tabContainer}>

                <TouchableOpacity
                  style={[
                    styles.tabBtn,
                    activeTab === 'my' &&
                    styles.activeTab
                  ]}
                  onPress={() =>
                    setActiveTab('my')
                  }
                >

                  <Text
                    style={[
                      styles.tabText,
                      activeTab === 'my' &&
                      styles.activeTabText
                    ]}
                  >
                    My Tasks
                  </Text>

                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.tabBtn,
                    activeTab === 'assigned' &&
                    styles.activeTab
                  ]}
                  onPress={() =>
                    setActiveTab('assigned')
                  }
                >

                  <Text
                    style={[
                      styles.tabText,
                      activeTab === 'assigned' &&
                      styles.activeTabText
                    ]}
                  >
                    Assigned By Me
                  </Text>

                </TouchableOpacity>

              </View>

            )}

          </View>


          {canCreate && (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={22} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        {/* stat pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillScroll}>
          <StatPill count={counts.all} label="All" color="#8B5CF6" active={filter === 'all'} onPress={() => setFilter('all')} />
          <StatPill count={counts.todo} label="To Do" color="#6B7280" active={filter === 'todo'} onPress={() => setFilter('todo')} />
          <StatPill count={counts['in-progress']} label="In Progress" color="#3B82F6" active={filter === 'in-progress'} onPress={() => setFilter('in-progress')} />
          <StatPill count={counts.done} label="Done" color="#10B981" active={filter === 'done'} onPress={() => setFilter('done')} />
        </ScrollView>
      </LinearGradient>

      {/* ── TASK LIST ── */}
      <FlatList
        data={
          activeTab === 'my'
            ? filtered
            : assignedTasks
        }

        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TaskCard
            item={item}
            isAssignee={item.assignedTo === user?.uid}
            onStatusChange={updateStatus}
          />
        )}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={fetchTasks}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons name="clipboard-text-outline" size={36} color="#D1D5DB" />
            </View>
            <Text style={styles.emptyTitle}>No tasks here</Text>
            <Text style={styles.emptySub}>
              {filter === 'all'
                ? 'You have no tasks assigned yet.'
                : `No tasks with "${STATUS[filter as keyof typeof STATUS]?.label ?? filter}" status.`}
            </Text>
          </View>
        }
      />

      {/* ── CREATE MODAL ── */}
      <CreateTaskModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        team={team}
        onSubmit={handleCreate}
        creating={creating}
      />

    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// MAIN STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F4FA' },

  // Header
  pageHeader: {
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  headerDecBlob: {
    position: 'absolute', top: -40, right: -40,
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 10,
  },

  tabBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },

  activeTab: {
    backgroundColor: '#FFFFFF',
  },

  tabText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  activeTabText: {
    color: '#4B2ABB',
  },
  headerRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 18,
  },
  headerSub: {
    fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4,
  },
  headerTitle: {
    fontSize: 26, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5,
  },
  addBtn: {
    width: 42, height: 42, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },

  // Stat pills
  pillScroll: { marginBottom: 4 },
  statPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20, paddingVertical: 7, paddingHorizontal: 14,
    marginRight: 8,
  },
  statPillCount: { fontSize: 15, fontWeight: '800', color: '#fff' },
  statPillLabel: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },

  // List
  listContent: { padding: 20, paddingBottom: 122, gap: 12 },

  // Task card
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 20,
    flexDirection: 'row', overflow: 'hidden',
    elevation: 3, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10,
  },
  cardStripe: { width: 4 },
  cardBody: { flex: 1, padding: 16 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },

  priorityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20,
  },
  priorityDot: { width: 6, height: 6, borderRadius: 3 },
  priorityText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },

  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20,
  },
  statusText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },

  cardTitle: {
    fontSize: 15, fontWeight: '700', color: '#1A0F3C',
    marginBottom: 6, letterSpacing: -0.2, lineHeight: 21,
  },
  cardDesc: { fontSize: 13, color: '#6B7280', lineHeight: 18, marginBottom: 12 },

  metaRow: { flexDirection: 'row', gap: 16, marginBottom: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },

  actionRow: {
    flexDirection: 'row', justifyContent: 'flex-end',
    marginTop: 12, paddingTop: 10,
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10,
  },
  actionBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  // Empty
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 22,
    backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center',
    marginBottom: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#1A0F3C' },
  emptySub: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', paddingHorizontal: 40 },
});

// ─────────────────────────────────────────────
// MODAL STYLES
// ─────────────────────────────────────────────
const modal = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F4FA' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16,
    backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
    elevation: 2, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  closeBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center',
  },
  title: { fontSize: 17, fontWeight: '700', color: '#1A0F3C' },
  submitBtnSmall: {
    backgroundColor: '#4B2ABB', paddingHorizontal: 18,
    paddingVertical: 9, borderRadius: 12,
  },
  submitBtnSmallText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  body: { padding: 20, paddingBottom: 40 },

  label: {
    fontSize: 11, fontWeight: '700', color: '#9CA3AF',
    textTransform: 'uppercase', letterSpacing: 0.6,
    marginBottom: 8, marginTop: 18,
  },
  input: {
    backgroundColor: '#FFFFFF', borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 13,
    fontSize: 14, color: '#1A0F3C',
    borderWidth: 1, borderColor: '#E5E7EB',
    elevation: 1, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3,
  },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-end' },

  // Priority
  prioRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  prioBtn: {
    flex: 1, height: 44, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E5E7EB',
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  prioBtnText: { fontSize: 11, fontWeight: '800', color: '#6B7280', letterSpacing: 0.3 },

  // Assignee picker
  pickerTrigger: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  pickerTriggerInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerAvatar: {
    width: 30, height: 30, borderRadius: 9,
    backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center',
  },
  pickerAvatarText: { fontSize: 11, fontWeight: '800', color: '#5B21B6' },
  pickerTriggerText: { fontSize: 14, color: '#1A0F3C', fontWeight: '500' },

  pickerList: {
    backgroundColor: '#FFFFFF', borderRadius: 16, marginTop: 6,
    borderWidth: 1, borderColor: '#E5E7EB',
    overflow: 'hidden', elevation: 4,
    shadowColor: '#4B2ABB', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 10,
  },
  pickerItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  pickerItemActive: { backgroundColor: '#F5F3FF' },
  pickerItemAvatar: {
    width: 36, height: 36, borderRadius: 11,
    backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center',
    flexShrink: 0,
  },
  pickerItemAvatarText: { fontSize: 12, fontWeight: '800', color: '#5B21B6' },
  pickerItemName: { fontSize: 13, fontWeight: '700', color: '#1A0F3C' },
  pickerItemRole: { fontSize: 10, color: '#9CA3AF', fontWeight: '500', marginTop: 1, textTransform: 'capitalize' },
});