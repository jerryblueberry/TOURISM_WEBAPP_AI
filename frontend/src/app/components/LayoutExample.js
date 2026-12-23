"use client";
import EnhancedDynamicNavbar from './EnhancedDynamicNavbar';

export default function LayoutExample({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <EnhancedDynamicNavbar />
      <main className="pt-0">
        {children}
      </main>
    </div>
  );
}
