import React from 'react'
import { Link } from 'react-router-dom'

const Blog = () => {
  const posts = [
    {
      title: "How to Choose the Perfect Venue for Your Event",
      description: "A practical checklist for weddings, corporate gatherings, and private celebrations.",
      date: "April 2026",
      readTime: "5 min read",
    },
    {
      title: "Budget-Friendly Event Planning Without Compromise",
      description: "Smart ways to optimize venue, food, and decoration costs while keeping quality high.",
      date: "March 2026",
      readTime: "4 min read",
    },
    {
      title: "Top Venue Features Guests Actually Notice",
      description: "From parking and accessibility to ambience and menu options, here is what matters most.",
      date: "March 2026",
      readTime: "6 min read",
    },
  ];

  return (
    <div className="lumina-page">
      <div className="lumina-container">
        <div className="mb-10 text-center">
          <p className="mb-3 inline-flex rounded-full bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-700">
            Lumina Insights
          </p>
          <h1 className="lumina-title">Venue Planning Blog</h1>
          <p className="mx-auto mt-4 max-w-2xl text-slate-600">
            Helpful guides, planning tips, and event inspiration for hosts and vendors.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <article key={post.title} className="lumina-card p-6 transition-all hover:-translate-y-1 hover:shadow-2xl">
              <p className="text-sm font-medium text-slate-500">{post.date} · {post.readTime}</p>
              <h2 className="mt-3 text-xl font-bold text-slate-900">{post.title}</h2>
              <p className="mt-3 text-slate-600">{post.description}</p>
              <button
                type="button"
                className="mt-5 inline-flex rounded-lg bg-gradient-to-r from-[#1E40AF] to-[#10B981] px-4 py-2 text-sm font-semibold text-white"
              >
                Read Article
              </button>
            </article>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link to="/venue" className="text-sm font-semibold text-[#1E40AF] hover:underline">
            Explore venues instead →
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Blog