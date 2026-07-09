import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Map as MapIcon, 
  Activity, 
  Upload, 
  AlertTriangle, 
  CheckCircle, 
  Info,
  Loader2,
  Trees,
  Droplets,
  Crosshair
} from 'lucide-react';
import { APIProvider, Map, AdvancedMarker, Pin, useApiLoadingStatus, APILoadingStatus } from '@vis.gl/react-google-maps';
import { AnalysisResult } from './types';

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

function MapErrorOverlay() {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 bg-red-950/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center border border-red-800">
        <AlertTriangle className="h-10 w-10 text-red-500 mb-4" />
        <h3 className="text-red-400 font-bold mb-2">Google Maps Error: Billing Not Enabled</h3>
        <p className="text-red-200 text-sm max-w-md">
          Your Google Maps Platform API key is invalid or your Google Cloud Project does not have billing enabled.
        </p>
        <p className="text-red-300 text-xs mt-4">
          Please enable billing on your Google Cloud Console to use the Maps JavaScript API.
        </p>
      </div>
    );
  }
  return null;
}

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mapCenter, setMapCenter] = useState({ lat: 6.1260, lng: -1.9700 }); // Default to Ghana region
  const [mapZoom, setMapZoom] = useState(13);

  if (!hasValidKey) {
    return (
      <div className="min-h-screen bg-[#0A0B0D] text-slate-300 font-sans flex items-center justify-center p-6">
        <div className="bg-[#0F1115] border border-slate-800 p-8 rounded-xl max-w-lg w-full text-center shadow-2xl">
          <ShieldAlert className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-4">Google Maps API Key Required</h2>
          <div className="text-sm text-slate-400 space-y-4 text-left">
            <p><strong>Step 1:</strong> Get an API Key from Google Cloud Console.</p>
            <p className="text-amber-400"><strong>Step 2:</strong> Ensure you have <strong>Billing Enabled</strong> on your Google Cloud Project. The Maps JavaScript API and Maps Static API must be enabled.</p>
            <p><strong>Step 3:</strong> Add your key as a secret in AI Studio:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Open <strong>Settings</strong> (⚙️ gear icon, top-right)</li>
              <li>Select <strong>Secrets</strong></li>
              <li>Type <code>GOOGLE_MAPS_PLATFORM_KEY</code> as the name</li>
              <li>Paste your API key and press <strong>Enter</strong></li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setAnalysisResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const loadSampleImage = () => {
    // Jump to known Galamsey hotspot in Ghana
    setMapCenter({ lat: 6.0022, lng: -1.8665 });
    setMapZoom(16);
    setSelectedImage(null);
    setAnalysisResult(null);
    setError(null);
  };

  const analyzeImage = async () => {
    if (!selectedImage && !mapCenter) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      let base64 = undefined;
      let mimeType = undefined;
      let mapOptions = undefined;

      if (selectedImage) {
        const prefixMatch = selectedImage.match(/:(.*?);/);
        base64 = selectedImage.split(',')[1];
        mimeType = prefixMatch?.[1] || 'image/jpeg';
      } else {
        mapOptions = { lat: mapCenter.lat, lng: mapCenter.lng, zoom: mapZoom };
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          mapOptions
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Analysis failed');
      }

      const data = await response.json();
      setAnalysisResult(data);
    } catch (err: any) {
      setError(err.message || 'An error occurred during analysis.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-slate-300 font-sans flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 bg-[#0F1115] flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-600 rounded flex items-center justify-center text-white">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white uppercase">GeoScan | Galamsey Monitor</h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">AI Environmental Monitoring Feed</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
            <span className="text-xs font-mono text-emerald-400">LIVE_SATELLITE_LINK</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-y-auto w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Image Input & Preview */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#0F1115] rounded-xl border border-slate-800 shadow-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-800 bg-[#0A0B0D] flex justify-between items-center">
                <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center">
                  <MapIcon className="h-4 w-4 mr-2" />
                  Target Sector Imagery
                </h2>
                <div className="flex space-x-3 text-sm">
                  <button 
                    onClick={loadSampleImage}
                    className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors"
                  >
                    Load Sample Sector
                  </button>
                  <label className="cursor-pointer px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded transition-colors flex items-center">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Scan
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
              </div>
              
              <div className="aspect-video bg-[#050608] relative flex items-center justify-center overflow-hidden">
                <APIProvider apiKey={API_KEY} version="weekly">
                  <MapErrorOverlay />
                  <Map
                    center={mapCenter}
                    zoom={mapZoom}
                    mapId="DEMO_MAP_ID"
                    mapTypeId="satellite"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{width: '100%', height: '100%'}}
                    onCenterChanged={(e) => {
                      setMapCenter(e.detail.center);
                      setAnalysisResult(null);
                    }}
                    onZoomChanged={(e) => {
                      setMapZoom(e.detail.zoom);
                      setAnalysisResult(null);
                    }}
                  >
                    <AdvancedMarker position={mapCenter}>
                      <Pin background="#ef4444" glyphColor="#fff" borderColor="#b91c1c" />
                    </AdvancedMarker>
                  </Map>
                </APIProvider>

                <div className="absolute top-0 left-0 pointer-events-none w-full h-full flex items-center justify-center z-10">
                  <Crosshair className="h-8 w-8 text-white/50" />
                </div>
                
                {selectedImage && (
                  <div className="absolute inset-0 z-10 pointer-events-none">
                    <img 
                      src={selectedImage} 
                      alt="Satellite sector scan" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                {isAnalyzing && (
                  <div className="absolute inset-0 bg-emerald-950/50 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                    <Loader2 className="h-10 w-10 text-emerald-400 animate-spin mb-4" />
                    <span className="text-emerald-200 font-mono text-sm tracking-widest uppercase">Processing Sector via Gemini AI...</span>
                  </div>
                )}
              </div>
              
              {!isAnalyzing && !analysisResult && (
                <div className="p-4 bg-[#0A0B0D] border-t border-slate-800 flex justify-end">
                  <button 
                    onClick={analyzeImage}
                    className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium rounded transition-colors flex items-center"
                  >
                    <Activity className="h-4 w-4 mr-2" />
                    Run Environmental Analysis
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="p-4 bg-red-950/20 text-red-400 rounded-xl border border-red-900/50 flex items-start">
                <AlertTriangle className="h-5 w-5 mr-3 flex-shrink-0 mt-0.5" />
                <p className="text-sm font-mono">{error}</p>
              </div>
            )}
          </div>

          {/* Right Column: AI Analysis Results */}
          <div className="space-y-6">
            <div className="bg-[#0F1115] rounded-xl border border-slate-800 shadow-2xl overflow-hidden min-h-[400px] flex flex-col">
              <div className="p-4 border-b border-slate-800 bg-[#0A0B0D]">
                <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center">
                  <ShieldAlert className="h-4 w-4 mr-2" />
                  AI Analysis Report
                </h2>
              </div>
              
              <div className="p-6 flex-1 flex flex-col bg-[#0F1115]">
                {!analysisResult && !isAnalyzing && (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-center">
                    <Info className="h-10 w-10 mb-3 opacity-50" />
                    <p className="text-xs uppercase tracking-wider font-mono">Awaiting sector scan</p>
                  </div>
                )}

                {isAnalyzing && (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-center space-y-4">
                    <div className="w-full space-y-3">
                      <div className="h-3 bg-slate-800 rounded animate-pulse w-3/4 mx-auto"></div>
                      <div className="h-3 bg-slate-800 rounded animate-pulse w-1/2 mx-auto"></div>
                      <div className="h-3 bg-slate-800 rounded animate-pulse w-5/6 mx-auto"></div>
                    </div>
                  </div>
                )}

                {analysisResult && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Risk Level</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center border
                        ${analysisResult.riskLevel === 'High' ? 'bg-red-950/20 text-red-400 border-red-900/50' : ''}
                        ${analysisResult.riskLevel === 'Medium' ? 'bg-amber-950/20 text-amber-400 border-amber-900/50' : ''}
                        ${analysisResult.riskLevel === 'Low' ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/50' : ''}
                      `}>
                        {analysisResult.riskLevel === 'High' && <AlertTriangle className="h-3 w-3 mr-1" />}
                        {analysisResult.riskLevel === 'Medium' && <AlertTriangle className="h-3 w-3 mr-1" />}
                        {analysisResult.riskLevel === 'Low' && <CheckCircle className="h-3 w-3 mr-1" />}
                        {analysisResult.riskLevel.toUpperCase()}_CONFIDENCE
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">Confidence Score</h3>
                      <div className="flex items-center space-x-3">
                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500 rounded-full transition-all duration-1000 ease-out"
                            style={{ width: `${analysisResult.confidenceScore}%` }}
                          ></div>
                        </div>
                        <span className="text-xs font-mono text-white">{analysisResult.confidenceScore}%</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-3">Key Findings</h3>
                      <ul className="space-y-3">
                        {analysisResult.findings.map((finding, idx) => (
                          <li key={idx} className="flex items-start text-sm text-slate-300">
                            <span className="flex-shrink-0 mt-0.5 mr-2 h-4 w-4 rounded bg-slate-800 border border-slate-700 text-slate-400 flex items-center justify-center text-[10px] font-bold">
                              {idx + 1}
                            </span>
                            {finding}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-slate-800">
                      <h3 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">Summary</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        {analysisResult.summary}
                      </p>
                    </div>

                  </div>
                )}
              </div>
            </div>

            {/* Environmental Indicators Panel */}
            <div className="bg-[#0F1115] rounded-xl shadow-sm border border-slate-800 p-4">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                <Trees className="h-4 w-4 mr-2" />
                Detection Parameters
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700">
                  <Trees className="h-4 w-4 text-emerald-500 mb-1" />
                  <span className="font-medium text-white block">Deforestation</span>
                  <span className="text-slate-400 text-[10px]">Unnatural clearing</span>
                </div>
                <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700">
                  <Droplets className="h-4 w-4 text-amber-500 mb-1" />
                  <span className="font-medium text-white block">Water Siltation</span>
                  <span className="text-slate-400 text-[10px]">Abnormal turbidity</span>
                </div>
                <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700">
                  <MapIcon className="h-4 w-4 text-orange-500 mb-1" />
                  <span className="font-medium text-white block">Soil Degradation</span>
                  <span className="text-slate-400 text-[10px]">Barren patches</span>
                </div>
                <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700">
                  <Activity className="h-4 w-4 text-red-500 mb-1" />
                  <span className="font-medium text-white block">Excavation</span>
                  <span className="text-slate-400 text-[10px]">Irregular pits</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
