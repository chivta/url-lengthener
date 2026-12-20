import { BrowserRouter, Route, Routes } from 'react-router-dom'
import LengthenPage from './pages/ShortenPage'
import RedirectPage from './pages/RedirectPage'
import AuthCallbackPage from './pages/AuthCallbackPage'
import { AUTH_CALLBACK_PATH } from './constants/auth'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LengthenPage />} />
        <Route path={AUTH_CALLBACK_PATH} element={<AuthCallbackPage />} />
        <Route path="/:slug" element={<RedirectPage />} />
      </Routes>
    </BrowserRouter>
  )
}
