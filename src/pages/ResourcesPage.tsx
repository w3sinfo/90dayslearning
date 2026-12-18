import React, {useMemo, useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {ExternalLink, Trash2} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {removeDocItem, saveResource} from '@/lib/firebase/firestore';
import {ResourceCategory, ResourceItem} from '@/types';
import {Button, Card, Input, Select} from '@/components/ui/primitives';

const CATEGORIES: ResourceCategory[] = ['Documentation', 'Video', 'Article', 'Course', 'Tool'];

const resSchema = z.object({
  title: z.string().min(2, 'Title required').max(160),
  url: z.string().url('Must be a valid http(s) URL').max(1000),
  category: z.enum(['Documentation', 'Video', 'Article', 'Course', 'Tool']),
  notes: z.string().max(1000).optional(),
});

export function ResourcesPage() {
  const {userDoc, resources} = useApp();
  const [editing, setEditing] = useState<ResourceItem | null>(null);
  const [filterCat, setFilterCat] = useState<'All' | ResourceCategory>('All');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: {errors, isSubmitting},
  } = useForm<z.infer<typeof resSchema>>({
    resolver: zodResolver(resSchema),
    defaultValues: {category: 'Documentation'},
  });

  const visible = useMemo(
    () => (filterCat === 'All' ? resources : resources.filter((r) => r.category === filterCat)),
    [resources, filterCat],
  );

  if (!userDoc) return null;

  const onSubmit = async (vals: z.infer<typeof resSchema>) => {
    await saveResource(userDoc.uid, vals, editing?.id);
    setEditing(null);
    reset({category: 'Documentation', title: '', url: '', notes: ''});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">
            <span className="text-gradient-futuristic">Learning Resources</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            Save documentation, tutorials, courses, and reference tools.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-[#26344D] dark:bg-[#0B1530]">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`min-h-[36px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                filterCat === cat
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-sm shadow-blue-500/25'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <Input placeholder="Resource Title" {...register('title')} />
            {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
          </div>
          <div>
            <Input placeholder="https://..." {...register('url')} />
            {errors.url && <p className="mt-1 text-xs text-rose-500">{errors.url.message}</p>}
          </div>
          <Select {...register('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {editing ? 'Update' : 'Add Resource'}
            </Button>
            {editing && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditing(null);
                  reset({category: 'Documentation', title: '', url: '', notes: ''});
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>

      {visible.length === 0 ? (
        <Card className="py-12 text-center text-sm text-slate-500 dark:text-[#94A3B8]">
          No resources saved in this category yet.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((r) => (
            <Card key={r.id} interactive className="flex flex-col justify-between space-y-3">
              <div>
                <p className="text-xs font-semibold text-[#2563EB] dark:text-[#22D3EE]">{r.category}</p>
                <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                  {r.title}
                </h3>
                <p className="mt-1 truncate text-xs text-slate-400">{r.url}</p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-electric-500 hover:underline"
                >
                  Open Link <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditing(r);
                      setValue('title', r.title);
                      setValue('url', r.url);
                      setValue('category', r.category);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Delete resource"
                    onClick={() => removeDocItem(userDoc.uid, 'resources', r.id)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
