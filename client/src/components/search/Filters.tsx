import type { Category } from '../../types';
import { Input, Select } from '../common/Field';

export interface FilterValues {
  q: string;
  category: string;
  speciality: string;
  location: string;
  minRate: string;
  maxRate: string;
  minRating: string;
  sort: string;
}

interface Props {
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  categories: Category[];
  lockCategory?: boolean;
}

export function Filters({ values, onChange, categories, lockCategory }: Props) {
  const set = (key: keyof FilterValues, value: string) =>
    onChange({ ...values, [key]: value, ...(key === 'category' ? { speciality: '' } : {}) });
  const specialities = categories.find((c) => c.slug === values.category)?.specialities ?? [];

  return (
    <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <Input label="Keyword" value={values.q} onChange={(e) => set('q', e.target.value)} placeholder="Skill, name…" />
      {!lockCategory && (
        <Select label="Category" value={values.category} onChange={(e) => set('category', e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.icon} {c.name}
            </option>
          ))}
        </Select>
      )}
      {specialities.length > 0 && (
        <Select label="Speciality" value={values.speciality} onChange={(e) => set('speciality', e.target.value)}>
          <option value="">Any speciality</option>
          {specialities.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      )}
      <Input label="Location" value={values.location} onChange={(e) => set('location', e.target.value)} placeholder="City" />
      <div className="grid grid-cols-2 gap-2">
        <Input label="Min rate" type="number" min={0} value={values.minRate} onChange={(e) => set('minRate', e.target.value)} />
        <Input label="Max rate" type="number" min={0} value={values.maxRate} onChange={(e) => set('maxRate', e.target.value)} />
      </div>
      <Select label="Minimum rating" value={values.minRating} onChange={(e) => set('minRating', e.target.value)}>
        <option value="">Any</option>
        <option value="3">3★ and up</option>
        <option value="4">4★ and up</option>
        <option value="4.5">4.5★ and up</option>
      </Select>
      <Select label="Sort by" value={values.sort} onChange={(e) => set('sort', e.target.value)}>
        <option value="rating">Top rated</option>
        <option value="price_low">Price: low to high</option>
        <option value="price_high">Price: high to low</option>
        <option value="newest">Newest</option>
      </Select>
    </aside>
  );
}
