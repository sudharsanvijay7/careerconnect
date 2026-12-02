import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload } from 'lucide-react';
import axios from 'axios';
import { companyService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { FormInput, FormTextarea } from '../../components/ui/FormInput';
import { ErrorState, Skeleton } from '../../components/ui/Feedback';

const schema = z.object({
  name: z.string().trim().min(2, 'Company name is required').max(150),
  description: z.string().trim().max(5000),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), 'Website must start with http:// or https://'),
  industry: z.string().trim().max(120),
  location: z.string().trim().max(150),
  size: z.string().trim().max(60),
});
type FormValues = z.infer<typeof schema>;

export default function CompanyProfile() {
  useDocumentTitle('Company profile');
  const toast = useToast();
  const { refresh } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { data: company, loading, error, reload, setData } = useAsync(async () => {
    try {
      return await companyService.mine();
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 404) return null;
      throw e;
    }
  }, []);

  const missing = !loading && !error && !company;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', website: '', industry: '', location: '', size: '' },
  });

  useEffect(() => {
    if (company) {
      reset({
        name: company.name,
        description: company.description,
        website: company.website,
        industry: company.industry,
        location: company.location,
        size: company.size,
      });
    }
  }, [company, loading, error, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const saved = await companyService.updateMine(values);
      setData({ ...saved });
      await refresh();
      toast.success('Company profile saved');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const onLogo = async (file?: File) => {
    if (!file) return;
    if (!company) {
      toast.info('Save your company details first, then upload a logo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo must be 5MB or smaller');
      return;
    }
    setUploading(true);
    try {
      setData(await companyService.uploadLogo(file));
      toast.success('Logo updated');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company profile"
        description={missing ? 'Create your company profile to start posting jobs.' : 'This information appears on your job listings.'}
      />
      {error ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="card flex flex-col items-center p-6 text-center lg:self-start">
            <Avatar name={company?.name || 'Company'} src={company?.logo} size="xl" square />
            <p className="mt-3 font-semibold text-navy-900">{company?.name || 'Your company'}</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="Upload company logo"
              onChange={(e) => onLogo(e.target.files?.[0])}
            />
            <Button variant="outline" size="sm" className="mt-4" loading={uploading} onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" aria-hidden /> Upload logo
            </Button>
            <p className="mt-2 text-xs text-slate-500">PNG, JPG or WebP, up to 5MB</p>
          </section>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-4 p-6 lg:col-span-2">
            <FormInput label="Company name" required error={errors.name?.message} {...register('name')} />
            <FormTextarea label="Description" rows={5} error={errors.description?.message} {...register('description')} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput label="Website" placeholder="https://example.com" error={errors.website?.message} {...register('website')} />
              <FormInput label="Industry" error={errors.industry?.message} {...register('industry')} />
              <FormInput label="Location" error={errors.location?.message} {...register('location')} />
              <FormInput label="Company size" placeholder="e.g. 51-200 employees" error={errors.size?.message} {...register('size')} />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting} disabled={!missing && !isDirty}>
                {missing ? 'Create company' : 'Save changes'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
