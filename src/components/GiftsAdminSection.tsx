import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Gift,
  Image as ImageIcon,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { resolveGiftImage } from '../data/defaultGifts';
import { uploadGiftImage } from '../services/giftService';
import {
  GiftExtraMedia,
  HeartGift,
  HeartGiftKind,
  HeartGiftTheme,
  MemoryRecord,
} from '../types/story';

interface GiftsAdminSectionProps {
  gifts: HeartGift[];
  memories: MemoryRecord[];
  onSaveGift: (
    gift: Omit<HeartGift, 'ownerId' | 'createdAt' | 'updatedAt' | 'isDefaultSeed'>,
    isEdit: boolean
  ) => Promise<void>;
  onDeleteGift: (gift: HeartGift) => Promise<void>;
  onSwapOrder: (a: HeartGift, b: HeartGift) => Promise<void>;
  onSeedDefaults: () => Promise<void>;
  onFeedback: (msg: { type: 'success' | 'error'; text: string }) => void;
}

const GIFT_KINDS: Array<{ id: HeartGiftKind; label: string }> = [
  { id: 'love-letter', label: 'Love Letter (Wax Seal Envelope)' },
  { id: 'memory-box', label: 'Memory Gift (Slideshow)' },
  { id: 'rose', label: 'Rose Gift (Blooming Rose)' },
  { id: 'promise', label: 'Promise Gift (Vow Card)' },
  { id: 'christmas', label: 'Christmas Surprise' },
  { id: 'future', label: 'Our Future Gift (2027)' },
  { id: 'custom', label: 'Custom Keepsake Gift' },
];

const GIFT_THEMES: Array<{ id: HeartGiftTheme; label: string }> = [
  { id: 'crimson', label: 'Crimson Velvet' },
  { id: 'burgundy', label: 'Deep Burgundy' },
  { id: 'rose', label: 'Blush Rose' },
  { id: 'gold', label: 'Champagne Gold' },
  { id: 'emerald', label: 'Christmas Emerald' },
  { id: 'ivory', label: 'Antique Ivory' },
];

export function GiftsAdminSection({
  gifts,
  memories,
  onSaveGift,
  onDeleteGift,
  onSwapOrder,
  onSeedDefaults,
  onFeedback,
}: GiftsAdminSectionProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [titleNe, setTitleNe] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [subtitleNe, setSubtitleNe] = useState('');
  const [message, setMessage] = useState('');
  const [messageNe, setMessageNe] = useState('');
  const [kind, setKind] = useState<HeartGiftKind>('custom');
  const [theme, setTheme] = useState<HeartGiftTheme>('gold');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStoragePath, setImageStoragePath] = useState('');
  const [linkedMemoryIds, setLinkedMemoryIds] = useState<string[]>([]);
  const [extraMedia, setExtraMedia] = useState<GiftExtraMedia[]>([]);
  const [sortOrder, setSortOrder] = useState<number>(gifts.length + 1);
  const [status, setStatus] = useState<'draft' | 'published'>('published');

  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaType, setNewMediaType] = useState<'photo' | 'video'>('photo');
  const [newMediaCaption, setNewMediaCaption] = useState('');

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const sortedGifts = [...gifts].sort((a, b) => a.sortOrder - b.sortOrder);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setTitleNe('');
    setSubtitle('');
    setSubtitleNe('');
    setMessage('');
    setMessageNe('');
    setKind('custom');
    setTheme('gold');
    setImageUrl('');
    setImageStoragePath('');
    setLinkedMemoryIds([]);
    setExtraMedia([]);
    setSortOrder(
      sortedGifts.length > 0
        ? Math.max(...sortedGifts.map((g) => g.sortOrder)) + 1
        : 1
    );
    setStatus('published');
    setNewMediaUrl('');
    setNewMediaCaption('');
    setShowForm(false);
  };

  const handleEdit = (gift: HeartGift) => {
    setEditingId(gift.id);
    setTitle(gift.title);
    setTitleNe(gift.titleNe ?? '');
    setSubtitle(gift.subtitle ?? '');
    setSubtitleNe(gift.subtitleNe ?? '');
    setMessage(gift.message ?? '');
    setMessageNe(gift.messageNe ?? '');
    setKind(gift.kind);
    setTheme(gift.theme);
    setImageUrl(gift.imageUrl ?? '');
    setImageStoragePath(gift.imageStoragePath ?? '');
    setLinkedMemoryIds(gift.linkedMemoryIds ?? []);
    setExtraMedia(gift.extraMedia ?? []);
    setSortOrder(gift.sortOrder);
    setStatus(gift.status);
    setShowForm(true);
  };

  const handleStartNew = () => {
    resetForm();
    setShowForm(true);
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onFeedback({ type: 'error', text: 'Please select an image file.' });
      return;
    }
    const targetId = editingId ?? `gift_${Date.now()}`;
    setUploadingImage(true);
    setUploadPct(0);
    try {
      const uploaded = await uploadGiftImage(
        targetId,
        file,
        imageStoragePath || null,
        (pct) => setUploadPct(pct)
      );
      setImageUrl(uploaded.imageUrl);
      setImageStoragePath(uploaded.imageStoragePath);
      onFeedback({
        type: 'success',
        text: 'Gift image uploaded. Save the gift below to publish it.',
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to upload image (you can also paste any https:// image link).',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddExtraMedia = () => {
    const cleaned = newMediaUrl.trim();
    if (!cleaned.startsWith('https://')) {
      onFeedback({
        type: 'error',
        text: 'Please enter a valid https:// photo or video URL.',
      });
      return;
    }
    if (extraMedia.length >= 15) {
      onFeedback({
        type: 'error',
        text: 'Maximum 15 custom media items per gift.',
      });
      return;
    }
    setExtraMedia((prev) => [
      ...prev,
      {
        id: `gm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: newMediaType,
        url: cleaned,
        caption: newMediaCaption.trim(),
      },
    ]);
    setNewMediaUrl('');
    setNewMediaCaption('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onFeedback({ type: 'error', text: 'Please enter a gift title.' });
      return;
    }
    setSaving(true);
    const id =
      editingId ??
      `gift_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await onSaveGift(
        {
          id,
          title: title.trim(),
          titleNe: titleNe.trim(),
          subtitle: subtitle.trim(),
          subtitleNe: subtitleNe.trim(),
          message: message.trim(),
          messageNe: messageNe.trim(),
          kind,
          theme,
          imageUrl: imageUrl.trim(),
          imageStoragePath: imageStoragePath.trim(),
          linkedMemoryIds,
          extraMedia,
          sortOrder: Number.isFinite(sortOrder) ? sortOrder : 1,
          status,
        },
        Boolean(editingId)
      );
      onFeedback({
        type: 'success',
        text: editingId
          ? `Updated gift "${title.trim()}".`
          : `Created gift "${title.trim()}".`,
      });
      resetForm();
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save gift.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedDefaults();
      onFeedback({
        type: 'success',
        text: 'Imported all 6 default gifts into Firestore. You can now edit, reorder, or customize every gift.',
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to import default gifts.',
      });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <section className="border border-[#D9B668]/30 bg-[#140C0E] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D9B668]/20 pb-5">
        <div>
          <p className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#D9B668] uppercase">
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Gifts From The Heart Manager</span>
          </p>
          <h2 className="font-display mt-1 text-3xl text-[#F6F1E7]">
            Interactive Gifts &amp; Love Letters
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-[#A8998C]">
            Edit gift titles, Nepali &amp; English messages, upload custom cover
            images, attach original memory photos/videos, reorder gifts, add new
            ones, or toggle Draft vs Published.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {gifts.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/45 bg-[#2A0E17] px-3.5 text-xs font-medium text-[#E6CB8E] hover:border-[#D9B668] disabled:opacity-50"
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Import Default 6 Gifts</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleStartNew}
            className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#D9B668] px-4 text-xs font-semibold text-[#0B090A] hover:bg-[#E6CB8E]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add New Gift</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Gift Form */}
      {showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mt-6 space-y-5 border border-[#D9B668]/30 bg-[#0B090A] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#D9B668]/15 pb-3">
            <h3 className="font-display text-2xl text-[#F5DDA0]">
              {editingId ? 'Edit Gift' : 'Create New Gift'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#A8998C] hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#DFD5C3]">
                Gift Title (English) *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Love Letter"
                className="mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#140C0E] px-3 text-sm text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-nepali block text-xs text-[#DFD5C3]">
                नेपाली शीर्षक (Nepali Title)
              </label>
              <input
                type="text"
                value={titleNe}
                onChange={(e) => setTitleNe(e.target.value)}
                placeholder="जस्तै: मायाको चिठी"
                className="font-nepali mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#140C0E] px-3 text-sm text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#DFD5C3]">
                Short Subtitle (English)
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Displayed beneath the wrapped gift box"
                className="mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-nepali block text-xs text-[#DFD5C3]">
                उपशीर्षक (Nepali Subtitle)
              </label>
              <input
                type="text"
                value={subtitleNe}
                onChange={(e) => setSubtitleNe(e.target.value)}
                placeholder="बक्सको मुनि देखिने सानो परिचय"
                className="font-nepali mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-[#DFD5C3]">Gift Experience</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as HeartGiftKind)}
                className="mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              >
                {GIFT_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#DFD5C3]">Wrapping Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as HeartGiftTheme)}
                className="mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              >
                {GIFT_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#DFD5C3]">Display Order</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                className="tabular-nums mt-1.5 min-h-[42px] w-full border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#DFD5C3]">
                Full Message / Letter (English)
              </label>
              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 w-full border border-[#D9B668]/25 bg-[#140C0E] p-3 text-xs leading-relaxed text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-nepali block text-xs text-[#DFD5C3]">
                पूर्ण सन्देश / पत्र (Nepali)
              </label>
              <textarea
                rows={5}
                value={messageNe}
                onChange={(e) => setMessageNe(e.target.value)}
                className="font-nepali mt-1.5 w-full border border-[#D9B668]/25 bg-[#140C0E] p-3 text-xs leading-relaxed text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
            </div>
          </div>

          {/* Gift Image Upload / URL */}
          <div className="border-t border-[#D9B668]/15 pt-4">
            <label className="block text-xs text-[#DFD5C3]">
              Custom Gift Reveal Image (Upload or https:// URL)
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Leave blank to use default luxury artwork, or paste https://..."
                className="min-h-[40px] flex-1 border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
              />
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleImageFileChange(e)}
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/40 px-3.5 text-xs text-[#E6CB8E] hover:border-[#D9B668] disabled:opacity-50"
              >
                {uploadingImage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {uploadingImage ? `Uploading ${uploadPct}%` : 'Upload Image'}
                </span>
              </button>
            </div>
          </div>

          {/* Link Existing Original Memories (Great for Memory Gift Slideshow) */}
          {memories.length > 0 && (
            <div className="border-t border-[#D9B668]/15 pt-4">
              <p className="text-xs text-[#DFD5C3]">
                Link Original Memories (optional · {linkedMemoryIds.length}{' '}
                selected)
              </p>
              <div className="mt-2 grid max-h-40 gap-1.5 overflow-y-auto border border-[#D9B668]/15 bg-[#140C0E] p-3 sm:grid-cols-2">
                {memories.map((mem) => {
                  const checked = linkedMemoryIds.includes(mem.id);
                  return (
                    <label
                      key={mem.id}
                      className="flex cursor-pointer items-center gap-2 text-[11px] text-[#DFD5C3]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setLinkedMemoryIds((prev) =>
                            e.target.checked
                              ? [...prev, mem.id].slice(0, 25)
                              : prev.filter((id) => id !== mem.id)
                          );
                        }}
                        className="h-3.5 w-3.5 accent-[#D9B668]"
                      />
                      <span className="truncate">
                        {mem.eventDate} · {mem.title}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Extra Original Photo / Video Links */}
          <div className="border-t border-[#D9B668]/15 pt-4">
            <p className="text-xs text-[#DFD5C3]">
              Extra Photos / Videos for Gift Slideshow ({extraMedia.length}/15)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <select
                value={newMediaType}
                onChange={(e) =>
                  setNewMediaType(e.target.value as 'photo' | 'video')
                }
                className="min-h-[38px] border border-[#D9B668]/25 bg-[#140C0E] px-2.5 text-xs text-[#F6F1E7]"
              >
                <option value="photo">Photo</option>
                <option value="video">Video</option>
              </select>
              <input
                type="url"
                value={newMediaUrl}
                onChange={(e) => setNewMediaUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-[38px] flex-1 border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7]"
              />
              <input
                type="text"
                value={newMediaCaption}
                onChange={(e) => setNewMediaCaption(e.target.value)}
                placeholder="Optional caption"
                className="min-h-[38px] w-44 border border-[#D9B668]/25 bg-[#140C0E] px-3 text-xs text-[#F6F1E7]"
              />
              <button
                type="button"
                onClick={handleAddExtraMedia}
                className="inline-flex min-h-[38px] items-center gap-1 border border-[#D9B668]/40 px-3 text-xs text-[#E6CB8E] hover:border-[#D9B668]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            {extraMedia.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {extraMedia.map((em) => (
                  <div
                    key={em.id}
                    className="flex items-center justify-between gap-2 border border-[#D9B668]/15 bg-[#140C0E] px-3 py-1.5 text-[11px]"
                  >
                    <span className="truncate text-[#DFD5C3]">
                      [{em.type}] {em.caption || em.url}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setExtraMedia((prev) =>
                          prev.filter((x) => x.id !== em.id)
                        )
                      }
                      className="text-red-300 hover:text-red-200"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9B668]/15 pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStatus('draft')}
                className={`min-h-[38px] border px-4 text-xs font-medium ${
                  status === 'draft'
                    ? 'border-[#D9B668] bg-[#3B0D18] text-[#F6F1E7]'
                    : 'border-[#D9B668]/25 text-[#A8998C]'
                }`}
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={() => setStatus('published')}
                className={`min-h-[38px] border px-4 text-xs font-medium ${
                  status === 'published'
                    ? 'border-[#D9B668] bg-[#D9B668] text-[#0B090A]'
                    : 'border-[#D9B668]/25 text-[#A8998C]'
                }`}
              >
                Publish Live
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#D9B668] px-6 text-xs font-semibold text-[#0B090A] hover:bg-[#E6CB8E] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>{editingId ? 'Save Gift Updates' : 'Create Gift'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Saved Gifts List */}
      <div className="mt-6 space-y-3">
        {sortedGifts.length === 0 ? (
          <div className="border border-dashed border-[#D9B668]/25 bg-[#0B090A] p-6 text-center text-xs text-[#DFD5C3]">
            Your public website currently showcases the 6 curated default gifts
            (Love Letter, Memory Gift, Rose Gift, Promise Gift, Christmas
            Surprise, and Our Future Gift). Click{' '}
            <span className="text-[#E6CB8E]">“Import Default 6 Gifts”</span>{' '}
            above to store them in Firestore for custom editing and reordering.
          </div>
        ) : (
          sortedGifts.map((gift, idx) => {
            const thumb = resolveGiftImage(gift);
            const prevGift = idx > 0 ? sortedGifts[idx - 1] : null;
            const nextGift =
              idx < sortedGifts.length - 1 ? sortedGifts[idx + 1] : null;
            return (
              <div
                key={gift.id}
                className="flex flex-wrap items-center justify-between gap-4 border border-[#D9B668]/20 bg-[#0B090A] p-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="h-14 w-16 shrink-0 overflow-hidden border border-[#D9B668]/25 bg-[#140C0E]">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={gift.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#D9B668]/70">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#D9B668]">
                      #{gift.sortOrder} · {gift.kind} · {gift.theme} ·{' '}
                      <span
                        className={
                          gift.status === 'published'
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }
                      >
                        {gift.status}
                      </span>
                    </p>
                    <p className="truncate font-display text-xl text-[#F6F1E7]">
                      {gift.title}
                      {gift.titleNe ? ` · ${gift.titleNe}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!prevGift || busyId === gift.id}
                    onClick={async () => {
                      if (!prevGift) return;
                      setBusyId(gift.id);
                      try {
                        await onSwapOrder(gift, prevGift);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    aria-label={`Move ${gift.title} up`}
                    className="inline-flex h-9 w-9 items-center justify-center border border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!nextGift || busyId === gift.id}
                    onClick={async () => {
                      if (!nextGift) return;
                      setBusyId(gift.id);
                      try {
                        await onSwapOrder(gift, nextGift);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    aria-label={`Move ${gift.title} down`}
                    className="inline-flex h-9 w-9 items-center justify-center border border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(gift)}
                    className="inline-flex min-h-[36px] items-center gap-1 border border-[#D9B668]/35 px-3 text-xs text-[#F6F1E7] hover:border-[#D9B668]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === gift.id}
                    onClick={async () => {
                      setBusyId(gift.id);
                      try {
                        await onDeleteGift(gift);
                        onFeedback({
                          type: 'success',
                          text: `Deleted gift "${gift.title}".`,
                        });
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 border border-red-500/30 px-3 text-xs text-red-300 hover:border-red-400 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
