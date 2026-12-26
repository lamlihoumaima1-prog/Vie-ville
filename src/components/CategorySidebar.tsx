import { useState } from 'react';
import { Check, ChevronDown, Eye, Plus, SquarePen, Trash2, User, Video, X } from 'lucide-react';
import type {
  CategoryColumn,
  CategoryDefinition,
  EntryMode,
  FilterCategoryId,
  Language,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import type { Translations } from '../data/i18n';

interface CategorySidebarProps {
  title: string;
  column: CategoryColumn;
  theme?: 'green' | 'blue' | 'red';
  categories: CategoryDefinition[];
  selectedCategory: FilterCategoryId;
  onSelectCategory: (id: FilterCategoryId) => void;
  countsByCategory: Record<string, number>;
  totalCount: number;
  lang: Language;
  t: Translations;
  currentUserId: string | null;
  userName?: string;
  onOpenAccount: () => void;
  onOpenAddModal: (column: CategoryColumn) => void;
  onDeleteCustomCategory: (id: string) => Promise<void>;
  highlightForPublish?: boolean;
  showUserButton?: boolean;
  videoCount?: number;
  pageMode: 'browse' | 'publish';
  publishRole?: EntryMode | null;
  onOpenBrowseMode: () => void;
  onOpenPublishMode: () => void;
  hideCategoriesList?: boolean;
  hideTopControls?: boolean;
  onCloseCategoriesList?: () => void;
}

export function CategorySidebar({
  title,
  column,
  theme = 'green',
  categories,
  selectedCategory,
  onSelectCategory,
  countsByCategory,
  totalCount,
  lang,
  t,
  currentUserId,
  userName,
  onOpenAccount,
  onOpenAddModal,
  onDeleteCustomCategory,
  highlightForPublish = false,
  showUserButton = true,
  videoCount,
  pageMode,
  publishRole = null,
  onOpenBrowseMode,
  onOpenPublishMode,
  hideCategoriesList = false,
  hideTopControls = false,
  onCloseCategoriesList,
}: CategorySidebarProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const displayName = userName?.trim() || t.guestUser;

  // Thematic styles based on requested color (green for browse, blue for particulier, red for pro)
  const containerClasses =
    theme === 'blue'
      ? 'bg-blue-100/85 border-2 border-blue-500 ring-2 ring-blue-500/25 shadow-xs'
      : theme === 'red'
        ? 'bg-red-100/85 border-2 border-red-500 ring-2 ring-red-500/25 shadow-xs'
        : 'bg-emerald-100/85 border-2 border-emerald-500 ring-2 ring-emerald-500/25 shadow-xs';

  const userButtonClasses =
    theme === 'blue'
      ? 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 border-blue-700'
      : theme === 'red'
        ? 'bg-red-600 hover:bg-red-700 active:bg-red-800 border-red-700'
        : 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 border-emerald-700';

  const titleBorderClasses =
    theme === 'blue'
      ? 'border-b border-blue-300 text-blue-950'
      : theme === 'red'
        ? 'border-b border-red-300 text-red-950'
        : 'border-b border-emerald-300 text-emerald-950';

  const bannerClasses =
    theme === 'blue'
      ? 'bg-blue-600'
      : theme === 'red'
        ? 'bg-red-600'
        : 'bg-emerald-600';

  const addButtonClasses =
    theme === 'blue'
      ? 'border-blue-400 text-blue-950 hover:border-blue-600 hover:bg-blue-50'
      : theme === 'red'
        ? 'border-red-400 text-red-950 hover:border-red-600 hover:bg-red-50'
        : 'border-emerald-400 text-emerald-950 hover:border-emerald-600 hover:bg-emerald-50';

  return (
    <aside
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="w-[104px] sm:w-[168px] md:w-[216px] lg:w-[238px] shrink-0 sticky top-[120px] self-start max-h-[calc(100vh-130px)] flex flex-col"
    >
      <div
        className={`rounded-xl p-1.5 sm:p-2 flex flex-col max-h-[calc(100vh-130px)] overflow-hidden transition-all ${containerClasses}`}
      >
        {/* Clickable account button at top */}
        {showUserButton && !hideTopControls && (
          <button
            type="button"
            onClick={onOpenAccount}
            title={displayName}
            className={`mb-1.5 w-full px-1.5 sm:px-2 py-1.5 rounded-lg text-white flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer text-start border ${userButtonClasses}`}
          >
            <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <User className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
            <span className="min-w-0 flex-1 text-[10.5px] sm:text-xs font-bold leading-tight truncate">
              {displayName}
            </span>
          </button>
        )}

        {/* Fixed independent Video box directly under the username */}
        <button
          type="button"
          onClick={() => onSelectCategory('reels')}
          title={t.videoSlotTitle}
          aria-pressed={selectedCategory === 'reels'}
          className={`mb-1.5 w-full px-1.5 sm:px-2 py-1.5 rounded-lg flex items-center justify-between gap-1.5 shrink-0 transition-colors cursor-pointer text-start border ${
            selectedCategory === 'reels'
              ? 'bg-fuchsia-600 text-white border-fuchsia-700 shadow-xs'
              : 'bg-white text-fuchsia-950 border-fuchsia-300 hover:bg-fuchsia-50 hover:border-fuchsia-400 shadow-xs'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <span
              className={`w-5 h-5 sm:w-6 sm:h-6 rounded-md flex items-center justify-center shrink-0 ${
                selectedCategory === 'reels'
                  ? 'bg-white/20 text-white'
                  : 'bg-fuchsia-100 text-fuchsia-700'
              }`}
            >
              <Video className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
            <span className="min-w-0 truncate text-[10.5px] sm:text-xs font-bold leading-tight">
              {t.videoSlotLabel}
            </span>
          </span>
          <span
            className={`hidden sm:inline text-[11px] font-mono tabular-nums shrink-0 ${
              selectedCategory === 'reels' ? 'text-white/90' : 'text-fuchsia-700/80'
            }`}
          >
            {videoCount ?? countsByCategory['reels'] ?? 0}
          </span>
        </button>

        {/* Fixed View Posts & Publish Post buttons directly under Video */}
        {!hideTopControls && (
          <div className="mb-1.5 grid grid-cols-1 gap-1 shrink-0" aria-label={`${t.viewPostsTab} / ${t.publishPostTab}`}>
            <button
              type="button"
              onClick={onOpenBrowseMode}
              title={t.viewPostsHint}
              aria-pressed={pageMode === 'browse' && !hideCategoriesList}
              className={`w-full px-1.5 sm:px-2 py-1.5 rounded-lg border text-start flex items-center justify-between gap-1.5 transition-all cursor-pointer bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700 ${
                pageMode === 'browse' && !hideCategoriesList
                  ? 'shadow-sm ring-2 ring-emerald-900/30'
                  : 'opacity-90 hover:opacity-100'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-white/20 flex items-center justify-center shrink-0">
                  <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-[10px] sm:text-xs font-bold leading-tight line-clamp-2 sm:truncate">
                  {t.viewPostsTab}
                </span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/80 shrink-0 transition-transform ${
                  pageMode === 'browse' && !hideCategoriesList ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={onOpenPublishMode}
              title={t.publishPostHint}
              aria-pressed={pageMode === 'publish' && !hideCategoriesList}
              className={`w-full px-1.5 sm:px-2 py-1.5 rounded-lg border text-start flex items-center justify-between gap-1.5 transition-all cursor-pointer text-white ${
                pageMode === 'publish' && publishRole === 'pro'
                  ? 'bg-red-600 border-red-700 hover:bg-red-700 shadow-sm ring-2 ring-red-900/30'
                  : pageMode === 'publish' && !hideCategoriesList
                    ? 'bg-blue-600 border-blue-700 hover:bg-blue-700 shadow-sm ring-2 ring-blue-900/30'
                    : 'bg-blue-600 border-blue-700 hover:bg-blue-700 opacity-90 hover:opacity-100'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-white/20 flex items-center justify-center shrink-0">
                  <SquarePen className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-[10px] sm:text-xs font-bold leading-tight line-clamp-2 sm:truncate">
                  {t.publishPostTab}
                </span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/80 shrink-0 transition-transform ${
                  pageMode === 'publish' && !hideCategoriesList ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        )}

        {!hideCategoriesList && (
          <>
            <div className={`px-1 sm:px-1.5 pb-1.5 mb-1.5 flex items-center justify-between gap-1 shrink-0 ${titleBorderClasses}`}>
              <h2 className="text-[11px] sm:text-xs font-bold leading-tight truncate">
                {title}
              </h2>
              {onCloseCategoriesList && (
                <button
                  type="button"
                  onClick={onCloseCategoriesList}
                  title={t.hideCategories}
                  aria-label={t.hideCategories}
                  className="w-5 h-5 rounded hover:bg-black/10 flex items-center justify-center text-slate-700 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {highlightForPublish && (
              <div
                className={`mb-1.5 px-1.5 py-1 rounded-md text-white text-[10px] sm:text-[11px] font-bold leading-tight text-center shrink-0 ${bannerClasses}`}
              >
                {t.sidebarPickHint}
              </div>
            )}

            {/* Vertically scrollable categories list */}
            <nav
              className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1 pe-0.5"
              aria-label={title}
            >
          {categories
            .filter((cat) => cat.id !== 'reels')
            .map((cat) => {
            const isActive = selectedCategory === cat.id;
            const count = cat.id === 'all' ? totalCount : countsByCategory[cat.id] ?? 0;
            const canDeleteRemote = Boolean(cat.isCustom && currentUserId && cat.authorId === currentUserId);
            const showDeleteButton = canDeleteRemote;
            const isConfirming = confirmDeleteId === cat.id;

            return (
              <div key={cat.id} className="group relative flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`flex-1 min-w-0 flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-1.5 sm:px-2 py-1.5 sm:py-2 rounded-lg border text-center sm:text-start transition-colors cursor-pointer min-h-[44px] ${
                    isActive
                      ? cat.activeClass
                      : `bg-white text-slate-800 border-slate-200/80 ${cat.hoverClass}`
                  }`}
                >
                  <span
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isActive ? 'bg-white/20 text-current' : `${cat.softBgClass} ${cat.iconColorClass}`
                    }`}
                  >
                    <CategoryIcon name={cat.iconName} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>

                  <span className="min-w-0 flex-1 w-full">
                    <span className="block text-[10.5px] sm:text-[12px] md:text-[12.5px] font-semibold leading-tight line-clamp-2 sm:truncate">
                      {cat.label[lang]}
                    </span>
                    <span
                      className={`hidden md:block text-[10.5px] leading-tight truncate mt-0.5 ${
                        isActive ? 'opacity-85' : 'text-slate-500'
                      }`}
                    >
                      {cat.hint[lang]}
                    </span>
                  </span>

                  <span
                    className={`hidden sm:inline text-[11px] font-mono tabular-nums shrink-0 ${
                      isActive ? 'opacity-90' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>

                {showDeleteButton && !isConfirming && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDeleteId(cat.id);
                    }}
                    title={t.deleteButton}
                    className="absolute end-1 top-1 sm:static sm:translate-y-0 w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-white/95 border border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    aria-label={t.deleteButton}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}

                {showDeleteButton && isConfirming && (
                  <div className="absolute end-0.5 top-1 sm:static sm:translate-y-0 flex items-center gap-0.5 bg-white border border-rose-200 rounded-md p-0.5 shadow-sm z-10 shrink-0">
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await onDeleteCustomCategory(cat.id);
                        setConfirmDeleteId(null);
                      }}
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700 cursor-pointer"
                      aria-label={t.confirmDelete}
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(null);
                      }}
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
                      aria-label={t.cancelButton}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sticky bottom "+" button */}
            <button
              type="button"
              onClick={() => onOpenAddModal(column)}
              title={t.addCategoryLeftTitle}
              aria-label={t.addCategoryButton}
              className={`mt-1.5 w-full flex items-center justify-center gap-1 px-2 h-9 rounded-lg border border-dashed bg-white/90 text-xs font-bold transition-colors shrink-0 cursor-pointer ${addButtonClasses}`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline truncate">
                {t.addCategoryButton.replace(/^\+\s*/, '')}
              </span>
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
