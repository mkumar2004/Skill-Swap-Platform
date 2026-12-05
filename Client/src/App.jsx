import { useState } from 'react'
import { BrowserRouter, Route, Routes} from 'react-router-dom'
import './App.css'
import Dashboard from './page/Dashboard'
import Login from './page/Login'
import Register from './page/Register'

function App() {


  return (
      <BrowserRouter>

       <Routes>
         <Route path="/" element={<Dashboard/>} />
            <Route path='login' element={<Login/>}/>
            <Route path='register' element={<Register/>}/>


       </Routes>
           
      </BrowserRouter>
  )
}

export default App
