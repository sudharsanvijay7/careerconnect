import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Download, Plus, Trash2 } from 'lucide-react';
import { userService, type ProfileInput } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useDocumentTitle } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { FormInput, FormTextarea } from '../../components/ui/FormInput';
import { FileUpload, TagInput } from '../../components/ui/Inputs';
import { formatBytes } from '../../utils/format';
import type { User } from '../../types';

const year = z
  .string()
  .trim()
  .refine((v) => v === '' || (/^\d{4}$/.test(v) && +v >= 1950 && +v <= 2100), 'Enter a valid year');

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().trim().max(30),
  location: z.string().trim().max(120),
  headline: z.string().trim().max(150),
  summary: z.string().trim().max(2000, 'Keep the summary under 2000 characters'),
  skills: z.array(z.string()).max(40),
  education: z.array(
    z.object({
      institution: z.string().trim().min(1, 'Required').max(150),
      degree: z.string().trim().min(1, 'Required').max(150),
      field: z.string().trim().max(150),
      startYear: year,
      endYear: year,
    }),
  ),
  experience: z.array(
    z.object({
      company: z.string().trim().min(1, 'Required').max(150),
      title: z.string().trim().min(1, 'Required').max(150),
      location: z.string().trim().max(150),
      startDate: z.string().trim().max(20),
      endDate: z.string().trim().max(20),
      current: z.boolean(),
      description: z.string().trim().max(2000),
    }),
  ),
});
type FormValues = z.infer<typeof schema>;

const toForm = (u: User): FormValues => ({
  name: u.name,
  phone: u.phone ?? '',
  location: u.location ?? '',
  headline: u.headline ?? '',
  summary: u.summary ?? '',
  skills: u.skills ?? [],
  education: (u.education ?? []).map((e) => ({
    institution: e.institution,
    degree: e.degree,
    field: e.field ?? '',
    startYear: e.startYear ? String(e.startYear) : '',
    endYear: e.endYear ? String(e.endYear) : '',
  })),
  experience: (u.experience ?? []).map((e) => ({
    company: e.company,
    title: e.title,
    location: e.location ?? '',
    startDate: e.startDate ?? '',
    endDate: e.endDate ?? '',
    current: !!e.current,
    description: e.description ?? '',
  })),
});

const toPayload = (v: FormValues): ProfileInput => ({
  ...v,
  education: v.education.map((e) => ({
    institution: e.institution,
    degree: e.degree,
    field: e.field,
    startYear: e.startYear ? +e.startYear : undefined,
    endYear: e.endYear ? +e.endYear : undefined,
  })),
});

export default function SeekerProfile() {
  useDocumentTitle('My Profile');
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState('');
  const [resumeBusy, setResumeBusy] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: user ? toForm(user) : undefined });
  const edu = useFieldArray({ control, name: 'education' });
  const exp = useFieldArray({ control, name: 'experience' });

  if (!user) return null;

  const onSubmit = handleSubmit(async (values) => {
    setSaving(true);
    try {
      const updated = await userService.update(toPayload(values));
      setUser(updated);
      reset(toForm(updated));
      toast.success('Profile saved');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  });

  const onPhoto = async (file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error('Photo must be 2 MB or smaller');
    setPhotoBusy(true);
    try {
      setUser(await userService.uploadPhoto(file));
      toast.success('Profile photo updated');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  const pickResume = (f: File | null) => {
    setResumeError('');
    if (f && !/\.(pdf|doc|docx)$/i.test(f.name)) return setResumeError('Only PDF, DOC or DOCX files are allowed');
    if (f && f.size > 5 * 1024 * 1024) return setResumeError('File must be 5 MB or smaller');
    setResumeFile(f);
  };

  const uploadResume = async () => {
    if (!resumeFile) return;
    setResumeBusy(true);
    try {
      setUser(await userService.uploadResume(resumeFile));
      setResumeFile(null);
      toast.success('Resume uploaded');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setResumeBusy(false);
    }
  };

  const downloadResume = async () => {
    try {
      await userService.downloadOwnResume(user.resume?.originalName ?? 'resume');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My profile" description="A complete profile helps recruiters find you." />

      <section className="card flex flex-wrap items-center gap-5 p-6">
        <Avatar name={user.name} src={user.photo} size="xl" />
        <div>
          <p className="text-lg font-semibold text-navy-900">{user.name}</p>
          <p className="text-sm text-slate-500">{user.email}</p>
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-within:outline-2 focus-within:outline-brand-500">
            <Camera className="h-4 w-4" aria-hidden />
            {photoBusy ? 'Uploading…' : 'Change photo'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={photoBusy}
              onChange={(e) => {
                void onPhoto(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <p className="mt-1 text-xs text-slate-400">PNG, JPG or WebP, up to 2 MB</p>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 text-base font-semibold">Resume</h2>
        {user.resume && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm">
            <span className="text-slate-700">
              {user.resume.originalName} <span className="text-slate-400">({formatBytes(user.resume.size)})</span>
            </span>
            <Button size="sm" variant="outline" onClick={downloadResume}>
              <Download className="h-4 w-4" /> Download
            </Button>
          </div>
        )}
        <FileUpload
          accept=".pdf,.doc,.docx"
          file={resumeFile}
          onChange={pickResume}
          error={resumeError}
          hint="PDF, DOC or DOCX, up to 5 MB"
        />
        {resumeFile && (
          <Button className="mt-3" onClick={uploadResume} loading={resumeBusy}>
            {user.resume ? 'Replace resume' : 'Upload resume'}
          </Button>
        )}
      </section>

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <section className="card grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <h2 className="text-base font-semibold sm:col-span-2">Basic information</h2>
          <FormInput label="Full name" required error={errors.name?.message} {...register('name')} />
          <FormInput label="Email" value={user.email} disabled readOnly hint="Email cannot be changed" />
          <FormInput label="Phone" type="tel" error={errors.phone?.message} {...register('phone')} />
          <FormInput label="Location" error={errors.location?.message} {...register('location')} />
          <FormInput
            wrapperClassName="sm:col-span-2"
            label="Headline"
            placeholder="e.g. Full-stack developer"
            error={errors.headline?.message}
            {...register('headline')}
          />
          <FormTextarea
            wrapperClassName="sm:col-span-2"
            label="Professional summary"
            rows={5}
            error={errors.summary?.message}
            {...register('summary')}
          />
          <div className="sm:col-span-2">
            <Controller
              control={control}
              name="skills"
              render={({ field }) => (
                <TagInput label="Skills" value={field.value} onChange={field.onChange} error={errors.skills?.message} />
              )}
            />
          </div>
        </section>

        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Education</h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => edu.append({ institution: '', degree: '', field: '', startYear: '', endYear: '' })}
            >
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
          {edu.fields.length === 0 && <p className="text-sm text-slate-500">No education added yet.</p>}
          <div className="space-y-4">
            {edu.fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
                <FormInput label="Institution" required error={errors.education?.[i]?.institution?.message} {...register(`education.${i}.institution`)} />
                <FormInput label="Degree" required error={errors.education?.[i]?.degree?.message} {...register(`education.${i}.degree`)} />
                <FormInput label="Field of study" error={errors.education?.[i]?.field?.message} {...register(`education.${i}.field`)} />
                <div className="grid grid-cols-2 gap-3">
                  <FormInput label="Start year" inputMode="numeric" error={errors.education?.[i]?.startYear?.message} {...register(`education.${i}.startYear`)} />
                  <FormInput label="End year" inputMode="numeric" error={errors.education?.[i]?.endYear?.message} {...register(`education.${i}.endYear`)} />
                </div>
                <div className="sm:col-span-2">
                  <Button size="sm" variant="ghost" className="text-red-600" onClick={() => edu.remove(i)}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Experience</h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                exp.append({ company: '', title: '', location: '', startDate: '', endDate: '', current: false, description: '' })
              }
            >
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
          {exp.fields.length === 0 && <p className="text-sm text-slate-500">No experience added yet.</p>}
          <div className="space-y-4">
            {exp.fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
                <FormInput label="Job title" required error={errors.experience?.[i]?.title?.message} {...register(`experience.${i}.title`)} />
                <FormInput label="Company" required error={errors.experience?.[i]?.company?.message} {...register(`experience.${i}.company`)} />
                <FormInput label="Location" error={errors.experience?.[i]?.location?.message} {...register(`experience.${i}.location`)} />
                <div className="grid grid-cols-2 gap-3">
                  <FormInput label="Start" placeholder="2021-06" {...register(`experience.${i}.startDate`)} />
                  <FormInput label="End" placeholder="2023-08" {...register(`experience.${i}.endDate`)} />
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
                  <input type="checkbox" {...register(`experience.${i}.current`)} /> I currently work here
                </label>
                <FormTextarea wrapperClassName="sm:col-span-2" label="Description" rows={3} error={errors.experience?.[i]?.description?.message} {...register(`experience.${i}.description`)} />
                <div className="sm:col-span-2">
                  <Button size="sm" variant="ghost" className="text-red-600" onClick={() => exp.remove(i)}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="sticky bottom-4 flex justify-end">
          <Button type="submit" size="lg" loading={saving} disabled={!isDirty} className="shadow-pop">
            Save profile
          </Button>
        </div>
      </form>
    </div>
  );
}
