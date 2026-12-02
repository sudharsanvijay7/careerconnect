import { Link } from 'react-router-dom';
import { Logo } from './Navbar';
import { JOB_CATEGORIES } from '../../types';

export default function Footer() {
  return (
    <footer className="mt-16 bg-navy-950 text-slate-300">
      <div className="container-page grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
            CareerConnect brings talented job seekers and great companies together, with a hiring process that stays
            simple, fast and transparent.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">For job seekers</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" to="/jobs">Find jobs</Link></li>
            <li><Link className="hover:text-white" to="/companies">Browse companies</Link></li>
            <li><Link className="hover:text-white" to="/register">Create an account</Link></li>
            <li><Link className="hover:text-white" to="/saved-jobs">Saved jobs</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">For recruiters</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" to="/register?role=recruiter">Start hiring</Link></li>
            <li><Link className="hover:text-white" to="/recruiter/jobs/new">Post a job</Link></li>
            <li><Link className="hover:text-white" to="/recruiter/applicants">Manage applicants</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Popular categories</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {JOB_CATEGORIES.slice(0, 4).map((c) => (
              <li key={c}>
                <Link className="hover:text-white" to={`/jobs?category=${encodeURIComponent(c)}`}>{c}</Link>
              </li>
            ))}
            <li><Link className="hover:text-white" to="/about">About us</Link> · <Link className="hover:text-white" to="/contact">Contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-xs text-slate-500">
          © {new Date().getFullYear()} CareerConnect. Built as a full-stack technical assessment project.
        </p>
      </div>
    </footer>
  );
}
