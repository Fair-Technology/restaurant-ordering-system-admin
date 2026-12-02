import { useState, useEffect, useRef, useId } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Clock, GripVertical, Pencil, Plus, X } from 'lucide-react';
import { IconPickerInline } from '../components/ui/IconPicker';
import {
  useGetCategoriesByShopQuery,
  useUpdateCategoryMutation,
  useCreateCategoryMutation,
} from '../services/api';
import type { GetCategoriesByShopApiResponse } from '../services/api';
import { MyButton } from '../components/ui/MyButton';
import { MyInput } from '../components/ui/MyInput';
import { MySpinner } from '../components/ui/MySpinner';
import { MySwitch } from '../components/ui/MySwitch';
import { useToast } from '../contexts/ToastContext';
import { useShopReferenceLists } from '../features/menu/useShopReferenceLists';
import { dishTaxClasses, labelFor, taxClassOptionLabel } from '../features/menu/foodInfo';
import { formatSchedule } from '../features/menu/categorySchedule';
import { selectClass } from '../features/menu/useIsWide';
import { EmptyNote, PageHeader, Section } from '../components/layout/Page';
import { badgeClass } from '../components/layout/pageStyles';
import { Drawer } from '../components/ui/Drawer';
import { CategoryEditor } from '../components/categories/CategoryEditor';
import { requiredName } from '../utils/validateName';
import { usePageTitle } from '../features/layout/usePageTitle';
import { translateServerError } from '../features/api/serverErrorMessage';

type Category = NonNullable<GetCategoriesByShopApiResponse>[number];

// ── Create Category Modal ──────────────────────────────────────────────────────

function CreateCategoryModal({
  shopId,
  existingCount,
  onClose,
}: {
  shopId: string;
  existingCount: number;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [createCategory, { isLoading, isError, error }] = useCreateCategoryMutation();
  const { refs } = useShopReferenceLists(shopId);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState(false);
  const nameErrorId = useId();
  const [icon, setIcon] = useState<string | null>(null);
  // Deliberately no preselection (not even the platform default): the owner must choose explicitly.
  const [taxClassId, setTaxClassId] = useState('');
  const [taxClassError, setTaxClassError] = useState(false);
  const taxClassErrorId = useId();
  const hasTaxClasses = (refs?.taxClasses.length ?? 0) > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = requiredName(name);
    if (!trimmedName) {
      setNameError(true);
      return;
    }
    setNameError(false);
    if (hasTaxClasses && !taxClassId) {
      setTaxClassError(true);
      return;
    }
    setTaxClassError(false);
    try {
      await createCategory({
        shopId,
        body: {
          name: trimmedName,
          sortOrder: existingCount,
          icon: icon ?? undefined,
          ...(taxClassId ? { taxClassId } : {}),
        },
      }).unwrap();
      toast.success(t('categories.created'));
      onClose();
    } catch {
      // error shown below
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-[#1f1a17]/40 backdrop-blur-sm" />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-category-title"
          className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-xl"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-line-soft px-5 pt-5 pb-4">
            <div>
              <h2 id="create-category-title" className="font-display text-[22px] leading-tight font-semibold">
                {t('categories.newCategory')}
              </h2>
              <p className="mt-1 text-[13px] text-muted">{t('categories.createSubtitle')}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('categories.close')}
              className="rounded-full p-1.5 text-[#8a7f77] transition-colors hover:bg-sand hover:text-ink"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 px-5 py-5">
              {isError && (
                <p role="alert" className="rounded-xl border border-[#f5c2bd] bg-[#fdeceb] p-3 text-sm text-[#b42318]">
                  {translateServerError(error, t, t('categories.failedToCreate'), (k) => (k === 'name' ? t('categories.name') : undefined))}
                </p>
              )}
              <div className="flex items-center gap-2">
                <IconPickerInline value={icon} onChange={setIcon} />
                <div className="min-w-0 flex-1">
                  <MyInput
                    type="text"
                    required
                    aria-label={t('categories.name')}
                    placeholder={t('categories.namePlaceholder')}
                    value={name}
                    aria-invalid={nameError}
                    aria-describedby={nameError ? nameErrorId : undefined}
                    onChange={(e) => {
                      setName(e.target.value);
                      setNameError(false);
                    }}
                  />
                  {nameError && (
                    <p id={nameErrorId} role="alert" className="text-sm text-[#b42318]">
                      {t('categories.nameRequired')}
                    </p>
                  )}
                </div>
              </div>
              {hasTaxClasses && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="create-category-tax" className="text-[13px] font-semibold text-[#4a413b]">
                    {t('categories.taxClass')}
                  </label>
                  <select
                    id="create-category-tax"
                    value={taxClassId}
                    aria-invalid={taxClassError}
                    aria-describedby={taxClassError ? taxClassErrorId : undefined}
                    onChange={(e) => {
                      setTaxClassId(e.target.value);
                      setTaxClassError(false);
                    }}
                    className={selectClass}
                  >
                    <option value="" disabled>
                      {t('categories.taxClassChoose')}
                    </option>
                    {dishTaxClasses(refs!.taxClasses).map((c) => (
                      <option key={c.id} value={c.id}>
                        {taxClassOptionLabel(labelFor(c.labels, i18n.language), c.id, refs, i18n.language)}
                      </option>
                    ))}
                  </select>
                  {taxClassError && (
                    <p id={taxClassErrorId} role="alert" className="text-sm text-[#b42318]">
                      {t('categories.taxClassRequired')}
                    </p>
                  )}
                  <p className="text-xs text-muted">{t('categories.taxClassHelp')}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-line-soft px-5 py-4">
              <MyButton type="button" variant="secondary" onClick={onClose}>
                {t('products.cancel')}
              </MyButton>
              <MyButton type="submit" isPending={isLoading}>
                {isLoading ? t('categories.creating') : t('categories.create')}
              </MyButton>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

// ── Sortable category row ──────────────────────────────────────────────────────

interface SortableCategoryItemProps {
  cat: Category;
  shopId: string;
  selected: boolean;
  onOpen: () => void;
  /** The new order is being saved */
  reordering: boolean;
}

/** Stops clicks on the controls inside a row from also opening the category. */
const keepInside = (e: React.SyntheticEvent) => e.stopPropagation();

function SortableCategoryItem({ cat, shopId, selected, onOpen, reordering }: SortableCategoryItemProps) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [updateCategory, { isLoading: updating, originalArgs }] = useUpdateCategoryMutation();
  // The same hook also saves the icon, so only a visibility write counts as the switch waiting
  const switching = updating && originalArgs?.body?.isAvailable !== undefined;
  // The switch moves at once; the server's answer replaces this when the list reloads
  const saved = cat.isAvailable !== false;
  const [pending, setPending] = useState<{ next: boolean; from: boolean } | null>(null);
  const shown = pending && pending.from === saved ? pending.next : saved;
  const { refs } = useShopReferenceLists(shopId);
  const taxClass = refs?.taxClasses.find((c) => c.id === cat.taxClassId);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: cat.id!, disabled: reordering });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const [savingIcon, setSavingIcon] = useState(false);
  const handleIconChange = async (icon: string | null) => {
    if (savingIcon) return;
    setSavingIcon(true);
    try {
      await updateCategory({
        shopId,
        categoryId: cat.id!,
        body: { icon: icon ?? undefined },
      }).unwrap();
    } catch {
      toast.error(t('common.genericError'));
    } finally {
      setSavingIcon(false);
    }
  };

  // Switching saves at once; the list refreshes from the server
  const handleShownChange = async (next: boolean) => {
    setPending({ next, from: saved });
    try {
      await updateCategory({ shopId, categoryId: cat.id!, body: { isAvailable: next } }).unwrap();
      toast.success(next ? t('categories.shown') : t('categories.hidden'));
    } catch {
      setPending(null);
      toast.error(t('categories.toggleFailed'));
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      role="button"
      tabIndex={0}
      aria-current={selected ? 'true' : undefined}
      aria-labelledby={`category-name-${cat.id}`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`flex cursor-pointer items-center gap-3 border-b border-line-soft px-4 py-3 transition-colors last:border-b-0 hover:bg-cream focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${
        selected ? 'bg-cream shadow-[inset_3px_0_0_#1f1a17]' : 'bg-white'
      }`}
    >
      {/* Drag handle */}
      <button
        {...attributes}
        {...listeners}
        onClick={keepInside}
        disabled={reordering}
        aria-busy={reordering ? true : undefined}
        data-pending={reordering ? 'true' : undefined}
        className={`flex-shrink-0 touch-none text-[#b9ada2] ${
          reordering ? 'cursor-progress' : 'cursor-grab hover:text-ink active:cursor-grabbing'
        }`}
        aria-label={t('categories.dragHandle')}
        type="button"
      >
        {reordering ? (
          <span
            data-pending-spinner=""
            aria-hidden="true"
            className="block h-[18px] w-[18px] animate-spin rounded-full border-2 border-current border-t-transparent text-ink"
          />
        ) : (
          <GripVertical size={18} aria-hidden="true" />
        )}
      </button>

      {/* Icon picker */}
      <span
        className={`relative flex-shrink-0 ${savingIcon ? 'cursor-progress opacity-50' : ''}`}
        aria-busy={savingIcon ? true : undefined}
        data-pending={savingIcon ? 'true' : undefined}
        onClick={keepInside}
        onKeyDown={keepInside}
      >
        <span className={savingIcon ? 'pointer-events-none' : undefined}>
          <IconPickerInline value={cat.icon ?? null} onChange={handleIconChange} />
        </span>
        {savingIcon && (
          <span
            data-pending-spinner=""
            aria-hidden="true"
            className="absolute inset-0 m-auto h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent text-ink"
          />
        )}
      </span>

      {/* Name */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
        <span id={`category-name-${cat.id}`} className={`truncate text-[15px] font-bold ${shown ? '' : 'text-[#8a7f77]'}`}>
          {cat.name}
        </span>
        {!shown && <span className={`flex-shrink-0 ${badgeClass.neutral}`}>{t('categories.off')}</span>}
        {cat.schedule && (
          <span className={`inline-flex flex-shrink-0 items-center gap-1 ${badgeClass.warn}`}>
            <Clock size={12} aria-hidden="true" />
            {formatSchedule(cat.schedule, i18n.language)}
          </span>
        )}
        {taxClass && (
          <span className="flex-shrink-0 text-[13px] text-[#8a7f77]">
            {taxClassOptionLabel(labelFor(taxClass.labels, i18n.language), taxClass.id, refs, i18n.language)}
          </span>
        )}
      </div>

      {/* Shown on the storefront */}
      <span className="flex flex-shrink-0 items-center" onClick={keepInside} onKeyDown={keepInside}>
        <MySwitch
          checked={shown}
          onChange={handleShownChange}
          isPending={switching}
          disabled={updating}
          ariaLabel={t('categories.visibleFor', { name: cat.name })}
        />
      </span>

      {/* Edit (a link, so it can be opened in a new tab; a plain click opens the drawer) */}
      <Link
        to={`/shops/${shopId}/categories/${cat.id}/edit`}
        onClick={(e) => {
          e.stopPropagation();
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          onOpen();
        }}
        onKeyDown={keepInside}
        className="flex-shrink-0 rounded-full p-1.5 text-[#8a7f77] transition-colors hover:bg-sand hover:text-ink"
        aria-label={t('categories.editNamed', { name: cat.name })}
      >
        <Pencil size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function CategoriesPage() {
  usePageTitle('nav.categories');
  const { shopId } = useParams<{ shopId: string }>();
  const { t } = useTranslation();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: categories, isLoading, isError } = useGetCategoriesByShopQuery({ shopId: shopId! });
  const [updateCategory] = useUpdateCategoryMutation();

  const [orderedCategories, setOrderedCategories] = useState<Category[]>([]);
  const [reorderError, setReorderError] = useState(false);
  const isReordering = useRef(false);
  // The drop saves every row's position: handles spin and refuse a second drag until it answers
  const [savingOrder, setSavingOrder] = useState(false);

  useEffect(() => {
    if (categories && !isReordering.current) {
      setOrderedCategories(categories);
    }
  }, [categories]);

  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (savingOrder || !over || active.id === over.id) return;

    const oldIndex = orderedCategories.findIndex((c) => c.id === active.id);
    const newIndex = orderedCategories.findIndex((c) => c.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const snapshot = orderedCategories;
    const reordered = arrayMove(orderedCategories, oldIndex, newIndex);

    isReordering.current = true;
    setSavingOrder(true);
    setOrderedCategories(reordered);
    setReorderError(false);

    try {
      await Promise.all(
        reordered.map((cat, index) =>
          updateCategory({
            shopId: shopId!,
            categoryId: cat.id!,
            body: { sortOrder: index },
          }).unwrap(),
        ),
      );
      toast.success(t('categories.reordered'));
    } catch {
      setOrderedCategories(snapshot);
      setReorderError(true);
    } finally {
      isReordering.current = false;
      setSavingOrder(false);
    }
  };

  const setParam = (key: string, value: string | null) =>
    setSearchParams((p) => {
      const n = new URLSearchParams(p);
      if (value === null) n.delete(key);
      else n.set(key, value);
      return n;
    });
  const showModal = searchParams.get('addCategory') === '1';
  const closeModal = () => setParam('addCategory', null);

  const selectedId = searchParams.get('category');
  const selected = orderedCategories.find((c) => c.id === selectedId);
  // The editor opens in a drawer over the list
  const open = (cat: Category) => setParam('category', cat.id!);
  const closeEditor = () => setParam('category', null);

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pt-[22px] pb-7 sm:px-7">
      <PageHeader
        eyebrow={t('nav.group.menu')}
        title={t('nav.categories')}
        count={categories ? orderedCategories.length : undefined}
        description={t('categories.listHelp')}
        actions={
          <MyButton size="lg" className="gap-2" onClick={() => setParam('addCategory', '1')}>
            <Plus size={16} strokeWidth={2.6} aria-hidden="true" />
            {t('categories.newCategory')}
          </MyButton>
        }
      />

      {isLoading ? (
        <MySpinner label={t('categories.loading')} />
      ) : isError ? (
        <p className="text-[#b42318]">{t('categories.loadError')}</p>
      ) : (
        <>
          {reorderError && (
            <p role="alert" className="mb-[18px] rounded-2xl border border-[#f5c2bd] bg-[#fdeceb] px-4 py-3 text-sm text-[#b42318]">
              {t('categories.failedToReorder')}
            </p>
          )}

          <Section>
            {orderedCategories.length === 0 && <EmptyNote>{t('categories.empty')}</EmptyNote>}
            {orderedCategories.length > 0 && (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={orderedCategories.map((c) => c.id!)} strategy={verticalListSortingStrategy}>
                  {orderedCategories.map((cat) => (
                    <SortableCategoryItem
                      key={cat.id}
                      cat={cat}
                      shopId={shopId!}
                      selected={cat.id === selectedId}
                      onOpen={() => open(cat)}
                      reordering={savingOrder}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </Section>
        </>
      )}

      {showModal && (
        <CreateCategoryModal
          shopId={shopId!}
          existingCount={orderedCategories.length}
          onClose={closeModal}
        />
      )}
      {selectedId && (
        <Drawer
          label={selected ? `${t('categories.editTitle')}: ${selected.name}` : t('categories.editTitle')}
          onClose={closeEditor}
        >
          <header className="flex h-[72px] flex-none items-center gap-4 border-b border-line-soft pl-5 pr-7">
            <button
              type="button"
              onClick={closeEditor}
              aria-label={t('categories.close')}
              className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-full bg-sand hover:bg-[#ebe4dc]"
            >
              <X size={18} strokeWidth={2.5} aria-hidden="true" />
            </button>
            <h1 className="truncate text-[22px] leading-7 font-bold">{selected?.name ?? t('categories.editTitle')}</h1>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-[18px] py-[18px]">
            <CategoryEditor
              key={selectedId}
              shopId={shopId!}
              categoryId={selectedId}
              onSaved={() => {}}
              onCancel={closeEditor}
              onDeleted={closeEditor}
            />
          </div>
        </Drawer>
      )}
    </div>
  );
}
