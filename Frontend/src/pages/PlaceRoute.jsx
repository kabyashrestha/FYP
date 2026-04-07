import React from 'react'
import { Link } from 'react-router-dom'

const PlaceROute = () => {
  return (
    <div className="lumina-page">
      <div className="lumina-container">
        <div className="lumina-card mx-auto max-w-3xl p-8 text-center md:p-12">
          <p className="mb-3 inline-flex rounded-full bg-blue-100 px-4 py-1 text-sm font-semibold text-blue-700">
            Coming Soon
          </p>
          <h1 className="text-3xl font-bold text-slate-900 md:text-5xl">Explore Places with Lumina</h1>
          <p className="mt-4 text-slate-600">
            We are building a richer location discovery experience with city guides, area highlights, and smarter venue matching.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/venue"
              className="rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#10B981] px-6 py-3 font-semibold text-white shadow-lg"
            >
              Browse Venues
            </Link>
            <Link
              to="/"
              className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PlaceROute