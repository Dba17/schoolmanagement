import React from 'react'
import {BrowserRouter, Route, Routes, Link} from 'react-router-dom'
import Dashbord from '../Components/Dashbord/Dash'
import Reg from '../Components/Registration/Reg'
import Login from '../Components/login/Login'


function home() {
  return (
    <BrowserRouter >
        <nav className='nav'>
            <Link to='/'>Dashboard</Link>
            <Link to='/register'>Register</Link>
            <Link to='/login'>Login</Link>
        </nav>
        <Routes>
            <Route path='/' element={<Dashbord/>}/>
            <Route path='/register' element={<Reg/>}/>
            <Route path='/login' element={<Login/>}/>
        </Routes>
    </BrowserRouter>
    
  )
}

export default home

