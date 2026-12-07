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
import { HomeCommandCenterPage } from './pages/HomeCommandCenterPage';
import { MyLearningPage } from './pages/MyLearningPage';
import { TutorPage } from './pages/TutorPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { LearningPathsPage } from './pages/LearningPathsPage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { SubjectLibraryPage } from './pages/SubjectLibraryPage';
import { InteractiveLessonsPage } from './pages/InteractiveLessonsPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { NotesPage } from './pages/NotesPage';
import { QuizPage } from './pages/QuizPage';
import { MockExamsPage } from './pages/MockExamsPage';
import { ChallengesPage } from './pages/ChallengesPage';
import { MistakeNotebookPage } from './pages/MistakeNotebookPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { KnowledgeMapPage } from './pages/KnowledgeMapPage';
import { LearningGapsPage } from './pages/LearningGapsPage';
import { StudyPlanPage } from './pages/StudyPlanPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { StudyGroupsPage } from './pages/StudyGroupsPage';
import { ProfilePage } from './pages/ProfilePage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AppPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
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
                        <AdminDashboardPage />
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
