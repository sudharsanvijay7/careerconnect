import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { dashboardPath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { FormInput } from '../../components/ui/FormInput';

const schema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type Values = z.infer<typeof schema>;

const DEMO = [
  { role: 'Admin', email: 'admin@careerconnect.dev' },
  { role: 'Recruiter', email: 'recruiter@careerconnect.dev' },
  { role: 'Job seeker', email: 'seeker@careerconnect.dev' },
];
const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_LOGINS !== 'false';

export default function Login() {
  useDocumentTitle('Sign in');
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const from = (location.state as { from?: string } | null)?.from;
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  if (user) return <Navigate to={from ?? dashboardPath(user.role)} replace />;

  const onSubmit = async (v: Values) => {
    setError(null);
    try {
      const u = await login(v.email, v.password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}!`);
      navigate(from ?? dashboardPath(u.role), { replace: true });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  return (
    <div className="container-page flex justify-center py-12">
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-bold">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome back. Enter your details to continue.</p>
          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
            <FormInput label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
            <FormInput label="Password" type="password" autoComplete="current-password" required error={errors.password?.message} {...register('password')} />
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              Sign in
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-600">
            New to CareerConnect?{' '}
            <Link to="/register" className="font-medium text-brand-700 hover:underline">Create an account</Link>
          </p>
        </div>
        {SHOW_DEMO && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/60 p-4 text-sm">
            <p className="font-medium text-slate-700">Demo accounts (seeded data)</p>
            <p className="text-xs text-slate-500">Password for all: Password123!</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => {
                    setValue('email', d.email);
                    setValue('password', 'Password123!');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Fill {d.role}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
