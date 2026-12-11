import { StrictMode, lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/lib/auth-context'
import { queryClient } from '@/lib/query-client'
import { BootSkeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import '@/app/globals.css'

// Chargement différé de l'application : les écrans publics et l'espace de
// travail sont découpés en chunks, le premier rendu affiche un squelette.
const RestaurantApp = lazy(() => import('@/components/restaurant-app'))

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
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <TooltipProvider delay={260}>
            <Suspense fallback={<BootSkeleton />}>
              <AppRouter />
            </Suspense>
          </TooltipProvider>
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
