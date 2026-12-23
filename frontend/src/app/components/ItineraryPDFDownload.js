"use client";

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';

export default function ItineraryPDFDownload({ trek }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const pdfInfo = trek?.detailedItineraryPdf;

  const getFileName = () => {
    if (pdfInfo?.name) return pdfInfo.name;
    if (trek?.title) {
      return `${trek.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_itinerary.pdf`;
    }
    return 'trek_itinerary.pdf';
  };

  const handleDownload = async () => {
    if (!pdfInfo?.url) return;

    try {
      setIsDownloading(true);
      const response = await fetch(pdfInfo.url);

      if (!response.ok) {
        throw new Error('Unable to download file');
      }

      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = getFileName();
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);
    } catch (error) {
      console.error('PDF download failed:', error);
      alert('Unable to download the itinerary right now. Please try again later.');
    } finally {
      setIsDownloading(false);
    }
  };

  if (!pdfInfo?.url) {
    return (
      <div className="w-full rounded-xl sm:rounded-2xl border border-dashed border-gray-300 bg-white/60 px-4 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm text-gray-500">
        Detailed itinerary PDF will be available soon.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-green-100 bg-gradient-to-br from-white via-green-50/40 to-white p-4 sm:p-5 shadow-lg ring-1 ring-green-100/60">
      <button
        onClick={handleDownload}
        disabled={isDownloading}
        className="group w-full flex items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-r from-green-600 to-green-700 px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base font-semibold text-white transition-all duration-300 hover:from-green-700 hover:to-green-800 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isDownloading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
            <span className="text-xs sm:text-sm">Preparing download...</span>
          </>
        ) : (
          <>
            <Download className="mr-2 h-4 w-4 sm:h-5 sm:w-5 transition-transform group-hover:translate-y-0.5" />
            <span className="text-xs sm:text-base">Download Detailed Itinerary</span>
          </>
        )}
      </button>
    </div>
  );
}

