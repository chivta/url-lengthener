import { BrowserRouter, Route, Routes } from 'react-router-dom'
import LengthenPage from './pages/ShortenPage'
import RedirectPage from './pages/RedirectPage'
import MyLinksPage from './pages/MyLinksPage'
import Header from './components/Header'
import NotFoundPage from './pages/NotFoundPage'
import AuthCallbackPage from './pages/AuthCallbackPage'
import { AUTH_CALLBACK_PATH } from './constants/auth'

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<LengthenPage />} />
        <Route path={AUTH_CALLBACK_PATH} element={<AuthCallbackPage />} />
        <Route path="/my" element={<MyLinksPage />} />
        <Route path="/not-found" element={<NotFoundPage />} />
        <Route path="/:slug" element={<RedirectPage />} />
      </Routes>
    </BrowserRouter>
  )
}
