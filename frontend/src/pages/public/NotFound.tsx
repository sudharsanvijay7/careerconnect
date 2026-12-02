import { useDocumentTitle } from '../../hooks';
import { ButtonLink } from '../../components/ui/Button';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-page flex min-h-[55vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-bold">Page not found</h1>
      <p className="mt-2 max-w-md text-slate-600">The page you are looking for does not exist or has been moved.</p>
      <div className="mt-6 flex gap-3">
        <ButtonLink to="/">Go home</ButtonLink>
        <ButtonLink to="/jobs" variant="outline">Browse jobs</ButtonLink>
      </div>
    </div>
  );
}
