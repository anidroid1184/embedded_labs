import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'
import { LocaleProvider } from '@/shared/i18n'
import '@/styles/index.css'
import { StudentProvider } from '@/features/student/StudentProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <StudentProvider>
        <App />
      </StudentProvider>
    </LocaleProvider>
  </StrictMode>,
)
