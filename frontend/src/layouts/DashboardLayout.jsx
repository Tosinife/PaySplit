import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'

function DashboardLayout() {
  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#111827]">
      <Navbar />
      <main className="w-full pb-24 sm:pb-10">
        <Outlet />
      </main>
    </div>
  )
}

export default DashboardLayout