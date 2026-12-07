import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { LearningOSProvider } from './context/LearningOSContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const HomeCommandCenterPage = lazy(() =>
  import('./pages/HomeCommandCenterPage').then((m) => ({ default: m.HomeCommandCenterPage }))
);
const MyLearningPage = lazy(() =>
  import('./pages/MyLearningPage').then((m) => ({ default: m.MyLearningPage }))
);
const TutorPage = lazy(() =>
  import('./pages/TutorPage').then((m) => ({ default: m.TutorPage }))
);
const DiscoverPage = lazy(() =>
  import('./pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage }))
);
const LearningPathsPage = lazy(() =>
  import('./pages/LearningPathsPage').then((m) => ({ default: m.LearningPathsPage }))
);
const CoursesPage = lazy(() =>
  import('./pages/CoursesPage').then((m) => ({ default: m.CoursesPage }))
);
const CourseDetailPage = lazy(() =>
  import('./pages/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage }))
);
const SubjectLibraryPage = lazy(() =>
  import('./pages/SubjectLibraryPage').then((m) => ({ default: m.SubjectLibraryPage }))
);
const InteractiveLessonsPage = lazy(() =>
  import('./pages/InteractiveLessonsPage').then((m) => ({ default: m.InteractiveLessonsPage }))
);
const FlashcardsPage = lazy(() =>
  import('./pages/FlashcardsPage').then((m) => ({ default: m.FlashcardsPage }))
);
const NotesPage = lazy(() =>
  import('./pages/NotesPage').then((m) => ({ default: m.NotesPage }))
);
const QuizPage = lazy(() =>
  import('./pages/QuizPage').then((m) => ({ default: m.QuizPage }))
);
const MockExamsPage = lazy(() =>
  import('./pages/MockExamsPage').then((m) => ({ default: m.MockExamsPage }))
);
const ChallengesPage = lazy(() =>
  import('./pages/ChallengesPage').then((m) => ({ default: m.ChallengesPage }))
);
const MistakeNotebookPage = lazy(() =>
  import('./pages/MistakeNotebookPage').then((m) => ({ default: m.MistakeNotebookPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const KnowledgeMapPage = lazy(() =>
  import('./pages/KnowledgeMapPage').then((m) => ({ default: m.KnowledgeMapPage }))
);
const LearningGapsPage = lazy(() =>
  import('./pages/LearningGapsPage').then((m) => ({ default: m.LearningGapsPage }))
);
const StudyPlanPage = lazy(() =>
  import('./pages/StudyPlanPage').then((m) => ({ default: m.StudyPlanPage }))
);
const LeaderboardPage = lazy(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage }))
);
const AchievementsPage = lazy(() =>
  import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
);
const StudyGroupsPage = lazy(() =>
  import('./pages/StudyGroupsPage').then((m) => ({ default: m.StudyGroupsPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const IntegrationsPage = lazy(() =>
  import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
    </div>
  );
}

function AppPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>
        <Suspense fallback={<RouteFallback />}>{children}</Suspense>
      </AppShell>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <LearningOSProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                {/* OVERVIEW */}
                <Route path="/app/home" element={<AppPage><HomeCommandCenterPage /></AppPage>} />
                <Route path="/app/dashboard" element={<AppPage><HomeCommandCenterPage /></AppPage>} />
                <Route path="/app/my-learning" element={<AppPage><MyLearningPage /></AppPage>} />
                <Route path="/app/tutor" element={<AppPage><TutorPage /></AppPage>} />
                <Route path="/app/discover" element={<AppPage><DiscoverPage /></AppPage>} />

                {/* LEARN */}
                <Route path="/app/learning-paths" element={<AppPage><LearningPathsPage /></AppPage>} />
                <Route path="/app/courses" element={<AppPage><CoursesPage /></AppPage>} />
                <Route path="/app/courses/:courseId" element={<AppPage><CourseDetailPage /></AppPage>} />
                <Route path="/app/subjects" element={<AppPage><SubjectLibraryPage /></AppPage>} />
                <Route path="/app/lessons" element={<AppPage><InteractiveLessonsPage /></AppPage>} />
                <Route path="/app/lessons/:lessonId" element={<AppPage><InteractiveLessonsPage /></AppPage>} />
                <Route path="/app/flashcards" element={<AppPage><FlashcardsPage /></AppPage>} />
                <Route path="/app/notes" element={<AppPage><NotesPage /></AppPage>} />

                {/* PRACTICE */}
                <Route path="/app/quizzes" element={<AppPage><QuizPage /></AppPage>} />
                <Route path="/app/mock-exams" element={<AppPage><MockExamsPage /></AppPage>} />
                <Route path="/app/challenges" element={<AppPage><ChallengesPage /></AppPage>} />
                <Route path="/app/mistakes" element={<AppPage><MistakeNotebookPage /></AppPage>} />

                {/* INTELLIGENCE */}
                <Route path="/app/analytics" element={<AppPage><AnalyticsPage /></AppPage>} />
                <Route path="/app/knowledge-map" element={<AppPage><KnowledgeMapPage /></AppPage>} />
                <Route path="/app/gaps" element={<AppPage><LearningGapsPage /></AppPage>} />
                <Route path="/app/study-plan" element={<AppPage><StudyPlanPage /></AppPage>} />

                {/* COMMUNITY */}
                <Route path="/app/leaderboard" element={<AppPage><LeaderboardPage /></AppPage>} />
                <Route path="/app/achievements" element={<AppPage><AchievementsPage /></AppPage>} />
                <Route path="/app/study-groups" element={<AppPage><StudyGroupsPage /></AppPage>} />

                {/* PERSONAL */}
                <Route path="/app/profile" element={<AppPage><ProfilePage /></AppPage>} />
                <Route path="/app/integrations" element={<AppPage><IntegrationsPage /></AppPage>} />
                <Route path="/app/settings" element={<AppPage><SettingsPage /></AppPage>} />

                {/* ADMIN */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AppShell>
                        <Suspense fallback={<RouteFallback />}>
                          <AdminDashboardPage />
                        </Suspense>
                      </AppShell>
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </LearningOSProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
