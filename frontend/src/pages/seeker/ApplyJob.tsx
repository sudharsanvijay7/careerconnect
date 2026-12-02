import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin } from 'lucide-react';
import { applicationService, jobService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useAsync, useDocumentTitle } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/ui/Display';
import { EmptyState, ErrorState, LoadingSpinner } from '../../components/ui/Feedback';
import { Button, ButtonLink } from '../../components/ui/Button';
import { FormTextarea } from '../../components/ui/FormInput';
import { FileUpload } from '../../components/ui/Inputs';
import { formatSalary } from '../../utils/format';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = /\.(pdf|doc|docx)$/i;

export default function ApplyJob() {
  useDocumentTitle('Apply');
  const { id = '' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: job, loading, error, reload } = useAsync(() => jobService.get(id), [id]);

  const [coverLetter, setCoverLetter] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [letterError, setLetterError] = useState('');
  const [useProfile, setUseProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const hasProfileResume = !!user?.resume;
  const usingProfile = hasProfileResume && useProfile;

  const pick = (f: File | null) => {
    setFileError('');
    if (f && !ALLOWED.test(f.name)) return setFileError('Only PDF, DOC or DOCX files are allowed');
    if (f && f.size > MAX_BYTES) return setFileError('File must be 5 MB or smaller');
    setFile(f);
  };

  if (loading) return <LoadingSpinner className="min-h-[50vh]" />;
  if (error || !job) return <ErrorState message={error ?? 'Job not found'} onRetry={reload} />;

  const submit = async () => {
    setLetterError('');
    if (coverLetter.length > 5000) return setLetterError('Cover letter must be 5000 characters or fewer');
    if (!usingProfile && !file) return setFileError('Please upload a resume (PDF, DOC or DOCX)');
    setSubmitting(true);
    try {
      await applicationService.apply({
        jobId: job.id,
        coverLetter: coverLetter.trim(),
        resume: usingProfile ? null : file,
        useProfileResume: usingProfile,
      });
      toast.success('Application submitted');
      setDone(true);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  const shell = (children: React.ReactNode) => <div className="container-page max-w-3xl py-10">{children}</div>;

  if (done) {
    return shell(
      <div className="card px-6 py-12 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" aria-hidden />
        <h1 className="mt-4 text-2xl font-semibold">Application submitted!</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          Your application for <strong>{job.title}</strong> at {job.company?.name} is on its way. You can follow its
          progress any time.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/applications">Track applications</ButtonLink>
          <ButtonLink to="/jobs" variant="outline">
            Keep browsing
          </ButtonLink>
        </div>
      </div>,
    );
  }

  if (job.hasApplied) {
    return shell(
      <div className="card">
        <EmptyState
          icon={CheckCircle2}
          title="You have already applied"
          description={`You applied to ${job.title}. Duplicate applications are not allowed.`}
          action={<ButtonLink to="/applications">View my applications</ButtonLink>}
        />
      </div>,
    );
  }

  return shell(
    <>
      <Link to={`/jobs/${job.id}`} className="text-sm text-brand-700 hover:underline">
        ← Back to job
      </Link>
      <div className="card mt-4 flex items-center gap-4 p-5">
        <Avatar name={job.company?.name ?? 'Company'} src={job.company?.logo} size="lg" square />
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold">Apply for {job.title}</h1>
          <p className="text-sm text-slate-500">{job.company?.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {job.location}
            </span>
            <span>{formatSalary(job)}</span>
            <span>{job.employmentType}</span>
          </p>
        </div>
      </div>

      <form
        className="card mt-5 space-y-6 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        noValidate
      >
        <div>
          <h2 className="mb-3 text-base font-semibold">Resume</h2>
          {hasProfileResume && (
            <div className="mb-3 flex flex-col gap-2 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={useProfile} onChange={() => setUseProfile(true)} />
                Use my profile resume ({user?.resume?.originalName})
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={!useProfile} onChange={() => setUseProfile(false)} />
                Upload a different resume
              </label>
            </div>
          )}
          {!usingProfile && (
            <FileUpload
              accept=".pdf,.doc,.docx"
              file={file}
              onChange={pick}
              hint="PDF, DOC or DOCX, up to 5 MB"
              error={fileError}
            />
          )}
        </div>

        <FormTextarea
          label="Cover letter (optional)"
          rows={8}
          maxLength={5000}
          value={coverLetter}
          onChange={(e) => setCoverLetter(e.target.value)}
          error={letterError}
          hint={`${coverLetter.length}/5000`}
          placeholder="Tell the hiring team why you are a great fit…"
        />

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => navigate(-1)} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Submit application
          </Button>
        </div>
      </form>
    </>,
  );
}
