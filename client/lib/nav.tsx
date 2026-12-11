import * as React from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'

export function usePathname() {
  return useLocation().pathname
}

/** Query string de la route courante (inclut le `?`), via l'état du routeur. */
export function useSearch() {
  return useLocation().search
}

export function useRouter() {
  const navigate = useNavigate()
  return {
    push: (to: string) => navigate(to),
    replace: (to: string) => navigate(to, { replace: true }),
    back: () => navigate(-1),
  }
}

type LinkProps = Omit<React.ComponentProps<typeof RouterLink>, "to" | "children" | "className"> & {
  href: string
  children: React.ReactNode
  className?: string
}

export function Link({ href, children, className, ...props }: LinkProps) {
  return (
    <RouterLink to={href} className={className} {...props}>
      {children}
    </RouterLink>
  )
}
