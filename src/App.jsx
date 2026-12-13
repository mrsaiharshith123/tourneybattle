import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { Layout } from './components/layout/Layout'
import { Skeleton } from './components/ui/Skeleton'
import { AuthProvider } from './context/AuthContext'

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })))
const TournamentsPage = lazy(() =>
  import('./pages/TournamentsPage').then((m) => ({ default: m.TournamentsPage }))
)
const TournamentDetailsPage = lazy(() =>
  import('./pages/TournamentDetailsPage').then((m) => ({ default: m.TournamentDetailsPage }))
)
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
)
const ResultsPage = lazy(() =>
  import('./pages/ResultsPage').then((m) => ({ default: m.ResultsPage }))
)
const AdminLoginPage = lazy(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
)
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
)

function PageLoader() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-4">
      <Skeleton className="h-44 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    </div>
  )
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
      <h1 className="font-display text-4xl font-bold text-[#F5F7FF]">404</h1>
      <p className="text-sm text-[#98A3B8]">The page you are looking for does not exist.</p>
      <Link
        to="/"
        className="inline-flex h-11 items-center justify-center rounded-xl bg-[#4385FF] px-5 text-sm font-semibold text-white"
      >
        Back to Home
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Separate Admin Portal Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />

              {/* Public & Player Routes */}
              <Route
                path="/"
                element={
                  <Layout>
                    <HomePage />
                  </Layout>
                }
              />
              <Route
                path="/tournaments"
                element={
                  <Layout>
                    <TournamentsPage />
                  </Layout>
                }
              />
              <Route
                path="/tournaments/:id"
                element={
                  <Layout>
                    <TournamentDetailsPage />
                  </Layout>
                }
              />
              <Route
                path="/results"
                element={
                  <Layout>
                    <ResultsPage />
                  </Layout>
                }
              />
              <Route
                path="/login"
                element={
                  <Layout>
                    <LoginPage />
                  </Layout>
                }
              />
              <Route
                path="/account"
                element={
                  <Layout>
                    <AccountPage />
                  </Layout>
                }
              />
              <Route
                path="*"
                element={
                  <Layout>
                    <NotFoundPage />
                  </Layout>
                }
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  )
}
