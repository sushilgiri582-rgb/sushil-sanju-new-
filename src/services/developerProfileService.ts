import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  OperationType,
  db,
  handleFirestoreError,
  isOfflineFirestoreError,
  storage,
} from '../lib/firebase';
import { processImageForArchive } from '../utils/mediaOptimizer';

export const DEVELOPER_IDENTITY = {
  name: 'Sushil Giri',
  displayNameUpper: 'SUSHIL GIRI',
  role: 'Website Creator & Developer',
  roleNe: 'वेबसाइट निर्माता र विकासकर्ता',
  email: 'sushilgiri582@gmail.com',
  links: {
    email: 'mailto:sushilgiri582@gmail.com',
    whatsapp: 'https://wa.me/message/5EVNFDFV7SLPL1',
    instagram:
      'https://www.instagram.com/sushil_giri2057?dmpr=MWZ2cTJieGl2dGlreQ%3D%3D&utm_source=qr',
    facebook: 'https://www.facebook.com/share/1F2KqsXBCG/?mibextid=wwXIfr',
  },
} as const;

export interface DeveloperProfileData {
  displayName: string;
  role: string;
  photoUrl: string | null;
  photoStoragePath: string | null;
  ownerId?: string;
  updatedAt?: string;
}

const DEFAULT_DEVELOPER_PROFILE: DeveloperProfileData = {
  displayName: DEVELOPER_IDENTITY.name,
  role: DEVELOPER_IDENTITY.role,
  photoUrl: null,
  photoStoragePath: null,
};

function sanitizeImageName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return (base || 'portrait').slice(0, 48);
}

export async function fetchDeveloperProfile(): Promise<DeveloperProfileData> {
  const path = 'siteProfiles/developer';
  try {
    const snap = await getDoc(doc(db, 'siteProfiles', 'developer'));
    if (!snap.exists()) {
      return DEFAULT_DEVELOPER_PROFILE;
    }
    const data = snap.data() as Record<string, unknown>;
    return {
      displayName:
        typeof data.displayName === 'string' && data.displayName
          ? data.displayName
          : DEVELOPER_IDENTITY.name,
      role:
        typeof data.role === 'string' && data.role
          ? data.role
          : DEVELOPER_IDENTITY.role,
      photoUrl:
        typeof data.photoUrl === 'string' && data.photoUrl.startsWith('https://')
          ? data.photoUrl
          : null,
      photoStoragePath:
        typeof data.photoStoragePath === 'string' && data.photoStoragePath
          ? data.photoStoragePath
          : null,
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    };
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      console.warn(
        'Developer profile unavailable while Firestore reconnects; using defaults.'
      );
      return DEFAULT_DEVELOPER_PROFILE;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function uploadDeveloperProfilePhoto(
  uid: string,
  file: File,
  previousStoragePath?: string | null,
  onProgress?: (percent: number) => void
): Promise<DeveloperProfileData> {
  const processed = await processImageForArchive(file, 1200, 0.9);
  const safeBase = sanitizeImageName(file.name);
  const storagePath = `memories/published/developer_profile/${Date.now()}_${safeBase}.webp`;

  let uploadedUrl = '';
  try {
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, processed.displayBlob, {
      contentType: 'image/webp',
    });

    uploadedUrl = await new Promise<string>((resolve, reject) => {
      task.on(
        'state_changed',
        (snap) => {
          if (onProgress && snap.totalBytes > 0) {
            onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
          }
        },
        reject,
        async () => {
          try {
            resolve(await getDownloadURL(task.snapshot.ref));
          } catch (err) {
            reject(err);
          }
        }
      );
    });
  } finally {
    URL.revokeObjectURL(processed.previewUrl);
  }

  const firestorePath = 'siteProfiles/developer';
  try {
    await setDoc(doc(db, 'siteProfiles', 'developer'), {
      displayName: DEVELOPER_IDENTITY.name,
      role: DEVELOPER_IDENTITY.role,
      photoUrl: uploadedUrl,
      photoStoragePath: storagePath,
      ownerId: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, firestorePath);
  }

  if (previousStoragePath && previousStoragePath !== storagePath) {
    await deleteObject(ref(storage, previousStoragePath)).catch(() => undefined);
  }

  return {
    displayName: DEVELOPER_IDENTITY.name,
    role: DEVELOPER_IDENTITY.role,
    photoUrl: uploadedUrl,
    photoStoragePath: storagePath,
    ownerId: uid,
  };
}

export async function removeDeveloperProfilePhoto(
  uid: string,
  previousStoragePath?: string | null
): Promise<DeveloperProfileData> {
  const firestorePath = 'siteProfiles/developer';
  try {
    await setDoc(doc(db, 'siteProfiles', 'developer'), {
      displayName: DEVELOPER_IDENTITY.name,
      role: DEVELOPER_IDENTITY.role,
      photoUrl: '',
      photoStoragePath: '',
      ownerId: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, firestorePath);
  }

  if (previousStoragePath) {
    await deleteObject(ref(storage, previousStoragePath)).catch(() => undefined);
  }

  return {
    displayName: DEVELOPER_IDENTITY.name,
    role: DEVELOPER_IDENTITY.role,
    photoUrl: null,
    photoStoragePath: null,
    ownerId: uid,
  };
}
