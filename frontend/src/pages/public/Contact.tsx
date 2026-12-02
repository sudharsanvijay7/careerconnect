import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, MapPin, Clock } from 'lucide-react';
import { useDocumentTitle } from '../../hooks';
import { useToast } from '../../context/ToastContext';
import { contactService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { FormInput, FormTextarea } from '../../components/ui/FormInput';

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  email: z.email('Enter a valid email address'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000, 'Message is too long'),
});
type Values = z.infer<typeof schema>;

export default function Contact() {
  useDocumentTitle('Contact');
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: Values) => {
    try {
      const msg = await contactService.send(values);
      toast.success(msg || 'Message sent. We will get back to you soon.');
      reset();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">Contact us</h1>
      <p className="mt-2 text-slate-600">Questions, feedback or partnership ideas? Send us a note.</p>
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput label="Your name" required autoComplete="name" error={errors.name?.message} {...register('name')} />
            <FormInput label="Email" type="email" required autoComplete="email" error={errors.email?.message} {...register('email')} />
          </div>
          <FormInput label="Subject" required error={errors.subject?.message} {...register('subject')} />
          <FormTextarea label="Message" required rows={6} error={errors.message?.message} {...register('message')} />
          <Button type="submit" loading={isSubmitting}>Send message</Button>
        </form>
        <aside className="card h-fit space-y-4 p-6 text-sm text-slate-600">
          <p className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 text-brand-600" aria-hidden />support@careerconnect.example.com</p>
          <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 text-brand-600" aria-hidden />Remote-first team</p>
          <p className="flex items-start gap-3"><Clock className="mt-0.5 h-4 w-4 text-brand-600" aria-hidden />We usually reply within 1–2 business days.</p>
        </aside>
      </div>
    </div>
  );
}
