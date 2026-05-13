"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FaUserCircle, FaSignOutAlt, FaChartLine } from 'react-icons/fa';

export default function ProfilePage() {
  const router = useRouter();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [user, setUser] = useState<any>(null);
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
        // Redirect to login if not authenticated
        router.push('/login');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#2b579a] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#2b579a] font-semibold text-lg">Loading profile…</p>
        </div>
      </div>
    );
  }

  if (!user) return null; // Component will unmount due to router push

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      <header className="bg-gradient-to-br from-[#1a3a6b] via-[#2b579a] to-[#2563eb] text-white shadow-md p-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <FaUserCircle size={48} className="text-white/80" />
            <div>
              <h1 className="text-2xl font-black">{user.name}</h1>
              <p className="text-blue-200 text-sm">{user.email} • {user.role}</p>
            </div>
          </div>
          <div className="flex gap-3">
             <Link href="/" className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold transition-colors">
              Home
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-red-500/80 rounded-lg text-sm font-semibold transition-colors"
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 mt-6 space-y-6">
        <section className="bg-white rounded-2xl shadow-sm border border-[#dee2e6] p-6">
          <h2 className="text-xl font-bold flex items-center gap-2 mb-4 text-gray-800">
            <FaChartLine className="text-[#2b579a]" /> Exam History
          </h2>
          <div className="text-center py-10 text-gray-500">
            <p className="mb-2">You haven't taken any mock tests yet.</p>
            <Link href="/" className="text-[#2b579a] font-semibold hover:underline">
              Take a mock test now
            </Link>
          </div>
          {/* Future: map over test attempts here */}
        </section>
      </main>
    </div>
  );
}
