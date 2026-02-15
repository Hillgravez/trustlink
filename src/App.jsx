import React, { useState, useEffect } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import Dashboard from './components/Dashboard'
import LoginModal from './components/LoginModal'
import { api } from './services/api'

function App() {
  const [user, setUser] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [stats, setStats] = useState({ founders: 0, workers: 0, projects: 0 })

  useEffect(() => {
    const storedUser = localStorage.getItem('trusthire_user')
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const data = await api.get('/api/stats')
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const handleLogin = (userData) => {
    setUser(userData)
    localStorage.setItem('trusthire_user', JSON.stringify(userData))
    setShowLogin(false)
  }

  const handleLogout = () => {
    setUser(null)
    localStorage.removeItem('trusthire_user')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        user={user} 
        onLoginClick={() => setShowLogin(true)} 
        onLogout={handleLogout}
      />
      
      {!user ? (
        <Hero stats={stats} onGetStarted={() => setShowLogin(true)} />
      ) : (
        <Dashboard user={user} />
      )}

      {showLogin && (
        <LoginModal 
          onClose={() => setShowLogin(false)} 
          onLogin={handleLogin}
        />
      )}
    </div>
  )
}

export default App