import React, { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from '../pages/Home'

// Secondary pages are split into their own chunks so the homepage loads faster.
const CollegeAmbassador = lazy(() => import('../pages/CollegeAmbassador'))
const WorkFromHills = lazy(() => import('../pages/WorkFromHills'))
const InterIITCarnival = lazy(() => import('../pages/InterIITCarnival'))
const AdminLogin = lazy(() => import('../pages/AdminLogin'))

const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-900">
    <div className="h-12 w-12 animate-spin rounded-full border-4 border-sky-400/20 border-t-sky-500" />
  </div>
)

const RoutesView = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/college-ambassador" element={<CollegeAmbassador />} />
        <Route path="/work-from-hills" element={<WorkFromHills />} />
        <Route path="/inter-iit-carnival" element={<InterIITCarnival />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Suspense>
  )
}

export default RoutesView;
