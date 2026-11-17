
import { useState } from 'react';
import Login from './Login';
import Signup from './Signup';

function App() {
  const [currentPage, setCurrentPage] = useState('login');

  function showSignup() {
    setCurrentPage('signup');
  }

  function showLogin() {
    setCurrentPage('login');
  }

  return (
    <>
      {currentPage === 'login' ? (
        <Login onSignup={showSignup} />
      ) : (
        <Signup onSignIn={showLogin} />
      )}
    </>
  );
}

export default App;
