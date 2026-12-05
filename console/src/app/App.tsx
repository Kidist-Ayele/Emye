import { createBrowserRouter, Navigate, NavLink, Outlet, RouterProvider } from 'react-router-dom'
import { currentStaff, signOut } from '@shared/api'
import Login from '../features/login/Login'
import Queue from '../features/queue/Queue'
import Chat from '../features/chat/Chat'
import CrisisAlerts from '../features/crisis-alerts/CrisisAlerts'
import PartnerInbox from '../features/partner-inbox/PartnerInbox'

function RequireStaff({ partner }: { partner?: boolean }) {
  const s = currentStaff()
  if (!s) return <Navigate to="/login" replace />
  if (partner !== undefined && (s.staff.role === 'partner') !== partner) {
    return <Navigate to={s.staff.role === 'partner' ? '/partner' : '/queue'} replace />
  }
  return (
    <>
      <nav className="row" style={{ padding: 12, gap: 16, borderBottom: '1px solid var(--lavender)' }}>
        <strong>{s.staff.displayName}</strong>
        {s.staff.role !== 'partner' && <NavLink to="/queue">Requests</NavLink>}
        {s.staff.role !== 'partner' && <NavLink to="/crisis">Crisis follow-ups</NavLink>}
        {s.staff.role === 'partner' && <NavLink to="/partner">Reports inbox</NavLink>}
        <a href="/console/login" onClick={() => signOut()} style={{ marginLeft: 'auto' }}>
          Sign out
        </a>
      </nav>
      <Outlet />
    </>
  )
}

const router = createBrowserRouter(
  [
    { path: '/login', element: <Login /> },
    {
      element: <RequireStaff partner={false} />,
      children: [
        { path: '/queue', element: <Queue /> },
        { path: '/session/:id', element: <Chat /> },
        { path: '/crisis', element: <CrisisAlerts /> },
      ],
    },
    { element: <RequireStaff partner />, children: [{ path: '/partner', element: <PartnerInbox /> }] },
    { path: '*', element: <Navigate to="/login" replace /> },
  ],
  { basename: '/console' },
)

export default function App() {
  return <RouterProvider router={router} />
}
