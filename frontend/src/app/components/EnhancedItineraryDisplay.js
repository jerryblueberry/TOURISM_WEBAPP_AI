"use client";
import { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Navigation, 
  Mountain, 
  Home, 
  Utensils, 
  Star, 
  AlertTriangle, 
  Cloud, 
  ChevronDown, 
  ChevronUp,
  Thermometer,
  Wind,
  Sun,
  Moon,
  CloudRain,
  Snowflake,
  Zap,
  Shield,
  Award,
  Globe,
  Phone,
  Mail,
  MessageCircle,
  CheckCircle,
  XCircle,
  Download,
  Share2,
  Heart,
  Eye,
  Play,
  Camera,
  Navigation as NavIcon
} from 'lucide-react';

// Icon mapping for different categories
const iconMap = {
  // Accommodation icons
  home: '🏠',
  tent: '⛺',
  hotel: '🏨',
  lodge: '🏡',
  teahouse: '🏘️',
  
  // Meal icons
  breakfast: '🍳',
  lunch: '🍽️',
  dinner: '🍲',
  snacks: '🍪',
  water: '💧',
  
  // Highlight icons
  mountain: '🏔️',
  sunrise: '🌅',
  sunset: '🌇',
  lake: '🏞️',
  forest: '🌲',
  wildlife: '🦌',
  cultural: '🏛️',
  village: '🏘️',
  monastery: '🏯',
  bridge: '🌉',
  
  // Weather icons
  sunny: '☀️',
  cloudy: '☁️',
  rainy: '🌧️',
  snowy: '❄️',
  windy: '💨',
  
  // Difficulty icons
  easy: '🟢',
  moderate: '🟡',
  hard: '🟠',
  extreme: '🔴'
};

const getIcon = (iconKey) => {
  return iconMap[iconKey] || '📍';
};

const getWeatherIcon = (weather) => {
  if (!weather) return null;
  
  const iconMap = {
    sunny: <Sun className="w-5 h-5 text-yellow-500" />,
    cloudy: <Cloud className="w-5 h-5 text-gray-500" />,
    rainy: <CloudRain className="w-5 h-5 text-blue-500" />,
    snowy: <Snowflake className="w-5 h-5 text-blue-300" />,
    windy: <Wind className="w-5 h-5 text-gray-400" />
  };
  
  return iconMap[weather] || <Cloud className="w-5 h-5 text-gray-500" />;
};

export default function EnhancedItineraryDisplay({ itinerary = [] }) {
  const [expandedDays, setExpandedDays] = useState({});

  const toggleExpanded = (dayIndex) => {
    setExpandedDays(prev => ({
      ...prev,
      [dayIndex]: !prev[dayIndex]
    }));
  };

  if (!itinerary || itinerary.length === 0) {
    return (
      <section className="group">
        <div className="flex items-center mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform duration-300">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-4xl font-bold text-gray-900">Trek Schedule</h2>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-8">
          <div className="text-center">
            <Calendar className="w-16 h-16 text-blue-500 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Detailed Itinerary Coming Soon</h3>
            <p className="text-lg text-gray-600 mb-6">
              We're working on a comprehensive day-by-day itinerary for this trek. 
              Contact us for detailed schedule information.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="group">
      <div className="flex items-center mb-8">
        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform duration-300">
          <Calendar className="w-6 h-6 text-white" />
        </div>
        <h2 className="text-4xl font-bold text-gray-900">Day-by-Day Itinerary</h2>
      </div>
      
      <div className="space-y-6">
        {itinerary.map((day, index) => (
          <div key={day.day} className="group/day bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            {/* Day Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mr-4 group-hover/day:scale-110 transition-transform duration-300">
                  <span className="text-white font-bold text-lg">{day.day}</span>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    {day.title}
                  </h3>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                    {day.walkingTime && (
                      <span className="flex items-center bg-gray-100 px-3 py-1 rounded-full">
                        <Clock className="w-4 h-4 mr-2" />
                        {day.walkingTime}
                      </span>
                    )}
                    {day.altitude?.end && (
                      <span className="flex items-center bg-gray-100 px-3 py-1 rounded-full">
                        <Navigation className="w-4 h-4 mr-2" />
                        {day.altitude.end.toLocaleString()}m
                      </span>
                    )}
                    {day.walkingDistance && (
                      <span className="flex items-center bg-gray-100 px-3 py-1 rounded-full">
                        <MapPin className="w-4 h-4 mr-2" />
                        {day.walkingDistance}km
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => toggleExpanded(index)}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
              >
                {expandedDays[index] ? (
                  <ChevronUp className="w-5 h-5" />
                ) : (
                  <ChevronDown className="w-5 h-5" />
                )}
              </button>
            </div>
            
            {/* Day Description */}
            {day.description && (
              <p className="text-gray-700 text-lg leading-relaxed mb-6">{day.description}</p>
            )}
            
            {/* Route Information */}
            {day.location?.start && day.location?.end && (
              <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                <div className="flex items-center mb-2">
                  <MapPin className="w-5 h-5 text-blue-600 mr-2" />
                  <h4 className="font-semibold text-gray-900">Route</h4>
                </div>
                <p className="text-gray-700">
                  <span className="font-medium">{day.location.start}</span> → <span className="font-medium">{day.location.end}</span>
                </p>
              </div>
            )}
            
            {/* Distance and Elevation Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {day.walkingDistance && (
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
                  <div className="flex items-center mb-2">
                    <MapPin className="w-5 h-5 text-green-600 mr-2" />
                    <h5 className="font-semibold text-gray-900">Distance</h5>
                  </div>
                  <p className="text-2xl font-bold text-green-700">{day.walkingDistance}km</p>
                </div>
              )}
              
              {day.ascent && (
                <div className="bg-gradient-to-br from-orange-50 to-red-50 border border-orange-200 rounded-xl p-4">
                  <div className="flex items-center mb-2">
                    <Mountain className="w-5 h-5 text-orange-600 mr-2" />
                    <h5 className="font-semibold text-gray-900">Ascent</h5>
                  </div>
                  <p className="text-2xl font-bold text-orange-700">+{day.ascent}m</p>
                </div>
              )}
              
              {day.descent && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
                  <div className="flex items-center mb-2">
                    <Navigation className="w-5 h-5 text-blue-600 mr-2" />
                    <h5 className="font-semibold text-gray-900">Descent</h5>
                  </div>
                  <p className="text-2xl font-bold text-blue-700">-{day.descent}m</p>
                </div>
              )}
            </div>
            
            {/* Expanded Content */}
            {expandedDays[index] && (
              <div className="space-y-6">
                {/* Accommodation */}
                {day.accommodation && (day.accommodation.type || day.accommodation.name) && (
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <Home className="w-6 h-6 text-purple-600 mr-3" />
                      <h4 className="text-xl font-semibold text-gray-900">Accommodation</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {day.accommodation.type && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Type</p>
                          <p className="font-medium text-gray-900 capitalize">{day.accommodation.type}</p>
                        </div>
                      )}
                      {day.accommodation.name && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Name</p>
                          <p className="font-medium text-gray-900">{day.accommodation.name}</p>
                        </div>
                      )}
                      {day.accommodation.standard && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Standard</p>
                          <p className="font-medium text-gray-900 capitalize">{day.accommodation.standard}</p>
                        </div>
                      )}
                      {day.accommodation.facilities && day.accommodation.facilities.length > 0 && (
                        <div className="md:col-span-2">
                          <p className="text-sm text-gray-600 mb-2">Facilities</p>
                          <div className="flex flex-wrap gap-2">
                            {day.accommodation.facilities.map((facility, idx) => (
                              <span key={idx} className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">
                                {facility}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Meals */}
                {day.meals && (
                  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <Utensils className="w-6 h-6 text-yellow-600 mr-3" />
                      <h4 className="text-xl font-semibold text-gray-900">Meals</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {['breakfast', 'lunch', 'dinner', 'snacks'].map(meal => (
                        day.meals[meal] && (day.meals[meal].included || day.meals[meal].description) && (
                          <div key={meal} className="bg-white rounded-lg p-4 border border-yellow-200">
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-medium text-gray-900 capitalize">{meal}</h5>
                              {day.meals[meal].included && (
                                <CheckCircle className="w-5 h-5 text-green-500" />
                              )}
                            </div>
                            {day.meals[meal].description && (
                              <p className="text-sm text-gray-600">{day.meals[meal].description}</p>
                            )}
                          </div>
                        )
                      ))}
                      {day.meals.water && (day.meals.water.availability || day.meals.water.description) && (
                        <div className="bg-white rounded-lg p-4 border border-yellow-200">
                          <h5 className="font-medium text-gray-900 mb-2">Water</h5>
                          {day.meals.water.availability && (
                            <p className="text-sm text-gray-600 mb-1">
                              <strong>Availability:</strong> {day.meals.water.availability}
                            </p>
                          )}
                          {day.meals.water.description && (
                            <p className="text-sm text-gray-600">{day.meals.water.description}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Highlights */}
                {day.highlights && day.highlights.length > 0 && (
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <Star className="w-6 h-6 text-green-600 mr-3" />
                      <h4 className="text-xl font-semibold text-gray-900">Highlights</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {day.highlights.map((highlight, idx) => (
                        <div key={idx} className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="flex items-start">
                            <span className="text-2xl mr-3">{getIcon(highlight.icon)}</span>
                            <div>
                              <h5 className="font-medium text-gray-900 mb-1">{highlight.title}</h5>
                              {highlight.description && (
                                <p className="text-sm text-gray-600">{highlight.description}</p>
                              )}
                              {highlight.category && (
                                <span className="inline-block mt-2 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                                  {highlight.category}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Difficulties */}
                {day.difficulties && day.difficulties.length > 0 && (
                  <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <AlertTriangle className="w-6 h-6 text-red-600 mr-3" />
                      <h4 className="text-xl font-semibold text-gray-900">Challenges</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {day.difficulties.map((difficulty, idx) => (
                        <div key={idx} className="bg-white rounded-lg p-4 border border-red-200">
                          <div className="flex items-start">
                            <span className="text-2xl mr-3">{getIcon(difficulty.icon)}</span>
                            <div>
                              <h5 className="font-medium text-gray-900 mb-1">{difficulty.title}</h5>
                              {difficulty.description && (
                                <p className="text-sm text-gray-600">{difficulty.description}</p>
                              )}
                              {difficulty.level && (
                                <span className={`inline-block mt-2 px-2 py-1 rounded-full text-xs ${
                                  difficulty.level === 'easy' ? 'bg-green-100 text-green-800' :
                                  difficulty.level === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                                  difficulty.level === 'hard' ? 'bg-orange-100 text-orange-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {difficulty.level}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Weather */}
                {day.weather && (day.weather.temperature || day.weather.conditions) && (
                  <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <Cloud className="w-6 h-6 text-blue-600 mr-3" />
                      <h4 className="text-xl font-semibold text-gray-900">Weather</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {day.weather.temperature && (
                        <div className="bg-white rounded-lg p-4 border border-blue-200">
                          <div className="flex items-center mb-2">
                            <Thermometer className="w-5 h-5 text-blue-600 mr-2" />
                            <h5 className="font-medium text-gray-900">Temperature</h5>
                          </div>
                          <p className="text-lg font-semibold text-blue-700">{day.weather.temperature}</p>
                        </div>
                      )}
                      {day.weather.conditions && (
                        <div className="bg-white rounded-lg p-4 border border-blue-200">
                          <div className="flex items-center mb-2">
                            {getWeatherIcon(day.weather.icon)}
                            <h5 className="font-medium text-gray-900 ml-2">Conditions</h5>
                          </div>
                          <p className="text-gray-700">{day.weather.conditions}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Activities */}
                {day.activities && day.activities.length > 0 && (
                  <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <Award className="w-6 h-6 text-indigo-600 mr-3" />
                      <h4 className="text-xl font-semibold text-gray-900">Activities</h4>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {day.activities.map((activity, idx) => (
                        <span key={idx} className="bg-indigo-100 text-indigo-800 px-4 py-2 rounded-full text-sm font-medium border border-indigo-200">
                          {activity}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Notes */}
                {day.notes && (
                  <div className="bg-gradient-to-r from-gray-50 to-slate-50 border border-gray-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <MessageCircle className="w-6 h-6 text-gray-600 mr-3" />
                      <h4 className="text-xl font-semibold text-gray-900">Additional Notes</h4>
                    </div>
                    <p className="text-gray-700 leading-relaxed">{day.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
