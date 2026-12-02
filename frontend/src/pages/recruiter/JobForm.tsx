import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { jobService, type JobInput } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/Display';
import { Button, ButtonLink } from '../../components/ui/Button';
import { FormInput, FormSelect, FormTextarea } from '../../components/ui/FormInput';
import { TagInput } from '../../components/ui/Inputs';
import { ErrorState, Skeleton } from '../../components/ui/Feedback';
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, JOB_CATEGORIES } from '../../types';
import { linesToList, toInputDate } from '../../utils/format';

const schema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150),
    category: z.enum(JOB_CATEGORIES),
    location: z.string().trim().min(2, 'Location is required').max(150),
    employmentType: z.enum(EMPLOYMENT_TYPES),
    experienceLevel: z.enum(EXPERIENCE_LEVELS),
    salaryMin: z.string().regex(/^\d*$/, 'Enter a whole number'),
    salaryMax: z.string().regex(/^\d*$/, 'Enter a whole number'),
    currency: z.string().trim().min(1).max(6),
    deadline: z.string(),
    description: z.string().trim().min(20, 'Description must be at least 20 characters').max(10000),
    responsibilities: z.string(),
    requirements: z.string(),
    benefits: z.string(),
    skills: z.array(z.string()).max(50),
  })
  .refine((d) => !d.salaryMax || Number(d.salaryMax) >= Number(d.salaryMin || 0), {
    path: ['salaryMax'],
    message: 'Maximum salary must be greater than or equal to minimum salary',
  });
type FormValues = z.infer<typeof schema>;

const empty: FormValues = {
  title: '',
  category: JOB_CATEGORIES[0],
  location: '',
  employmentType: 'Full-time',
  experienceLevel: 'Mid',
  salaryMin: '',
  salaryMax: '',
  currency: 'USD',
  deadline: '',
  description: '',
  responsibilities: '',
  requirements: '',
  benefits: '',
  skills: [],
};

export default function JobForm() {
  const { id } = useParams<{ id: string }>();
  const editing = !!id;
  useDocumentTitle(editing ? 'Edit job' : 'Post a job');
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  const { data: job, loading, error, reload } = useAsync(
    async () => (id ? jobService.get(id) : null),
    [id],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    if (job) {
      reset({
        title: job.title,
        category: job.category,
        location: job.location,
        employmentType: job.employmentType,
        experienceLevel: job.experienceLevel,
        salaryMin: job.salaryMin ? String(job.salaryMin) : '',
        salaryMax: job.salaryMax ? String(job.salaryMax) : '',
        currency: job.currency || 'USD',
        deadline: toInputDate(job.deadline),
        description: job.description,
        responsibilities: job.responsibilities.join('\n'),
        requirements: job.requirements.join('\n'),
        benefits: job.benefits.join('\n'),
        skills: job.skills,
      });
    }
  }, [job, reset]);

  const onSubmit = async (v: FormValues) => {
    const input: JobInput = {
      title: v.title,
      description: v.description,
      responsibilities: linesToList(v.responsibilities),
      requirements: linesToList(v.requirements),
      skills: v.skills,
      benefits: linesToList(v.benefits),
      category: v.category,
      location: v.location,
      employmentType: v.employmentType,
      experienceLevel: v.experienceLevel,
      salaryMin: Number(v.salaryMin || 0),
      salaryMax: Number(v.salaryMax || 0),
      currency: v.currency.toUpperCase(),
      deadline: v.deadline ? new Date(`${v.deadline}T23:59:59`).toISOString() : null,
    };
    setSaving(true);
    try {
      if (id) {
        await jobService.update(id, input);
        toast.success('Job updated');
      } else {
        await jobService.create(input);
        toast.success('Job posted successfully');
      }
      navigate('/recruiter/jobs');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (!editing && !user?.company) {
    return (
      <div className="space-y-6">
        <PageHeader title="Post a job" />
        <div className="card p-8 text-center">
          <h2 className="text-lg font-semibold">Create your company profile first</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Job listings are shown with your company details, so we need those before you can post.
          </p>
          <ButtonLink to="/recruiter/company" className="mt-5">
            Create company profile
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={editing ? 'Edit job' : 'Post a job'}
        description={editing ? 'Update the listing details.' : 'Describe the role to attract the right candidates.'}
      />
      {error ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : editing && loading ? (
        <Skeleton className="h-96" />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="text-base font-semibold">Basics</h2>
            <FormInput label="Job title" required error={errors.title?.message} {...register('title')} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormSelect label="Category" required error={errors.category?.message} {...register('category')}>
                {JOB_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </FormSelect>
              <FormInput label="Location" required placeholder="City, Country or Remote" error={errors.location?.message} {...register('location')} />
              <FormSelect label="Employment type" error={errors.employmentType?.message} {...register('employmentType')}>
                {EMPLOYMENT_TYPES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </FormSelect>
              <FormSelect label="Experience level" error={errors.experienceLevel?.message} {...register('experienceLevel')}>
                {EXPERIENCE_LEVELS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </FormSelect>
            </div>
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="text-base font-semibold">Compensation & deadline</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormInput label="Min salary / yr" inputMode="numeric" error={errors.salaryMin?.message} {...register('salaryMin')} />
              <FormInput label="Max salary / yr" inputMode="numeric" error={errors.salaryMax?.message} {...register('salaryMax')} />
              <FormSelect label="Currency" error={errors.currency?.message} {...register('currency')}>
                {['USD', 'INR', 'EUR', 'GBP'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </FormSelect>
              <FormInput label="Application deadline" type="date" error={errors.deadline?.message} {...register('deadline')} />
            </div>
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="text-base font-semibold">Details</h2>
            <FormTextarea label="Description" required rows={6} error={errors.description?.message} {...register('description')} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormTextarea label="Responsibilities" rows={6} hint="One per line" error={errors.responsibilities?.message} {...register('responsibilities')} />
              <FormTextarea label="Requirements" rows={6} hint="One per line" error={errors.requirements?.message} {...register('requirements')} />
              <FormTextarea label="Benefits" rows={6} hint="One per line" error={errors.benefits?.message} {...register('benefits')} />
            </div>
            <Controller
              control={control}
              name="skills"
              render={({ field }) => (
                <TagInput label="Skills" value={field.value} onChange={field.onChange} placeholder="e.g. React, press Enter" error={errors.skills?.message} />
              )}
            />
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <ButtonLink to="/recruiter/jobs" variant="outline">
              Cancel
            </ButtonLink>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Publish job'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
