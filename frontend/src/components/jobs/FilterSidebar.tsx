import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, JOB_CATEGORIES, type JobFilters } from '../../types';
import { Button } from '../ui/Button';
import { FormSelect } from '../ui/FormInput';

const SALARY_OPTIONS = [
  { label: 'Any salary', value: '' },
  { label: '$40k+', value: '40000' },
  { label: '$60k+', value: '60000' },
  { label: '$80k+', value: '80000' },
  { label: '$100k+', value: '100000' },
  { label: '$130k+', value: '130000' },
  { label: '$160k+', value: '160000' },
];

interface Props {
  filters: JobFilters;
  onChange: (patch: Partial<JobFilters>) => void;
  onReset: () => void;
}

export default function FilterSidebar({ filters, onChange, onReset }: Props) {
  return (
    <div className="card space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Filters</h2>
        <Button variant="ghost" size="sm" onClick={onReset}>
          Reset
        </Button>
      </div>
      <FormSelect label="Category" value={filters.category ?? ''} onChange={(e) => onChange({ category: e.target.value })}>
        <option value="">All categories</option>
        {JOB_CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </FormSelect>
      <FormSelect
        label="Job type"
        value={filters.employmentType ?? ''}
        onChange={(e) => onChange({ employmentType: e.target.value })}
      >
        <option value="">All types</option>
        {EMPLOYMENT_TYPES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </FormSelect>
      <FormSelect
        label="Experience level"
        value={filters.experienceLevel ?? ''}
        onChange={(e) => onChange({ experienceLevel: e.target.value })}
      >
        <option value="">All levels</option>
        {EXPERIENCE_LEVELS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </FormSelect>
      <FormSelect
        label="Minimum salary"
        value={filters.minSalary ?? ''}
        onChange={(e) => onChange({ minSalary: e.target.value })}
      >
        {SALARY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </FormSelect>
    </div>
  );
}
