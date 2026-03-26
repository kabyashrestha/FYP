import React from 'react'
import Navbar from '../components/Navbar/Navbar'
import Footer from '../components/Footer/Footer'
import { Outlet } from 'react-router-dom'
import ChatbotWidget from '../components/Chatbot/ChatbotWidget'


const Layout = () => {
  return (
    <>
    <Navbar/>
    <Outlet/>
    <Footer/>
    <ChatbotWidget/>
    </>
  )
}

export default Layout