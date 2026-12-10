import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'

function DashboardLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="w-full">
        <Outlet />
    </main>
    </div>
  )
}

export default DashboardLayout