import Original from "./Original"
import {Navigate} from "react-router-dom"
import Atlas from "./Atlas";
import { useState } from "react";
import { Routes, Route, Link } from "react-router-dom";
import MapSelector from "./components/MapSelector";
import ParcelWorkspace from "./components/ParcelWorkspace";
import InsightsPanel from "./components/InsightsPanel";
import AnalyzeButton from "./components/AnalyzeButton";
import VerifyLandUnified from "./components/VerifyLandUnified";
import SurroundingsAnalysis from "./components/SurroundingsAnalysis";
import SafetyScore from "./components/SafetyScore";
import RoiAnalysis from "./components/RoiAnalysis";
import { analyzeLand } from "./api";
import "./landing.css";
import "./landing-v2.css";

/* ===========================
   Landing Page Component
=========================== */
function Landing() {
  const modules = [
    {n:"01",title:"Parcel field workspace", desc:"Draw a parcel, compute area and perimeter, check nearby mapped facilities, then save a reproducible case file.", status:"Fully integrated",link:"/parcel-workspace"},
    {n:"02",title:"Record comparison",desc:"Inspect two saved land cases side by side, compare calculated parcel area and reopen source reports.",status:"Fully integrated",link:"/parcel-workspace"},
    {n:"03",title:"Evidence exports",desc:"Download GeoJSON geometry and source-labelled JSON reports for planning or review.",status:"Fully integrated",link:"/parcel-workspace"},
    {n:"04",title:"Experimental analysis lab",desc:"Existing research modules for exploratory land verification and suitability; not authoritative assessments.",status:"Experimental",link:"/dashboard"}
  ];
  return (
    <div className="li-site">
      <header className="li-header">
        <Link to="/" className="li-logo"><span className="li-mark">◈</span><span>LANDINSPECTOR<small>TERRASCOPE</small></span></Link>
        <nav aria-label="Site navigation"><a href="#features">Platform</a><a href="#method">How it works</a><a href="#transparency">Sources</a><Link to="/parcel-workspace" className="li-button tiny">Launch workspace ↗</Link></nav>
      </header>
      <main>
        <div className="li-hero">
          <div className="li-hero-inner">
            <div className="li-eyebrow"><span className="li-pulse"/> THE LAND INTELLIGENCE WORKSPACE</div>
            <h1>See beyond<br/>the <em>boundary.</em></h1>
            <p>Real parcel measurements. Mapped surroundings. An evidence trail you can inspect. TerraScope helps turn land coordinates into clearer, more defensible observations.</p>
            <div className="li-buttons"><Link className="li-button" to="/parcel-workspace">Start a land investigation <span>↗</span></Link><a className="li-textlink" href="#method">See how it works ↓</a></div>
            <div className="li-trust"><span>◈ Geometry from your polygon</span><span>◈ OpenStreetMap when available</span><span>◈ SQLite saved cases</span></div>
          </div>
          <div className="li-visual" aria-label="Illustration of a selected land plot and source markers">
            <div className="li-map-grid"/><div className="li-parcel"><span>SUBJECT PARCEL</span><b>4 BOUNDARY VERTICES</b></div>
            <div className="li-point p1">●</div><div className="li-point p2">●</div><div className="li-point p3">●</div><div className="li-point p4">●</div>
            <div className="li-overlay o1"><small>AREA & PERIMETER</small><b>Calculated from vertices</b><span>Not a legal survey</span></div>
            <div className="li-overlay o2"><small>SOURCE QUALITY</small><b>Explicit & traceable</b><span>No invented live data</span></div>
            <div className="li-visual-note">CONCEPTUAL INTERFACE ILLUSTRATION · NO REAL PARCEL DISPLAYED</div>
          </div>
        </div>
        <section className="li-band" aria-label="Product assurances"><span><b>01</b> Measured, not guessed</span><span><b>02</b> Real input, transparent methods</span><span><b>03</b> Research-ready exports</span></section>
        <section className="li-section" id="features"><div className="li-section-head"><div className="li-eyebrow">WORKSPACE MODULES</div><h2>Designed for real questions.</h2><p>Core features have concrete inputs, server-side calculations, persistent records and inspectable results.</p></div><div className="li-grid">{modules.map(m=><Link to={m.link} className="li-module" key={m.n}><div className="li-module-head"><span>{m.n} / MODULE</span><span className={m.status==="Experimental"?"li-tag beta":"li-tag"}>{m.status}</span></div><h3>{m.title}</h3><p>{m.desc}</p><strong>Explore module <span>↗</span></strong></Link>)}</div></section>
        <section className="li-process" id="method"><div><div className="li-eyebrow">HOW A CASE IS BUILT</div><h2>Four steps.<br/>Every result explained.</h2><p>Instead of providing an unexplained property "trust score", TerraScope makes the calculation, source status and uncertainty visible.</p><Link to="/parcel-workspace" className="li-button">Open parcel workspace →</Link></div><div className="li-steps">{[['01','Draw or import','Select vertices on the map, type coordinates, or import GeoJSON.'],['02','Validate the parcel','The backend checks geography, overlapping edges and area constraints.'],['03','Check mapped context','Optional live OpenStreetMap queries identify nearby mapped facilities.'],['04','Save and explain','Store the case in SQLite, review its source statement and export the geometry.']].map(([n,h,d])=><div key={n}><span>{n}</span><div><h3>{h}</h3><p>{d}</p></div></div>)}</div></section>
        <section className="li-limits" id="transparency"><div className="li-eyebrow">SOURCE TRANSPARENCY</div><h2>We don't call missing data a zero.</h2><p>If OpenStreetMap is temporarily unavailable, TerraScope reports that status. It does not invent schools, hospitals, safety levels or future market values. Area and perimeter are estimates, not government-certified boundaries.</p><div><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap attribution ↗</a><Link to="/parcel-workspace">View methodology in workspace ↗</Link></div></section>
      </main>
      <footer className="li-footer"><b>◈ LANDINSPECTOR</b><span>TerraScope · An evidence-first academic project</span><a href="https://github.com/Divyankseervi/landinspector" target="_blank" rel="noreferrer">GitHub ↗</a></footer>
    </div>
  );
}

function Dashboard() {
  const [selectedLand, setSelectedLand] = useState(null);
  const [insights, setInsights] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [isSatellite, setIsSatellite] = useState(false);
  const [showNDVI, setShowNDVI] = useState(false);

  const handleAnalyze = async () => {
    if (!selectedLand?.coordinates) return;

    setIsLoading(true);
    setError(null);
    setIsSuccess(false);

    try {
      const data = await analyzeLand(selectedLand.coordinates);
      setInsights(data);
      setIsSuccess(true);
    } catch (err) {
      setError(
        err?.message ||
          err?.response?.data?.message ||
          "Analysis failed"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-50 font-sans">
      <header className="bg-white border-b border-surface-200 shadow-sm">
        <div className="max-w-[1800px] mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-surface-900">
                Land Intelligence
              </h1>
              <p className="text-sm text-surface-500">
                AI-Powered Land Analysis
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1800px] mx-auto p-4 lg:p-6">
        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <Link
            to="/verify-land"
            className="bg-white rounded-xl border border-gray-200 shadow-card p-6 hover:shadow-card-hover transition-all hover:border-blue-300 group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <span className="text-2xl">✓</span>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Land Verification Suite</h3>
                <p className="text-sm text-gray-600">
                  Record consistency & ground truth analysis
                </p>
              </div>
              <svg
                className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>

          <Link
            to="/surroundings"
            className="bg-white rounded-xl border border-gray-200 shadow-card p-6 hover:shadow-card-hover transition-all hover:border-green-300 group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <span className="text-2xl">🌍</span>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Surroundings Analysis</h3>
                <p className="text-sm text-gray-600">
                  POI-based land use recommendations
                </p>
              </div>
              <svg
                className="w-5 h-5 text-gray-400 group-hover:text-green-500 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>

          <Link
            to="/roi-analysis"
            className="bg-white rounded-xl border border-gray-200 shadow-card p-6 hover:shadow-card-hover transition-all hover:border-purple-300 group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <span className="text-2xl">📈</span>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">ROI Analysis</h3>
                <p className="text-sm text-gray-600">
                  Estimate growth, ROI, and AI advice
                </p>
              </div>
              <svg
                className="w-5 h-5 text-gray-400 group-hover:text-purple-500 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>

          <Link
            to="/safety-quick"
            className="bg-white rounded-xl border border-gray-200 shadow-card p-6 hover:shadow-card-hover transition-all hover:border-red-300 group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <span className="text-2xl">🛡️</span>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Quick Safety Check</h3>
                <p className="text-sm text-gray-600">
                  Enter coordinates for safety analysis
                </p>
              </div>
              <svg
                className="w-5 h-5 text-gray-400 group-hover:text-red-500 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>
        </div>

        {/* Second Row - Land Analysis */}
        <div className="grid grid-cols-1 md:grid-cols-1 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                <span className="text-2xl">📊</span>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Land Analysis</h3>
                <p className="text-sm text-gray-600">
                  Select area on map to analyze
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
          <div className="lg:col-span-2 min-h-[400px] lg:min-h-[calc(100vh-180px)]">
            <MapSelector
              selectedLand={selectedLand}
              onLandSelect={setSelectedLand}
              isSatellite={isSatellite}
              onSatelliteToggle={() => setIsSatellite((s) => !s)}
              showNDVI={showNDVI}
              onNDVIToggle={() => setShowNDVI((s) => !s)}
              isAnalyzing={isLoading}
            />
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-surface-200 shadow-card p-6 h-full flex flex-col min-h-[360px] lg:min-h-0">
              <h2 className="text-lg font-semibold text-surface-900 mb-4">
                Insights
              </h2>

              <div className="mb-4">
                <AnalyzeButton
                  onClick={handleAnalyze}
                  disabled={!selectedLand}
                  isLoading={isLoading}
                />
              </div>

              {error && (
                <p className="text-red-600 text-sm mb-3 bg-red-50 p-2 rounded-lg">
                  {error}
                </p>
              )}

              <div className="flex-1 overflow-y-auto scrollbar-thin">
                <InsightsPanel
                  insights={insights}
                  isLoading={isLoading}
                  isSuccess={isSuccess}
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ===========================
   Safety Quick Check Component
=========================== */
function SafetyQuickCheck() {
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!latitude || !longitude) {
      setError('Please enter both latitude and longitude');
      return;
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lon)) {
      setError('Please enter valid numbers');
      return;
    }

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setError('Latitude must be -90 to 90, Longitude must be -180 to 180');
      return;
    }

    setSubmitted(true);
  };

  if (submitted) {
    return <SafetyScore initialCoordinates={{ latitude: parseFloat(latitude), longitude: parseFloat(longitude) }} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-red-50">
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/" className="text-gray-600 hover:text-gray-900">
            ← Back
          </Link>
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Quick Safety Check</h1>
            <p className="text-sm text-gray-500">Enter coordinates to analyze location safety</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-xl border border-gray-200 shadow-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Latitude
                </label>
                <input
                  type="text"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="e.g., 28.6139"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Range: -90 to 90</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Longitude
                </label>
                <input
                  type="text"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="e.g., 77.2090"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Range: -180 to 180</p>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white font-semibold py-3 rounded-lg transition-all duration-200 transform hover:scale-105"
            >
              Analyze Safety Score
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-3">Example Coordinates</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="font-medium text-gray-900">New Delhi, India</p>
                <p className="text-gray-600">28.6139, 77.2090</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="font-medium text-gray-900">San Francisco, USA</p>
                <p className="text-gray-600">37.7749, -122.4194</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ===========================
   App Router
=========================== */
export default function App() {
  if(import.meta.env.VITE_FIELD_MODE==="local")return <Routes>
    <Route path="/parcel-workspace" element={<ParcelWorkspace/>}/>
    <Route path="/original" element={<Original/>}/>
    <Route path="/classic" element={<Landing/>}/>
    {Object.entries({'/dashboard':'explore','/safety':'safety','/safety-quick':'safety','/surroundings':'nearby','/roi-analysis':'roi'}).map(([path,id])=><Route key={path} path={path} element={<Navigate replace to={'/parcel-workspace?view='+id}/>}/>)}
    {['/verify-land','/consistency-check','/land-verification'].map(path=><Route path={path} key={path} element={<VerifyLandUnified key={path} initialMode={path==='/land-verification'?'verification':'consistency'}/>}/>)}
    <Route path="*" element={<Atlas/>}/>
  </Routes>
  return (
    <Routes>
      <Route path="/" element={<Atlas />} /><Route path="/original" element={<Original/>}/>
      <Route path="/classic" element={<Landing />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/parcel-workspace" element={<ParcelWorkspace />} />
      <Route path="/verify-land" element={<VerifyLandUnified />} />
      <Route path="/surroundings" element={<SurroundingsAnalysis />} />
      <Route path="/roi-analysis" element={<RoiAnalysis />} />
      <Route path="/safety" element={<SafetyScore />} />
      <Route path="/safety-quick" element={<SafetyQuickCheck />} />
      {/* Legacy routes - redirect to unified */}
      <Route path="/consistency-check" element={<VerifyLandUnified />} />
      <Route path="/land-verification" element={<VerifyLandUnified />} />
    </Routes>
  );
}