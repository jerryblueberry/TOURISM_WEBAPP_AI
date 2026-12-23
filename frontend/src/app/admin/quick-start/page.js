"use client";
import Link from 'next/link';
import { 
  Globe, 
  MapPin, 
  Mountain, 
  Plus,
  List,
  ArrowRight,
  CheckCircle
} from 'lucide-react';

export default function QuickStartPage() {
  const steps = [
    {
      step: 1,
      title: "Add Your First Country",
      description: "Start by adding a trekking destination country like Nepal, Bhutan, or Tibet",
      href: "/admin/countries/new",
      icon: Globe,
      color: "bg-blue-500 hover:bg-blue-600",
      buttonText: "Add Country",
      completed: false
    },
    {
      step: 2,
      title: "Create Regions",
      description: "Add regions within your countries (e.g., Everest Region, Annapurna Region)",
      href: "/admin/regions/new",
      icon: MapPin,
      color: "bg-green-500 hover:bg-green-600",
      buttonText: "Add Region",
      completed: false
    },
    {
      step: 3,
      title: "Build Trek Packages",
      description: "Create detailed trek packages with itineraries, pricing, and images",
      href: "/admin/treks/new",
      icon: Mountain,
      color: "bg-purple-500 hover:bg-purple-600",
      buttonText: "Add Trek",
      completed: false
    }
  ];

  const quickLinks = [
    {
      title: "View All Countries",
      href: "/admin/countries",
      icon: List,
      description: "Manage existing countries"
    },
    {
      title: "Dashboard",
      href: "/admin",
      icon: CheckCircle,
      description: "View statistics and overview"
    }
  ];

  return (
    <div className="mx-auto max-w-4xl">
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🚀 Quick Start Guide
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Get your trekking website up and running in 3 simple steps. 
            Start by adding your first destination country!
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-8 mb-12">
          {steps.map((step) => (
            <div key={step.step} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                        <span className="text-lg font-bold text-gray-700">{step.step}</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {step.title}
                      </h3>
                      <p className="text-gray-600 mb-4">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex-shrink-0 ml-4">
                    <step.icon className="w-8 h-8 text-gray-400" />
                  </div>
                </div>
                
                <div className="mt-6 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {step.completed ? (
                      <div className="flex items-center space-x-2 text-green-600">
                        <CheckCircle className="w-5 h-5" />
                        <span className="text-sm font-medium">Completed</span>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">Not started</span>
                    )}
                  </div>
                  
                  <Link
                    href={step.href}
                    className={`inline-flex items-center space-x-2 px-6 py-3 ${step.color} text-white rounded-lg font-semibold transition-colors shadow-sm`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{step.buttonText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Links */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Links</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <link.icon className="w-5 h-5 text-gray-600" />
                <div>
                  <div className="font-medium text-gray-900">{link.title}</div>
                  <div className="text-sm text-gray-600">{link.description}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 ml-auto" />
              </Link>
            ))}
          </div>
        </div>

        {/* Help Section */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            📖 Need Help?
          </h3>
          <p className="text-blue-800 mb-4">
            Follow the steps above in order. Each step builds on the previous one to create a complete trekking website.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong className="text-blue-900">Step 1:</strong>
              <span className="text-blue-800"> Countries are the main destinations (Nepal, Bhutan, etc.)</span>
            </div>
            <div>
              <strong className="text-blue-900">Step 2:</strong>
              <span className="text-blue-800"> Regions are areas within countries (Everest, Annapurna, etc.)</span>
            </div>
            <div>
              <strong className="text-blue-900">Step 3:</strong>
              <span className="text-blue-800"> Treks are specific packages within regions</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
