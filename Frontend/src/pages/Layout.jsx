import React from 'react'
import Navbar from '../components/Navbar/Navbar'
import Footer from '../components/Footer/Footer'
import { Outlet } from 'react-router-dom'
import ChatbotWidget from '../components/Chatbot/ChatbotWidget'


const Layout = () => {
  return (
    <>
      <Navbar />
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 top-24 h-72 w-72 rounded-full bg-emerald-200/50 blur-3xl" />
        <Outlet />
      </div>
      <Footer />
      <ChatbotWidget />
    </>
  )
}

export default Layout