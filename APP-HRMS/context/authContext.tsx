import React, {
  createContext,
  useState,
  useEffect,
  useContext,
  ReactNode,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase.config';
//import { getDeviceInfo } from '../app/utils/deviceInfo';
import { API_URL } from '.././constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
type DbUser = {
  id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: string;
  profile_image?: string;
};

type AuthContextType = {
  user: User | null;
  userRole: string | null;
  dbUser: DbUser | null;
  photoUri: string | null;
  loading: boolean;
  updateProfilePhoto: (uri: string) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type AuthProviderProps = {
  children: ReactNode;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        await fetchUserData(firebaseUser);
        const token =await firebaseUser.getIdToken();
        //const device = await getDeviceInfo();
        /*await fetch(
          `${API_URL}/api/device/register`,
          {
            method: 'POST',

            headers: {
              Authorization:
                `Bearer ${token}`,
              'Content-Type':
                'application/json'
            },

            body: JSON.stringify(device)
          }
        );*/
      } else {
        setUser(null);
        setUserRole(null);
        setDbUser(null);
        setPhotoUri(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const fetchUserData = async (firebaseUser) => {
    try {
      const token = await firebaseUser.getIdToken();
      const response = await fetch(`${API_URL}/api/employees/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setUserRole(data.data.role);
        setDbUser(data.data);

        // ✅ Server URL first, AsyncStorage as fallback
        const employee = data.data;

        if (employee.profile_image) {

          const finalUrl =
            `${employee.profile_image}?t=${Date.now()}`;

          console.log(
            'AUTH CONTEXT PHOTO:',
            finalUrl
          );

          setPhotoUri(finalUrl);

        } else {

          const saved =
            await AsyncStorage.getItem(
              `profile_photo_uri_${employee.id}`
            );

          if (saved) {
            setPhotoUri(saved);
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    }
  };
  const updateProfilePhoto = (uri: string) => {
    setPhotoUri(uri);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userRole,
        dbUser,
        photoUri,
        loading,
        updateProfilePhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
};