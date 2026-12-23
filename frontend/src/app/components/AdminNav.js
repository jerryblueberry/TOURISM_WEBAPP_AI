// @deprecated Use AdminShell in frontend/src/app/admin/layout.js for admin navigation.
"use client";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { 
  Home, 
  Globe, 
  MapPin, 
  Mountain, 
  Settings,
  Plus,
  List,
  Camera,
  LogOut,
  User
} from 'lucide-react';
import toast from 'react-hot-toast';

// Helper component for dynamic icon rendering
const DynamicIcon = ({ icon: IconComponent, className }) => {
  if (!IconComponent) return null;
  return <IconComponent className={className} />;
};

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAdmin();
  }, []);

  const fetchAdmin = async () => {
    try {
      const response = await fetch('/api/auth/me');
      const data = await response.json();
      if (data.success) {
        setAdmin(data.admin);
      }
    } catch (error) {
      console.error('Error fetching admin:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });
      const data = await response.json();
      
      if (data.success) {
        toast.success('Logged out successfully');
        router.push('/admin/login');
        router.refresh();
      } else {
        toast.error('Logout failed');
      }
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('An error occurred during logout');
      // Still redirect to login even if API call fails
      router.push('/admin/login');
      router.refresh();
    }
  };

  const navItems = [
    {
      title: "Dashboard",
      href: "/admin",
      icon: Home,
      active: pathname === "/admin"
    },
    {
      title: "Quick Start",
      href: "/admin/quick-start",
      icon: Plus,
      active: pathname === "/admin/quick-start",
      color: "text-orange-600 hover:text-orange-700 font-semibold"
    },
    {
      title: "Countries",
      href: "/admin/countries",
      icon: Globe,
      active: pathname.startsWith("/admin/countries")
    },
    {
      title: "Add Country",
      href: "/admin/countries/new",
      icon: Plus,
      active: pathname === "/admin/countries/new",
      color: "text-blue-600 hover:text-blue-700"
    },
    {
      title: "Add Region",
      href: "/admin/regions/new",
      icon: MapPin,
      active: pathname === "/admin/regions/new",
      color: "text-green-600 hover:text-green-700"
    },
    {
      title: "Add Trek",
      href: "/admin/treks/new",
      icon: Mountain,
      active: pathname === "/admin/treks/new",
      color: "text-purple-600 hover:text-purple-700"
    },
    {
      title: "Gallery",
      href: "/admin/gallery",
      icon: Camera,
      active: pathname.startsWith("/admin/gallery"),
      color: "text-indigo-600 hover:text-indigo-700"
    }
  ];

  return (
    <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo/Title */}
          <Link href="/admin" className="flex items-center space-x-2">
            <Settings className="w-6 h-6 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">Admin Panel</span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-blue-100 text-blue-700'
                    : item.color || 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <DynamicIcon icon={item.icon} className="w-4 h-4" />
                <span>{item.title}</span>
              </Link>
            ))}
          </nav>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md">
              <List className="w-5 h-5" />
            </button>
          </div>

          {/* User Info and Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {/* User Info */}
            {!isLoading && admin && (
              <div className="flex items-center space-x-2 px-3 py-2 bg-gray-50 rounded-md">
                <User className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  {admin.name || admin.email || "Admin"}
                </span>
              </div>
            )}
            
            {/* View Website Link */}
            <Link
              href="/"
              target="_blank"
              className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md text-sm font-medium transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>View Website</span>
            </Link>

            {/* Sign Out Button */}
            <button
              onClick={handleSignOut}
              className="flex items-center space-x-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-md text-sm font-medium transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
