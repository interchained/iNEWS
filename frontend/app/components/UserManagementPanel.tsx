'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  username: string;
  email: string;
  role: string;
  created_at: string;
  referred_by: string | null;
}

export default function UserManagementPanel() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${getApiUrl()}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error: any) {
      console.error('Failed to load users:', error);
      if (error.response?.status !== 404) {
        console.error('Error loading users:', error.response?.data?.detail || 'Failed to load users');
      }
    } finally {
      setLoading(false);
    }
  };

  const updateRole = async (username: string, newRole: string) => {
    if (!confirm(`Update ${username}'s role to ${newRole}?`)) return;

    setUpdating(username);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${getApiUrl()}/api/admin/users/${username}/role`,
        null,
        {
          params: { new_role: newRole },
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      alert(`Successfully updated ${username}'s role to ${newRole}`);
      await loadUsers();
    } catch (error: any) {
      console.error('Failed to update role:', error);
      alert(error.response?.data?.detail || 'Failed to update role');
    } finally {
      setUpdating(null);
    }
  };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'super_admin':
        return 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-black';
      case 'moderator':
        return 'bg-gradient-to-r from-blue-500 to-blue-600 text-white';
      default:
        return 'bg-gradient-to-r from-gray-600 to-gray-700 text-white';
    }
  };

  if (loading) {
    return (
      <div className="binance-card">
        <div className="binance-card-header">
          <h2 className="text-xl font-bold">👥 User Management</h2>
        </div>
        <div className="p-6 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500 mx-auto"></div>
          <p className="text-gray-400 mt-4">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="binance-card">
      <div className="binance-card-header flex justify-between items-center">
        <h2 className="text-xl font-bold">👥 User Management</h2>
        <span className="text-sm text-gray-400">{users.length} total users</span>
      </div>

      <div className="p-6 space-y-4">
        <div className="mb-4">
          <input
            type="text"
            placeholder="🔍 Search by username or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Username</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Email</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Current Role</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Referred By</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr
                  key={user.username}
                  className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors"
                >
                  <td className="py-3 px-4">
                    <span className="font-mono text-yellow-400">{user.username}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-gray-300">{user.email}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${getRoleBadgeColor(
                        user.role
                      )}`}
                    >
                      {user.role.replace('_', ' ').toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-gray-400 text-sm">
                      {user.referred_by || '-'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <select
                        value={user.role}
                        onChange={(e) => updateRole(user.username, e.target.value)}
                        disabled={updating === user.username}
                        className="px-3 py-1.5 bg-gray-700 border border-gray-600 rounded text-white text-sm focus:border-yellow-500 focus:outline-none disabled:opacity-50 cursor-pointer"
                      >
                        <option value="operator">Operator</option>
                        <option value="moderator">Moderator</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                      {updating === user.username && (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-500"></div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="text-center py-8 text-gray-400">
            {searchTerm ? 'No users match your search' : 'No users found'}
          </div>
        )}

        <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
          <p className="text-sm text-yellow-400">
            <strong>⚠️ Note:</strong> Changing a user's role takes effect immediately. Users cannot change their own role.
          </p>
        </div>
      </div>
    </div>
  );
}
