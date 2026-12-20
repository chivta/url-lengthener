import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { consumeReturnPath } from '../lib/zitadelAuth'

export default function AuthCallbackPage() {
  const { handleCallback } = useAuth()
  const navigate = useNavigate()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    handleCallback().finally(() => navigate(consumeReturnPath(), { replace: true }))
  }, [handleCallback, navigate])

  return null
}
