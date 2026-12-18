import { User } from 'firebase/auth';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  Film,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import { DriveFolderImporter } from '../components/DriveFolderImporter';
import { DirectPhotoImage } from '../components/MediaGalleryPrimitives';
import { BOOK_CHAPTERS, DEFAULT_MEMORY_CATEGORIES } from '../data/chapters';
import { DRIVE_MEDIA_FILE_IDS } from '../data/driveMediaReferences';
import { smoothScrollToTop } from '../hooks/useLenisScroll';
import {
  StagedPhotoUpload,
  StagedVideoUpload,
  uploadMemoryMediaBundle,
} from '../services/memoryService';
import {
  DEVELOPER_IDENTITY,
  DeveloperProfileData,
} from '../services/developerProfileService';
import { DeveloperFloralEmblem } from '../components/DeveloperFloralEmblem';
import { Language, MemoryCategory, MemoryRecord } from '../types/story';
import { formatFileSize, processImageForArchive } from '../utils/mediaOptimizer';

interface MyMemoriesAdminViewProps {
  language: Language;
  authReady: boolean;
  ownerUser: User | null;
  authError: string | null;
  memories: MemoryRecord[];
  customCategories: string[];
  driveSessionNonce: number;
  developerProfile: DeveloperProfileData;
  onUploadDeveloperPhoto: (
    file: File,
    onProgress?: (percent: number) => void
  ) => Promise<void>;
  onRemoveDeveloperPhoto: () => Promise<void>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAddCategory: (cat: string) => Promise<void>;
  onSaveMemory: (payload: {
    memoryId: string;
    isEdit: boolean;
    title: string;
    titleNe?: string;
    eventDate: string;
    eventTime?: string;
    location: string;
    category: string;
    description: string;
    descriptionNe?: string;
    photos: MemoryRecord['photos'];
    videos: MemoryRecord['videos'];
    tags: string[];
    status: 'draft' | 'published';
    chapterNumber?: number;
    existingCreatedAt?: string;
  }) => Promise<void>;
  onDeleteMemory: (mem: MemoryRecord) => Promise<void>;
  onTogglePublish: (mem: MemoryRecord) => Promise<void>;
  onExitAdmin: () => void;
}

interface PendingPhotoItem {
  id: string;
  previewUrl: string;
  caption: string;
  fileName: string;
  width: number;
  height: number;
  sizeLabel: string;
  originalFile?: File;
  displayBlob?: Blob;
  existingAsset?: MemoryRecord['photos'][number];
}

interface PendingVideoItem {
  id: string;
  previewUrl: string;
  fileName: string;
  sizeLabel: string;
  originalFile?: File;
  existingAsset?: MemoryRecord['videos'][number];
}

const MAX_VIDEO_BYTES = 250 * 1024 * 1024;

export function MyMemoriesAdminView({
  language,
  authReady,
  ownerUser,
  authError,
  memories,
  customCategories,
  driveSessionNonce,
  developerProfile,
  onUploadDeveloperPhoto,
  onRemoveDeveloperPhoto,
  onSignIn,
  onSignOut,
  onAddCategory,
  onSaveMemory,
  onDeleteMemory,
  onTogglePublish,
  onExitAdmin,
}: MyMemoriesAdminViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const devPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const [devPhotoUploading, setDevPhotoUploading] = useState(false);
  const [devPhotoProgress, setDevPhotoProgress] = useState<number | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Romantic Moments');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [description, setDescription] = useState('');
  const [chapterNumber, setChapterNumber] = useState<string>('');
  const [tagsText, setTagsText] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');

  const [pendingPhotos, setPendingPhotos] = useState<PendingPhotoItem[]>([]);
  const [pendingVideos, setPendingVideos] = useState<PendingVideoItem[]>([]);
  const [progressState, setProgressState] = useState<{
    percent: number;
    label: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyMemoryId, setBusyMemoryId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Management filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterYear, setFilterYear] = useState('all');
  const [filterMonth, setFilterMonth] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [confirmDeleteMem, setConfirmDeleteMem] = useState<MemoryRecord | null>(null);
  const [driveDrawerOpen, setDriveDrawerOpen] = useState(false);

  const allCategories = useMemo(
    () => Array.from(new Set([...DEFAULT_MEMORY_CATEGORIES, ...customCategories])),
    [customCategories]
  );

  const filteredMemories = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return memories
      .filter((m) => {
        if (filterCategory !== 'all' && m.category !== filterCategory) return false;
        if (filterYear !== 'all' && !m.eventDate.startsWith(filterYear)) return false;
        if (filterMonth !== 'all' && m.eventDate.slice(5, 7) !== filterMonth) return false;
        if (
          q &&
          !m.title.toLowerCase().includes(q) &&
          !m.location.toLowerCase().includes(q) &&
          !m.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  }, [memories, searchTerm, filterYear, filterMonth, filterCategory]);

  // Owner Authentication Gate: Public visitors never see admin forms or drafts
  if (!authReady) {
    return (
      <div className="relative z-10 flex min-h-[70vh] items-center justify-center px-5 text-[#F6F1E7]">
        <div className="border border-[#D9B668]/25 bg-[#140C0E] px-8 py-10 text-center">
          <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
            Verifying Session Security...
          </p>
        </div>
      </div>
    );
  }

  if (!ownerUser) {
    return (
      <div className="relative flex min-h-[78vh] items-center justify-center overflow-hidden px-5 py-16 text-[#F6F1E7]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_40%,rgba(59,13,24,0.35),transparent_58%)]"
        />
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 w-full max-w-lg border border-[#D9B668]/30 bg-[#140C0E]/95 p-8 shadow-[0_24px_60px_rgba(0,0,0,0.6)] sm:p-10"
        >
          <p className="inline-flex items-center gap-2 text-xs tracking-[0.22em] text-[#D9B668] uppercase">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {language === 'ne' ? '०९ · निजी मालिक कक्ष' : '09 · Owner-Only Private Studio'}
            </span>
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium text-[#F6F1E7]">
            {language === 'ne' ? 'मेरा सम्झनाहरू' : 'MY MEMORIES'}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#DFD5C3]">
            {language === 'ne'
              ? 'यो निजी ड्यासबोर्ड केवल वेबसाइट मालिक सुशीलका लागि सुरक्षित छ। सामान्य आगन्तुकहरूका लागि सार्वजनिक दर्ता बन्द गरिएको छ।'
              : 'This private memory studio belongs exclusively to Sushil. Public registration is disabled, and all draft photos, videos, and controls are enforced by Firebase Authentication and security rules.'}
          </p>

          {authError && (
            <div className="mt-5 border border-red-400/50 bg-red-950/60 p-4 text-xs leading-relaxed text-red-200">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={async () => {
              setSigningIn(true);
              try {
                await onSignIn();
              } finally {
                setSigningIn(false);
              }
            }}
            className="mt-7 flex min-h-[52px] w-full items-center justify-center gap-3 bg-[#F6F1E7] px-6 text-sm font-semibold text-[#0B090A] transition-colors hover:bg-white disabled:opacity-60"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5 shrink-0"
              viewBox="0 0 48 48"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            <span>
              {signingIn
                ? 'Verifying Owner Account...'
                : language === 'ne'
                ? 'गुगल खाताबाट प्रवेश गरी ड्राइभ सिङ्क गर्नुहोस्'
                : 'Sign in with Google'}
            </span>
          </button>

          <button
            type="button"
            onClick={onExitAdmin}
            className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#D9B668]/30 px-4 text-xs text-[#DFD5C3] transition-colors hover:border-[#D9B668] hover:text-[#F6F1E7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {language === 'ne'
                ? 'सार्वजनिक वेबसाइटमा फर्कनुहोस्'
                : 'Back to Public Website'}
            </span>
          </button>
        </motion.div>
      </div>
    );
  }

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setFeedback(null);

    try {
      const processed: PendingPhotoItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) {
          throw new Error(`Unsupported image format: ${file.name}`);
        }
        setProgressState({
          percent: Math.round(((i + 0.5) / files.length) * 100),
          label: `Preparing optimized preview for ${file.name}...`,
        });
        const res = await processImageForArchive(file);
        processed.push({
          id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          previewUrl: res.previewUrl,
          caption: '',
          fileName: file.name,
          width: res.width,
          height: res.height,
          sizeLabel: `${formatFileSize(file.size)} → ${formatFileSize(res.displayBlob.size)} WebP`,
          originalFile: res.originalFile,
          displayBlob: res.displayBlob,
        });
      }
      setPendingPhotos((prev) => [...prev, ...processed]);
      setProgressState(null);
      setFeedback({
        type: 'success',
        text: `${processed.length} photograph(s) staged with original proportions preserved.`,
      });
    } catch (err) {
      setProgressState(null);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to process selected photographs.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleVideoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setFeedback(null);

    const added: PendingVideoItem[] = [];
    for (const file of files) {
      if (!file.type.startsWith('video/')) {
        setFeedback({ type: 'error', text: `Unsupported video format: ${file.name}` });
        continue;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setFeedback({
          type: 'error',
          text: `${file.name} exceeds 250 MB Storage rule limit.`,
        });
        continue;
      }
      added.push({
        id: `vd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        previewUrl: URL.createObjectURL(file),
        fileName: file.name,
        sizeLabel: formatFileSize(file.size),
        originalFile: file,
      });
    }

    if (added.length > 0) {
      setPendingVideos((prev) => [...prev, ...added]);
      setFeedback({
        type: 'success',
        text: `${added.length} video(s) staged for upload.`,
      });
    }
    e.target.value = '';
  };

  const handleAddCustomCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    try {
      await onAddCategory(trimmed);
      setCategory(trimmed);
      setNewCategoryName('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save category.',
      });
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setEventDate('');
    setEventTime('');
    setLocation('');
    setCategory('Romantic Moments');
    setDescription('');
    setChapterNumber('');
    setTagsText('');
    setStatus('draft');
    setPendingPhotos([]);
    setPendingVideos([]);
    setProgressState(null);
  };

  const handleStartEdit = (mem: MemoryRecord) => {
    setEditingId(mem.id);
    setTitle(mem.title);
    setEventDate(mem.eventDate);
    setEventTime(mem.eventTime ?? '');
    setLocation(mem.location);
    setCategory(mem.category);
    setDescription(mem.description);
    setChapterNumber(mem.chapterNumber ? String(mem.chapterNumber) : '');
    setTagsText(mem.tags.join(', '));
    setStatus(mem.status);
    setPendingPhotos(
      mem.photos.map((p) => ({
        id: p.id,
        previewUrl: p.displayUrl,
        caption: p.caption ?? '',
        fileName: p.fileName,
        width: p.width ?? 0,
        height: p.height ?? 0,
        sizeLabel: 'Stored in Archive',
        existingAsset: p,
      }))
    );
    setPendingVideos(
      mem.videos.map((v) => ({
        id: v.id,
        previewUrl: v.displayUrl,
        fileName: v.fileName,
        sizeLabel: 'Stored in Archive',
        existingAsset: v,
      }))
    );
    smoothScrollToTop(prefersReducedMotion ?? false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !eventDate) {
      setFeedback({
        type: 'error',
        text: 'Please provide both a memory title and a YYYY-MM-DD event date.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const memoryId = editingId ?? `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const existingRecord = editingId
      ? memories.find((m) => m.id === editingId)
      : undefined;

    try {
      const stagedPhotos: StagedPhotoUpload[] = pendingPhotos.map((p) => ({
        id: p.id,
        caption: p.caption,
        fileName: p.fileName,
        width: p.width,
        height: p.height,
        originalFile: p.originalFile,
        displayBlob: p.displayBlob,
        existingAsset: p.existingAsset,
      }));
      const stagedVideos: StagedVideoUpload[] = pendingVideos.map((v) => ({
        id: v.id,
        fileName: v.fileName,
        originalFile: v.originalFile,
        existingAsset: v.existingAsset,
      }));

      const uploadedMedia = await uploadMemoryMediaBundle({
        uid: ownerUser.uid,
        memoryId,
        status,
        photos: stagedPhotos,
        videos: stagedVideos,
        onProgress: (percent, label) => setProgressState({ percent, label }),
      });

      setProgressState({ percent: 100, label: 'Saving encrypted archive record...' });

      await onSaveMemory({
        memoryId,
        isEdit: Boolean(editingId),
        title: title.trim(),
        eventDate,
        eventTime: eventTime || undefined,
        location: location.trim(),
        category,
        description: description.trim(),
        photos: uploadedMedia.photos,
        videos: uploadedMedia.videos,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        status,
        chapterNumber: chapterNumber ? Number(chapterNumber) : undefined,
        existingCreatedAt: existingRecord?.createdAt,
      });

      setFeedback({
        type: 'success',
        text:
          status === 'published'
            ? 'Memory published to Timeline, Gallery, and linked Chapter.'
            : 'Memory saved privately as Draft (hidden from visitors).',
      });
      resetForm();
    } catch (err) {
      setProgressState(null);
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Upload failed. Check network or Firebase Storage bucket permissions.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen text-[#F6F1E7]">
      {/* Header */}
      <section className="relative border-b border-[#D9B668]/20 py-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#1B090E]/85"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 text-xs tracking-[0.22em] text-[#D9B668] uppercase">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {language === 'ne'
                    ? '०९ · निजी मालिक प्रशासन कक्ष'
                    : '09 · Owner-Only Private Studio'}
                </span>
              </p>
              <h1 className="font-display mt-2 text-4xl font-medium text-[#F6F1E7] sm:text-5xl">
                {language === 'ne' ? 'मेरा सम्झनाहरू' : 'MY MEMORIES'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExitAdmin}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/35 px-3.5 text-xs text-[#DFD5C3] transition-colors hover:border-[#D9B668] hover:text-[#F6F1E7]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {language === 'ne' ? 'वेबसाइट हेर्नुहोस्' : 'Public Website'}
                </span>
              </button>
              <div className="border border-[#D9B668]/30 bg-[#0B090A]/75 px-3.5 py-2 text-xs text-[#DFD5C3]">
                Signed in: <span className="text-[#E6CB8E]">{ownerUser.email}</span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/35 px-3.5 text-xs text-[#F6F1E7] transition-colors hover:border-[#D9B668]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl space-y-12 px-5 py-12 sm:px-8">
        <DriveFolderImporter
          language={language}
          ownerUser={ownerUser}
          memories={memories}
          allCategories={allCategories}
          driveSessionNonce={driveSessionNonce}
          onSaveMemory={onSaveMemory}
        />

        <div className="grid gap-12 lg:grid-cols-12">
          {/* Mobile-First Upload & Memory Form */}
          <form onSubmit={handleSubmit} className="space-y-7 lg:col-span-7">
            <div className="border border-[#D9B668]/25 bg-[#140C0E] p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-[#D9B668]/15 pb-4">
                <h2 className="font-display text-2xl text-[#F6F1E7]">
                  {editingId
                    ? language === 'ne'
                      ? 'सम्झना सम्पादन गर्नुहोस्'
                      : 'Edit Memory'
                    : language === 'ne'
                    ? 'नयाँ सम्झना थप्नुहोस्'
                    : 'Create New Memory'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs text-[#D9B668] underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {/* Large Touch-Friendly Mobile Upload Buttons */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => photoInputRef.current?.click()}
                  className="flex min-h-[60px] items-center justify-center gap-3 bg-[#D9B668] px-5 py-4 text-sm font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-60"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{pendingPhotos.length > 0 ? 'Add More Photos' : 'Upload Photos'}</span>
                </button>

                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={handleVideoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => videoInputRef.current?.click()}
                  className="flex min-h-[60px] items-center justify-center gap-3 border border-[#D9B668]/50 bg-[#3B0D18] px-5 py-4 text-sm font-semibold text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:bg-[#4E1422] disabled:opacity-60"
                >
                  <Film className="h-5 w-5 text-[#D9B668]" aria-hidden="true" />
                  <span>Upload Videos</span>
                </button>
              </div>

              {progressState && (
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-[#D9B668]">
                    <span className="truncate pr-2">{progressState.label}</span>
                    <span className="tabular-nums shrink-0">{progressState.percent}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-[#0B090A]">
                    <div
                      className="h-full bg-[#D9B668] transition-all"
                      style={{ width: `${progressState.percent}%` }}
                    />
                  </div>
                </div>
              )}

              <AnimatePresence>
                {feedback && (
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`mt-4 flex items-center gap-2 border p-3 text-xs ${
                      feedback.type === 'success'
                        ? 'border-[#D9B668]/40 bg-[#D9B668]/10 text-[#E6CB8E]'
                        : 'border-red-400/50 bg-red-950/50 text-red-200'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{feedback.text}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Selected Photo Previews + Individual Captions */}
              {pendingPhotos.length > 0 && (
                <div className="mt-6 space-y-4">
                  <p className="text-xs tracking-[0.18em] text-[#A8998C] uppercase">
                    Selected Photographs ({pendingPhotos.length})
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {pendingPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="border border-[#D9B668]/20 bg-[#0B090A] p-3"
                      >
                        <div className="relative">
                          {photo.existingAsset ? (
                            <DirectPhotoImage
                              asset={photo.existingAsset}
                              alt={photo.fileName}
                              className="max-h-48 w-full object-contain"
                              fallbackClassName="flex h-36 w-full flex-col items-center justify-center bg-[#140C0E] p-3 text-center"
                            />
                          ) : (
                            <img
                              src={photo.previewUrl}
                              alt={photo.fileName}
                              className="max-h-48 w-full object-contain"
                            />
                          )}
                          <button
                            type="button"
                            aria-label={`Remove ${photo.fileName}`}
                            onClick={() =>
                              setPendingPhotos((prev) =>
                                prev.filter((item) => item.id !== photo.id)
                              )
                            }
                            className="absolute top-1 right-1 inline-flex min-h-[34px] min-w-[34px] items-center justify-center bg-[#0B090A]/85 text-[#F6F1E7] hover:text-[#D9B668]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-2 truncate text-[11px] text-[#A8998C]">
                          {photo.fileName} · {photo.sizeLabel}
                        </p>
                        <input
                          type="text"
                          value={photo.caption}
                          onChange={(e) =>
                            setPendingPhotos((prev) =>
                              prev.map((item) =>
                                item.id === photo.id
                                  ? { ...item, caption: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="Photo caption..."
                          className="mt-2 min-h-[38px] w-full border border-[#D9B668]/20 bg-[#140C0E] px-2.5 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected Video Previews */}
              {pendingVideos.length > 0 && (
                <div className="mt-6 space-y-3">
                  <p className="text-xs tracking-[0.18em] text-[#A8998C] uppercase">
                    Selected Videos ({pendingVideos.length})
                  </p>
                  {pendingVideos.map((vid) => (
                    <div
                      key={vid.id}
                      className="border border-[#D9B668]/20 bg-[#0B090A] p-3"
                    >
                      {/drive\.google\.com\/file\/d\/.+\/preview/i.test(vid.previewUrl) ? (
                        <div className="aspect-video w-full bg-black">
                          <iframe
                            src={vid.previewUrl}
                            title={vid.fileName}
                            allow="autoplay; fullscreen"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                      ) : (
                        <video
                          src={vid.previewUrl}
                          controls
                          preload="metadata"
                          className="max-h-56 w-full bg-black"
                        />
                      )}
                      <div className="mt-2 flex items-center justify-between text-xs text-[#A8998C]">
                        <span className="truncate">
                          {vid.fileName} · {vid.sizeLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingVideos((prev) =>
                              prev.filter((item) => item.id !== vid.id)
                            )
                          }
                          className="text-red-300 hover:text-red-200"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Memory Metadata Fields */}
              <div className="mt-7 space-y-4 border-t border-[#D9B668]/15 pt-6">
                <div>
                  <label className="block text-xs text-[#DFD5C3]">Memory Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Suryabinayak Mandir Visit"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3.5 text-sm text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-[#DFD5C3]">Event Date *</label>
                    <input
                      type="date"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="tabular-nums mt-1.5 min-h-[44px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3.5 text-sm text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#DFD5C3]">
                      Event Time (Optional)
                    </label>
                    <input
                      type="time"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                      className="tabular-nums mt-1.5 min-h-[44px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3.5 text-sm text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-[#DFD5C3]">Location</label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="City, temple, or venue"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3.5 text-sm text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#DFD5C3]">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3.5 text-sm text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                    >
                      {allCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Custom Category Creation */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Add custom category..."
                    className="min-h-[40px] flex-1 border border-[#D9B668]/20 bg-[#0B090A] px-3 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCategory}
                    className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/40 px-3.5 text-xs text-[#E6CB8E] hover:border-[#D9B668]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs text-[#DFD5C3]">
                    Link to Story Chapter (Optional)
                  </label>
                  <select
                    value={chapterNumber}
                    onChange={(e) => setChapterNumber(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3.5 text-sm text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                  >
                    <option value="">Not linked to a specific chapter</option>
                    {BOOK_CHAPTERS.map((ch) => (
                      <option key={ch.number} value={ch.number}>
                        {String(ch.number).padStart(2, '0')}. {ch.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#DFD5C3]">
                    Long Description / Story
                  </label>
                  <textarea
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Write the full memory details in English or नेपाली..."
                    className="mt-1.5 w-full border border-[#D9B668]/25 bg-[#0B090A] p-3.5 text-sm leading-relaxed text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#DFD5C3]">
                    Optional Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="kathmandu, evening, birthday"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3.5 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                  />
                </div>

                {/* Draft vs Published Switch */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStatus('draft')}
                    className={`min-h-[44px] flex-1 border text-xs font-medium transition-colors ${
                      status === 'draft'
                        ? 'border-[#D9B668] bg-[#3B0D18] text-[#F6F1E7]'
                        : 'border-[#D9B668]/25 text-[#A8998C]'
                    }`}
                  >
                    Save as Draft (Private)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('published')}
                    className={`min-h-[44px] flex-1 border text-xs font-medium transition-colors ${
                      status === 'published'
                        ? 'border-[#D9B668] bg-[#D9B668] text-[#0B090A]'
                        : 'border-[#D9B668]/25 text-[#A8998C]'
                    }`}
                  >
                    Publish to Website
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 bg-[#D9B668] px-6 py-3.5 text-sm font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Saving to Archive...'
                      : editingId
                      ? 'Save Memory Updates'
                      : status === 'published'
                      ? 'Publish Memory Now'
                      : 'Save Private Draft'}
                  </span>
                </button>
              </div>
            </div>
          </form>

          {/* Existing Memories Management Column */}
          <div className="space-y-6 lg:col-span-5">
            {/* Developer Profile Portrait Manager */}
            <div className="border border-[#D9B668]/25 bg-[#140C0E] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] tracking-[0.2em] text-[#D9B668] uppercase">
                    Developer Profile Portrait
                  </p>
                  <h2 className="font-display mt-1 text-2xl text-[#F6F1E7]">
                    {DEVELOPER_IDENTITY.displayNameUpper}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#A8998C]">
                    {DEVELOPER_IDENTITY.role}
                  </p>
                </div>
                <DeveloperFloralEmblem className="h-11 w-11 shrink-0" />
              </div>

              <div className="mt-5 flex items-center gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#D9B668]/45 bg-[#0B090A] p-1">
                  {developerProfile.photoUrl ? (
                    <img
                      src={developerProfile.photoUrl}
                      alt={DEVELOPER_IDENTITY.name}
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full border border-dashed border-[#D9B668]/35 bg-[#170B10] text-sm font-medium tracking-[0.14em] text-[#E6CB8E]">
                      SG
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs leading-relaxed text-[#DFD5C3]">
                    {developerProfile.photoUrl
                      ? 'Your live Developer Profile portrait is published across the footer and /developer page.'
                      : 'Currently showing the floral emblem placeholder. Upload your portrait anytime.'}
                  </p>

                  {devPhotoProgress !== null && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden bg-[#0B090A]">
                        <div
                          className="h-full bg-[#D9B668] transition-all duration-200"
                          style={{ width: `${devPhotoProgress}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[#D9B668]">
                        Uploading portrait ({devPhotoProgress}%)...
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <input
                ref={devPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setDevPhotoUploading(true);
                  setDevPhotoProgress(0);
                  setFeedback(null);
                  try {
                    await onUploadDeveloperPhoto(file, (pct) => setDevPhotoProgress(pct));
                    setFeedback({
                      type: 'success',
                      text: 'Developer Profile portrait updated and published.',
                    });
                  } catch (err) {
                    setFeedback({
                      type: 'error',
                      text:
                        err instanceof Error
                          ? err.message
                          : 'Unable to upload developer portrait.',
                    });
                  } finally {
                    setDevPhotoUploading(false);
                    setDevPhotoProgress(null);
                  }
                }}
              />

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={devPhotoUploading}
                  onClick={() => devPhotoInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 border border-[#D9B668]/45 bg-[#3B0D18] px-4 text-xs font-medium text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:bg-[#4E1422] disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                  <span>
                    {devPhotoUploading
                      ? 'Uploading...'
                      : developerProfile.photoUrl
                      ? 'Replace Profile Photo'
                      : 'Upload Profile Photo'}
                  </span>
                </button>

                {developerProfile.photoUrl && (
                  <button
                    type="button"
                    disabled={devPhotoUploading}
                    onClick={async () => {
                      setDevPhotoUploading(true);
                      setFeedback(null);
                      try {
                        await onRemoveDeveloperPhoto();
                        setFeedback({
                          type: 'success',
                          text: 'Developer portrait removed. Placeholder restored.',
                        });
                      } catch (err) {
                        setFeedback({
                          type: 'error',
                          text:
                            err instanceof Error
                              ? err.message
                              : 'Unable to remove developer portrait.',
                        });
                      } finally {
                        setDevPhotoUploading(false);
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 border border-red-500/35 px-3.5 text-xs text-red-300 transition-colors hover:border-red-400 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove Photo</span>
                  </button>
                )}
              </div>
            </div>

            <div className="border border-[#D9B668]/20 bg-[#140C0E] p-6">
              <h2 className="font-display text-2xl text-[#F6F1E7]">
                Managed Memories ({memories.length})
              </h2>

              <div className="mt-4 space-y-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#A8998C]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search title, place, or notes..."
                    className="min-h-[42px] w-full border border-[#D9B668]/25 bg-[#0B090A] pr-3 pl-9 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label="Filter managed memories by category"
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="min-h-[40px] border border-[#D9B668]/25 bg-[#0B090A] px-2.5 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter managed memories by year"
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                    className="min-h-[40px] border border-[#D9B668]/25 bg-[#0B090A] px-2.5 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                  >
                    <option value="all">All Years</option>
                    <option value="2025">2025</option>
                    <option value="2026">2026</option>
                    <option value="2027">2027</option>
                  </select>

                  <select
                    aria-label="Filter managed memories by month"
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    className="min-h-[40px] border border-[#D9B668]/25 bg-[#0B090A] px-2.5 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                  >
                    <option value="all">All Months</option>
                    {Array.from({ length: 12 }, (_, idx) => {
                      const val = String(idx + 1).padStart(2, '0');
                      return (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {filteredMemories.length > 0 ? (
                  filteredMemories.map((mem) => (
                    <div
                      key={mem.id}
                      className="border border-[#D9B668]/20 bg-[#0B090A] p-4 transition-colors hover:border-[#D9B668]/45"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8998C]">
                            <Calendar className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                            <span className="tabular-nums">{mem.eventDate}</span>
                            <span>·</span>
                            <span>{mem.category}</span>
                            <span>·</span>
                            <span
                              className={
                                mem.status === 'published'
                                  ? 'text-[#D9B668]'
                                  : 'text-[#A8998C]'
                              }
                            >
                              {mem.status === 'published' ? 'Published' : 'Draft'}
                            </span>
                          </div>
                          <h3 className="font-display mt-1.5 text-xl text-[#F6F1E7]">
                            {mem.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#A8998C]">
                            {mem.photos.length} photo(s) · {mem.videos.length} video(s)
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(mem)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#D9B668]/30 px-3 text-xs text-[#DFD5C3] hover:border-[#D9B668]"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyMemoryId === mem.id}
                          onClick={async () => {
                            setBusyMemoryId(mem.id);
                            try {
                              await onTogglePublish(mem);
                            } catch (err) {
                              setFeedback({
                                type: 'error',
                                text:
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to update publication state.',
                              });
                            } finally {
                              setBusyMemoryId(null);
                            }
                          }}
                          className="inline-flex min-h-[36px] items-center border border-[#D9B668]/30 px-3 text-xs text-[#E6CB8E] hover:border-[#D9B668] disabled:opacity-50"
                        >
                          {busyMemoryId === mem.id
                            ? 'Updating...'
                            : mem.status === 'published'
                            ? 'Unpublish'
                            : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMem(mem)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 border border-red-500/30 px-3 text-xs text-red-300 hover:border-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="border border-dashed border-[#D9B668]/20 p-6 text-center text-xs text-[#A8998C]">
                    No memories recorded yet. Use “Upload Photos” or “Upload Videos” above to add real moments.
                  </p>
                )}
              </div>
            </div>

            {/* Private Owner Reference: Google Drive IDs from PDF Pages 12-20 */}
            <div className="border border-[#D9B668]/20 bg-[#140C0E] p-6">
              <button
                type="button"
                onClick={() => setDriveDrawerOpen((v) => !v)}
                className="flex w-full items-center justify-between text-left"
              >
                <div>
                  <p className="text-xs tracking-[0.18em] text-[#D9B668] uppercase">
                    Manuscript Drive Links · Pages 12–20
                  </p>
                  <p className="mt-1 text-xs text-[#A8998C]">
                    {DRIVE_MEDIA_FILE_IDS.length} preserved Google Drive media IDs (private owner review)
                  </p>
                </div>
                {driveDrawerOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#D9B668]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#D9B668]" />
                )}
              </button>

              {driveDrawerOpen && (
                <div className="mt-4 max-h-72 space-y-1.5 overflow-y-auto border-t border-[#D9B668]/15 pt-3 pr-1">
                  {DRIVE_MEDIA_FILE_IDS.map((fileId, idx) => (
                    <a
                      key={fileId}
                      href={`https://drive.google.com/file/d/${fileId}/view?usp=sharing`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between border border-[#D9B668]/10 bg-[#0B090A] px-3 py-2 text-[11px] text-[#DFD5C3] hover:border-[#D9B668]/50 hover:text-[#E6CB8E]"
                    >
                      <span className="tabular-nums truncate">
                        #{String(idx + 1).padStart(3, '0')} · {fileId}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-[#D9B668]" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteMem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B090A]/85 p-5 backdrop-blur-md"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md border border-[#D9B668]/35 bg-[#140C0E] p-7 shadow-2xl"
            >
              <h3 className="font-display text-2xl text-[#F6F1E7]">Confirm Deletion</h3>
              <p className="mt-2 text-sm text-[#DFD5C3]">
                Are you sure you want to permanently remove “{confirmDeleteMem.title}” and its uploaded media files?
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMem(null)}
                  className="min-h-[40px] border border-[#D9B668]/30 px-4 text-xs text-[#DFD5C3]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmDeleteMem;
                    setConfirmDeleteMem(null);
                    try {
                      await onDeleteMemory(target);
                      setFeedback({
                        type: 'success',
                        text: `Deleted "${target.title}".`,
                      });
                    } catch (err) {
                      setFeedback({
                        type: 'error',
                        text:
                          err instanceof Error
                            ? err.message
                            : 'Unable to delete memory.',
                      });
                    }
                  }}
                  className="min-h-[40px] bg-red-800 px-4 text-xs font-medium text-white hover:bg-red-700"
                >
                  Delete Memory
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
