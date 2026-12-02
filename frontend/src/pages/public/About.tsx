import { Eye, Handshake, ShieldCheck, Target } from 'lucide-react';
import { useDocumentTitle } from '../../hooks';
import { ButtonLink } from '../../components/ui/Button';

const VALUES = [
  { icon: Target, title: 'Focused on outcomes', text: 'Every feature exists to get a candidate hired or a role filled, not to add noise.' },
  { icon: Eye, title: 'Transparent by default', text: 'Candidates see where they stand in the process; recruiters see who is ready to move.' },
  { icon: ShieldCheck, title: 'Safe and trusted', text: 'Listings are reviewed by administrators and personal data stays private to the people who need it.' },
  { icon: Handshake, title: 'Fair for everyone', text: 'Simple tools for small teams and individuals, with no hidden fees to apply.' },
];

export default function About() {
  useDocumentTitle('About');
  return (
    <>
      <section className="bg-navy-900 py-16 text-white">
        <div className="container-page max-w-3xl">
          <h1 className="text-4xl font-bold text-white">We make hiring simpler for everyone involved.</h1>
          <p className="mt-5 text-lg text-slate-300">
            CareerConnect is a recruitment platform that connects job seekers, recruiters and administrators in a single,
            role-aware workspace, from the first search to the final offer.
          </p>
        </div>
      </section>
      <section className="container-page py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Our mission</h2>
            <p className="mt-3 leading-relaxed text-slate-600">
              Finding a job or the right hire shouldn&apos;t feel like shouting into the void. We give job seekers a
              clear path to apply and track progress, give recruiters an organised pipeline for every opening, and give
              administrators the controls to keep the marketplace trustworthy.
            </p>
            <p className="mt-3 leading-relaxed text-slate-600">
              The platform is built with React, TypeScript, Node.js and MongoDB, and every number you see on a
              dashboard is calculated from live data.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-5">
                <div className="mb-3 inline-flex rounded-lg bg-brand-50 p-2.5 text-brand-600">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-wrap gap-3">
          <ButtonLink to="/jobs">Browse jobs</ButtonLink>
          <ButtonLink to="/contact" variant="outline">Contact us</ButtonLink>
        </div>
      </section>
    </>
  );
}
