"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaUserCircle, FaSignInAlt } from 'react-icons/fa';

export default function AuthHeader() {
  const [user, setUser] = useState<{ name: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Not logged in');
        return res.json();
      })
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
     return <div className="h-10 w-24 animate-pulse bg-white/10 rounded-lg"></div>;
  }

  if (user) {
    return (
      <Link
        href="/profile"
        className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-semibold shadow-sm backdrop-blur-sm"
      >
        <FaUserCircle size={18} />
        <span>{user.name.split(' ')[0]}</span>
      </Link>
    );
  }

  return (
    <div className="flex gap-2">
      <Link
        href="/login"
        className="flex items-center gap-2 px-4 py-2 bg-white text-[#2b579a] hover:bg-gray-100 rounded-lg transition-colors font-bold shadow-sm"
      >
        <FaSignInAlt size={16} />
        Log in
      </Link>
      <Link
        href="/register"
        className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-semibold backdrop-blur-sm"
      >
        Register
      </Link>
    </div>
  );
}
