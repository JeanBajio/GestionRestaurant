import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/lib/auth-context'
import RestaurantApp from '@/components/restaurant-app'
import '@/app/globals.css'

const routes = [
  '/connexion',
  '/inscription',
  '/en-attente',
  '/reinitialiser',
  '/tableau-de-bord',
  '/salle',
  '/cuisine',
  '/caisse',
  '/historique',
  '/recettes',
  '/admin/carte',
  '/admin/tables',
  '/admin/personnel',
  '/admin/journal',
  '/recu/:id',
]

function AppRouter() {
  return (
    <Routes>
      {routes.map((path) => (
        <Route key={path} path={path} element={<RestaurantApp />} />
      ))}
      <Route path="*" element={<RestaurantApp />} />
    </Routes>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppRouter />
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
