import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Briefcase, UserRound } from 'lucide-react';
import { dashboardPath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { FormInput } from '../../components/ui/FormInput';
import { cn } from '../../utils/format';

const schema = z
  .object({
    role: z.enum(['jobseeker', 'recruiter']),
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/[0-9]/, 'Password must contain a number'),
    confirm: z.string(),
    companyName: z.string().trim().optional(),
  })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords do not match' })
  .refine((d) => d.role !== 'recruiter' || (d.companyName?.length ?? 0) >= 2, {
    path: ['companyName'],
    message: 'Company name is required for recruiters',
  });
type Values = z.infer<typeof schema>;

export default function Register() {
  useDocumentTitle('Create account');
  const { user, register: signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { role: params.get('role') === 'recruiter' ? 'recruiter' : 'jobseeker' },
  });
  const role = useWatch({ control, name: 'role' });

  if (user) return <Navigate to={dashboardPath(user.role)} replace />;

  const onSubmit = async (v: Values) => {
    setError(null);
    try {
      const u = await signUp({
        name: v.name,
        email: v.email,
        password: v.password,
        role: v.role,
        companyName: v.role === 'recruiter' ? v.companyName : undefined,
      });
      toast.success('Account created. Welcome to CareerConnect!');
      navigate(u.role === 'recruiter' ? '/recruiter/company' : '/profile', { replace: true });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const options = [
    { value: 'jobseeker' as const, label: 'Job seeker', text: 'Find and apply for jobs', icon: UserRound },
    { value: 'recruiter' as const, label: 'Recruiter', text: 'Post jobs and hire', icon: Briefcase },
  ];

  return (
    <div className="container-page flex justify-center py-12">
      <div className="card w-full max-w-lg p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">Join CareerConnect in under a minute.</p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">I am a…</legend>
            <div className="grid grid-cols-2 gap-3">
              {options.map(({ value, label, text, icon: Icon }) => (
                <label
                  key={value}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                    role === value ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-300 hover:bg-slate-50',
                  )}
                >
                  <input
                    type="radio"
                    value={value}
                    checked={role === value}
                    onChange={() => setValue('role', value, { shouldValidate: true })}
                    className="sr-only"
                  />
                  <Icon className="mt-0.5 h-5 w-5 text-brand-600" aria-hidden />
                  <span>
                    <span className="block text-sm font-semibold text-navy-900">{label}</span>
                    <span className="block text-xs text-slate-500">{text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <FormInput label="Full name" autoComplete="name" required error={errors.name?.message} {...register('name')} />
          {role === 'recruiter' && (
            <FormInput label="Company name" required error={errors.companyName?.message} {...register('companyName')} />
          )}
          <FormInput label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Password"
              type="password"
              autoComplete="new-password"
              required
              hint="8+ characters with a letter and a number"
              error={errors.password?.message}
              {...register('password')}
            />
            <FormInput label="Confirm password" type="password" autoComplete="new-password" required error={errors.confirm?.message} {...register('confirm')} />
          </div>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Create account
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
