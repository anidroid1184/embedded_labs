import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppHeader } from './AppHeader'
import { ArcadePage } from '@/features/arcade/ArcadePage'
import { HomePage } from '@/features/course/HomePage'
import { LibraryPage } from '@/features/course/LibraryPage'
import { GlossaryPage } from '@/features/glossary/GlossaryPage'
import { ReviewPage } from '@/features/review/ReviewPage'
import { RewardToasts } from '@/features/game/RewardToasts'
import { LabPage } from '@/features/lab/LabPage'
import { LessonPage } from '@/features/lesson/LessonPage'
import { ProfilePage } from '@/features/student/ProfilePage'

const routerBasename =
  import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

export default function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <AppHeader />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/lessons/:slug" element={<LessonPage />} />
        <Route path="/lab" element={<LabPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route path="/arcade" element={<ArcadePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <RewardToasts />
    </BrowserRouter>
  )
}
