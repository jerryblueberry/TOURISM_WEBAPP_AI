'use client';

import ScrollAnimationHandler from './ScrollAnimationHandler';

export default function WhyChooseUsSection() {
  return (
    <section className="relative py-12 md:py-16 lg:py-20 overflow-hidden bg-gradient-to-b from-orange-50 via-amber-50 via-yellow-50 to-white pb-8 md:pb-12 lg:pb-16 min-h-[500px] md:min-h-[550px] lg:min-h-[600px]" id="why-trek-section" suppressHydrationWarning style={{ marginBottom: '-8px' }}>
      {/* Natural Light Scattering - Spreads Across Entire Section */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Main Sun Light Source - Top Center */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] md:w-[1000px] md:h-[1000px] lg:w-[1200px] lg:h-[1200px]">
          <div className="absolute inset-0 bg-radial-gradient from-yellow-200/40 via-orange-200/30 via-amber-200/25 to-transparent rounded-full blur-3xl" 
            style={{
              background: 'radial-gradient(circle, rgba(255, 232, 124, 0.4) 0%, rgba(255, 179, 71, 0.3) 25%, rgba(255, 193, 7, 0.25) 50%, transparent 100%)'
            }}
          />
        </div>
        
        {/* Secondary Light Scattering - Left Side */}
        <div className="absolute top-1/4 left-0 w-[600px] h-[600px] md:w-[700px] md:h-[700px]">
          <div className="absolute inset-0 bg-radial-gradient from-amber-200/25 via-yellow-200/20 to-transparent rounded-full blur-2xl"
            style={{
              background: 'radial-gradient(circle, rgba(255, 193, 7, 0.25) 0%, rgba(255, 224, 130, 0.2) 40%, transparent 80%)'
            }}
          />
        </div>
        
        {/* Secondary Light Scattering - Right Side */}
        <div className="absolute top-1/4 right-0 w-[600px] h-[600px] md:w-[700px] md:h-[700px]">
          <div className="absolute inset-0 bg-radial-gradient from-orange-200/25 via-amber-200/20 to-transparent rounded-full blur-2xl"
            style={{
              background: 'radial-gradient(circle, rgba(255, 152, 0, 0.25) 0%, rgba(255, 193, 7, 0.2) 40%, transparent 80%)'
            }}
          />
      </div>

        {/* Bottom Light Scattering - Reaches Cards Area */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 w-[900px] h-[900px] md:w-[1100px] md:h-[1100px]">
          <div className="absolute inset-0 bg-radial-gradient from-yellow-100/20 via-amber-100/15 to-emerald-100/10 rounded-full blur-3xl"
            style={{
              background: 'radial-gradient(circle, rgba(255, 224, 130, 0.2) 0%, rgba(255, 193, 7, 0.15) 30%, rgba(16, 185, 129, 0.1) 60%, transparent 100%)'
            }}
          />
        </div>
        
        {/* Subtle Light Rays - Natural Scattering Effect */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-yellow-300/20 via-transparent to-transparent blur-sm" />
          <div className="absolute top-0 left-1/2 w-px h-full bg-gradient-to-b from-orange-300/25 via-transparent to-transparent blur-sm" />
          <div className="absolute top-0 left-3/4 w-px h-full bg-gradient-to-b from-amber-300/20 via-transparent to-transparent blur-sm" />
          <div className="absolute top-0 left-1/3 w-px h-full bg-gradient-to-b from-yellow-200/15 via-transparent to-transparent blur-sm" />
          <div className="absolute top-0 left-2/3 w-px h-full bg-gradient-to-b from-orange-200/15 via-transparent to-transparent blur-sm" />
        </div>
      </div>
      
      {/* Sunrise Sky Gradient Background - Blends with Mountains */}
      <div className="absolute inset-0 bg-gradient-to-b from-orange-100/60 via-amber-100/50 via-yellow-100/40 to-emerald-100/30 pointer-events-none" />

      {/* Enhanced Floating Clouds - More Appealing */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Large Cloud - Left */}
        <div className="absolute top-16 left-8 w-48 h-24 bg-white/75 rounded-full blur-2xl animate-[float_25s_ease-in-out_infinite] opacity-40" 
          style={{ boxShadow: '0 0 60px rgba(255, 255, 255, 0.3)' }}
        />
        <div className="absolute top-20 left-12 w-36 h-20 bg-white/70 rounded-full blur-xl animate-[float_25s_ease-in-out_infinite] opacity-35" />
        
        {/* Medium Cloud - Right */}
        <div className="absolute top-24 right-16 w-56 h-28 bg-white/70 rounded-full blur-2xl animate-[float_30s_ease-in-out_infinite_reverse] opacity-40"
          style={{ boxShadow: '0 0 50px rgba(255, 255, 255, 0.25)' }}
        />
        <div className="absolute top-28 right-20 w-40 h-22 bg-white/65 rounded-full blur-xl animate-[float_30s_ease-in-out_infinite_reverse] opacity-30" />
        
        {/* Small Cloud - Center */}
        <div className="absolute top-32 left-1/3 w-40 h-20 bg-white/75 rounded-full blur-xl animate-[float_28s_ease-in-out_infinite] opacity-35" />
        <div className="absolute top-36 left-[35%] w-32 h-16 bg-white/70 rounded-full blur-lg animate-[float_28s_ease-in-out_infinite] opacity-30" />
        
        {/* Distant Cloud - Far Right */}
        <div className="absolute top-12 right-1/4 w-44 h-22 bg-white/60 rounded-full blur-2xl animate-[float_35s_ease-in-out_infinite] opacity-30" />
      </div>

      {/* Realistic Himalayan Mountain Range SVG - Complete Snowy Range with Green Hills Transition - Enhanced Visibility */}
      <div className="svg-mountain-container absolute bottom-0 left-0 right-0 h-64 md:h-80 lg:h-[32rem] xl:h-[36rem] pointer-events-none z-[1] opacity-0 translate-y-8 transition-all duration-[1500ms] ease-out">
        <svg
          className="w-full h-full"
          viewBox="0 0 1440 600"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Premium Mature Sunrise Sky Glow */}
            <radialGradient id="realisticSkyGlow" cx="50%" cy="20%">
              <stop offset="0%" stopColor="#FFE87C" stopOpacity="0.75" />
              <stop offset="20%" stopColor="#FFB347" stopOpacity="0.6" />
              <stop offset="40%" stopColor="#FF8C42" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#FF6B35" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#FFA500" stopOpacity="0" />
            </radialGradient>
            
            {/* Realistic Sun - Natural Appearance */}
            <radialGradient id="realisticSun" cx="50%" cy="50%">
              <stop offset="0%" stopColor="#FFF8DC" stopOpacity="1" />
              <stop offset="25%" stopColor="#FFE87C" stopOpacity="0.98" />
              <stop offset="50%" stopColor="#FFB347" stopOpacity="0.95" />
              <stop offset="75%" stopColor="#FF8C42" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FF6B35" stopOpacity="0.8" />
            </radialGradient>
            
            {/* Sun Halo - Enhanced Atmospheric Effect with Better Border */}
            <radialGradient id="sunHalo" cx="50%" cy="50%">
              <stop offset="0%" stopColor="#FFF8DC" stopOpacity="0.5" />
              <stop offset="15%" stopColor="#FFE87C" stopOpacity="0.45" />
              <stop offset="30%" stopColor="#FFB347" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#FF8C42" stopOpacity="0.25" />
              <stop offset="70%" stopColor="#FF6B35" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#FFA500" stopOpacity="0" />
            </radialGradient>
            
            {/* Sun Outer Glow - Realistic Border Effect */}
            <radialGradient id="sunOuterGlow" cx="50%" cy="50%">
              <stop offset="0%" stopColor="#FFE87C" stopOpacity="0.6" />
              <stop offset="20%" stopColor="#FFB347" stopOpacity="0.4" />
              <stop offset="40%" stopColor="#FF8C42" stopOpacity="0.25" />
              <stop offset="60%" stopColor="#FF6B35" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#FFA500" stopOpacity="0" />
            </radialGradient>
            
            {/* Premium Mature Mountain Rock - Enhanced Depth */}
            <linearGradient id="mountainRock" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-slate-soft-rgb, 44 62 80))" stopOpacity="0.9" />
              <stop offset="30%" stopColor="rgb(var(--brand-slate-light-rgb, 52 73 94))" stopOpacity="0.85" />
              <stop offset="60%" stopColor="rgb(var(--brand-slate-soft-rgb, 44 62 80))" stopOpacity="0.8" />
              <stop offset="100%" stopColor="rgb(var(--brand-slate-deep-rgb, 26 37 47))" stopOpacity="0.75" />
            </linearGradient>
            
            {/* Mountain Shadow - Depth */}
            <linearGradient id="mountainShadow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-slate-deep-rgb, 26 37 47))" stopOpacity="0.6" />
              <stop offset="50%" stopColor="rgb(var(--brand-slate-soft-rgb, 44 62 80))" stopOpacity="0.5" />
              <stop offset="100%" stopColor="rgb(var(--brand-slate-light-rgb, 52 73 94))" stopOpacity="0.4" />
            </linearGradient>
            
            {/* Realistic Snow - Natural White with Highlights */}
            <linearGradient id="realisticSnow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="20%" stopColor="#FFF8F0" stopOpacity="0.98" />
              <stop offset="40%" stopColor="#FFE87C" stopOpacity="0.15" />
              <stop offset="60%" stopColor="#F5F5F5" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#E8E8E8" stopOpacity="0.9" />
            </linearGradient>
            
            {/* Snow Reflection - Sunrise Glow */}
            <linearGradient id="snowReflection" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFE87C" stopOpacity="0.5" />
              <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FFE87C" stopOpacity="0.5" />
            </linearGradient>
            
            {/* Mountain Texture - Subtle Detail */}
            <pattern id="mountainTexture" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
              <rect width="20" height="20" fill="rgb(var(--brand-slate-soft-rgb, 44 62 80))" opacity="0.05" />
              <path d="M0 10 L10 5 L20 10" stroke="rgb(var(--brand-slate-light-rgb, 52 73 94))" strokeWidth="0.5" opacity="0.1" fill="none" />
            </pattern>
            
            {/* Green Hill Gradients - For Transition Hills Matching CTA Section */}
            <linearGradient id="whyChooseHillGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.95" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.90" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="whyChooseForestGreen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.98" />
              <stop offset="40%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.95" />
              <stop offset="80%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.92" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="whyChooseForestDark" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.96" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.93" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.90" />
            </linearGradient>
            <linearGradient id="whyChooseRidgeShadow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0A1F03" stopOpacity="0.65" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="whyChooseRidgeHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.55" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.35" />
            </linearGradient>
            <linearGradient id="whyChooseHillSideShadowLeft" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.45" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.25" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="whyChooseHillSideHighlightRight" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.15" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.30" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.40" />
            </linearGradient>
            <linearGradient id="whyChooseSnowToGreenTransition" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="5%" stopColor="#F8F8F8" stopOpacity="0.98" />
              <stop offset="10%" stopColor="#F0F0F0" stopOpacity="0.95" />
              <stop offset="15%" stopColor="#E8E8E8" stopOpacity="0.92" />
              <stop offset="20%" stopColor="#D0D0D0" stopOpacity="0.88" />
              <stop offset="25%" stopColor="#A0A0A0" stopOpacity="0.85" />
              <stop offset="30%" stopColor="#708090" stopOpacity="0.82" />
              <stop offset="35%" stopColor="#556B2F" stopOpacity="0.80" />
              <stop offset="40%" stopColor="#4A5A3F" stopOpacity="0.78" />
              <stop offset="45%" stopColor="#3C4A35" stopOpacity="0.75" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.85" />
              <stop offset="65%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.90" />
              <stop offset="80%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.93" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="hillShadow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.5" />
              <stop offset="30%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.4" />
              <stop offset="70%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.25" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.15" />
            </linearGradient>
            
          </defs>
          
          {/* Sky Glow Background */}
          <rect width="1440" height="600" fill="url(#realisticSkyGlow)" />
          
          {/* Realistic Rising Sun from East - Partially Hidden Behind Mountains */}
          <g className="sunrise-group" style={{ transform: 'translateY(200px)', opacity: '0', transition: 'transform 2.5s ease-out 0.8s, opacity 2.5s ease-out 0.8s' }}>
            {/* Outer Glow Layer - Creates Realistic Border */}
            <circle cx="1240" cy="280" r="180" fill="url(#sunOuterGlow)" opacity="0.7">
              <animate attributeName="r" values="180;195;180" dur="10s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.6;0.8;0.6" dur="10s" repeatCount="indefinite" />
            </circle>
            
            {/* Sun Halo - Atmospheric Glow with Better Border */}
            <circle cx="1240" cy="280" r="150" fill="url(#sunHalo)" opacity="0.65">
              <animate attributeName="r" values="150;165;150" dur="9s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.55;0.75;0.55" dur="9s" repeatCount="indefinite" />
            </circle>
            
            {/* Main Sun - Realistic Appearance - Partially Visible */}
            <circle cx="1240" cy="280" r="85" fill="url(#realisticSun)" opacity="0.96">
              <animate attributeName="opacity" values="0.92;0.99;0.92" dur="6s" repeatCount="indefinite" />
            </circle>
            
            {/* Sun Core - Bright Center */}
            <circle cx="1240" cy="280" r="55" fill="#FFF8DC" opacity="0.99">
              <animate attributeName="opacity" values="0.96;1;0.96" dur="5s" repeatCount="indefinite" />
            </circle>
            
            {/* Inner Bright Core - Maximum Brightness */}
            <circle cx="1240" cy="280" r="35" fill="#FFFFFF" opacity="0.95">
              <animate attributeName="opacity" values="0.9;1;0.9" dur="4s" repeatCount="indefinite" />
            </circle>
          
            {/* Enhanced Light Scattering Rays - Realistic Distribution from East */}
            <g opacity="0.4">
              {/* Direct Vertical Ray - Top */}
              <line x1="1240" y1="280" x2="1240" y2="50" stroke="url(#realisticSun)" strokeWidth="1.5" opacity="0.5">
                <animate attributeName="opacity" values="0.4;0.6;0.4" dur="8s" repeatCount="indefinite" />
              </line>
              
              {/* Diagonal Rays - Spreading Westward (Left) */}
              <line x1="1240" y1="280" x2="1100" y2="120" stroke="url(#realisticSun)" strokeWidth="1.2" opacity="0.35">
                <animate attributeName="opacity" values="0.25;0.45;0.25" dur="9s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="1000" y2="150" stroke="url(#realisticSun)" strokeWidth="1" opacity="0.3">
                <animate attributeName="opacity" values="0.2;0.4;0.2" dur="10s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="900" y2="180" stroke="url(#realisticSun)" strokeWidth="0.9" opacity="0.28">
                <animate attributeName="opacity" values="0.18;0.38;0.18" dur="11s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="800" y2="200" stroke="url(#realisticSun)" strokeWidth="0.8" opacity="0.25">
                <animate attributeName="opacity" values="0.15;0.35;0.15" dur="12s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="700" y2="220" stroke="url(#realisticSun)" strokeWidth="0.7" opacity="0.22">
                <animate attributeName="opacity" values="0.12;0.32;0.12" dur="13s" repeatCount="indefinite" />
              </line>
              
              {/* Diagonal Rays - Spreading Northwest (Upper Left) */}
              <line x1="1240" y1="280" x2="1120" y2="100" stroke="url(#realisticSun)" strokeWidth="1.1" opacity="0.32">
                <animate attributeName="opacity" values="0.22;0.42;0.22" dur="9.5s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="1020" y2="130" stroke="url(#realisticSun)" strokeWidth="0.95" opacity="0.28">
                <animate attributeName="opacity" values="0.18;0.38;0.18" dur="10.5s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="920" y2="160" stroke="url(#realisticSun)" strokeWidth="0.85" opacity="0.26">
                <animate attributeName="opacity" values="0.16;0.36;0.16" dur="11.5s" repeatCount="indefinite" />
              </line>
              
              {/* Diagonal Rays - Spreading Southwest (Lower Left) */}
              <line x1="1240" y1="280" x2="1080" y2="200" stroke="url(#realisticSun)" strokeWidth="1" opacity="0.3">
                <animate attributeName="opacity" values="0.2;0.4;0.2" dur="10s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="980" y2="230" stroke="url(#realisticSun)" strokeWidth="0.9" opacity="0.27">
                <animate attributeName="opacity" values="0.17;0.37;0.17" dur="11s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="880" y2="250" stroke="url(#realisticSun)" strokeWidth="0.8" opacity="0.24">
                <animate attributeName="opacity" values="0.14;0.34;0.14" dur="12s" repeatCount="indefinite" />
              </line>
              
              {/* Subtle Rays - Far Left (Distant Mountains) */}
              <line x1="1240" y1="280" x2="600" y2="240" stroke="url(#realisticSun)" strokeWidth="0.6" opacity="0.2">
                <animate attributeName="opacity" values="0.1;0.3;0.1" dur="14s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="500" y2="260" stroke="url(#realisticSun)" strokeWidth="0.5" opacity="0.18">
                <animate attributeName="opacity" values="0.08;0.28;0.08" dur="15s" repeatCount="indefinite" />
              </line>
              <line x1="1240" y1="280" x2="400" y2="270" stroke="url(#realisticSun)" strokeWidth="0.4" opacity="0.15">
                <animate attributeName="opacity" values="0.05;0.25;0.05" dur="16s" repeatCount="indefinite" />
              </line>
            </g>
          </g>
          
          {/* Random Himalayan Mountain Ranges - Varied Heights & Natural Formation */}
          {/* Random Mountain Range 1 - Far Background (Varied Heights) */}
          <path
            fill="url(#mountainRock)"
            d="M0 600 L0 420 L80 410 L160 395 L240 385 L320 375 L400 365 L480 360 L560 355 L640 350 L720 345 L800 342 L880 340 L960 338 L1040 340 L1120 335 L1200 330 L1280 325 L1360 320 L1440 315 L1440 450 Z"
            opacity="0.7"
          />
          
          {/* Random Mountain Range 2 - Mid Background (Random Peaks) */}
          <path
            fill="url(#mountainShadow)"
            d="M0 600 L0 480 L60 475 L120 465 L180 455 L240 445 L300 440 L360 435 L420 430 L480 425 L540 420 L600 415 L660 410 L720 405 L780 400 L840 395 L900 390 L960 385 L1020 380 L1080 375 L1140 370 L1200 365 L1260 360 L1320 355 L1380 350 L1440 345 L1440 450 Z"
            opacity="0.75"
          />
          
          {/* Random Mountain Range 3 - Foreground Left (Taller Peaks) */}
          <path
            fill="url(#mountainRock)"
            d="M0 600 L0 460 L50 455 L100 450 L150 445 L200 440 L250 435 L300 430 L350 425 L400 420 L450 415 L500 410 L550 405 L600 400 L650 395 L700 390 L750 385 L800 380 L850 375 L900 370 L950 365 L1000 360 L1050 355 L1100 350 L1150 345 L1200 340 L1250 335 L1300 330 L1350 325 L1400 320 L1440 315 L1440 450 Z"
            opacity="0.85"
          />
          
          {/* Random Mountain Range 4 - Foreground Right (Varied Heights) */}
          <path
            fill="url(#mountainShadow)"
            d="M0 600 L0 500 L40 495 L80 490 L120 485 L160 480 L200 475 L240 470 L280 465 L320 460 L360 455 L400 450 L440 445 L480 440 L520 435 L560 430 L600 425 L640 420 L680 415 L720 410 L760 405 L800 400 L840 395 L880 390 L920 385 L960 380 L1000 375 L1040 370 L1080 365 L1120 360 L1160 355 L1200 350 L1240 345 L1280 340 L1320 335 L1360 330 L1400 325 L1440 320 L1440 450 Z"
            opacity="0.9"
          />
          
          {/* Natural Mountain Ridge Lines - Connecting Random Peaks */}
          <g opacity="0.5">
            {/* Ridge 1 - Left Side */}
            <path
              d="M160 395 L240 385 L320 375 L400 365 L480 360"
              stroke="rgb(var(--brand-slate-deep-rgb, 26 37 47))"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Ridge 2 - Center Left */}
            <path
              d="M480 360 L560 355 L640 350 L720 345 L800 342"
              stroke="rgb(var(--brand-slate-deep-rgb, 26 37 47))"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Ridge 3 - Center Right */}
            <path
              d="M800 342 L880 340 L960 338 L1040 340 L1120 335"
              stroke="rgb(var(--brand-slate-deep-rgb, 26 37 47))"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Ridge 4 - Right Side */}
            <path
              d="M1120 335 L1200 330 L1280 325 L1360 320 L1440 315"
              stroke="rgb(var(--brand-slate-deep-rgb, 26 37 47))"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Ridge 5 - Mid Layer */}
            <path
              d="M180 455 L240 445 L300 440 L360 435 L420 430"
              stroke="rgb(var(--brand-slate-soft-rgb, 44 62 80))"
              strokeWidth="1.2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Ridge 6 - Foreground */}
            <path
              d="M200 440 L250 435 L300 430 L350 425 L400 420"
              stroke="rgb(var(--brand-slate-light-rgb, 52 73 94))"
              strokeWidth="1"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          
          {/* Complete Himalayan Mountain Range - 8 Snow-Capped Peaks with Random Heights & Shapes */}
          
          {/* Peak 1: Far Left Peak (x~180) - Medium Height, Sharp Peak *   /}
          <g id="snow-peak-1">
            <path 
              d="M0 600 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 355 L640 350 L680 345 L720 340 L760 335 L800 330 L840 325 L880 320 L920 315 L960 310 L1000 305 L1040 300 L1080 295 L1120 290 L1160 285 L1200 280 L1240 275 L1280 270 L1320 265 L1360 260 L1400 255 L1440 250 L1440 450 Z"
              fill="url(#realisticSnow)"
              opacity="0.97"
            />
            <path d="M160 410 L200 405 L220 400 L200 415 L180 425 L160 435 Z" fill="url(#snowReflection)" opacity="0.65" />
            <path d="M160 410 L200 405 L220 395 L200 420 L180 440 L160 460 Z" fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" opacity="0.3" />
            <path d="M180 405 Q190 400, 200 395" stroke="#FFFFFF" strokeWidth="0.8" fill="none" opacity="0.4" />
          </g>
          
          {/* Ridge 1: Connecting Peak 1 to Peak 2 */}
          <path
            d="M320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 355 L640 350 L680 345 L720 340 L760 335 L800 330 L840 325 L880 320 L920 315 L960 310 L1000 305 L1040 300 L1080 295 L1120 290 L1160 285 L1200 280 L1240 275 L1280 270 L1320 265 L1360 260 L1400 255 L1440 250 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 Z"
            fill="url(#mountainRock)"
            opacity="0.92"
          />
          
          {/* Peak 2: Left-Center Peak (x~380) - Tall Peak, Broad Base */}
          <g id="snow-peak-2">
            <path 
              d="M320 390 L360 350 L400 320 L440 300 L480 285 L520 275 L560 270 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 L1280 350 L1320 355 L1360 360 L1400 365 L1440 370 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 Z"
              fill="url(#realisticSnow)"
              opacity="0.98"
            />
            <path d="M360 350 L400 320 L440 300 L460 310 L440 330 L420 350 L400 370 L380 390 Z" fill="url(#snowReflection)" opacity="0.7" />
            <path d="M360 350 L400 320 L420 300 L400 340 L380 370 L360 400 L340 430 Z" fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" opacity="0.28" />
            <path d="M380 330 Q400 315, 420 300" stroke="#FFFFFF" strokeWidth="1" fill="none" opacity="0.4" />
            <path d="M440 300 L450 295 L445 298 L440 300 Z" fill="#E8E8E8" opacity="0.5" />
          </g>
          
          {/* Ridge 2: Connecting Peak 2 to Peak 3 */}
          <path
            d="M600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 L1280 350 L1320 355 L1360 360 L1400 365 L1440 370 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 Z"
            fill="url(#mountainRock)"
            opacity="0.90"
          />
          
          {/* Peak 3: Center-Left Peak (x~680) - Very Tall, Sharp Peak */}
          <g id="snow-peak-3">
            <path 
              d="M600 268 L640 240 L680 200 L720 160 L760 130 L800 110 L840 100 L880 95 L920 98 L960 110 L1000 130 L1040 155 L1080 180 L1120 205 L1160 230 L1200 255 L1240 280 L1280 305 L1320 330 L1360 355 L1400 380 L1440 405 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 Z"
              fill="url(#realisticSnow)"
              opacity="0.99"
            />
            <path d="M640 240 L680 200 L720 160 L760 130 L780 135 L760 160 L740 190 L720 220 L700 250 L680 280 Z" fill="url(#snowReflection)" opacity="0.75" />
            <path d="M800 110 L820 105 L810 108 L800 110 Z" fill="#E8E8E8" opacity="0.6" />
            <path d="M760 130 L770 125 L765 128 L760 130 Z" fill="#F5F5F5" opacity="0.5" />
            <path d="M680 200 Q700 190, 720 180" stroke="#FFFFFF" strokeWidth="1" fill="none" opacity="0.4" />
            <path d="M720 160 Q740 150, 760 140" stroke="#FFFFFF" strokeWidth="0.9" fill="none" opacity="0.35" />
          </g>
          
          {/* Ridge 3: Connecting Peak 3 to Peak 4 */}
          <path
            d="M920 98 L960 110 L1000 130 L1040 155 L1080 180 L1120 205 L1160 230 L1200 255 L1240 280 L1280 305 L1320 330 L1360 355 L1400 380 L1440 405 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 Z"
            fill="url(#mountainRock)"
            opacity="0.88"
          />
          
          {/* Peak 4: Center Peak (x~920) - Medium-Tall, Rounded Peak */}
          <g id="snow-peak-4">
            <path 
              d="M880 300 L920 250 L960 220 L1000 200 L1040 190 L1080 185 L1120 188 L1160 200 L1200 220 L1240 245 L1280 270 L1320 295 L1360 320 L1400 345 L1440 370 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 Z"
              fill="url(#realisticSnow)"
              opacity="0.96"
            />
            <path d="M920 250 L960 220 L1000 200 L1020 205 L1000 225 L980 250 L960 275 L940 300 Z" fill="url(#snowReflection)" opacity="0.68" />
            <path d="M920 250 L960 220 L980 200 L960 240 L940 270 L920 300 L900 330 Z" fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" opacity="0.3" />
            <path d="M940 230 Q960 215, 980 200" stroke="#FFFFFF" strokeWidth="0.9" fill="none" opacity="0.4" />
            <path d="M980 210 L985 205 L980 200 L975 205 Z" fill="#E8E8E8" opacity="0.5" />
          </g>
          
          {/* Ridge 4: Connecting Peak 4 to Peak 5 */}
          <path
            d="M1120 188 L1160 200 L1200 220 L1240 245 L1280 270 L1320 295 L1360 320 L1400 345 L1440 370 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 Z"
            fill="url(#mountainRock)"
            opacity="0.91"
          />
          
          {/* Peak 5: Center-Right Peak (x~1120) - Tall, Sharp Double Peak */}
          <g id="snow-peak-5">
            <path 
              d="M1080 325 L1120 270 L1160 230 L1200 200 L1240 180 L1280 170 L1320 168 L1360 175 L1400 190 L1440 215 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 Z"
              fill="url(#realisticSnow)"
              opacity="0.98"
            />
            <path d="M1120 270 L1160 230 L1200 200 L1220 210 L1200 235 L1180 265 L1160 295 L1140 325 Z" fill="url(#snowReflection)" opacity="0.72" />
            <path d="M1280 170 L1300 165 L1290 168 L1280 170 Z" fill="#E8E8E8" opacity="0.6" />
            <path d="M1240 180 Q1260 175, 1280 170" stroke="#FFFFFF" strokeWidth="0.9" fill="none" opacity="0.4" />
            <path d="M1160 230 Q1180 220, 1200 210" stroke="#F5F5F5" strokeWidth="0.8" fill="none" opacity="0.35" />
          </g>
          
          {/* Ridge 5: Connecting Peak 5 to Peak 6 */}
          <path
            d="M1320 168 L1360 175 L1400 190 L1440 215 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 L1280 350 Z"
            fill="url(#mountainRock)"
            opacity="0.89"
          />
          
          {/* Peak 6: Right-Center Peak (x~1320) - Medium Height, Broad Peak */}
          <g id="snow-peak-6">
            <path 
              d="M1280 350 L1320 300 L1360 260 L1400 235 L1440 220 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 Z"
              fill="url(#realisticSnow)"
              opacity="0.95"
            />
            <path d="M1320 300 L1360 260 L1400 235 L1420 245 L1400 270 L1380 300 L1360 330 L1340 360 Z" fill="url(#snowReflection)" opacity="0.66" />
            <path d="M1320 300 L1360 260 L1380 240 L1360 280 L1340 320 L1320 360 L1300 400 Z" fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" opacity="0.29" />
            <path d="M1340 280 Q1360 270, 1380 260" stroke="#FFFFFF" strokeWidth="0.8" fill="none" opacity="0.4" />
            <path d="M1380 250 L1385 245 L1380 240 L1375 245 Z" fill="#E8E8E8" opacity="0.5" />
          </g>
          
          {/* Ridge 6: Connecting Peak 6 to Peak 7 */}
          <path
            d="M1400 235 L1440 220 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 L1280 350 L1320 355 L1360 360 L1380 365 Z"
            fill="url(#mountainRock)"
            opacity="0.87"
          />
          
          {/* Peak 7: Far Right Peak (x~1400) - Tall, Sharp Peak */}
          <g id="snow-peak-7">
            <path 
              d="M1380 365 L1400 320 L1420 280 L1440 250 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 L1280 350 L1320 355 L1360 360 Z"
              fill="url(#realisticSnow)"
              opacity="0.97"
            />
            <path d="M1400 320 L1420 280 L1430 270 L1420 300 L1400 330 L1380 360 L1360 390 Z" fill="url(#snowReflection)" opacity="0.7" />
            <path d="M1400 320 L1420 280 L1430 260 L1420 310 L1400 350 L1380 390 L1360 430 Z" fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" opacity="0.31" />
            <path d="M1410 300 Q1420 290, 1430 280" stroke="#FFFFFF" strokeWidth="0.8" fill="none" opacity="0.4" />
            <path d="M1425 275 L1427 272 L1425 270 L1423 272 Z" fill="#E8E8E8" opacity="0.5" />
          </g>
          
          {/* Ridge 7: Connecting Peak 7 to Peak 8 */}
          <path
            d="M1440 250 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 L1280 350 L1320 355 L1360 360 L1380 365 L1400 370 L1420 375 Z"
            fill="url(#mountainRock)"
            opacity="0.85"
          />
          
          {/* Peak 8: Extreme Right Peak (x~1440) - Medium Height, Final Peak */}
          <g id="snow-peak-8">
            <path 
              d="M1420 375 L1430 350 L1440 330 L1440 450 L0 450 L0 450 L40 440 L80 430 L120 420 L160 410 L200 405 L240 400 L280 395 L320 390 L360 385 L400 380 L440 375 L480 370 L520 365 L560 360 L600 268 L640 270 L680 275 L720 280 L760 285 L800 290 L840 295 L880 300 L920 305 L960 310 L1000 315 L1040 320 L1080 325 L1120 330 L1160 335 L1200 340 L1240 345 L1280 350 L1320 355 L1360 360 L1380 365 L1400 370 Z"
              fill="url(#realisticSnow)"
              opacity="0.94"
            />
            <path d="M1430 350 L1435 340 L1430 330 L1425 340 Z" fill="url(#snowReflection)" opacity="0.64" />
            <path d="M1430 350 L1435 330 L1430 310 L1425 340 L1420 370 L1415 400 Z" fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" opacity="0.27" />
            <path d="M1432 345 Q1434 340, 1436 335" stroke="#FFFFFF" strokeWidth="0.7" fill="none" opacity="0.4" />
          </g>
          
          {/* Natural Terrain Lines - Realistic Contour Lines */}
          {/* Contour Line 1 - Lower Elevation */}
          <path
            d="M0 520 L100 515 L200 510 L300 505 L400 500 L500 495 L600 490 L700 485 L800 480 L900 475 L1000 470 L1100 465 L1200 460 L1300 455 L1400 450 L1440 445"
            stroke="rgb(var(--brand-slate-soft-rgb, 44 62 80))"
            strokeWidth="1"
            fill="none"
            opacity="0.3"
          />
          
          {/* Contour Line 2 - Mid Elevation */}
          <path
            d="M0 500 L150 495 L300 490 L450 485 L600 480 L750 475 L900 470 L1050 465 L1200 460 L1350 455 L1440 450"
            stroke="rgb(var(--brand-slate-light-rgb, 52 73 94))"
            strokeWidth="1"
            fill="none"
            opacity="0.25"
          />
          
          {/* Contour Line 3 - Higher Elevation */}
          <path
            d="M0 480 L200 475 L400 470 L600 465 L800 460 L1000 455 L1200 450 L1400 445 L1440 440"
            stroke="rgb(var(--brand-slate-soft-rgb, 44 62 80))"
            strokeWidth="1"
            fill="none"
            opacity="0.2"
          />
          
          {/* Mountain Shadows - Depth and Realism for All 8 Connected Peaks */}
          {/* Shadow on Peak 1 */}
          <path 
            d="M160 410 L200 405 L220 395 L200 420 L180 440 L160 460 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.32" 
          />
          
          {/* Shadow on Ridge between Peak 1 and 2 */}
          <path 
            d="M280 395 L320 390 L300 400 L280 410 L260 420 L240 430 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.24" 
          />
          
          {/* Shadow on Peak 2 */}
          <path 
            d="M360 350 L400 320 L420 300 L400 340 L380 370 L360 400 L340 430 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.28" 
          />
          
          {/* Shadow on Ridge between Peak 2 and 3 */}
          <path 
            d="M560 270 L600 268 L580 275 L560 285 L540 295 L520 305 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.22" 
          />
          
          {/* Shadow on Peak 3 - Tallest */}
          <path 
            d="M680 200 L720 160 L760 130 L740 150 L720 180 L700 210 L680 240 L660 270 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.35" 
          />
          
          {/* Shadow on Ridge between Peak 3 and 4 */}
          <path 
            d="M880 300 L920 250 L900 270 L880 290 L860 310 L840 330 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.23" 
          />
          
          {/* Shadow on Peak 4 */}
          <path 
            d="M920 250 L960 220 L980 200 L960 240 L940 270 L920 300 L900 330 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.3" 
          />
          
          {/* Shadow on Ridge between Peak 4 and 5 */}
          <path 
            d="M1080 325 L1120 270 L1100 290 L1080 310 L1060 330 L1040 350 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.24" 
          />
          
          {/* Shadow on Peak 5 */}
          <path 
            d="M1120 270 L1160 230 L1200 200 L1180 220 L1160 250 L1140 280 L1120 310 L1100 340 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.29" 
          />
          
          {/* Shadow on Ridge between Peak 5 and 6 */}
          <path 
            d="M1280 350 L1320 300 L1300 320 L1280 340 L1260 360 L1240 380 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.23" 
          />
          
          {/* Shadow on Peak 6 */}
          <path 
            d="M1320 300 L1360 260 L1380 240 L1360 280 L1340 320 L1320 360 L1300 400 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.29" 
          />
          
          {/* Shadow on Ridge between Peak 6 and 7 */}
          <path 
            d="M1380 365 L1400 320 L1390 340 L1380 360 L1370 380 L1360 400 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.22" 
          />
          
          {/* Shadow on Peak 7 */}
          <path 
            d="M1400 320 L1420 280 L1430 260 L1420 310 L1400 350 L1380 390 L1360 430 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.31" 
          />
          
          {/* Shadow on Ridge between Peak 7 and 8 */}
          <path 
            d="M1420 375 L1430 350 L1425 360 L1420 370 L1415 380 L1410 390 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.21" 
          />
          
          {/* Shadow on Peak 8 */}
          <path 
            d="M1430 350 L1435 330 L1430 310 L1425 340 L1420 370 L1415 400 Z" 
            fill="rgb(var(--brand-slate-deep-rgb, 26 37 47))" 
            opacity="0.27" 
          />
          
          {/* Green Hill Mountains - Transition from Snowy Peaks to CTA Section */}
          {/* Smooth Transition Layer - Snow to Green Blend */}
          <path
            fill="url(#whyChooseSnowToGreenTransition)"
            d="M0 450 Q200 430, 400 420 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385 L1440 600 L0 600 Z"
            opacity="0.99"
          />
          
          {/* 3D Green Hills Layer 1 - Left Side Background (Rising from Snowy Base) */}
          <g>
            <path
              fill="url(#whyChooseForestGreen)"
              d="M0 600 L0 450 Q100 445, 200 440 Q320 435, 460 430 Q600 425, 740 422 Q880 418, 1020 415 Q1160 412, 1280 410 L1440 408 L1440 600 Z"
              opacity="0.98"
            />
            <path
              fill="url(#whyChooseHillSideShadowLeft)"
              d="M0 600 L0 450 Q100 445, 200 440 Q320 435, 460 430 Q600 425, 740 422 Q880 418, 1020 415 Q1160 412, 1280 410 L1440 408 L1440 600 Z"
              opacity="0.32"
            />
            <path
              fill="url(#whyChooseHillSideHighlightRight)"
              d="M0 600 L0 450 Q100 445, 200 440 Q320 435, 460 430 Q600 425, 740 422 Q880 418, 1020 415 Q1160 412, 1280 410 L1440 408 L1440 600 Z"
              opacity="0.28"
            />
          </g>
          
          {/* 3D Green Hills Layer 1B - Right Side Background (Complete Range) */}
          <g>
            <path
              fill="url(#whyChooseForestDark)"
              d="M0 600 L0 440 Q200 425, 400 415 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385 L1440 600 Z"
              opacity="0.97"
            />
            <path
              fill="url(#whyChooseHillSideShadowLeft)"
              d="M0 600 L0 440 Q200 425, 400 415 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385 L1440 600 Z"
              opacity="0.30"
            />
            <path
              fill="url(#whyChooseHillSideHighlightRight)"
              d="M0 600 L0 440 Q200 425, 400 415 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385 L1440 600 Z"
              opacity="0.26"
            />
          </g>
          
          {/* 3D Green Hills Layer 2 - Left Side Mid-Background */}
          <g>
            <path
              fill="url(#whyChooseForestDark)"
              d="M0 600 L0 470 Q110 465, 220 460 Q350 455, 500 450 Q650 445, 800 442 Q950 438, 1100 435 Q1230 432, 1340 430 L1440 428 L1440 600 Z"
              opacity="0.96"
            />
            <path
              fill="url(#whyChooseHillSideShadowLeft)"
              d="M0 600 L0 470 Q110 465, 220 460 Q350 455, 500 450 Q650 445, 800 442 Q950 438, 1100 435 Q1230 432, 1340 430 L1440 428 L1440 600 Z"
              opacity="0.28"
            />
          </g>
          
          {/* 3D Green Hills Layer 2B - Right Side Mid-Background */}
          <g>
            <path
              fill="url(#whyChooseHillGradient)"
              d="M0 600 L0 460 Q220 445, 440 435 Q660 425, 880 420 Q1100 415, 1320 410 L1440 408 L1440 600 Z"
              opacity="0.95"
            />
            <path
              fill="url(#whyChooseHillSideHighlightRight)"
              d="M0 600 L0 460 Q220 445, 440 435 Q660 425, 880 420 Q1100 415, 1320 410 L1440 408 L1440 600 Z"
              opacity="0.24"
            />
          </g>
          
          {/* 3D Green Hills Layer 3 - Left Side Mid Hills */}
          <g>
            <path
              fill="url(#whyChooseHillGradient)"
              d="M0 600 L0 500 Q105 495, 210 490 Q340 485, 490 480 Q640 475, 790 472 Q940 468, 1090 465 Q1210 462, 1310 460 L1440 458 L1440 600 Z"
              opacity="0.94"
            />
            <path
              fill="url(#whyChooseHillSideHighlightRight)"
              d="M0 600 L0 500 Q105 495, 210 490 Q340 485, 490 480 Q640 475, 790 472 Q940 468, 1090 465 Q1210 462, 1310 460 L1440 458 L1440 600 Z"
              opacity="0.22"
            />
          </g>
          
          {/* 3D Green Hills Layer 3B - Right Side Mid Hills */}
          <g>
            <path
              fill="url(#whyChooseForestGreen)"
              d="M0 600 L0 480 Q240 465, 480 455 Q720 445, 960 440 Q1200 435, 1380 430 L1440 428 L1440 600 Z"
              opacity="0.93"
            />
            <path
              fill="url(#whyChooseHillSideShadowLeft)"
              d="M0 600 L0 480 Q240 465, 480 455 Q720 445, 960 440 Q1200 435, 1380 430 L1440 428 L1440 600 Z"
              opacity="0.26"
            />
          </g>
          
          {/* 3D Green Hills Layer 4 - Left Side Foreground */}
          <g>
            <path
              fill="url(#whyChooseForestGreen)"
              d="M0 600 L0 530 Q100 525, 200 520 Q330 515, 480 510 Q630 505, 780 502 Q930 498, 1080 495 Q1200 492, 1300 490 L1440 488 L1440 600 Z"
              opacity="0.92"
            />
            <path
              fill="url(#whyChooseHillSideShadowLeft)"
              d="M0 600 L0 530 Q100 525, 200 520 Q330 515, 480 510 Q630 505, 780 502 Q930 498, 1080 495 Q1200 492, 1300 490 L1440 488 L1440 600 Z"
              opacity="0.25"
            />
          </g>
          
          {/* 3D Green Hills Layer 4B - Right Side Foreground */}
          <g>
            <path
              fill="url(#whyChooseForestDark)"
              d="M0 600 L0 520 Q260 505, 520 495 Q780 485, 1040 480 Q1300 475, 1420 470 L1440 468 L1440 600 Z"
              opacity="0.91"
            />
            <path
              fill="url(#whyChooseHillSideHighlightRight)"
              d="M0 600 L0 520 Q260 505, 520 495 Q780 485, 1040 480 Q1300 475, 1420 470 L1440 468 L1440 600 Z"
              opacity="0.23"
            />
          </g>
          
          {/* Enhanced 3D Ridge Lines for Green Hills */}
          <g>
            {/* Ridge Line 1 - Left Background */}
            <g opacity="0.75">
              <path
                d="M0 450 Q100 445, 200 440 Q320 435, 460 430 Q600 425, 740 422 Q880 418, 1020 415 Q1160 412, 1280 410 L1440 408"
                stroke="url(#whyChooseRidgeShadow)"
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 450 Q100 445, 200 440 Q320 435, 460 430 Q600 425, 740 422 Q880 418, 1020 415 Q1160 412, 1280 410 L1440 408"
                stroke="rgb(var(--brand-nature-deep-rgb, 26 61 10))"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 450 Q100 445, 200 440 Q320 435, 460 430 Q600 425, 740 422 Q880 418, 1020 415 Q1160 412, 1280 410 L1440 408"
                stroke="url(#whyChooseRidgeHighlight)"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 1B - Right Background */}
            <g opacity="0.73">
              <path
                d="M0 440 Q200 425, 400 415 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385"
                stroke="url(#whyChooseRidgeShadow)"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 440 Q200 425, 400 415 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385"
                stroke="rgb(var(--brand-nature-deep-rgb, 26 61 10))"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 440 Q200 425, 400 415 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385"
                stroke="url(#whyChooseRidgeHighlight)"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 2 - Left Mid */}
            <g opacity="0.78">
              <path
                d="M0 470 Q110 465, 220 460 Q350 455, 500 450 Q650 445, 800 442 Q950 438, 1100 435 Q1230 432, 1340 430 L1440 428"
                stroke="url(#whyChooseRidgeShadow)"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 470 Q110 465, 220 460 Q350 455, 500 450 Q650 445, 800 442 Q950 438, 1100 435 Q1230 432, 1340 430 L1440 428"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 3 - Left Mid Hills */}
            <g opacity="0.80">
              <path
                d="M0 500 Q105 495, 210 490 Q340 485, 490 480 Q640 475, 790 472 Q940 468, 1090 465 Q1210 462, 1310 460 L1440 458"
                stroke="url(#whyChooseRidgeShadow)"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 500 Q105 495, 210 490 Q340 485, 490 480 Q640 475, 790 472 Q940 468, 1090 465 Q1210 462, 1310 460 L1440 458"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 4 - Left Foreground */}
            <g opacity="0.82">
              <path
                d="M0 530 Q100 525, 200 520 Q330 515, 480 510 Q630 505, 780 502 Q930 498, 1080 495 Q1200 492, 1300 490 L1440 488"
                stroke="url(#whyChooseRidgeShadow)"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 530 Q100 525, 200 520 Q330 515, 480 510 Q630 505, 780 502 Q930 498, 1080 495 Q1200 492, 1300 490 L1440 488"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
          
          {/* Hill Shadows for Enhanced Depth */}
          <path
            fill="url(#hillShadow)"
            d="M0 450 Q100 445, 200 440 Q320 435, 460 430 Q600 425, 740 422 Q880 418, 1020 415 Q1160 412, 1280 410 L1440 408 L1440 600 L0 600 Z"
            opacity="0.40"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 440 Q200 425, 400 415 Q600 410, 800 405 Q1000 400, 1200 395 Q1350 390, 1440 385 L1440 600 L0 600 Z"
            opacity="0.38"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 470 Q110 465, 220 460 Q350 455, 500 450 Q650 445, 800 442 Q950 438, 1100 435 Q1230 432, 1340 430 L1440 428 L1440 600 L0 600 Z"
            opacity="0.35"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 500 Q105 495, 210 490 Q340 485, 490 480 Q640 475, 790 472 Q940 468, 1090 465 Q1210 462, 1310 460 L1440 458 L1440 600 L0 600 Z"
            opacity="0.32"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 530 Q100 525, 200 520 Q330 515, 480 510 Q630 505, 780 502 Q930 498, 1080 495 Q1200 492, 1300 490 L1440 488 L1440 600 L0 600 Z"
            opacity="0.28"
          />
          
        </svg>
      </div>
      
      {/* Main Content - Premium Modern Layout with Enhanced Visibility */}
      <div className="relative z-[2] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-12 lg:pt-16">
        {/* Section Header - Modern Premium Typography with Enhanced Animations */}
        <div className="text-center mb-10 md:mb-12 lg:mb-16 scroll-reveal-header">
          {/* Premium Badge - Enhanced with Animation */}
          <div className="inline-flex items-center gap-2.5 px-6 py-3 mb-5 md:mb-6 bg-gradient-to-r from-orange-100/98 via-amber-100/98 to-yellow-100/98 backdrop-blur-2xl border-2 border-orange-200/80 rounded-full text-sm md:text-base font-bold text-orange-900 shadow-[0_8px_32px_rgba(251,146,60,0.3)] hover:shadow-[0_12px_40px_rgba(251,146,60,0.4)] transition-all duration-500 hover:scale-105 animate-fade-in-up">
            <svg className="w-4 h-4 md:w-5 md:h-5 text-orange-600 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="relative">
              Our Commitment
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500" />
            </span>
          </div>
          
          {/* Main Heading - Enhanced with Gradient Animation */}
          <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-black mb-4 md:mb-6 tracking-tight leading-[1.05] animate-fade-in-up animation-delay-100">
            <span className="block bg-gradient-to-r from-orange-600 via-amber-600 to-yellow-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient-x drop-shadow-[0_4px_20px_rgba(251,146,60,0.3)]">
              Why Trek With Us?
            </span>
          </h2>
          
          {/* Subtitle - Enhanced Typography */}
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-slate-800 max-w-4xl mx-auto leading-relaxed font-semibold animate-fade-in-up animation-delay-200 drop-shadow-sm">
            Experience the difference of trekking with true Himalayan experts who prioritize your{' '}
            <span className="text-orange-600 font-bold">safety</span>,{' '}
            <span className="text-amber-600 font-bold">comfort</span>, and{' '}
            <span className="text-yellow-600 font-bold">adventure</span>
          </p>
        </div>
        
        {/* Premium Feature Cards - Modern Curved Design with Enhanced Animations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 lg:gap-8 mb-8 md:mb-12 relative z-[2] scroll-reveal-cards max-w-7xl mx-auto" suppressHydrationWarning>
          {[
            {
              icon: (
                <svg className="w-full h-full" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              ),
              title: "Local Expertise",
              description: "Native guides with intimate knowledge of routes, culture, and safety protocols",
              color: "emerald"
            },
            {
              icon: (
                <svg className="w-full h-full" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              ),
              title: "Safety First",
              description: "Comprehensive safety protocols, emergency preparedness, and 24/7 support",
              color: "cyan"
            },
            {
              icon: (
                <svg className="w-full h-full" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ),
              title: "Sustainable Tourism",
              description: "Eco-friendly practices supporting local communities and preserving nature",
              color: "blue"
            },
            {
              icon: (
                <svg className="w-full h-full" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              ),
              title: "Proven Excellence",
              description: "500+ successful expeditions with outstanding reviews and satisfied trekkers",
              color: "purple"
            }
          ].map((feature, index) => {
            const colorClasses = {
              emerald: {
                blob1: "bg-emerald-400/25",
                blob2: "bg-emerald-500/20",
                iconBg: "bg-gradient-to-br from-emerald-600 via-emerald-500 to-emerald-700",
                iconColor: "text-emerald-700",
                textColor: "text-emerald-800",
                border: "border-emerald-300/60",
                hoverBorder: "group-hover:border-emerald-400/90",
                glow: "shadow-emerald-600/40",
                hoverGlow: "group-hover:shadow-emerald-600/60"
              },
              cyan: {
                blob1: "bg-amber-400/25",
                blob2: "bg-amber-500/20",
                iconBg: "bg-gradient-to-br from-amber-600 via-amber-500 to-amber-700",
                iconColor: "text-amber-700",
                textColor: "text-amber-800",
                border: "border-amber-300/60",
                hoverBorder: "group-hover:border-amber-400/90",
                glow: "shadow-amber-600/40",
                hoverGlow: "group-hover:shadow-amber-600/60"
              },
              blue: {
                blob1: "bg-orange-400/25",
                blob2: "bg-orange-500/20",
                iconBg: "bg-gradient-to-br from-orange-600 via-orange-500 to-orange-700",
                iconColor: "text-orange-700",
                textColor: "text-orange-800",
                border: "border-orange-300/60",
                hoverBorder: "group-hover:border-orange-400/90",
                glow: "shadow-orange-600/40",
                hoverGlow: "group-hover:shadow-orange-600/60"
              },
              purple: {
                blob1: "bg-yellow-400/25",
                blob2: "bg-yellow-500/20",
                iconBg: "bg-gradient-to-br from-yellow-600 via-yellow-500 to-yellow-700",
                iconColor: "text-yellow-700",
                textColor: "text-yellow-800",
                border: "border-yellow-300/60",
                hoverBorder: "group-hover:border-yellow-400/90",
                glow: "shadow-yellow-600/40",
                hoverGlow: "group-hover:shadow-yellow-600/60"
              }
            };
            const colors = colorClasses[feature.color];

            return (
            <div 
              key={index} 
              className={`group relative bg-white/30 backdrop-blur-xl border-2 ${colors.border} ${colors.hoverBorder} rounded-3xl md:rounded-[2rem] p-5 md:p-6 lg:p-7 transition-all duration-700 ease-out hover:scale-[1.05] hover:-translate-y-2 hover:shadow-2xl ${colors.glow} ${colors.hoverGlow} shadow-lg overflow-hidden scroll-reveal-card`}
              style={{
                transitionDelay: `${index * 120}ms`,
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}
              suppressHydrationWarning
            >
              {/* Animated Background Blobs - Enhanced */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className={`absolute top-0 right-0 w-32 h-32 ${colors.blob1} rounded-full blur-3xl opacity-25 group-hover:opacity-40 group-hover:scale-150 transition-all duration-700`} />
                <div className={`absolute bottom-0 left-0 w-28 h-28 ${colors.blob2} rounded-full blur-2xl opacity-20 group-hover:opacity-35 group-hover:scale-125 transition-all duration-700`} />
              </div>
              
              {/* Enhanced Glassmorphism Overlay */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-white/15 to-transparent rounded-3xl md:rounded-[2rem] pointer-events-none" />
              
              {/* Animated Border Glow */}
              <div className={`absolute inset-0 rounded-3xl md:rounded-[2rem] ${colors.iconBg} opacity-0 group-hover:opacity-20 blur-2xl transition-opacity duration-700 pointer-events-none`} />

              {/* Content Container - Enhanced Layout */}
              <div className="relative z-10 flex flex-col items-center text-center">
                {/* Enhanced Icon Container with Animation */}
                <div className={`relative inline-flex items-center justify-center w-14 h-14 md:w-16 md:h-16 lg:w-18 lg:h-18 mb-4 md:mb-5 ${colors.iconBg} rounded-2xl md:rounded-3xl p-3 md:p-3.5 shadow-xl group-hover:shadow-2xl transition-all duration-700 group-hover:scale-125 group-hover:rotate-6`}>
                  <div className="relative text-white animate-pulse-slow">
                    {feature.icon}
                  </div>
                  {/* Icon Glow Effect */}
                  <div className={`absolute inset-0 ${colors.iconBg} rounded-2xl md:rounded-3xl blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-700 -z-10`} />
                </div>

                {/* Enhanced Title - Better Typography */}
                <h3 className={`text-lg md:text-xl lg:text-2xl font-black mb-3 md:mb-4 ${colors.textColor} leading-tight transition-colors duration-300 drop-shadow-md group-hover:scale-105`} style={{ letterSpacing: '-0.02em' }}>
                  {feature.title}
                </h3>
                  
                {/* Enhanced Description - Refined Typography */}
                <p className="text-sm md:text-base lg:text-lg text-slate-800 leading-relaxed font-semibold line-clamp-3 drop-shadow-sm group-hover:text-slate-900 transition-colors duration-300" style={{ letterSpacing: '0.01em' }}>
                  {feature.description}
                </p>
              </div>

              {/* Shimmer Effect on Hover */}
              <div className="absolute inset-0 rounded-3xl md:rounded-[2rem] bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 pointer-events-none" />
            </div>
            );
          })}
        </div>
      </div>

      {/* Scroll Animation Handler - Client Component */}
      <ScrollAnimationHandler />
    </section>
  );
}

