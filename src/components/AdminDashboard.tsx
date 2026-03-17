import React, { useState, useEffect } from 'react';
import { User as UserIcon, LogOut, Users, Key, Database, ChevronRight, Search } from 'lucide-react';
import { Card, Button, Input } from './UI';
import { userService } from '../services/userService';
import { db, collection, onSnapshot, query } from '../firebase';
import { cn } from '../utils';
import { User as UserType } from '../types';

interface AdminDashboardProps {
  onLogout: () => void;
}

export const AdminDashboard = ({ onLogout }: AdminDashboardProps) => {
  const [users, setUsers] = useState<UserType[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserType));
      setUsers(data);
    });
    return () => unsubscribe();
  }, []);

  const handleResetPassword = async (userId: string) => {
    if (!newPassword) return;
    await userService.updateUserPassword(userId, newPassword);
    setEditingUserId(null);
    setNewPassword('');
    alert('Password updated successfully');
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) && u.role !== 'admin'
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-24">
      {/* Admin Header */}
      <div className="bg-white border-b border-[#DADCE0] pt-12 pb-10 px-6 relative overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="flex justify-between items-start mb-8">
            <div className="flex gap-4">
              <div className="w-12 h-12 shrink-0">
                <img 
                  src="https://i.imgur.com/J961Nv2.png" 
                  alt="MacroMetric Logo" 
                  className="w-full h-full object-contain" 
                  referrerPolicy="no-referrer" 
                />
              </div>
              <div>
                <h1 className="text-google-blue text-xs font-bold uppercase tracking-wider mb-2">Admin Console</h1>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-medium text-[#202124] tracking-tight">System Overview</span>
                </div>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-[#5F6368] hover:bg-[#F1F3F4] rounded-full transition-colors"
              title="Exit Admin"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#E8F0FE] p-6 rounded-xl border border-[#D2E3FC] flex items-center gap-4">
              <div className="w-12 h-12 bg-google-blue rounded-full flex items-center justify-center text-white">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] text-google-blue font-bold uppercase tracking-wider">Total Users</p>
                <p className="text-2xl font-bold text-[#202124]">{users.filter(u => u.role === 'user').length}</p>
              </div>
            </div>
            
            <div className="bg-[#E6F4EA] p-6 rounded-xl border border-[#CEEAD6] flex items-center gap-4">
              <div className="w-12 h-12 bg-google-green rounded-full flex items-center justify-center text-white">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] text-google-green font-bold uppercase tracking-wider">Data Points</p>
                <p className="text-2xl font-bold text-[#202124]">
                  {users.reduce((acc, u) => acc + (u.meals?.length || 0), 0)}
                </p>
              </div>
            </div>

            <div className="bg-[#FEF7E0] p-6 rounded-xl border border-[#FEEFC3] flex items-center gap-4">
              <div className="w-12 h-12 bg-google-yellow rounded-full flex items-center justify-center text-white">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] text-[#FBBC05] font-bold uppercase tracking-wider">Security</p>
                <p className="text-2xl font-bold text-[#202124]">Active</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 mt-12 space-y-8">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[#202124]">User Management</h2>
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#70757A]" />
              <Input 
                placeholder="Search users..." 
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4">
            {filteredUsers.map(user => (
              <Card key={user.id} className="p-6 border-[#DADCE0] shadow-sm hover:shadow-md transition-shadow">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-[#F1F3F4] rounded-full flex items-center justify-center text-[#5F6368] font-bold text-lg">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-medium text-[#202124]">{user.username}</h3>
                      <p className="text-xs text-[#70757A]">ID: {user.id} • Role: {user.role}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right hidden md:block">
                      <p className="text-[10px] text-[#5F6368] font-bold uppercase tracking-wider">Status</p>
                      <p className={cn(
                        "text-xs font-bold uppercase",
                        (user.status || 'active') === 'active' ? "text-google-green" : "text-google-red"
                      )}>
                        {user.status || 'active'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button 
                        onClick={async () => {
                          await userService.toggleUserStatus(user.id);
                          const data = await userService.getUsers();
                          setUsers(data);
                        }}
                        className={cn(
                          "px-4 border shadow-none",
                          (user.status || 'active') === 'active' 
                            ? "bg-white border-[#DADCE0] text-[#3C4043] hover:bg-[#F1F3F4]" 
                            : "bg-[#FCE8E6] border-[#F9D2CE] text-google-red hover:bg-[#F9D2CE]"
                        )}
                      >
                        {(user.status || 'active') === 'active' ? 'Pause' : 'Resume'}
                      </Button>

                      <Button 
                        onClick={async () => {
                          if (confirm(`Are you sure you want to delete ${user.username}?`)) {
                            await userService.deleteUser(user.id);
                            const data = await userService.getUsers();
                            setUsers(data);
                          }
                        }}
                        className="px-4 bg-white border border-google-red text-google-red hover:bg-google-red hover:text-white shadow-none"
                      >
                        Delete
                      </Button>

                      {editingUserId === user.id ? (
                        <div className="flex gap-2">
                          <Input 
                            type="password" 
                            placeholder="New password" 
                            className="w-32"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                          />
                          <Button onClick={() => handleResetPassword(user.id)} className="px-4">Save</Button>
                          <Button onClick={() => setEditingUserId(null)} className="px-4 bg-[#F1F3F4] text-[#3C4043] hover:bg-[#DADCE0]">Cancel</Button>
                        </div>
                      ) : (
                        <Button 
                          onClick={() => setEditingUserId(user.id)}
                          className="bg-white border border-[#DADCE0] text-[#3C4043] hover:bg-[#F1F3F4] shadow-none"
                        >
                          Reset Password
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {user.profile && (
                  <div className="mt-6 pt-6 border-t border-[#F1F3F4] grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-[9px] text-[#70757A] font-bold uppercase tracking-wider">Weight</p>
                      <p className="text-xs font-medium text-[#202124]">{user.profile.weight} kg</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#70757A] font-bold uppercase tracking-wider">Goal</p>
                      <p className="text-xs font-medium text-[#202124] capitalize">{user.profile.primaryGoal}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#70757A] font-bold uppercase tracking-wider">Conditions</p>
                      <p className="text-xs font-medium text-[#202124]">
                        {user.profile.medicalConditions?.join(', ') || 'None'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#70757A] font-bold uppercase tracking-wider">BMI</p>
                      <p className="text-xs font-medium text-[#202124]">
                        {(user.profile.weight / ((user.profile.height / 100) ** 2)).toFixed(1)}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            ))}

            {filteredUsers.length === 0 && (
              <div className="text-center py-20 bg-white rounded-lg border border-[#DADCE0] border-dashed">
                <Users className="w-12 h-12 text-[#DADCE0] mx-auto mb-4" />
                <p className="text-[#70757A] text-sm">No users found matching your search.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
