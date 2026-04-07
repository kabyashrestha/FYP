import React from 'react'
import { Link } from 'react-router-dom'

const NoPage = () => {
  return (
    <div className="lumina-page">
      <div className="lumina-container">
        <div className="lumina-card mx-auto max-w-2xl p-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">Error 404</p>
          <h1 className="mt-2 text-4xl font-bold text-slate-900 md:text-5xl">Page not found</h1>
          <p className="mt-4 text-slate-600">
            The page you are looking for does not exist or may have been moved.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link to="/" className="rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#10B981] px-6 py-3 font-semibold text-white">
              Go Home
            </Link>
            <Link to="/venue" className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700">
              Explore Venues
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NoPage