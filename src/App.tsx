/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, User } from 'firebase/auth';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChapterDrawer } from './components/ChapterDrawer';
import { FlowerPetalRain } from './components/FlowerPetalRain';
import { ParticleHeartIntro } from './components/ParticleHeartIntro';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ReadingProgressBar } from './components/ReadingProgressBar';
import {
  refreshScrollTriggers,
  smoothScrollToTop,
  useLenisScroll,
} from './hooks/useLenisScroll';
import { auth } from './lib/firebase';
import { ChristmasGalaView } from './pages/ChristmasGalaView';
import { DeveloperProfileView } from './pages/DeveloperProfileView';
import { HomeView } from './pages/HomeView';
import { MyFeelingsView } from './pages/MyFeelingsView';
import { MyJourneyView } from './pages/MyJourneyView';
import { MyMemoriesAdminView } from './pages/MyMemoriesAdminView';
import { OurJourneyView } from './pages/OurJourneyView';
import { OurLettersView } from './pages/OurLettersView';
import { OurMemoriesView } from './pages/OurMemoriesView';
import { OurStoryView } from './pages/OurStoryView';
import { SpecialMomentsView } from './pages/SpecialMomentsView';
import {
  DEVELOPER_IDENTITY,
  DeveloperProfileData,
  fetchDeveloperProfile,
  removeDeveloperProfilePhoto,
  uploadDeveloperProfilePhoto,
} from './services/developerProfileService';
import {
  clearDriveAccessToken,
  createCustomCategory,
  createHopeNote,
  deleteMemoryAndMedia,
  ensureOwnerProfile,
  fetchCategories,
  fetchHopes,
  fetchOwnerMemories,
  fetchPublishedMemories,
  getDriveAccessToken,
  isAuthorizedOwner,
  quickUpdateMemoryFields,
  saveMemoryToFirestore,
  signInOwnerWithGoogle,
  signOutOwner,
  toggleMemoryPublishStatus,
} from './services/memoryService';
import { DEFAULT_HEART_GIFTS } from './data/defaultGifts';
import {
  deleteGiftFromFirestore,
  fetchOwnerGifts,
  fetchPublishedGifts,
  saveGiftToFirestore,
  seedDefaultGiftsToFirestore,
  swapGiftOrdersInFirestore,
} from './services/giftService';
import {
  clearOwnerViewerNotesMode,
  refreshOwnerViewerNotes,
  refreshPublicViewerNotes,
} from './services/viewerNotesStore';
import {
  HeartGift,
  HopeNote,
  Language,
  MemoryRecord,
  PageId,
} from './types/story';

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function isPrivateAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.replace(/\/+$/, '').toLowerCase();
  return (
    path === '/admin' ||
    path === '/my-memories' ||
    hash === '#/admin' ||
    hash === '#/my-memories'
  );
}

function isDeveloperProfileLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.replace(/\/+$/, '').toLowerCase();
  return path === '/developer' || hash === '#/developer';
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isPrivateAdminLocation());
  const [isDeveloperRoute, setIsDeveloperRoute] = useState<boolean>(
    () => !isPrivateAdminLocation() && isDeveloperProfileLocation()
  );
  const [preloaderDone, setPreloaderDone] = useState<boolean>(
    () => isPrivateAdminLocation() || isDeveloperProfileLocation()
  );
  const [heartIntroKey, setHeartIntroKey] = useState<number>(0);
  const handleReplayHeartIntro = useCallback(() => {
    setHeartIntroKey((k) => k + 1);
    setPreloaderDone(false);
  }, []);
  const [language, setLanguage] = useState<Language>('en');
  const [activePage, setActivePage] = useState<PageId>('home');
  const [activeChapterNumber, setActiveChapterNumber] = useState<number>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Flower Petal Rain celebration burst counter
  const [celebrationKey, setCelebrationKey] = useState(0);
  const triggerCelebration = useCallback(() => {
    setCelebrationKey((k) => k + 1);
  }, []);

  // Sync private admin & developer profile routes with browser back/forward and hash changes
  useEffect(() => {
    const syncRoute = () => {
      const admin = isPrivateAdminLocation();
      const developer = !admin && isDeveloperProfileLocation();
      setIsAdminRoute(admin);
      setIsDeveloperRoute(developer);
      if (admin || developer) {
        setPreloaderDone(true);
      }
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Smooth scrolling via Lenis + GSAP ScrollTrigger sync
  useLenisScroll(
    drawerOpen || !preloaderDone,
    prefersReducedMotion,
    `${isAdminRoute ? 'admin' : isDeveloperRoute ? 'developer' : activePage}-${activeChapterNumber}`
  );

  // Firebase Auth & Data State
  const [authReady, setAuthReady] = useState(false);
  const [ownerUser, setOwnerUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [driveSessionNonce, setDriveSessionNonce] = useState(0);

  const [publicMemories, setPublicMemories] = useState<MemoryRecord[]>([]);
  const [ownerMemories, setOwnerMemories] = useState<MemoryRecord[]>([]);
  const [publicGifts, setPublicGifts] = useState<HeartGift[]>(DEFAULT_HEART_GIFTS);
  const [ownerGifts, setOwnerGifts] = useState<HeartGift[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [hopes, setHopes] = useState<HopeNote[]>([]);
  const [developerProfile, setDeveloperProfile] = useState<DeveloperProfileData>({
    displayName: DEVELOPER_IDENTITY.name,
    role: DEVELOPER_IDENTITY.role,
    photoUrl: null,
    photoStoragePath: null,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && isAuthorizedOwner(user)) {
        setOwnerUser(user);
        setAuthError(null);
        try {
          await ensureOwnerProfile(user);
          const [allOwner, allGifts] = await Promise.all([
            fetchOwnerMemories(user.uid),
            fetchOwnerGifts(user.uid).catch(() => []),
          ]);
          setOwnerMemories(allOwner);
          setOwnerGifts(allGifts);
          void refreshOwnerViewerNotes();
        } catch (err) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Unable to load owner memories.'
          );
        }
      } else {
        clearDriveAccessToken();
        clearOwnerViewerNotesMode();
        setOwnerUser(null);
        setOwnerMemories([]);
        setOwnerGifts([]);
        if (user) {
          await signOutOwner();
          setAuthError(
            'Unauthorized Google account. Only the verified owner account may access My Memories.'
          );
        }
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadPublicData = async () => {
      try {
        const [published, cats, hopeList, devProf, loadedGifts] = await Promise.all([
          fetchPublishedMemories(),
          fetchCategories(),
          fetchHopes(),
          fetchDeveloperProfile().catch(() => null),
          fetchPublishedGifts().catch(() => DEFAULT_HEART_GIFTS),
        ]);
        void refreshPublicViewerNotes();
        if (!mounted) return;
        setPublicMemories(published);
        setPublicGifts(loadedGifts);
        setCustomCategories(cats);
        setHopes(hopeList);
        if (devProf) {
          setDeveloperProfile(devProf);
        }
      } catch (err) {
        console.error('Public archive load warning:', err);
      }
    };
    void loadPublicData();
    return () => {
      mounted = false;
    };
  }, []);

  const publishedMemories = useMemo(() => {
    if (ownerUser) {
      return ownerMemories
        .filter((m) => m.status === 'published')
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    }
    return publicMemories;
  }, [ownerUser, ownerMemories, publicMemories]);

  const activePublicGifts = useMemo(() => {
    if (ownerUser && ownerGifts.length > 0) {
      return ownerGifts
        .filter((g) => g.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return publicGifts;
  }, [ownerUser, ownerGifts, publicGifts]);

  const exitSpecialUrlIfNeeded = useCallback(() => {
    if (
      (isPrivateAdminLocation() || isDeveloperProfileLocation()) &&
      typeof window !== 'undefined'
    ) {
      window.history.pushState(null, '', '/');
    }
    setIsAdminRoute(false);
    setIsDeveloperRoute(false);
  }, []);

  const navigateTo = (page: PageId) => {
    exitSpecialUrlIfNeeded();
    setActivePage(page);
    smoothScrollToTop(prefersReducedMotion ?? false);
    if (page === 'christmas-2027') {
      triggerCelebration();
    }
  };

  const openDeveloperProfile = () => {
    if (typeof window !== 'undefined' && !isDeveloperProfileLocation()) {
      window.history.pushState(null, '', '/developer');
    }
    setIsAdminRoute(false);
    setIsDeveloperRoute(true);
    setPreloaderDone(true);
    smoothScrollToTop(prefersReducedMotion ?? false);
  };

  const selectChapter = (chapterNumber: number) => {
    exitSpecialUrlIfNeeded();
    setActiveChapterNumber(chapterNumber);
    setActivePage('our-story');
    smoothScrollToTop(prefersReducedMotion ?? false);
  };

  const handleOwnerSignIn = async () => {
    setAuthError(null);
    try {
      const user = await signInOwnerWithGoogle();
      setOwnerUser(user);
      const [allOwner, allGifts] = await Promise.all([
        fetchOwnerMemories(user.uid),
        fetchOwnerGifts(user.uid).catch(() => []),
      ]);
      setOwnerMemories(allOwner);
      setOwnerGifts(allGifts);
      void refreshOwnerViewerNotes();
      if (getDriveAccessToken()) {
        setDriveSessionNonce((n) => n + 1);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to complete owner authentication.'
      );
    }
  };

  const handleOwnerSignOut = async () => {
    await signOutOwner();
    clearOwnerViewerNotesMode();
    setOwnerUser(null);
    setOwnerMemories([]);
    const refreshedPublic = await fetchPublishedMemories();
    setPublicMemories(refreshedPublic);
    void refreshPublicViewerNotes();
  };

  const handleAddCategory = async (cat: string) => {
    if (!ownerUser) return;
    const savedName = await createCustomCategory(cat, ownerUser.uid);
    setCustomCategories((prev) =>
      prev.includes(savedName) ? prev : [...prev, savedName]
    );
  };

  const handleSaveMemory = async (payload: {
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
  }) => {
    if (!ownerUser) return;
    const saved = await saveMemoryToFirestore({
      uid: ownerUser.uid,
      ...payload,
    });
    setOwnerMemories((prev) => {
      const exists = prev.some((m) => m.id === saved.id);
      return exists
        ? prev.map((m) => (m.id === saved.id ? saved : m))
        : [saved, ...prev];
    });
    if (saved.status === 'published') {
      setPublicMemories((prev) => {
        const exists = prev.some((m) => m.id === saved.id);
        const next = exists
          ? prev.map((m) => (m.id === saved.id ? saved : m))
          : [...prev, saved];
        return next.sort((a, b) => a.eventDate.localeCompare(b.eventDate));
      });
    } else {
      setPublicMemories((prev) => prev.filter((m) => m.id !== saved.id));
    }
  };

  const handleDeleteMemory = async (mem: MemoryRecord) => {
    if (!ownerUser) return;
    await deleteMemoryAndMedia(mem);
    setOwnerMemories((prev) => prev.filter((m) => m.id !== mem.id));
    setPublicMemories((prev) => prev.filter((m) => m.id !== mem.id));
  };

  const handleTogglePublish = async (mem: MemoryRecord) => {
    if (!ownerUser) return;
    const updated = await toggleMemoryPublishStatus(ownerUser.uid, mem);
    setOwnerMemories((prev) =>
      prev.map((m) => (m.id === updated.id ? updated : m))
    );
    if (updated.status === 'published') {
      setPublicMemories((prev) => {
        const exists = prev.some((m) => m.id === updated.id);
        return exists
          ? prev.map((m) => (m.id === updated.id ? updated : m))
          : [...prev, updated];
      });
    } else {
      setPublicMemories((prev) => prev.filter((m) => m.id !== updated.id));
    }
  };

  const handleQuickUpdateMemory = async (
    mem: MemoryRecord,
    patch: { title?: string; location?: string; feeling?: string }
  ): Promise<MemoryRecord> => {
    if (!ownerUser) return mem;
    const updated = await quickUpdateMemoryFields(mem, patch);
    setOwnerMemories((prev) =>
      prev.map((m) => (m.id === updated.id ? updated : m))
    );
    if (updated.status === 'published') {
      setPublicMemories((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
    }
    return updated;
  };

  const handleAddHope = async (author: 'Sushil' | 'Sanju', message: string) => {
    const saved = await createHopeNote(author, message);
    setHopes((prev) => [saved, ...prev]);
  };

  const handleUploadDeveloperPhoto = async (
    file: File,
    onProgress?: (percent: number) => void
  ) => {
    if (!ownerUser) return;
    const updated = await uploadDeveloperProfilePhoto(
      ownerUser.uid,
      file,
      developerProfile.photoStoragePath,
      onProgress
    );
    setDeveloperProfile(updated);
  };

  const handleRemoveDeveloperPhoto = async () => {
    if (!ownerUser) return;
    const updated = await removeDeveloperProfilePhoto(
      ownerUser.uid,
      developerProfile.photoStoragePath
    );
    setDeveloperProfile(updated);
  };

  const handleSaveGift = async (
    gift: Omit<HeartGift, 'ownerId' | 'createdAt' | 'updatedAt' | 'isDefaultSeed'>,
    isEdit: boolean
  ) => {
    if (!ownerUser) return;
    const saved = await saveGiftToFirestore({
      uid: ownerUser.uid,
      gift,
      isEdit,
    });
    setOwnerGifts((prev) => {
      const exists = prev.some((g) => g.id === saved.id);
      const next = exists
        ? prev.map((g) => (g.id === saved.id ? saved : g))
        : [...prev, saved];
      return next.sort((a, b) => a.sortOrder - b.sortOrder);
    });
    if (saved.status === 'published') {
      setPublicGifts((prev) => {
        const filtered = prev.filter((g) => !g.isDefaultSeed && g.id !== saved.id);
        return [...filtered, saved].sort((a, b) => a.sortOrder - b.sortOrder);
      });
    } else {
      setPublicGifts((prev) => prev.filter((g) => g.id !== saved.id));
    }
  };

  const handleDeleteGift = async (gift: HeartGift) => {
    if (!ownerUser) return;
    await deleteGiftFromFirestore(gift);
    setOwnerGifts((prev) => prev.filter((g) => g.id !== gift.id));
    setPublicGifts((prev) => {
      const remaining = prev.filter((g) => g.id !== gift.id);
      return remaining.length > 0 ? remaining : DEFAULT_HEART_GIFTS;
    });
  };

  const handleSwapGiftOrder = async (a: HeartGift, b: HeartGift) => {
    if (!ownerUser) return;
    await swapGiftOrdersInFirestore(a, b);
    setOwnerGifts((prev) =>
      prev
        .map((g) =>
          g.id === a.id
            ? { ...g, sortOrder: b.sortOrder }
            : g.id === b.id
            ? { ...g, sortOrder: a.sortOrder }
            : g
        )
        .sort((x, y) => x.sortOrder - y.sortOrder)
    );
  };

  const handleSeedDefaultGifts = async () => {
    if (!ownerUser) return;
    const seeded = await seedDefaultGiftsToFirestore(ownerUser.uid);
    setOwnerGifts(seeded);
    setPublicGifts(seeded);
  };

  return (
    <div className="min-h-screen bg-[#0B090A] text-[#F6F1E7]">
      {!preloaderDone && (
        <ParticleHeartIntro
          key={heartIntroKey}
          language={language}
          onComplete={() => {
            setPreloaderDone(true);
            refreshScrollTriggers();
          }}
        />
      )}

      <ReadingProgressBar />

      <Header
        activePage={activePage}
        language={language}
        onNavigate={navigateTo}
        onOpenDrawer={() => setDrawerOpen(true)}
        onToggleLanguage={setLanguage}
      />

      <ChapterDrawer
        open={drawerOpen}
        activePage={activePage}
        activeChapterNumber={activeChapterNumber}
        language={language}
        publishedMemories={publishedMemories}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigateTo}
        onSelectChapter={selectChapter}
        onToggleLanguage={setLanguage}
      />

      <FlowerPetalRain
        triggerKey={celebrationKey}
        language={language}
        onReplay={triggerCelebration}
        subtleAmbient={isAdminRoute}
        showReplayHint={
          !isAdminRoute &&
          (activePage === 'home' ||
            activePage === 'our-memories' ||
            activePage === 'christmas-2027')
        }
      />

      <main>
        {isAdminRoute ? (
          <MyMemoriesAdminView
            language={language}
            authReady={authReady}
            ownerUser={ownerUser}
            authError={authError}
            memories={ownerMemories}
            customCategories={customCategories}
            driveSessionNonce={driveSessionNonce}
            developerProfile={developerProfile}
            onUploadDeveloperPhoto={handleUploadDeveloperPhoto}
            onRemoveDeveloperPhoto={handleRemoveDeveloperPhoto}
            onSignIn={handleOwnerSignIn}
            onSignOut={handleOwnerSignOut}
            onAddCategory={handleAddCategory}
            onSaveMemory={handleSaveMemory}
            onQuickUpdateMemory={handleQuickUpdateMemory}
            onDeleteMemory={handleDeleteMemory}
            onTogglePublish={handleTogglePublish}
            gifts={ownerGifts}
            onSaveGift={handleSaveGift}
            onDeleteGift={handleDeleteGift}
            onSwapGiftOrder={handleSwapGiftOrder}
            onSeedDefaultGifts={handleSeedDefaultGifts}
            onExitAdmin={() => navigateTo('home')}
          />
        ) : isDeveloperRoute ? (
          <AnimatePresence mode="wait" onExitComplete={() => refreshScrollTriggers()}>
            <motion.div
              key="developer-profile"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.34, ease: PAGE_EASE }}
            >
              <DeveloperProfileView
                language={language}
                profile={developerProfile}
                onBackToSite={() => navigateTo('home')}
              />
            </motion.div>
          </AnimatePresence>
        ) : (
          <AnimatePresence mode="wait" onExitComplete={() => refreshScrollTriggers()}>
            <motion.div
              key={activePage}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.34, ease: PAGE_EASE }}
            >
              {activePage === 'home' && (
                <HomeView
                  language={language}
                  activeChapterNumber={activeChapterNumber}
                  publishedMemories={publishedMemories}
                  gifts={activePublicGifts}
                  onNavigate={navigateTo}
                  onSelectChapter={selectChapter}
                  onToggleLanguage={setLanguage}
                  onCelebrate={triggerCelebration}
                  onReplayHeartIntro={handleReplayHeartIntro}
                />
              )}

              {activePage === 'our-story' && (
                <OurStoryView
                  language={language}
                  activeChapterNumber={activeChapterNumber}
                  publishedMemories={publishedMemories}
                  onSelectChapter={selectChapter}
                  onNavigate={navigateTo}
                  onToggleLanguage={setLanguage}
                />
              )}

              {activePage === 'our-journey' && (
                <OurJourneyView
                  language={language}
                  publishedMemories={publishedMemories}
                  onNavigate={navigateTo}
                  onSelectChapter={selectChapter}
                />
              )}

              {activePage === 'our-memories' && (
                <OurMemoriesView
                  language={language}
                  publishedMemories={publishedMemories}
                  customCategories={customCategories}
                  onNavigate={navigateTo}
                  onSelectChapter={selectChapter}
                  onCelebrate={triggerCelebration}
                />
              )}

              {activePage === 'special-moments' && (
                <SpecialMomentsView
                  language={language}
                  publishedMemories={publishedMemories}
                  onNavigate={navigateTo}
                />
              )}

              {activePage === 'our-letters' && (
                <OurLettersView
                  language={language}
                  publishedMemories={publishedMemories}
                  onNavigate={navigateTo}
                />
              )}

              {activePage === 'my-feelings' && (
                <MyFeelingsView language={language} onNavigate={navigateTo} />
              )}

              {activePage === 'my-journey' && (
                <MyJourneyView language={language} onNavigate={navigateTo} />
              )}

              {activePage === 'christmas-2027' && (
                <ChristmasGalaView
                  language={language}
                  hopes={hopes}
                  onAddHope={handleAddHope}
                  onCelebrate={triggerCelebration}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <Footer
        language={language}
        developerProfile={developerProfile}
        onNavigate={navigateTo}
        onOpenDeveloperProfile={openDeveloperProfile}
        onToggleLanguage={setLanguage}
      />
    </div>
  );
}
