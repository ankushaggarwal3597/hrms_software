// profile.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert, Image,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/authContext';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as WebBrowser from 'expo-web-browser';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
const PHOTO_KEY = 'profile_photo_uri';
const FILE_SIZE_LIMITS = {
  pan_card: 2 * 1024 * 1024,           // 2 MB
  aadhaar_card: 2 * 1024 * 1024,       // 2 MB
  passport_photo: 1 * 1024 * 1024,     // 1 MB
  resume: 1 * 1024 * 1024,             // 1 MB
  tenth_marksheet: 1 * 1024 * 1024,    // 1 MB
  twelfth_marksheet: 1 * 1024 * 1024,  // 1 MB
  graduation_degree: 3 * 1024 * 1024,  // 3 MB
  offer_letter: 1 * 1024 * 1024,       // 1 MB
  bank_proof: 2 * 1024 * 1024          // 2 MB
};
const REQUIRED_DOCUMENTS = [
  {
    code: 'pan_card',
    title: 'PAN Card',
    icon: 'card-outline'
  },
  {
    code: 'aadhaar_card',
    title: 'Aadhaar Card',
    icon: 'id-card-outline'
  },
  {
    code: 'resume',
    title: 'Resume',
    icon: 'document-text-outline'
  },
  {
    code: 'passport_photo',
    title: 'Passport Photo',
    icon: 'camera-outline'
  },
  {
    code: 'tenth_marksheet',
    title: '10th Marksheet',
    icon: 'school-outline'
  },
  {
    code: 'twelfth_marksheet',
    title: '12th Marksheet',
    icon: 'school-outline'
  },
  {
    code: 'graduation_degree',
    title: 'Graduation Degree',
    icon: 'ribbon-outline'
  },
  {
    code: 'offer_letter',
    title: 'Offer Letter',
    icon: 'briefcase-outline'
  },
  {
    code: 'bank_proof',
    title: 'Bank Proof',
    icon: 'wallet-outline'
  }
];
const FILE_FORMATS = {
  pan_card: ['pdf', 'jpg', 'jpeg', 'png'],
  aadhaar_card: ['pdf', 'jpg', 'jpeg', 'png'],
  passport_photo: ['jpg', 'jpeg', 'png'],
  resume: ['pdf', 'doc', 'docx'],
  tenth_marksheet: ['pdf'],
  twelfth_marksheet: ['pdf'],
  graduation_degree: ['pdf'],
  offer_letter: ['pdf'],
  bank_proof: ['pdf', 'jpg', 'jpeg', 'png']
};
type EmployeeProfile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  profile_image?: string;
  departmentId?: string | null;
  manager_id?: string | null;
  shiftId?: number | null;
  jobRoleId?: number | null;
  createdAt?: string;
  phone?: string;
  address?: string;
  shift?: { id: number; name: string; start_time: string; end_time: string };
  department?: { name: string } | null;
  jobRole?: { title: string } | null;
  manager?: { first_name: string; last_name: string } | null;
  profileCompletion?: number;
  documentCount?: number;
};
const getInitials = (first: string, last: string) =>
  `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();

const formatDate = (iso?: string) => {
  if (!iso) return 'N/A';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
};

const InfoRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>{icon}</View>
    <View style={styles.infoText}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '—'}</Text>
    </View>
  </View>
);

const ShiftCard = ({ shift }: { shift?: EmployeeProfile['shift'] }) => (
  <View style={styles.shiftCard}>
    <View style={styles.shiftIconCircle}>
      <Ionicons name="time-outline" size={22} color="#4B2ABB" />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.shiftName}>{shift?.name ?? 'Default Shift'}</Text>
      <Text style={styles.shiftTime}>
        {shift ? `${shift.start_time} – ${shift.end_time}` : '09:30 AM – 06:30 PM'}
      </Text>
    </View>
    <View style={styles.shiftBadge}>
      <Text style={styles.shiftBadgeText}>SHIFT</Text>
    </View>
  </View>
);
const DocumentCard = ({
  item,
  uploaded,
  uploadedDoc,
  onUpload,
  onPreview,
}: any) => {
  return (
    <View style={styles.documentCard}>

      {uploaded && (
        <TouchableOpacity
          style={styles.previewIcon}
          onPress={() =>
            onPreview(uploadedDoc.file_url)
          }
        >
          <Ionicons
            name="eye-outline"
            size={20}
            color="#4B2ABB"
          />
        </TouchableOpacity>
      )}

      <View style={styles.documentHeader}>
        <Ionicons
          name={item.icon as any}
          size={24}
          color="#4B2ABB"
        />

        <Text style={styles.documentTitle}>
          {item.title}
        </Text>
      </View>

      <View
        style={[
          styles.statusBadge,
          uploaded
            ? styles.uploadedBadge
            : styles.missingBadge
        ]}
      >
        <Text style={styles.statusText}>
          {uploaded ? 'Uploaded' : 'Missing'}
        </Text>
      </View>

      <Text style={styles.documentFormats}>
        {FILE_FORMATS[
          item.code as keyof typeof FILE_FORMATS
        ]
          .map(f => f.toUpperCase())
          .join(' • ')}
      </Text>

      <Text style={styles.documentSize}>
        Max {(
          FILE_SIZE_LIMITS[
          item.code as keyof typeof FILE_SIZE_LIMITS
          ] /
          (1024 * 1024)
        )} MB
      </Text>

      <TouchableOpacity
        style={
          uploaded
            ? styles.replaceButton
            : styles.documentButton
        }
        onPress={() =>
          onUpload(item.code)
        }
      >
        <Text
          style={styles.documentButtonText}
        >
          {uploaded
            ? 'Replace'
            : 'Upload'}
        </Text>
      </TouchableOpacity>

    </View>
  );
};
export default function ProfileScreen() {
  const { user, updateProfilePhoto } = useAuth(); // ✅ pull updater from context

  const [activeTab, setActiveTab] =
    useState<
      'personal' |
      'professional' |
      'documents'
    >('personal');
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  useEffect(() => {

    fetchProfile();

    fetchDocuments();

  }, [user]);

  // Load saved photo from AsyncStorage when profile is ready
  useEffect(() => {
    const loadSavedPhoto = async () => {
      if (!profile?.id) return;
      try {
        const saved = await AsyncStorage.getItem(`${PHOTO_KEY}_${profile.id}`);
        if (saved) setProfileImage(saved);
      } catch (e) {
        console.error('Failed to load saved photo:', e);
      }
    };
    loadSavedPhoto();
  }, [profile?.id]);

  const fetchProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/employees/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      const data = await res.json();
      setProfile(data.data);

      // ✅ Server URL takes priority over local AsyncStorage
      if (data.data.profile_image) {

        const finalUrl =
          `${data.data.profile_image}?t=${Date.now()}`;

        console.log(
          'SETTING PROFILE IMAGE:',
          finalUrl
        );

        setProfileImage(finalUrl);

        updateProfilePhoto(finalUrl);

        await AsyncStorage.setItem(
          `profile_photo_uri_${data.data.id}`,
          finalUrl
        );

      } else {
        // Fall back to locally saved photo if server has none
        const saved = await AsyncStorage.getItem(`profile_photo_uri_${data.data.id}`);
        if (saved) {
          setProfileImage(saved);
          updateProfilePhoto(saved);
        }
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  };
  const uploadDocument =
    async (
      documentCode: string
    ) => {

      try {

        const result =
          await DocumentPicker.getDocumentAsync({
            multiple: false
          });

        if (
          result.canceled ||
          !result.assets?.length
        ) {
          return;
        }

        const file =
          result.assets[0];
        const extension =
          file.name
            .split('.')
            .pop()
            ?.toLowerCase();

        const allowedFormats =
          FILE_FORMATS[
          documentCode as keyof typeof FILE_FORMATS
          ];

        if (
          extension &&
          !allowedFormats.includes(extension)
        ) {
          Alert.alert(
            'Invalid File Format',
            `Allowed formats: ${allowedFormats.join(', ')}`
          );

          return;
        }

        // =========================
        // SIZE VALIDATION
        // =========================
        const maxSize =
          FILE_SIZE_LIMITS[
          documentCode as keyof typeof FILE_SIZE_LIMITS
          ];

        if (file.size && file.size > maxSize) {

          Alert.alert(
            'File Too Large',
            `${file.name}\n\nMaximum allowed size is ${maxSize / (1024 * 1024)
            } MB`
          );

          return;
        }
        const token =
          await user?.getIdToken();

        const formData =
          new FormData();

        formData.append(
          'title',
          file.name
        );

        formData.append(
          'documentCode',
          documentCode
        );

        formData.append(
          'file',
          {
            uri: file.uri,
            name: file.name,
            type:
              file.mimeType ||
              'application/octet-stream'
          } as any
        );

        const response =
          await fetch(
            `${API_URL}/api/employees/documents/upload`,
            {
              method: 'POST',

              headers: {
                Authorization:
                  `Bearer ${token}`
              },

              body: formData
            }
          );

        const data =
          await response.json();

        if (!response.ok) {
          throw new Error(
            data.message
          );
        }

        Alert.alert(
          'Success',
          'Document uploaded'
        );

        fetchDocuments();

      } catch (error) {

        console.log(error);

        Alert.alert(
          'Error',
          'Upload failed'
        );

      }

    };
  const fetchDocuments = async () => {

    try {

      const token =
        await user!.getIdToken();

      const res =
        await fetch(
          `${API_URL}/api/employees/documents/me`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      const data =
        await res.json();

      setDocuments(
        data.data
      );

    } catch (err) {

      console.log(
        'Documents Error:',
        err
      );

    }

  };
  const previewDocument = async (
    fileUrl: string
  ) => {

    try {

      let fullUrl = fileUrl;

      if (
        !fileUrl.startsWith('http')
      ) {

        fullUrl =
          `${API_URL}/${fileUrl}`;
      }

      await WebBrowser.openBrowserAsync(
        fullUrl
      );

    } catch (err) {

      Alert.alert(
        'Error',
        'Could not open document'
      );

    }

  };


  const pickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Please allow gallery access.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0].uri) {
        const uri = result.assets[0].uri;

        // 1. Show immediately in UI
        setProfileImage(uri);
        updateProfilePhoto(uri);

        // 2. Upload to server
        const formData = new FormData();
        const file = {
          uri,
          name: `profile_${Date.now()}.jpg`,
          type: 'image/jpeg',
        };

        formData.append('photo', file as any);

        const token = await user!.getIdToken();

        // ✅ fixed URL — was /api/upload/profile-photo
        const response = await fetch(`${API_URL}/api/employees/upload-photo`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        const json = await response.json();
        console.log('Upload response:', json);

        if (!response.ok) throw new Error(json.message || 'Upload failed');

        const { imageUrl } = json.data; // ✅ fixed: unwrap .data

        // 3. Save server URL to AsyncStorage + context
        if (profile?.id) {
          await AsyncStorage.setItem(`profile_photo_uri_${profile.id}`, imageUrl);
        }
        const finalUrl =
          `${imageUrl}?t=${Date.now()}`;

        updateProfilePhoto(finalUrl);

        setProfileImage(finalUrl);

        Alert.alert('Success', 'Profile photo updated.');
      }
    } catch (error) {
      console.error('pickImage error:', error);
      Alert.alert('Error', 'Failed to upload image.');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#4B2ABB" />
      </SafeAreaView>
    );
  }

  const initials = getInitials(profile?.first_name ?? '', profile?.last_name ?? '');
  const fullName = profile ? `${profile.first_name} ${profile.last_name}` : 'User';

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#1A0F3C" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchProfile}>
          <Ionicons name="refresh-outline" size={20} color="#4B2ABB" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 132 }}>
        {/* HERO */}
        <LinearGradient
          colors={['#3B1FA3', '#5B35CC', '#7C5CE8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={styles.blob1} />
          <View style={styles.blob2} />

          <TouchableOpacity style={styles.avatarRing} onPress={pickImage} activeOpacity={0.8}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.profileImage} />
            ) : (
              <View style={styles.avatarInner}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
            <View style={styles.cameraIcon}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          </TouchableOpacity>

          <Text style={styles.heroName}>{fullName}</Text>
          <Text style={styles.heroEmail}>{profile?.email ?? ''}</Text>

          {/* Role badge */}
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{profile?.role?.toUpperCase() ?? 'EMPLOYEE'}</Text>
          </View>
        </LinearGradient>
        <View style={styles.completionCard}>

          <View style={styles.completionHeader}>
            <Text style={styles.completionTitle}>
              Profile Completion
            </Text>

            <Text style={styles.completionPercent}>
              {profile?.profileCompletion ?? 0}%
            </Text>
          </View>

          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${profile?.profileCompletion ?? 0}%`
                }
              ]}
            />
          </View>

          {/* STEP 6 */}
          <Text style={styles.missingText}>
            Complete your profile to unlock all HR features
          </Text>

        </View>
        {/* TABS */}
        <View style={styles.tabRow}>
          {(
            [
              'personal',
              'professional',
              'documents'
            ] as const
          ).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {
                  tab === 'personal'
                    ? 'Personal Info'
                    : tab === 'professional'
                      ? 'Professional Info'
                      : 'Documents'
                }
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* PERSONAL TAB */}
        {activeTab === 'personal' && (
          <View style={styles.card}>
            <InfoRow
              icon={<Ionicons name="person-outline" size={20} color="#4B2ABB" />}
              label="Full Name" value={fullName}
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Feather name="mail" size={20} color="#4B2ABB" />}
              label="Email Address" value={profile?.email ?? '—'}
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Feather name="phone" size={20} color="#4B2ABB" />}
              label="Phone Number" value={profile?.phone ?? 'Not provided'}
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Ionicons name="location-outline" size={20} color="#4B2ABB" />}
              label="Address" value={profile?.address ?? 'Not provided'}
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Ionicons name="calendar-outline" size={20} color="#4B2ABB" />}
              label="Joined On" value={formatDate(profile?.createdAt)}
            />
          </View>
        )}

        {/* PROFESSIONAL TAB */}
        {activeTab === 'professional' && (
          <View style={styles.card}>
            <InfoRow
              icon={<Ionicons name="briefcase-outline" size={20} color="#4B2ABB" />}
              label="Role" value={profile?.role ?? '—'}
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Ionicons name="business-outline" size={20} color="#4B2ABB" />}
              label="Department" value={profile?.department?.name ?? 'Not assigned'}
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Ionicons name="ribbon-outline" size={20} color="#4B2ABB" />}
              label="Job Role" value={profile?.jobRole?.title ?? 'Not assigned'}
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Ionicons name="people-outline" size={20} color="#4B2ABB" />}
              label="Manager"
              value={
                profile?.manager
                  ? `${profile.manager.first_name} ${profile.manager.last_name}`
                  : 'Not assigned'
              }
            />
            <View style={styles.divider} />
            <InfoRow
              icon={<Ionicons name="card-outline" size={20} color="#4B2ABB" />}
              label="Employee ID" value={profile?.id?.slice(0, 6).toUpperCase() ?? '—'}
            />
          </View>
        )}
        {/* DOCUMENTS TAB */}
        {activeTab === 'documents' && (

          <View>

            <View style={styles.documentsProgressCard}>

              <Text
                style={styles.documentsProgressTitle}
              >
                Required Documents
              </Text>

              <Text
                style={styles.documentsProgressSub}
              >
                {documents.length}/9 Documents Uploaded
              </Text>

              <View
                style={styles.progressBar}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      width:
                        `${(documents.length / 9) * 100}%`
                    }
                  ]}
                />
              </View>

            </View>

            <View style={styles.documentsGrid}>

              {REQUIRED_DOCUMENTS.map(
                (doc) => {

                  const uploadedDoc =
                    documents.find(
                      (d: any) =>
                        d.document_code ===
                        doc.code
                    );

                  const uploaded =
                    !!uploadedDoc;
                  return (
                    <DocumentCard
                      key={doc.code}
                      item={doc}
                      uploaded={uploaded}
                      uploadedDoc={uploadedDoc}
                      onUpload={uploadDocument}
                      onPreview={previewDocument}
                    />
                  );
                }
              )}

            </View>

          </View>

        )}
        {/* SHIFT CARD — shown in professional tab */}
        {/* SHIFT CARD — shown in professional tab */}
        {activeTab === 'professional' && (
          <View style={{ marginHorizontal: 20, marginTop: 14 }}>
            <ShiftCard shift={profile?.shift} />
          </View>
        )}

        {/* DOCUMENTS SUMMARY */}
        {activeTab === 'professional' && (

          <View style={styles.documentsCard}>
            ...
          </View>

        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  previewIcon: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3F0FF',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  replaceButton: {
    backgroundColor: '#4B2ABB',
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 12,
  },
  documentFormats: {
    marginTop: 10,
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },

  documentSize: {
    marginTop: 4,
    fontSize: 12,
    color: '#4B2ABB',
    textAlign: 'center',
    fontWeight: '700',
  },
  uploadBtn: {
    backgroundColor: '#4B2ABB',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16
  },

  uploadBtnText: {
    color: '#fff',
    fontWeight: '700'
  },
  documentsCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 18,
    borderRadius: 20
  },

  documentsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A0F3C',
    marginBottom: 12
  },

  documentsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  missingText: {
    marginTop: 10,
    fontSize: 12,
    color: '#6B7280',
  },
  completionCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 18,
    padding: 16,
    borderRadius: 18
  },
  documentCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    width: '48%',
    marginBottom: 12,
  },

  documentsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginHorizontal: 20,
  },

  documentHeader: {
    alignItems: 'center',
  },

  documentTitle: {
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '700',
  },

  statusBadge: {
    marginTop: 10,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },

  uploadedBadge: {
    backgroundColor: '#DCFCE7',
  },

  missingBadge: {
    backgroundColor: '#FEE2E2',
  },

  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },

  documentButton: {
    backgroundColor: '#4B2ABB',
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 12,
  },

  documentButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '700',
  },

  documentsProgressCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },

  documentsProgressTitle: {
    fontSize: 18,
    fontWeight: '700',
  },

  documentsProgressSub: {
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 12,
  },
  completionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10
  },

  completionTitle: {
    fontWeight: '700',
    color: '#1A0F3C'
  },

  completionPercent: {
    color: '#4B2ABB',
    fontWeight: '700'
  },

  progressBar: {
    height: 10,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    overflow: 'hidden'
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#4B2ABB'
  },
  container: { flex: 1, backgroundColor: '#F5F4FA' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#1A0F3C' },
  refreshBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center' },
  heroBanner: { marginHorizontal: 20, borderRadius: 28, paddingTop: 36, paddingBottom: 28, alignItems: 'center', overflow: 'hidden', marginBottom: 20 },
  blob1: { position: 'absolute', top: -40, right: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.07)' },
  blob2: { position: 'absolute', bottom: -30, left: -30, width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.05)' },
  avatarRing: { width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  avatarInner: { width: 82, height: 82, borderRadius: 41, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
  avatarInitials: { fontSize: 30, fontWeight: '700', color: '#FFFFFF' },
  profileImage: { width: 82, height: 82, borderRadius: 41, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  cameraIcon: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: '#4B2ABB', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  heroName: { fontSize: 22, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  heroEmail: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginBottom: 10 },
  roleBadge: { backgroundColor: 'rgba(255,255,255,0.15)', paddingVertical: 4, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  roleBadgeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF', letterSpacing: 1 },
  tabRow: { flexDirection: 'row', marginHorizontal: 20, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 4, marginBottom: 16 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 13 },
  tabActive: { backgroundColor: '#4B2ABB' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#9CA3AF' },
  tabTextActive: { color: '#FFFFFF' },
  card: { marginHorizontal: 20, backgroundColor: '#FFFFFF', borderRadius: 24, paddingVertical: 8, paddingHorizontal: 20 },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, gap: 14 },
  infoIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center' },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '600', marginBottom: 4 },
  infoValue: { fontSize: 15, fontWeight: '700', color: '#1A0F3C' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginLeft: 54 },
  shiftCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  shiftIconCircle: { width: 50, height: 50, borderRadius: 16, backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center' },
  shiftName: { fontSize: 15, fontWeight: '700', color: '#1A0F3C' },
  shiftTime: { fontSize: 13, color: '#6B7280' },
  shiftBadge: { backgroundColor: '#EDE9FE', paddingVertical: 5, paddingHorizontal: 12, borderRadius: 10 },
  shiftBadgeText: { fontSize: 10, fontWeight: '800', color: '#5B21B6' },
});