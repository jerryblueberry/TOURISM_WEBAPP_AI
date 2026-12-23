'use client';

import Link from 'next/link';

export default function CTASection() {
  return (
    <section className="relative py-20 md:py-28 lg:py-32 overflow-hidden bg-gradient-to-b from-emerald-50 via-green-100 to-emerald-200 -mt-8 md:-mt-12 lg:-mt-16 min-h-[600px] md:min-h-[700px] lg:min-h-[800px] flex items-center">
      {/* Green Lush Background Matching Mountain SVG */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Forest Green Base Layer */}
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/80 via-green-100/90 to-emerald-200/95" />
        
        {/* Mountain Base Continuation - Green Forest */}
        <div className="absolute bottom-0 left-0 right-0 h-64 md:h-80 lg:h-96 bg-gradient-to-t from-emerald-800/40 via-emerald-700/30 to-transparent" />
      </div>

      {/* Natural Himalayan Landscape - Realistic Green Hills with Natural Curves & Elevation */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]">
        <svg
          className="w-full h-full"
          viewBox="0 0 1440 800"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Smooth Transition Gradient - Snow to Green - Enhanced Seamless Blend */}
            <linearGradient id="snowToGreenTransition" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="3%" stopColor="#F8F8F8" stopOpacity="0.98" />
              <stop offset="6%" stopColor="#F0F0F0" stopOpacity="0.95" />
              <stop offset="10%" stopColor="#E8E8E8" stopOpacity="0.92" />
              <stop offset="15%" stopColor="#D0D0D0" stopOpacity="0.88" />
              <stop offset="20%" stopColor="#A0A0A0" stopOpacity="0.85" />
              <stop offset="25%" stopColor="#708090" stopOpacity="0.82" />
              <stop offset="30%" stopColor="#556B2F" stopOpacity="0.80" />
              <stop offset="35%" stopColor="#4A5A3F" stopOpacity="0.78" />
              <stop offset="40%" stopColor="#3C4A35" stopOpacity="0.75" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.85" />
              <stop offset="65%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.90" />
              <stop offset="80%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.93" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.95" />
            </linearGradient>
            
            {/* Left Side Transition Gradient - For Left Hills */}
            <linearGradient id="snowToGreenTransitionLeft" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="5%" stopColor="#F5F5F5" stopOpacity="0.97" />
              <stop offset="12%" stopColor="#E0E0E0" stopOpacity="0.93" />
              <stop offset="20%" stopColor="#B0B0B0" stopOpacity="0.88" />
              <stop offset="28%" stopColor="#6B7A8F" stopOpacity="0.82" />
              <stop offset="35%" stopColor="#4A5A3F" stopOpacity="0.78" />
              <stop offset="45%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.85" />
              <stop offset="60%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.90" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.95" />
            </linearGradient>
            
            {/* Right Side Transition Gradient - For Right Hills */}
            <linearGradient id="snowToGreenTransitionRight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="4%" stopColor="#F8F8F8" stopOpacity="0.98" />
              <stop offset="10%" stopColor="#E8E8E8" stopOpacity="0.94" />
              <stop offset="18%" stopColor="#C0C0C0" stopOpacity="0.89" />
              <stop offset="25%" stopColor="#7A8A9F" stopOpacity="0.83" />
              <stop offset="32%" stopColor="#5A6A4F" stopOpacity="0.79" />
              <stop offset="42%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.86" />
              <stop offset="58%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.91" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.95" />
            </linearGradient>
            
            {/* 3D Hill Shadow Gradient - Enhanced Depth */}
            <linearGradient id="hillShadow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.5" />
              <stop offset="30%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.4" />
              <stop offset="70%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.25" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.15" />
            </linearGradient>
            
            {/* 3D Ridge Shadow Gradient - Stronger Depth */}
            <linearGradient id="ridgeShadow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0A1F03" stopOpacity="0.7" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.5" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.35" />
            </linearGradient>
            
            {/* 3D Ridge Highlight Gradient - Light Source */}
            <linearGradient id="ridgeHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.6" />
              <stop offset="30%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.5" />
              <stop offset="70%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.3" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.2" />
            </linearGradient>
            
            {/* 3D Forest Green Gradient - Natural Variation */}
            <linearGradient id="forestGreen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.98" />
              <stop offset="20%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.95" />
              <stop offset="40%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.92" />
              <stop offset="60%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.88" />
              <stop offset="80%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.85" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.82" />
            </linearGradient>
            
            {/* 3D Forest Dark Green - Deeper Shadows */}
            <linearGradient id="forestDark" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.98" />
              <stop offset="30%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.95" />
              <stop offset="60%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.92" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.88" />
            </linearGradient>
            
            {/* 3D Hill Gradient for CTA - Natural Variation */}
            <linearGradient id="hillGradientCTA" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.95" />
              <stop offset="25%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.92" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.88" />
              <stop offset="75%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.85" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.82" />
            </linearGradient>
            
            {/* 3D Side Shadow - Left Side (West) */}
            <linearGradient id="hillSideShadowLeft" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.4" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.2" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.05" />
            </linearGradient>
            
            {/* 3D Side Highlight - Right Side (East) */}
            <linearGradient id="hillSideHighlightRight" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.1" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.25" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.35" />
            </linearGradient>
            
            {/* 3D Depth Gradient - Front to Back */}
            <radialGradient id="hillDepth3D" cx="50%" cy="50%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.9" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.85" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.8" />
            </radialGradient>
            
            {/* High Mountain Gradients - For Right Side Tall Peaks */}
            <linearGradient id="highMountainRock" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-slate-soft-rgb, 44 62 80))" stopOpacity="0.95" />
              <stop offset="30%" stopColor="rgb(var(--brand-slate-light-rgb, 52 73 94))" stopOpacity="0.90" />
              <stop offset="60%" stopColor="rgb(var(--brand-slate-soft-rgb, 44 62 80))" stopOpacity="0.85" />
              <stop offset="100%" stopColor="rgb(var(--brand-slate-deep-rgb, 26 37 47))" stopOpacity="0.80" />
            </linearGradient>
            <linearGradient id="highMountainShadow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-slate-deep-rgb, 26 37 47))" stopOpacity="0.70" />
              <stop offset="50%" stopColor="rgb(var(--brand-slate-soft-rgb, 44 62 80))" stopOpacity="0.60" />
              <stop offset="100%" stopColor="rgb(var(--brand-slate-light-rgb, 52 73 94))" stopOpacity="0.50" />
            </linearGradient>
            <linearGradient id="highMountainGreen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-mid-rgb, 58 107 31))" stopOpacity="0.98" />
              <stop offset="30%" stopColor="rgb(var(--brand-nature-rgb, 45 80 22))" stopOpacity="0.95" />
              <stop offset="60%" stopColor="rgb(var(--brand-nature-deep-rgb, 26 61 10))" stopOpacity="0.92" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-deepest-rgb, 15 42 5))" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="highMountainHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.4" />
              <stop offset="50%" stopColor="rgb(var(--brand-nature-light-rgb, 90 143 63))" stopOpacity="0.5" />
              <stop offset="100%" stopColor="rgb(var(--brand-nature-bright-rgb, 74 124 47))" stopOpacity="0.4" />
            </linearGradient>
            
          </defs>
          
          {/* Smooth Transition Layer - Enhanced Blend from Snowy Peaks Above */}
          <path
            fill="url(#snowToGreenTransition)"
            d="M0 0 Q200 180, 400 250 Q600 300, 800 320 Q1000 335, 1200 345 Q1350 350, 1440 352 L1440 800 L0 800 Z"
            opacity="0.99"
          />
          
          {/* 3D Green Hills Layer 1 - Left Side Background Hills (Rising from Snowy Base) */}
          <g>
            {/* Main Hill Shape - Left Side Rising from Lower Elevation */}
            <path
              fill="url(#forestGreen)"
              d="M0 800 L0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318 L1440 800 Z"
              opacity="0.98"
            />
            {/* 3D Left Side Shadow */}
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318 L1440 800 Z"
              opacity="0.3"
            />
            {/* 3D Right Side Highlight */}
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318 L1440 800 Z"
              opacity="0.25"
            />
          </g>
          
          {/* 3D Green Hills Layer 1A - Left Side Additional Background Layer (Lower Start) */}
          <g>
            <path
              fill="url(#forestDark)"
              d="M0 800 L0 375 Q90 370, 180 365 Q300 360, 440 355 Q580 350, 720 347 Q860 343, 1000 340 Q1140 337, 1260 335 L1440 333 L1440 800 Z"
              opacity="0.97"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 375 Q90 370, 180 365 Q300 360, 440 355 Q580 350, 720 347 Q860 343, 1000 340 Q1140 337, 1260 335 L1440 333 L1440 800 Z"
              opacity="0.27"
            />
          </g>
          
          {/* 3D Green Hills Layer 1B - Right Side Background Hills (Bigger & Complete Range) - Enhanced Visibility */}
          <g>
            {/* Main Hill Shape - Right Side with Bigger Variation & Full Coverage */}
            <path
              fill="url(#forestDark)"
              d="M0 800 L0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305 L1440 800 Z"
              opacity="0.99"
            />
            {/* 3D Left Side Shadow */}
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305 L1440 800 Z"
              opacity="0.35"
            />
            {/* 3D Right Side Highlight */}
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305 L1440 800 Z"
              opacity="0.30"
            />
          </g>
          
          {/* 3D Green Hills Layer 2 - Left Side Mid-Background Hills (Rising with Elevation) */}
          <g>
            <path
              fill="url(#forestDark)"
              d="M0 800 L0 395 Q110 390, 220 385 Q350 380, 500 375 Q650 370, 800 367 Q950 363, 1100 360 Q1230 357, 1340 355 L1440 353 L1440 800 Z"
              opacity="0.96"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 395 Q110 390, 220 385 Q350 380, 500 375 Q650 370, 800 367 Q950 363, 1100 360 Q1230 357, 1340 355 L1440 353 L1440 800 Z"
              opacity="0.28"
            />
          </g>
          
          {/* 3D Green Hills Layer 2A - Left Side Additional Mid-Background Layer */}
          <g>
            <path
              fill="url(#hillGradientCTA)"
              d="M0 800 L0 410 Q120 405, 240 400 Q380 395, 540 390 Q700 385, 860 382 Q1020 378, 1160 375 Q1280 372, 1380 370 L1440 368 L1440 800 Z"
              opacity="0.95"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 410 Q120 405, 240 400 Q380 395, 540 390 Q700 385, 860 382 Q1020 378, 1160 375 Q1280 372, 1380 370 L1440 368 L1440 800 Z"
              opacity="0.22"
            />
          </g>
          
          {/* 3D Green Hills Layer 2B - Right Side Mid-Background Hills (Bigger & Complete Range) - Enhanced Visibility */}
          <g>
            <path
              fill="url(#hillGradientCTA)"
              d="M0 800 L0 400 Q220 385, 440 375 Q660 365, 880 360 Q1100 355, 1320 350 L1440 348 L1440 800 Z"
              opacity="0.98"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 400 Q220 385, 440 375 Q660 365, 880 360 Q1100 355, 1320 350 L1440 348 L1440 800 Z"
              opacity="0.32"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 400 Q220 385, 440 375 Q660 365, 880 360 Q1100 355, 1320 350 L1440 348 L1440 800 Z"
              opacity="0.28"
            />
          </g>
          
          {/* 3D Green Hills Layer 3 - Left Side Mid Hills (Rising with Natural Variation) */}
          <g>
            <path
              fill="url(#hillGradientCTA)"
              d="M0 800 L0 445 Q105 440, 210 435 Q340 430, 490 425 Q640 420, 790 417 Q940 413, 1090 410 Q1210 407, 1310 405 L1440 403 L1440 800 Z"
              opacity="0.94"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 445 Q105 440, 210 435 Q340 430, 490 425 Q640 420, 790 417 Q940 413, 1090 410 Q1210 407, 1310 405 L1440 403 L1440 800 Z"
              opacity="0.22"
            />
          </g>
          
          {/* 3D Green Hills Layer 3A - Left Side Additional Mid Layer */}
          <g>
            <path
              fill="url(#forestGreen)"
              d="M0 800 L0 460 Q115 455, 230 450 Q370 445, 530 440 Q690 435, 850 432 Q1010 428, 1150 425 Q1260 422, 1350 420 L1440 418 L1440 800 Z"
              opacity="0.93"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 460 Q115 455, 230 450 Q370 445, 530 440 Q690 435, 850 432 Q1010 428, 1150 425 Q1260 422, 1350 420 L1440 418 L1440 800 Z"
              opacity="0.23"
            />
          </g>
          
          {/* 3D Green Hills Layer 3B - Right Side Mid Hills (Bigger & Complete Range) - Enhanced Visibility */}
          <g>
            <path
              fill="url(#forestGreen)"
              d="M0 800 L0 460 Q240 445, 480 435 Q720 425, 960 420 Q1200 415, 1380 410 L1440 408 L1440 800 Z"
              opacity="0.96"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 460 Q240 445, 480 435 Q720 425, 960 420 Q1200 415, 1380 410 L1440 408 L1440 800 Z"
              opacity="0.30"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 460 Q240 445, 480 435 Q720 425, 960 420 Q1200 415, 1380 410 L1440 408 L1440 800 Z"
              opacity="0.26"
            />
          </g>
          
          {/* 3D Green Hills Layer 4 - Left Side Foreground Hills (Rising with Natural Curves) */}
          <g>
            <path
              fill="url(#forestGreen)"
              d="M0 800 L0 495 Q100 490, 200 485 Q330 480, 480 475 Q630 470, 780 467 Q930 463, 1080 460 Q1200 457, 1300 455 L1440 453 L1440 800 Z"
              opacity="0.92"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 495 Q100 490, 200 485 Q330 480, 480 475 Q630 470, 780 467 Q930 463, 1080 460 Q1200 457, 1300 455 L1440 453 L1440 800 Z"
              opacity="0.25"
            />
          </g>
          
          {/* 3D Green Hills Layer 4A - Left Side Additional Foreground Layer */}
          <g>
            <path
              fill="url(#forestDark)"
              d="M0 800 L0 505 Q110 500, 220 495 Q360 490, 520 485 Q680 480, 840 477 Q1000 473, 1140 470 Q1250 467, 1330 465 L1440 463 L1440 800 Z"
              opacity="0.91"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 505 Q110 500, 220 495 Q360 490, 520 485 Q680 480, 840 477 Q1000 473, 1140 470 Q1250 467, 1330 465 L1440 463 L1440 800 Z"
              opacity="0.21"
            />
          </g>
          
          {/* 3D Green Hills Layer 4B - Right Side Foreground Hills (Bigger & Complete Range) - Enhanced Visibility */}
          <g>
            <path
              fill="url(#forestDark)"
              d="M0 800 L0 510 Q260 495, 520 485 Q780 475, 1040 470 Q1300 465, 1420 460 L1440 458 L1440 800 Z"
              opacity="0.94"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 510 Q260 495, 520 485 Q780 475, 1040 470 Q1300 465, 1420 460 L1440 458 L1440 800 Z"
              opacity="0.28"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 510 Q260 495, 520 485 Q780 475, 1040 470 Q1300 465, 1420 460 L1440 458 L1440 800 Z"
              opacity="0.25"
            />
          </g>
          
          {/* 3D Green Hills Layer 5 - Left Side Closer Hills (Rising with Natural Incline) */}
          <g>
            <path
              fill="url(#forestDark)"
              d="M0 800 L0 545 Q95 540, 190 535 Q310 530, 450 525 Q590 520, 730 517 Q870 513, 1010 510 Q1130 507, 1230 505 L1440 503 L1440 800 Z"
              opacity="0.90"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 545 Q95 540, 190 535 Q310 530, 450 525 Q590 520, 730 517 Q870 513, 1010 510 Q1130 507, 1230 505 L1440 503 L1440 800 Z"
              opacity="0.20"
            />
          </g>
          
          {/* 3D Green Hills Layer 5A - Left Side Additional Closer Layer */}
          <g>
            <path
              fill="url(#hillGradientCTA)"
              d="M0 800 L0 555 Q105 550, 210 545 Q340 540, 490 535 Q640 530, 790 527 Q940 523, 1080 520 Q1200 517, 1290 515 L1440 513 L1440 800 Z"
              opacity="0.89"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 555 Q105 550, 210 545 Q340 540, 490 535 Q640 530, 790 527 Q940 523, 1080 520 Q1200 517, 1290 515 L1440 513 L1440 800 Z"
              opacity="0.19"
            />
          </g>
          
          {/* 3D Green Hills Layer 5B - Right Side Closer Hills (Bigger & Complete Range) - Enhanced Visibility */}
          <g>
            <path
              fill="url(#hillGradientCTA)"
              d="M0 800 L0 560 Q280 550, 560 542 Q840 535, 1120 530 Q1360 525, 1440 523 L1440 800 Z"
              opacity="0.92"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 560 Q280 550, 560 542 Q840 535, 1120 530 Q1360 525, 1440 523 L1440 800 Z"
              opacity="0.26"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 560 Q280 550, 560 542 Q840 535, 1120 530 Q1360 525, 1440 523 L1440 800 Z"
              opacity="0.22"
            />
          </g>
          
          {/* 3D Green Hills Layer 6 - Very Close Hills with Detailed Curves */}
          <g>
            <path
              fill="url(#hillGradientCTA)"
              d="M0 800 L0 620 Q70 615, 150 610 Q250 605, 360 600 Q480 595, 600 592 Q720 588, 840 586 Q960 583, 1080 580 Q1200 577, 1320 574 L1440 572 L1440 800 Z"
              opacity="0.88"
            />
            <path
              fill="url(#hillSideShadowLeft)"
              d="M0 800 L0 620 Q70 615, 150 610 Q250 605, 360 600 Q480 595, 600 592 Q720 588, 840 586 Q960 583, 1080 580 Q1200 577, 1320 574 L1440 572 L1440 800 Z"
              opacity="0.23"
            />
          </g>
          
          {/* 3D Green Hills Layer 7 - Closest Hills with Fine Details */}
          <g>
            <path
              fill="url(#forestGreen)"
              d="M0 800 L0 670 Q60 667, 130 664 Q220 660, 320 657 Q430 653, 540 650 Q650 647, 760 644 Q870 641, 980 638 Q1090 635, 1200 632 Q1310 629, 1420 626 L1440 625 L1440 800 Z"
              opacity="0.86"
            />
            <path
              fill="url(#hillSideHighlightRight)"
              d="M0 800 L0 670 Q60 667, 130 664 Q220 660, 320 657 Q430 653, 540 650 Q650 647, 760 644 Q870 641, 980 638 Q1090 635, 1200 632 Q1310 629, 1420 626 L1440 625 L1440 800 Z"
              opacity="0.18"
            />
          </g>
          
          {/* 3D Green Hills Layer 8 - Additional Very Close Hills */}
          <g>
            <path
              fill="url(#forestDark)"
              d="M0 800 L0 710 Q50 708, 110 705 Q190 701, 280 698 Q380 694, 480 691 Q580 688, 680 685 Q780 682, 880 679 Q980 676, 1080 673 Q1180 670, 1280 667 Q1380 664, 1440 662 L1440 800 Z"
              opacity="0.84"
            />
          </g>
          
          {/* 3D Green Hills Layer 9 - Additional Foreground Hills */}
          <g>
            <path
              fill="url(#hillGradientCTA)"
              d="M0 800 L0 730 Q40 728, 90 725 Q160 721, 240 718 Q330 714, 420 711 Q510 708, 600 705 Q690 702, 780 699 Q870 696, 960 693 Q1050 690, 1140 687 Q1230 684, 1320 681 Q1400 678, 1440 676 L1440 800 Z"
              opacity="0.82"
            />
          </g>
          
          {/* 3D Green Hills Layer 10 - Final Foreground Layer */}
          <g>
            <path
              fill="url(#forestGreen)"
              d="M0 800 L0 750 Q30 748, 70 745 Q130 741, 200 738 Q280 734, 360 731 Q440 728, 520 725 Q600 722, 680 719 Q760 716, 840 713 Q920 710, 1000 707 Q1080 704, 1160 701 Q1240 698, 1320 695 Q1400 692, 1440 690 L1440 800 Z"
              opacity="0.80"
            />
          </g>
          
          {/* 3D Hill Shadows for Enhanced Depth - Multiple Layers with Elevation Variation */}
          {/* Left Side Shadows - Rising from Lower Elevation */}
          <path
            fill="url(#hillShadow)"
            d="M0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318 L1440 800 L0 800 Z"
            opacity="0.4"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 375 Q90 370, 180 365 Q300 360, 440 355 Q580 350, 720 347 Q860 343, 1000 340 Q1140 337, 1260 335 L1440 333 L1440 800 L0 800 Z"
            opacity="0.38"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 395 Q110 390, 220 385 Q350 380, 500 375 Q650 370, 800 367 Q950 363, 1100 360 Q1230 357, 1340 355 L1440 353 L1440 800 L0 800 Z"
            opacity="0.35"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 410 Q120 405, 240 400 Q380 395, 540 390 Q700 385, 860 382 Q1020 378, 1160 375 Q1280 372, 1380 370 L1440 368 L1440 800 L0 800 Z"
            opacity="0.32"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 445 Q105 440, 210 435 Q340 430, 490 425 Q640 420, 790 417 Q940 413, 1090 410 Q1210 407, 1310 405 L1440 403 L1440 800 L0 800 Z"
            opacity="0.30"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 460 Q115 455, 230 450 Q370 445, 530 440 Q690 435, 850 432 Q1010 428, 1150 425 Q1260 422, 1350 420 L1440 418 L1440 800 L0 800 Z"
            opacity="0.28"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 495 Q100 490, 200 485 Q330 480, 480 475 Q630 470, 780 467 Q930 463, 1080 460 Q1200 457, 1300 455 L1440 453 L1440 800 L0 800 Z"
            opacity="0.26"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 505 Q110 500, 220 495 Q360 490, 520 485 Q680 480, 840 477 Q1000 473, 1140 470 Q1250 467, 1330 465 L1440 463 L1440 800 L0 800 Z"
            opacity="0.24"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 545 Q95 540, 190 535 Q310 530, 450 525 Q590 520, 730 517 Q870 513, 1010 510 Q1130 507, 1230 505 L1440 503 L1440 800 L0 800 Z"
            opacity="0.22"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 555 Q105 550, 210 545 Q340 540, 490 535 Q640 530, 790 527 Q940 523, 1080 520 Q1200 517, 1290 515 L1440 513 L1440 800 L0 800 Z"
            opacity="0.20"
          />
          {/* Right Side Shadows - Enhanced Visibility */}
          <path
            fill="url(#hillShadow)"
            d="M0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305 L1440 800 L0 800 Z"
            opacity="0.45"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 400 Q220 385, 440 375 Q660 365, 880 360 Q1100 355, 1320 350 L1440 348 L1440 800 L0 800 Z"
            opacity="0.40"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 460 Q240 445, 480 435 Q720 425, 960 420 Q1200 415, 1380 410 L1440 408 L1440 800 L0 800 Z"
            opacity="0.35"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 510 Q260 495, 520 485 Q780 475, 1040 470 Q1300 465, 1420 460 L1440 458 L1440 800 L0 800 Z"
            opacity="0.32"
          />
          <path
            fill="url(#hillShadow)"
            d="M0 560 Q280 550, 560 542 Q840 535, 1120 530 Q1360 525, 1440 523 L1440 800 L0 800 Z"
            opacity="0.28"
          />
          
          {/* Enhanced 3D Ridge Lines - Realistic & Appealing Design with Depth */}
          {/* Ridge Lines with 3D Shadows and Highlights for Realism */}
          <g>
            {/* Ridge Line 1 - Left Side Background Hills (Rising from Snowy Base) */}
            <g opacity="0.75">
              {/* Deep Shadow Layer */}
              <path
                d="M0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318"
                stroke="url(#ridgeShadow)"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Main Ridge - Dark Base */}
              <path
                d="M0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318"
                stroke="rgb(var(--brand-nature-deep-rgb, 26 61 10))"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* 3D Highlight - Light Source from Right */}
              <path
                d="M0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318"
                stroke="url(#ridgeHighlight)"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Top Edge Highlight */}
              <path
                d="M0 360 Q100 355, 200 350 Q320 345, 460 340 Q600 335, 740 332 Q880 328, 1020 325 Q1160 322, 1280 320 L1440 318"
                stroke="rgb(var(--brand-nature-light-rgb, 90 143 63))"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.4"
              />
            </g>
            
            {/* Ridge Line 1A - Left Side Additional Background Layer */}
            <g opacity="0.74">
              <path
                d="M0 375 Q90 370, 180 365 Q300 360, 440 355 Q580 350, 720 347 Q860 343, 1000 340 Q1140 337, 1260 335 L1440 333"
                stroke="url(#ridgeShadow)"
                strokeWidth="4.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 375 Q90 370, 180 365 Q300 360, 440 355 Q580 350, 720 347 Q860 343, 1000 340 Q1140 337, 1260 335 L1440 333"
                stroke="rgb(var(--brand-nature-deep-rgb, 26 61 10))"
                strokeWidth="3.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 375 Q90 370, 180 365 Q300 360, 440 355 Q580 350, 720 347 Q860 343, 1000 340 Q1140 337, 1260 335 L1440 333"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.9"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 1B - Right Side Background Hills (Bigger & Complete Range) - Enhanced Visibility */}
            <g opacity="0.85">
              <path
                d="M0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305"
                stroke="url(#ridgeShadow)"
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305"
                stroke="rgb(var(--brand-nature-deep-rgb, 26 61 10))"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305"
                stroke="url(#ridgeHighlight)"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 370 Q200 355, 400 340 Q600 330, 800 325 Q1000 320, 1200 315 Q1350 310, 1440 305"
                stroke="rgb(var(--brand-nature-light-rgb, 90 143 63))"
                strokeWidth="1.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.5"
              />
            </g>
            
            {/* Ridge Line 2 - Left Side Mid-Background Hills with 3D Effect */}
            <g opacity="0.78">
              <path
                d="M0 395 Q110 390, 220 385 Q350 380, 500 375 Q650 370, 800 367 Q950 363, 1100 360 Q1230 357, 1340 355 L1440 353"
                stroke="url(#ridgeShadow)"
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 395 Q110 390, 220 385 Q350 380, 500 375 Q650 370, 800 367 Q950 363, 1100 360 Q1230 357, 1340 355 L1440 353"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 395 Q110 390, 220 385 Q350 380, 500 375 Q650 370, 800 367 Q950 363, 1100 360 Q1230 357, 1340 355 L1440 353"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 395 Q110 390, 220 385 Q350 380, 500 375 Q650 370, 800 367 Q950 363, 1100 360 Q1230 357, 1340 355 L1440 353"
                stroke="rgb(var(--brand-nature-light-rgb, 90 143 63))"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.35"
              />
            </g>
            
            {/* Ridge Line 2A - Left Side Additional Mid-Background Layer */}
            <g opacity="0.77">
              <path
                d="M0 410 Q120 405, 240 400 Q380 395, 540 390 Q700 385, 860 382 Q1020 378, 1160 375 Q1280 372, 1380 370 L1440 368"
                stroke="url(#ridgeShadow)"
                strokeWidth="4.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 410 Q120 405, 240 400 Q380 395, 540 390 Q700 385, 860 382 Q1020 378, 1160 375 Q1280 372, 1380 370 L1440 368"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 410 Q120 405, 240 400 Q380 395, 540 390 Q700 385, 860 382 Q1020 378, 1160 375 Q1280 372, 1380 370 L1440 368"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 2B - Right Side Mid-Background Hills (Bigger & Complete Range) - Enhanced Visibility */}
            <g opacity="0.82">
              <path
                d="M0 400 Q220 385, 440 375 Q660 365, 880 360 Q1100 355, 1320 350 L1440 348"
                stroke="url(#ridgeShadow)"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 400 Q220 385, 440 375 Q660 365, 880 360 Q1100 355, 1320 350 L1440 348"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 400 Q220 385, 440 375 Q660 365, 880 360 Q1100 355, 1320 350 L1440 348"
                stroke="url(#ridgeHighlight)"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 3 - Left Side Mid Hills with Uneven Natural Variation */}
            <g opacity="0.82">
              <path
                d="M0 445 Q105 440, 210 435 Q340 430, 490 425 Q640 420, 790 417 Q940 413, 1090 410 Q1210 407, 1310 405 L1440 403"
                stroke="url(#ridgeShadow)"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 445 Q105 440, 210 435 Q340 430, 490 425 Q640 420, 790 417 Q940 413, 1090 410 Q1210 407, 1310 405 L1440 403"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 445 Q105 440, 210 435 Q340 430, 490 425 Q640 420, 790 417 Q940 413, 1090 410 Q1210 407, 1310 405 L1440 403"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 3A - Left Side Additional Mid Layer */}
            <g opacity="0.81">
              <path
                d="M0 460 Q115 455, 230 450 Q370 445, 530 440 Q690 435, 850 432 Q1010 428, 1150 425 Q1260 422, 1350 420 L1440 418"
                stroke="url(#ridgeShadow)"
                strokeWidth="3.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 460 Q115 455, 230 450 Q370 445, 530 440 Q690 435, 850 432 Q1010 428, 1150 425 Q1260 422, 1350 420 L1440 418"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="2.3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 460 Q115 455, 230 450 Q370 445, 530 440 Q690 435, 850 432 Q1010 428, 1150 425 Q1260 422, 1350 420 L1440 418"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 3B - Right Side Mid Hills (Bigger & Complete Range) - Enhanced Visibility */}
            <g opacity="0.84">
              <path
                d="M0 460 Q240 445, 480 435 Q720 425, 960 420 Q1200 415, 1380 410 L1440 408"
                stroke="url(#ridgeShadow)"
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 460 Q240 445, 480 435 Q720 425, 960 420 Q1200 415, 1380 410 L1440 408"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 460 Q240 445, 480 435 Q720 425, 960 420 Q1200 415, 1380 410 L1440 408"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 4 - Left Side Foreground Hills with Natural Curves */}
            <g opacity="0.85">
              <path
                d="M0 495 Q100 490, 200 485 Q330 480, 480 475 Q630 470, 780 467 Q930 463, 1080 460 Q1200 457, 1300 455 L1440 453"
                stroke="url(#ridgeShadow)"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 495 Q100 490, 200 485 Q330 480, 480 475 Q630 470, 780 467 Q930 463, 1080 460 Q1200 457, 1300 455 L1440 453"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 495 Q100 490, 200 485 Q330 480, 480 475 Q630 470, 780 467 Q930 463, 1080 460 Q1200 457, 1300 455 L1440 453"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 4A - Left Side Additional Foreground Layer */}
            <g opacity="0.84">
              <path
                d="M0 505 Q110 500, 220 495 Q360 490, 520 485 Q680 480, 840 477 Q1000 473, 1140 470 Q1250 467, 1330 465 L1440 463"
                stroke="url(#ridgeShadow)"
                strokeWidth="3.3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 505 Q110 500, 220 495 Q360 490, 520 485 Q680 480, 840 477 Q1000 473, 1140 470 Q1250 467, 1330 465 L1440 463"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="1.9"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 505 Q110 500, 220 495 Q360 490, 520 485 Q680 480, 840 477 Q1000 473, 1140 470 Q1250 467, 1330 465 L1440 463"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.95"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 4B - Right Side Foreground Hills (Bigger & Complete Range) - Enhanced Visibility */}
            <g opacity="0.86">
              <path
                d="M0 510 Q260 495, 520 485 Q780 475, 1040 470 Q1300 465, 1420 460 L1440 458"
                stroke="url(#ridgeShadow)"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 510 Q260 495, 520 485 Q780 475, 1040 470 Q1300 465, 1420 460 L1440 458"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 510 Q260 495, 520 485 Q780 475, 1040 470 Q1300 465, 1420 460 L1440 458"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 5 - Left Side Closer Hills with Natural Incline */}
            <g opacity="0.88">
              <path
                d="M0 545 Q95 540, 190 535 Q310 530, 450 525 Q590 520, 730 517 Q870 513, 1010 510 Q1130 507, 1230 505 L1440 503"
                stroke="url(#ridgeShadow)"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 545 Q95 540, 190 535 Q310 530, 450 525 Q590 520, 730 517 Q870 513, 1010 510 Q1130 507, 1230 505 L1440 503"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 545 Q95 540, 190 535 Q310 530, 450 525 Q590 520, 730 517 Q870 513, 1010 510 Q1130 507, 1230 505 L1440 503"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.9"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 5A - Left Side Additional Closer Layer */}
            <g opacity="0.87">
              <path
                d="M0 555 Q105 550, 210 545 Q340 540, 490 535 Q640 530, 790 527 Q940 523, 1080 520 Q1200 517, 1290 515 L1440 513"
                stroke="url(#ridgeShadow)"
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 555 Q105 550, 210 545 Q340 540, 490 535 Q640 530, 790 527 Q940 523, 1080 520 Q1200 517, 1290 515 L1440 513"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="1.7"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 555 Q105 550, 210 545 Q340 540, 490 535 Q640 530, 790 527 Q940 523, 1080 520 Q1200 517, 1290 515 L1440 513"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.85"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 5B - Right Side Closer Hills (Bigger & Complete Range) - Enhanced Visibility */}
            <g opacity="0.88">
              <path
                d="M0 560 Q280 550, 560 542 Q840 535, 1120 530 Q1360 525, 1440 523"
                stroke="url(#ridgeShadow)"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 560 Q280 550, 560 542 Q840 535, 1120 530 Q1360 525, 1440 523"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 560 Q280 550, 560 542 Q840 535, 1120 530 Q1360 525, 1440 523"
                stroke="url(#ridgeHighlight)"
                strokeWidth="1.1"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 6 - Very Close Hills with Detailed Curves */}
            <g opacity="0.90">
              <path
                d="M0 620 Q70 615, 150 610 Q250 605, 360 600 Q480 595, 600 592 Q720 588, 840 586 Q960 583, 1080 580 Q1200 577, 1320 574 L1440 572"
                stroke="url(#ridgeShadow)"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 620 Q70 615, 150 610 Q250 605, 360 600 Q480 595, 600 592 Q720 588, 840 586 Q960 583, 1080 580 Q1200 577, 1320 574 L1440 572"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 620 Q70 615, 150 610 Q250 605, 360 600 Q480 595, 600 592 Q720 588, 840 586 Q960 583, 1080 580 Q1200 577, 1320 574 L1440 572"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.7"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 7 - Closest Hills with Fine Details */}
            <g opacity="0.92">
              <path
                d="M0 670 Q60 667, 130 664 Q220 660, 320 657 Q430 653, 540 650 Q650 647, 760 644 Q870 641, 980 638 Q1090 635, 1200 632 Q1310 629, 1420 626 L1440 625"
                stroke="url(#ridgeShadow)"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 670 Q60 667, 130 664 Q220 660, 320 657 Q430 653, 540 650 Q650 647, 760 644 Q870 641, 980 638 Q1090 635, 1200 632 Q1310 629, 1420 626 L1440 625"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="1.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 670 Q60 667, 130 664 Q220 660, 320 657 Q430 653, 540 650 Q650 647, 760 644 Q870 641, 980 638 Q1090 635, 1200 632 Q1310 629, 1420 626 L1440 625"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 8 - Additional Very Close Hills */}
            <g opacity="0.94">
              <path
                d="M0 710 Q50 708, 110 705 Q190 701, 280 698 Q380 694, 480 691 Q580 688, 680 685 Q780 682, 880 679 Q980 676, 1080 673 Q1180 670, 1280 667 Q1380 664, 1440 662"
                stroke="url(#ridgeShadow)"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 710 Q50 708, 110 705 Q190 701, 280 698 Q380 694, 480 691 Q580 688, 680 685 Q780 682, 880 679 Q980 676, 1080 673 Q1180 670, 1280 667 Q1380 664, 1440 662"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 710 Q50 708, 110 705 Q190 701, 280 698 Q380 694, 480 691 Q580 688, 680 685 Q780 682, 880 679 Q980 676, 1080 673 Q1180 670, 1280 667 Q1380 664, 1440 662"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 9 - Additional Foreground Hills */}
            <g opacity="0.95">
              <path
                d="M0 730 Q40 728, 90 725 Q160 721, 240 718 Q330 714, 420 711 Q510 708, 600 705 Q690 702, 780 699 Q870 696, 960 693 Q1050 690, 1140 687 Q1230 684, 1320 681 Q1400 678, 1440 676"
                stroke="url(#ridgeShadow)"
                strokeWidth="1.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 730 Q40 728, 90 725 Q160 721, 240 718 Q330 714, 420 711 Q510 708, 600 705 Q690 702, 780 699 Q870 696, 960 693 Q1050 690, 1140 687 Q1230 684, 1320 681 Q1400 678, 1440 676"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="0.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 730 Q40 728, 90 725 Q160 721, 240 718 Q330 714, 420 711 Q510 708, 600 705 Q690 702, 780 699 Q870 696, 960 693 Q1050 690, 1140 687 Q1230 684, 1320 681 Q1400 678, 1440 676"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Ridge Line 10 - Final Foreground Layer */}
            <g opacity="0.96">
              <path
                d="M0 750 Q30 748, 70 745 Q130 741, 200 738 Q280 734, 360 731 Q440 728, 520 725 Q600 722, 680 719 Q760 716, 840 713 Q920 710, 1000 707 Q1080 704, 1160 701 Q1240 698, 1320 695 Q1400 692, 1440 690"
                stroke="url(#ridgeShadow)"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 750 Q30 748, 70 745 Q130 741, 200 738 Q280 734, 360 731 Q440 728, 520 725 Q600 722, 680 719 Q760 716, 840 713 Q920 710, 1000 707 Q1080 704, 1160 701 Q1240 698, 1320 695 Q1400 692, 1440 690"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="0.7"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M0 750 Q30 748, 70 745 Q130 741, 200 738 Q280 734, 360 731 Q440 728, 520 725 Q600 722, 680 719 Q760 716, 840 713 Q920 710, 1000 707 Q1080 704, 1160 701 Q1240 698, 1320 695 Q1400 692, 1440 690"
                stroke="url(#ridgeHighlight)"
                strokeWidth="0.35"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            
            {/* Additional Secondary Ridge Lines for More Detail */}
            <g opacity="0.4">
              {/* Secondary Ridge 1 - Between Main Ridges (Updated for Higher Hills) */}
              <path
                d="M0 425 Q190 405, 380 395 Q570 385, 760 380 Q950 375, 1140 370 Q1290 365, 1440 360"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="3,2"
              />
              {/* Secondary Ridge 2 */}
              <path
                d="M0 475 Q175 455, 350 445 Q525 435, 700 430 Q875 425, 1050 420 Q1200 415, 1440 410"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="0.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="2,3"
              />
              {/* Secondary Ridge 3 */}
              <path
                d="M0 525 Q155 510, 310 505 Q465 500, 620 495 Q775 490, 930 485 Q1080 480, 1440 475"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="0.7"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="2,2"
              />
              {/* Secondary Ridge 4 */}
              <path
                d="M0 575 Q110 565, 220 560 Q330 555, 440 550 Q550 545, 660 540 Q770 535, 880 530 Q990 525, 1100 520 Q1200 515, 1440 510"
                stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))"
                strokeWidth="0.6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1.5,2"
              />
              {/* Secondary Ridge 5 - Additional for More Range */}
              <path
                d="M0 625 Q100 615, 200 610 Q300 605, 400 600 Q500 595, 600 590 Q700 585, 800 580 Q900 575, 1000 570 Q1100 565, 1200 560 Q1300 555, 1440 550"
                stroke="rgb(var(--brand-nature-rgb, 45 80 22))"
                strokeWidth="0.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1.5,2"
              />
            </g>
          </g>
          
          {/* Dense Forest Trees - Following Hill Contours & Elevation (Updated Positions for Increased Hills) */}
          <g opacity="0.8">
            {/* Trees on Background Hills (Higher Elevation) - Updated Y positions */}
            {/* Left side - Background hills */}
            <g transform="translate(100, 480)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(250, 475)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(420, 470)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            {/* Center - Background hills */}
            <g transform="translate(600, 465)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(780, 460)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            {/* Right side - Background hills */}
            <g transform="translate(950, 455)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1120, 450)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1300, 445)">
              <path d="M0 0 L-5 -20 L-10 -20 L-8 -40 L-12 -40 L-10 -60 L-14 -60 L-12 -80 L-16 -80 L0 -100 L16 -80 L12 -80 L14 -60 L10 -60 L12 -40 L8 -40 L10 -20 L5 -20 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="20" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="5" strokeLinecap="round" />
            </g>
            
            {/* Trees on Mid Hills (Medium Elevation) - Updated Y positions */}
            <g transform="translate(180, 525)">
              <path d="M0 0 L-4 -18 L-8 -18 L-6 -35 L-10 -35 L-8 -50 L-12 -50 L-10 -65 L-14 -65 L0 -85 L14 -65 L10 -65 L12 -50 L8 -50 L10 -35 L6 -35 L8 -18 L4 -18 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="18" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="4" strokeLinecap="round" />
            </g>
            
            <g transform="translate(350, 520)">
              <path d="M0 0 L-4 -18 L-8 -18 L-6 -35 L-10 -35 L-8 -50 L-12 -50 L-10 -65 L-14 -65 L0 -85 L14 -65 L10 -65 L12 -50 L8 -50 L10 -35 L6 -35 L8 -18 L4 -18 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="18" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="4" strokeLinecap="round" />
            </g>
            
            <g transform="translate(520, 515)">
              <path d="M0 0 L-4 -18 L-8 -18 L-6 -35 L-10 -35 L-8 -50 L-12 -50 L-10 -65 L-14 -65 L0 -85 L14 -65 L10 -65 L12 -50 L8 -50 L10 -35 L6 -35 L8 -18 L4 -18 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="18" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="4" strokeLinecap="round" />
            </g>
            
            <g transform="translate(700, 510)">
              <path d="M0 0 L-4 -18 L-8 -18 L-6 -35 L-10 -35 L-8 -50 L-12 -50 L-10 -65 L-14 -65 L0 -85 L14 -65 L10 -65 L12 -50 L8 -50 L10 -35 L6 -35 L8 -18 L4 -18 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="18" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="4" strokeLinecap="round" />
            </g>
            
            <g transform="translate(880, 505)">
              <path d="M0 0 L-4 -18 L-8 -18 L-6 -35 L-10 -35 L-8 -50 L-12 -50 L-10 -65 L-14 -65 L0 -85 L14 -65 L10 -65 L12 -50 L8 -50 L10 -35 L6 -35 L8 -18 L4 -18 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="18" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="4" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1050, 500)">
              <path d="M0 0 L-4 -18 L-8 -18 L-6 -35 L-10 -35 L-8 -50 L-12 -50 L-10 -65 L-14 -65 L0 -85 L14 -65 L10 -65 L12 -50 L8 -50 L10 -35 L6 -35 L8 -18 L4 -18 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="18" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="4" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1230, 495)">
              <path d="M0 0 L-4 -18 L-8 -18 L-6 -35 L-10 -35 L-8 -50 L-12 -50 L-10 -65 L-14 -65 L0 -85 L14 -65 L10 -65 L12 -50 L8 -50 L10 -35 L6 -35 L8 -18 L4 -18 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="18" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="4" strokeLinecap="round" />
            </g>
            
            {/* Trees on Foreground Hills (Lower Elevation) - Updated Y positions */}
            <g transform="translate(120, 575)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="3" strokeLinecap="round" />
            </g>
            
            <g transform="translate(280, 570)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="3" strokeLinecap="round" />
            </g>
            
            <g transform="translate(450, 565)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="3" strokeLinecap="round" />
            </g>
            
            <g transform="translate(620, 560)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="3" strokeLinecap="round" />
            </g>
        
            <g transform="translate(800, 555)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="3" strokeLinecap="round" />
            </g>
            
            <g transform="translate(970, 550)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="3" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1150, 545)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="3" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1330, 540)">
              <path d="M0 0 L-3 -15 L-6 -15 L-5 -28 L-8 -28 L-6 -40 L-10 -40 L-8 -52 L-12 -52 L0 -70 L12 -52 L8 -52 L10 -40 L6 -40 L8 -28 L5 -28 L6 -15 L3 -15 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="15" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="3" strokeLinecap="round" />
            </g>
            
            {/* Trees on Closest Hills (Lowest Elevation) - Updated Y positions */}
            <g transform="translate(200, 630)">
              <path d="M0 0 L-2 -12 L-4 -12 L-3 -22 L-6 -22 L-5 -32 L-8 -32 L-6 -42 L-10 -42 L0 -58 L10 -42 L6 -42 L8 -32 L5 -32 L6 -22 L3 -22 L4 -12 L2 -12 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(360, 625)">
              <path d="M0 0 L-2 -12 L-4 -12 L-3 -22 L-6 -22 L-5 -32 L-8 -32 L-6 -42 L-10 -42 L0 -58 L10 -42 L6 -42 L8 -32 L5 -32 L6 -22 L3 -22 L4 -12 L2 -12 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(540, 620)">
              <path d="M0 0 L-2 -12 L-4 -12 L-3 -22 L-6 -22 L-5 -32 L-8 -32 L-6 -42 L-10 -42 L0 -58 L10 -42 L6 -42 L8 -32 L5 -32 L6 -22 L3 -22 L4 -12 L2 -12 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(720, 615)">
              <path d="M0 0 L-2 -12 L-4 -12 L-3 -22 L-6 -22 L-5 -32 L-8 -32 L-6 -42 L-10 -42 L0 -58 L10 -42 L6 -42 L8 -32 L5 -32 L6 -22 L3 -22 L4 -12 L2 -12 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(900, 610)">
              <path d="M0 0 L-2 -12 L-4 -12 L-3 -22 L-6 -22 L-5 -32 L-8 -32 L-6 -42 L-10 -42 L0 -58 L10 -42 L6 -42 L8 -32 L5 -32 L6 -22 L3 -22 L4 -12 L2 -12 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1080, 605)">
              <path d="M0 0 L-2 -12 L-4 -12 L-3 -22 L-6 -22 L-5 -32 L-8 -32 L-6 -42 L-10 -42 L0 -58 L10 -42 L6 -42 L8 -32 L5 -32 L6 -22 L3 -22 L4 -12 L2 -12 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1260, 600)">
              <path d="M0 0 L-2 -12 L-4 -12 L-3 -22 L-6 -22 L-5 -32 L-8 -32 L-6 -42 L-10 -42 L0 -58 L10 -42 L6 -42 L8 -32 L5 -32 L6 -22 L3 -22 L4 -12 L2 -12 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            
            {/* Trees on Very Close Hills (New Layer) */}
            <g transform="translate(140, 685)">
              <path d="M0 0 L-2 -10 L-3 -10 L-2 -18 L-5 -18 L-3 -26 L-6 -26 L-4 -34 L-8 -34 L0 -48 L8 -34 L4 -34 L6 -26 L3 -26 L5 -18 L2 -18 L3 -10 L2 -10 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2" strokeLinecap="round" />
            </g>
            
            <g transform="translate(300, 680)">
              <path d="M0 0 L-2 -10 L-3 -10 L-2 -18 L-5 -18 L-3 -26 L-6 -26 L-4 -34 L-8 -34 L0 -48 L8 -34 L4 -34 L6 -26 L3 -26 L5 -18 L2 -18 L3 -10 L2 -10 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="2" strokeLinecap="round" />
            </g>
            
            <g transform="translate(480, 675)">
              <path d="M0 0 L-2 -10 L-3 -10 L-2 -18 L-5 -18 L-3 -26 L-6 -26 L-4 -34 L-8 -34 L0 -48 L8 -34 L4 -34 L6 -26 L3 -26 L5 -18 L2 -18 L3 -10 L2 -10 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2" strokeLinecap="round" />
            </g>
            
            <g transform="translate(660, 670)">
              <path d="M0 0 L-2 -10 L-3 -10 L-2 -18 L-5 -18 L-3 -26 L-6 -26 L-4 -34 L-8 -34 L0 -48 L8 -34 L4 -34 L6 -26 L3 -26 L5 -18 L2 -18 L3 -10 L2 -10 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="2" strokeLinecap="round" />
            </g>
            
            <g transform="translate(840, 665)">
              <path d="M0 0 L-2 -10 L-3 -10 L-2 -18 L-5 -18 L-3 -26 L-6 -26 L-4 -34 L-8 -34 L0 -48 L8 -34 L4 -34 L6 -26 L3 -26 L5 -18 L2 -18 L3 -10 L2 -10 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1020, 660)">
              <path d="M0 0 L-2 -10 L-3 -10 L-2 -18 L-5 -18 L-3 -26 L-6 -26 L-4 -34 L-8 -34 L0 -48 L8 -34 L4 -34 L6 -26 L3 -26 L5 -18 L2 -18 L3 -10 L2 -10 Z" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgb(var(--brand-nature-mid-rgb, 58 107 31))" strokeWidth="2" strokeLinecap="round" />
            </g>
            
            <g transform="translate(1200, 655)">
              <path d="M0 0 L-2 -10 L-3 -10 L-2 -18 L-5 -18 L-3 -26 L-6 -26 L-4 -34 L-8 -34 L0 -48 L8 -34 L4 -34 L6 -26 L3 -26 L5 -18 L2 -18 L3 -10 L2 -10 Z" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgb(var(--brand-nature-rgb, 45 80 22))" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
          
          {/* High Mountains - Right Side Tall Peaks (Distant Background) */}
          <g opacity="0.85">
            {/* High Mountain Peak 1 - Far Right Background */}
            <path
              fill="url(#highMountainRock)"
              d="M1200 800 L1200 200 L1220 180 L1240 160 L1260 150 L1280 145 L1300 148 L1320 160 L1340 180 L1360 210 L1380 250 L1400 300 L1420 360 L1440 450 L1440 800 Z"
              opacity="0.90"
            />
            <path
              fill="url(#highMountainShadow)"
              d="M1200 800 L1200 200 L1220 180 L1240 160 L1260 150 L1280 145 L1300 148 L1320 160 L1340 180 L1360 210 L1380 250 L1400 300 L1420 360 L1440 450 L1440 800 Z"
              opacity="0.35"
            />
            <path
              fill="url(#highMountainHighlight)"
              d="M1200 200 L1220 180 L1240 160 L1260 150 L1280 145 L1300 148 L1320 160 L1340 180 L1360 210 L1380 250 L1400 300 L1420 360 L1440 450"
              opacity="0.25"
            />
            
            {/* High Mountain Peak 2 - Right Center Background */}
            <path
              fill="url(#highMountainGreen)"
              d="M1100 800 L1100 250 L1120 230 L1140 210 L1160 200 L1180 195 L1200 198 L1220 210 L1240 230 L1260 260 L1280 300 L1300 350 L1320 410 L1340 480 L1360 550 L1380 620 L1400 680 L1420 730 L1440 760 L1440 800 Z"
              opacity="0.88"
            />
            <path
              fill="url(#highMountainShadow)"
              d="M1100 800 L1100 250 L1120 230 L1140 210 L1160 200 L1180 195 L1200 198 L1220 210 L1240 230 L1260 260 L1280 300 L1300 350 L1320 410 L1340 480 L1360 550 L1380 620 L1400 680 L1420 730 L1440 760 L1440 800 Z"
              opacity="0.32"
            />
            
            {/* High Mountain Peak 3 - Right Foreground (Tallest) */}
            <path
              fill="url(#highMountainRock)"
              d="M1000 800 L1000 150 L1020 120 L1040 100 L1060 85 L1080 78 L1100 80 L1120 95 L1140 115 L1160 140 L1180 175 L1200 220 L1220 280 L1240 350 L1260 430 L1280 520 L1300 610 L1320 690 L1340 750 L1360 780 L1380 790 L1400 785 L1420 770 L1440 750 L1440 800 Z"
              opacity="0.92"
            />
            <path
              fill="url(#highMountainShadow)"
              d="M1000 800 L1000 150 L1020 120 L1040 100 L1060 85 L1080 78 L1100 80 L1120 95 L1140 115 L1160 140 L1180 175 L1200 220 L1220 280 L1240 350 L1260 430 L1280 520 L1300 610 L1320 690 L1340 750 L1360 780 L1380 790 L1400 785 L1420 770 L1440 750 L1440 800 Z"
              opacity="0.40"
            />
            <path
              fill="url(#highMountainHighlight)"
              d="M1000 150 L1020 120 L1040 100 L1060 85 L1080 78 L1100 80 L1120 95 L1140 115 L1160 140 L1180 175 L1200 220 L1220 280 L1240 350 L1260 430 L1280 520 L1300 610 L1320 690 L1340 750 L1360 780 L1380 790 L1400 785 L1420 770 L1440 750"
              opacity="0.30"
            />
            
            {/* Mountain Ridge Lines for High Peaks */}
            <g opacity="0.6">
              <path
                d="M1200 200 L1220 180 L1240 160 L1260 150 L1280 145 L1300 148 L1320 160 L1340 180 L1360 210 L1380 250 L1400 300 L1420 360 L1440 450"
                stroke="rgb(var(--brand-slate-deep-rgb, 26 37 47))"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M1100 250 L1120 230 L1140 210 L1160 200 L1180 195 L1200 198 L1220 210 L1240 230 L1260 260 L1280 300 L1300 350 L1320 410 L1340 480 L1360 550 L1380 620 L1400 680 L1420 730 L1440 760"
                stroke="rgb(var(--brand-slate-soft-rgb, 44 62 80))"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M1000 150 L1020 120 L1040 100 L1060 85 L1080 78 L1100 80 L1120 95 L1140 115 L1160 140 L1180 175 L1200 220 L1220 280 L1240 350 L1260 430 L1280 520 L1300 610 L1320 690 L1340 750 L1360 780 L1380 790 L1400 785 L1420 770 L1440 750"
                stroke="rgb(var(--brand-slate-light-rgb, 52 73 94))"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
          
          {/* Additional Bushes & Shrubs - Following Hill Contours (Updated Positions) */}
          <g opacity="0.65">
            {/* Background hills bushes */}
            <ellipse cx="170" cy="485" rx="18" ry="12" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            <ellipse cx="330" cy="480" rx="16" ry="10" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="500" cy="475" rx="20" ry="14" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="680" cy="470" rx="17" ry="11" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            <ellipse cx="860" cy="465" rx="19" ry="13" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="1030" cy="460" rx="18" ry="12" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="1210" cy="455" rx="16" ry="10" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            
            {/* Mid hills bushes */}
            <ellipse cx="230" cy="525" rx="17" ry="11" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="400" cy="520" rx="19" ry="13" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="570" cy="515" rx="18" ry="12" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            <ellipse cx="750" cy="510" rx="16" ry="10" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="930" cy="505" rx="20" ry="14" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="1100" cy="500" rx="17" ry="11" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            
            {/* Foreground hills bushes */}
            <ellipse cx="160" cy="575" rx="15" ry="9" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="320" cy="570" rx="17" ry="11" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="490" cy="565" rx="16" ry="10" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            <ellipse cx="660" cy="560" rx="18" ry="12" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="840" cy="555" rx="15" ry="9" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="1020" cy="550" rx="17" ry="11" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            <ellipse cx="1200" cy="545" rx="16" ry="10" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            
            {/* Closest hills bushes */}
            <ellipse cx="140" cy="685" rx="14" ry="8" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="300" cy="680" rx="16" ry="10" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="480" cy="675" rx="15" ry="9" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            <ellipse cx="660" cy="670" rx="17" ry="11" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
            <ellipse cx="840" cy="665" rx="14" ry="8" fill="rgb(var(--brand-nature-deep-rgb, 26 61 10))" />
            <ellipse cx="1020" cy="660" rx="16" ry="10" fill="rgb(var(--brand-nature-mid-rgb, 58 107 31))" />
            <ellipse cx="1200" cy="655" rx="15" ry="9" fill="rgb(var(--brand-nature-rgb, 45 80 22))" />
          </g>
          
        </svg>
      </div>

      {/* Subtle Light Rays Through Trees */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-yellow-200/20 via-transparent to-transparent blur-sm" />
        <div className="absolute top-0 left-1/2 w-px h-full bg-gradient-to-b from-amber-200/15 via-transparent to-transparent blur-sm" />
        <div className="absolute top-0 left-3/4 w-px h-full bg-gradient-to-b from-yellow-200/20 via-transparent to-transparent blur-sm" />
      </div>

      {/* Main Content - Ultra Premium Typography & Layout with Enhanced Visibility */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Premium Badge - Ultra Enhanced Visibility & Appeal */}
        <div className="inline-flex items-center gap-3 px-8 py-4 mb-8 md:mb-10 bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 backdrop-blur-2xl border-[3px] border-emerald-300/80 rounded-full text-base md:text-lg font-black text-white shadow-[0_12px_48px_rgba(16,185,129,0.6)] hover:shadow-[0_16px_64px_rgba(16,185,129,0.8)] transition-all duration-500 hover:scale-110 hover:-translate-y-1 animate-fade-in">
          <svg className="w-6 h-6 text-white animate-pulse-slow" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span className="relative">
            Your Adventure Awaits
            <span className="absolute -bottom-1 left-0 right-0 h-1 bg-gradient-to-r from-white via-emerald-200 to-white rounded-full opacity-60" />
          </span>
        </div>

        {/* Main Heading - Ultra Premium Typography with Maximum Visibility */}
        <h2 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-black mb-8 md:mb-10 tracking-tight leading-[1.05] animate-fade-in-up">
          <span className="block text-white mb-4 drop-shadow-[0_6px_20px_rgba(0,0,0,0.7)] text-shadow-lg">
            Ready for Your
          </span>
          <span className="block bg-gradient-to-r from-emerald-300 via-green-300 via-emerald-200 to-green-300 bg-clip-text text-transparent animate-gradient-x bg-[length:200%_auto] drop-shadow-[0_6px_30px_rgba(16,185,129,0.8)] text-shadow-2xl">
            Himalayan Adventure?
          </span>
        </h2>

        {/* Subtitle - Ultra Enhanced Visibility & Appeal */}
        <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl text-white mb-12 md:mb-16 max-w-4xl mx-auto leading-relaxed font-bold drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)] animate-fade-in-up animation-delay-200">
          Let our <span className="text-emerald-300 font-black">expert guides</span> help you plan the perfect trekking experience tailored to your <span className="text-green-300 font-black">dreams</span>, <span className="text-emerald-200 font-black">abilities</span>, and the <span className="text-emerald-300 font-black">majestic beauty</span> of the Himalayas.
        </p>

        {/* Ultra Premium CTA Buttons - Maximum Visibility & Appeal */}
        <div className="flex flex-col sm:flex-row gap-6 md:gap-8 justify-center items-center mb-10 md:mb-12 animate-fade-in-up animation-delay-400">
          <Link
            href="/contact"
            className="group relative px-12 md:px-16 py-6 md:py-7 bg-gradient-to-r from-emerald-400 via-green-400 to-emerald-500 text-white rounded-3xl text-lg md:text-xl font-black shadow-[0_15px_60px_rgba(16,185,129,0.7)] hover:shadow-[0_20px_80px_rgba(16,185,129,0.9)] transition-all duration-500 hover:scale-115 hover:-translate-y-3 overflow-hidden w-full sm:w-auto min-w-[280px] md:min-w-[340px] border-[3px] border-emerald-300/70"
          >
            <span className="relative z-10 flex items-center justify-center gap-4">
              <span className="text-xl md:text-2xl">Start Planning Your Trek</span>
              <svg className="w-7 h-7 group-hover:translate-x-3 transition-transform duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-300 via-green-300 to-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="absolute inset-0 bg-white/40 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1500" />
          </Link>

          <a
            href="https://wa.me/9779851087925"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative px-12 md:px-16 py-6 md:py-7 bg-white backdrop-blur-2xl text-emerald-600 rounded-3xl text-lg md:text-xl font-black border-[3px] border-emerald-400/80 hover:bg-emerald-50 hover:border-emerald-500 transition-all duration-500 hover:scale-115 hover:-translate-y-3 shadow-[0_15px_60px_rgba(255,255,255,0.5)] hover:shadow-[0_20px_80px_rgba(255,255,255,0.7)] w-full sm:w-auto min-w-[280px] md:min-w-[340px]"
          >
            <span className="flex items-center justify-center gap-4">
              <svg className="w-7 h-7 text-emerald-600 group-hover:scale-125 transition-transform duration-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
              <span className="text-xl md:text-2xl">WhatsApp Us Now</span>
            </span>
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-emerald-50 via-green-50 to-emerald-50 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </a>
        </div>

        {/* Trust Indicators - Ultra Premium Design with Maximum Visibility */}
        <div className="flex flex-wrap justify-center items-center gap-6 md:gap-8 text-base md:text-lg text-white animate-fade-in-up animation-delay-600">
          <div className="group flex items-center gap-3 bg-gradient-to-r from-white/20 via-white/25 to-white/20 backdrop-blur-xl px-6 py-4 rounded-2xl border-2 border-white/40 shadow-[0_8px_32px_rgba(255,255,255,0.3)] hover:shadow-[0_12px_48px_rgba(255,255,255,0.5)] transition-all duration-500 hover:scale-110 hover:-translate-y-2">
            <div className="relative">
              <svg className="w-8 h-8 text-emerald-300 group-hover:scale-125 transition-transform duration-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div className="absolute inset-0 bg-emerald-300 rounded-full blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-500" />
            </div>
            <span className="font-black text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] text-lg md:text-xl">24/7 Support</span>
          </div>
          <div className="group flex items-center gap-3 bg-gradient-to-r from-white/20 via-white/25 to-white/20 backdrop-blur-xl px-6 py-4 rounded-2xl border-2 border-white/40 shadow-[0_8px_32px_rgba(255,255,255,0.3)] hover:shadow-[0_12px_48px_rgba(255,255,255,0.5)] transition-all duration-500 hover:scale-110 hover:-translate-y-2">
            <div className="relative">
              <svg className="w-8 h-8 text-green-300 group-hover:scale-125 transition-transform duration-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div className="absolute inset-0 bg-green-300 rounded-full blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-500" />
            </div>
            <span className="font-black text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] text-lg md:text-xl">Expert Guides</span>
          </div>
          <div className="group flex items-center gap-3 bg-gradient-to-r from-white/20 via-white/25 to-white/20 backdrop-blur-xl px-6 py-4 rounded-2xl border-2 border-white/40 shadow-[0_8px_32px_rgba(255,255,255,0.3)] hover:shadow-[0_12px_48px_rgba(255,255,255,0.5)] transition-all duration-500 hover:scale-110 hover:-translate-y-2">
            <div className="relative">
              <svg className="w-8 h-8 text-emerald-200 group-hover:scale-125 transition-transform duration-500" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <div className="absolute inset-0 bg-emerald-200 rounded-full blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-500" />
            </div>
            <span className="font-black text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] text-lg md:text-xl">500+ Happy Trekkers</span>
          </div>
        </div>
      </div>
    </section>
  );
}

