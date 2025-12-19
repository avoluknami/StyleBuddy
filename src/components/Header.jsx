// Header.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBagIcon,
  UserIcon,
  MagnifyingGlassIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import AuthModal from './ AuthModal';
import UserProfile from './UserProfile';

const Header = () => {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

useEffect(() => {
  const handleAuth = async () => {
    await checkAuthStatus();
    setIsAuthModalOpen(false);  
    setIsProfileOpen(true);      
  };

  handleAuth();
  window.addEventListener('authChange', handleAuth);

  return () => {
    window.removeEventListener('authChange', handleAuth);
  };
}, []);

const checkAuthStatus = async () => {
  const token = localStorage.getItem('token');

  if (!token) {
    setIsAuthenticated(false);
    setUser(null);
    return;
  }

  try {
    const res = await fetch('http://localhost:5000/api/me', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!res.ok) {
      // НЕ КРАШИМ ПРИЛОЖЕНИЕ
      localStorage.removeItem('token');
      setUser(null);
      return;
    }
    const data = await res.json();

    setIsAuthenticated(true);
    setUser(data.user); // 🔥 ВАЖНО

  } catch (err) {
    console.error('Auth error:', err);
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem('token');
  }
};
  const handleUserClick = () => {
    if (isAuthenticated) {
      setIsProfileOpen(true);
    } else {
      setIsAuthModalOpen(true);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-sm">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-2">
              <div className="p-2 bg-gradient-to-r from-purple-600 to-pink-500 rounded-lg">
                <SparklesIcon className="h-6 w-6 text-white"/>
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
                StyleBuddy
              </span>
            </Link>

            {/* Навигация */}
            <nav className="hidden md:flex items-center space-x-8">
              <Link to="/catalog" className="text-gray-700 hover:text-purple-600 transition">Каталог</Link>
              <Link to="/new" className="text-gray-700 hover:text-purple-600 transition">Новинки</Link>
              <Link to="/brands" className="text-gray-700 hover:text-purple-600 transition">Бренды</Link>
              <Link to="/styles" className="text-gray-700 hover:text-purple-600 transition">Стили</Link>
              <Link to="/sale" className="text-gray-700 hover:text-purple-600 transition">Распродажа</Link>
            </nav>

            {/* Иконки действий */}
            <div className="flex items-center space-x-4">
              <button className="p-2 hover:bg-gray-100 rounded-full">
                <MagnifyingGlassIcon className="h-6 w-6 text-gray-700"/>
              </button>
              <button className="p-2 hover:bg-gray-100 rounded-full relative">
                <ShoppingBagIcon className="h-6 w-6 text-gray-700"/>
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  3
                </span>
              </button>
              <button 
                onClick={handleUserClick}
                className="p-2 hover:bg-gray-100 rounded-full flex items-center space-x-2"
              >
                <UserIcon className="h-6 w-6 text-gray-700"/>
                {isAuthenticated && user && (
                  <span className="hidden md:inline text-sm font-medium">
                  Привет, {user?.name?.split(' ')?.[0] || 'пользователь'}

                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Модальное окно авторизации */}
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* Модальное окно профиля */}
      {isAuthenticated && (
        <UserProfile 
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
        />
      )}
    </>
  );
};

export default Header;