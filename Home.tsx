import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import Sidebar from "@/components/Sidebar";
import ChatArea from "@/components/ChatArea";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { MessageCircle, Moon, Sun, Bell, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ProfileModal from "@/components/ProfileModal";
import FriendRequestsModal from "@/components/FriendRequestsModal";

export default function Home() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showFriendRequests, setShowFriendRequests] = useState(false);

  if (!user) return null;

  return (
    <div className="h-screen flex flex-col bg-light-bg dark:bg-dark-bg">
      {/* Header */}
      <header className="bg-white dark:bg-dark-secondary border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <MessageCircle className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-xl font-bold text-light-text dark:text-dark-text">ChatHub</h1>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <Button
            variant="ghost"
            size="sm"
            className="relative"
            onClick={() => setShowFriendRequests(true)}
          >
            <Bell className="w-4 h-4" />
          </Button>
          
          {/* Theme Toggle */}
          <Button variant="ghost" size="sm" onClick={toggleTheme}>
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </Button>
          
          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center space-x-2 px-2">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.displayName || 'User'} />
                  <AvatarFallback>
                    {user?.displayName?.slice(0, 2).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium hidden md:block">{user?.displayName}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setShowProfile(true)}>
                Profile Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => window.location.href = '/api/logout'}>
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar 
          selectedChatId={selectedChatId}
          onSelectChat={setSelectedChatId}
        />
        <ChatArea chatId={selectedChatId} />
      </div>

      {/* Modals */}
      <ProfileModal 
        open={showProfile} 
        onOpenChange={setShowProfile}
      />
      <FriendRequestsModal 
        open={showFriendRequests} 
        onOpenChange={setShowFriendRequests}
      />
    </div>
  );
}
