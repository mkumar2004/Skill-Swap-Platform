import { useState } from 'react'
import { BrowserRouter, Route, Routes} from 'react-router-dom'
import './App.css'
import Dashboard from './page/Dashboard'
import Login from './page/Login'
import Register from './page/Register'
import ResetPassword from './page/ResetPassword'
import ProtectedRoute from './components/auth/ProtectedRoute'
import GuestRoute from './components/auth/GuestRoute'
import IndividualDashboard from './page/portals/IndividualDashboard'
import OrganizationDashboard from './page/portals/OrganizationDashboard'
import AdminDashboard from './page/portals/AdminDashboard'

function App() {


  return (
      <BrowserRouter>

       <Routes>
         <Route path="/" element={<Dashboard/>} />
            <Route
              path='login'
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />
            <Route
              path='register'
              element={
                <GuestRoute>
                  <Register />
                </GuestRoute>
              }
            />
            <Route path='reset-password' element={<ResetPassword/>}/>
            <Route
              path='individual/dashboard'
              element={
                <ProtectedRoute allowedPortals={['INDIVIDUAL']}>
                  <IndividualDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path='organization/dashboard'
              element={
                <ProtectedRoute allowedPortals={['ORGANIZATION']}>
                  <OrganizationDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path='admin/dashboard'
              element={
                <ProtectedRoute allowedPortals={['ADMIN']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />


       </Routes>
           
      </BrowserRouter>
  )
}

export default App
