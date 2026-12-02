import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';
import { LoadingSpinner } from '../components/ui/Feedback';

const Home = lazy(() => import('../pages/public/Home'));
const Jobs = lazy(() => import('../pages/public/Jobs'));
const JobDetails = lazy(() => import('../pages/public/JobDetails'));
const Companies = lazy(() => import('../pages/public/Companies'));
const CompanyDetails = lazy(() => import('../pages/public/CompanyDetails'));
const About = lazy(() => import('../pages/public/About'));
const Contact = lazy(() => import('../pages/public/Contact'));
const Login = lazy(() => import('../pages/public/Login'));
const Register = lazy(() => import('../pages/public/Register'));
const NotFound = lazy(() => import('../pages/public/NotFound'));

const SeekerDashboard = lazy(() => import('../pages/seeker/SeekerDashboard'));
const SeekerProfile = lazy(() => import('../pages/seeker/SeekerProfile'));
const MyApplications = lazy(() => import('../pages/seeker/MyApplications'));
const SavedJobs = lazy(() => import('../pages/seeker/SavedJobs'));
const ApplyJob = lazy(() => import('../pages/seeker/ApplyJob'));

const RecruiterDashboard = lazy(() => import('../pages/recruiter/RecruiterDashboard'));
const CompanyProfile = lazy(() => import('../pages/recruiter/CompanyProfile'));
const ManageJobs = lazy(() => import('../pages/recruiter/ManageJobs'));
const JobForm = lazy(() => import('../pages/recruiter/JobForm'));
const Applicants = lazy(() => import('../pages/recruiter/Applicants'));

const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers'));
const AdminJobs = lazy(() => import('../pages/admin/AdminJobs'));
const AdminApplications = lazy(() => import('../pages/admin/AdminApplications'));
const AdminMessages = lazy(() => import('../pages/admin/AdminMessages'));
const AdminProfile = lazy(() => import('../pages/admin/AdminProfile'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner className="min-h-screen" />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="jobs/:id" element={<JobDetails />} />
          <Route path="companies" element={<Companies />} />
          <Route path="companies/:id" element={<CompanyDetails />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route element={<ProtectedRoute roles={['jobseeker']} />}>
            <Route path="jobs/:id/apply" element={<ApplyJob />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<ProtectedRoute roles={['jobseeker']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="dashboard" element={<SeekerDashboard />} />
            <Route path="profile" element={<SeekerProfile />} />
            <Route path="applications" element={<MyApplications />} />
            <Route path="saved-jobs" element={<SavedJobs />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['recruiter']} />}>
          <Route path="recruiter" element={<DashboardLayout />}>
            <Route index element={<RecruiterDashboard />} />
            <Route path="company" element={<CompanyProfile />} />
            <Route path="jobs" element={<ManageJobs />} />
            <Route path="jobs/new" element={<JobForm />} />
            <Route path="jobs/:id/edit" element={<JobForm />} />
            <Route path="jobs/:id/applicants" element={<Applicants />} />
            <Route path="applicants" element={<Applicants />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="admin" element={<DashboardLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="jobs" element={<AdminJobs />} />
            <Route path="applications" element={<AdminApplications />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="profile" element={<AdminProfile />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
