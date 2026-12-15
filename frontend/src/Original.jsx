import {Link} from "react-router-dom"
export default function Landing() {
  return (
    <div className="landing-page" id="top">
      <header className="landing-header">
        <nav>
          <div className="logo">
            <div className="logo-icon">LI</div>
            <div className="logo-text">
              <h1>Land Intelligence</h1>
              <p>AI-Powered Analysis</p>
            </div>
          </div>
          <div className="nav-links">
            <a href="#top" onClick={e=>{e.preventDefault();document.getElementById("top")?.scrollIntoView()}}>Home</a>
            <a href="#features" onClick={e=>{e.preventDefault();document.getElementById("features")?.scrollIntoView()}}>Features</a>
            <a href="#about" onClick={e=>{e.preventDefault();document.getElementById("about")?.scrollIntoView()}}>About</a>
            <Link to="/verify-land" className="btn-secondary">Verify Land & Check</Link>
            <Link to="/surroundings" className="btn-secondary">Surroundings Analysis</Link>
            <Link to="/roi-analysis" className="btn-secondary">ROI Analysis</Link>
            <Link to="/safety-quick" className="btn-secondary">Quick Safety Check</Link>
            <Link to="/dashboard" className="btn-primary">Start Analyzing</Link>
          </div>
        </nav>
      </header>

      <main className="landing-main">
        <section className="page-header">
          <h1>Land Intelligence System</h1>
          <p>AI-Powered Land Analysis Dashboard</p>
          <div className="hero-actions">
            <Link to="/dashboard" className="btn-primary">Start Analyzing</Link>
            <Link to="/roi-analysis" className="btn-secondary">ROI Analysis</Link>
            <a href="#features" onClick={e=>{e.preventDefault();document.getElementById("features")?.scrollIntoView()}} className="btn-secondary">Explore Features</a>
          </div>
        </section>

        <section className="section-block" id="features">
          <div className="page-header">
            <h1>Powerful Features</h1>
            <p>Everything you need for comprehensive land analysis</p>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">CHECK</div>
              <h2>Land Verification Suite</h2>
            </div>
            <p>
              Complete verification tool with three integrated features. Check record consistency across
              government records, documents, and satellite data. Verify ground truth by analyzing
              NDVI, weather patterns, and environmental factors. Analyze surrounding infrastructure and POIs
              to get smart land use recommendations. Use polygon drawing on interactive maps
              and connect real APIs for live data and AI insights.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Record Consistency Check</strong>
                  <span>Compare 3 sources + blockchain hashing</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Land Truth Verification</strong>
                  <span>Multi-factor analysis & compatibility scoring</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Surroundings Recommendation</strong>
                  <span>Analyze nearby POIs for smart land use</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Interactive Mapping</strong>
                  <span>Draw polygons and select exact areas</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Real Weather API</strong>
                  <span>OpenWeather integration for live data</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>AI Insights</strong>
                  <span>Gemini-powered explanations (optional)</span>
                </div>
              </div>
            </div>
            <Link to="/verify-land" className="btn-secondary" style={{display: 'inline-block', marginTop: '1rem'}}>
              Open Verification Suite
            </Link>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">🌍</div>
              <h2>Surroundings-Based Land Use Recommendation</h2>
            </div>
            <p>
              Analyze nearby Points of Interest (POIs) from OpenStreetMap to recommend the most suitable land use.
              Determine whether land is best suited for Agricultural, Residential, Commercial, or Industrial use
              based on surrounding infrastructure like schools, hospitals, roads, and commercial establishments.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>POI Analysis</strong>
                  <span>OpenStreetMap Overpass API integration</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Smart Recommendations</strong>
                  <span>Rule-based engine for land use suggestions</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Risk Assessment</strong>
                  <span>Evaluate development risks based on surroundings</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>AI Explanations</strong>
                  <span>Optional Gemini-powered insights</span>
                </div>
              </div>
            </div>
            <Link to="/surroundings" className="btn-secondary" style={{display: 'inline-block', marginTop: '1rem'}}>
              Open Surroundings Analysis
            </Link>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">MAP</div>
              <h2>Interactive Maps</h2>
            </div>
            <p>
              Draw precise polygons on satellite or street view maps to select land parcels.
              Our intuitive drawing tools make it easy to mark boundaries and analyze specific
              areas with pixel-perfect accuracy.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Satellite & Street View</strong>
                  <span>Switch between map types instantly</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Precise Drawing</strong>
                  <span>Polygon tools with area calculation</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Edit & Delete</strong>
                  <span>Modify selections easily</span>
                </div>
              </div>
            </div>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">NDVI</div>
              <h2>NDVI Analysis</h2>
            </div>
            <p>
              Get real-time Normalized Difference Vegetation Index scores to assess vegetation
              health. Perfect for agricultural monitoring, forest management, and environmental
              assessment.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Real-time Scores</strong>
                  <span>Instant vegetation health metrics</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Visual Overlay</strong>
                  <span>NDVI visualization on maps</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Agricultural Insights</strong>
                  <span>Optimize crop planning</span>
                </div>
              </div>
            </div>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">RISK</div>
              <h2>Risk Assessment</h2>
            </div>
            <p>
              Comprehensive flood and drought risk analysis with color-coded indicators. Make
              informed decisions about land use with detailed risk metrics and historical data.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Flood Risk</strong>
                  <span>Water level and flood zone analysis</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Drought Risk</strong>
                  <span>Water scarcity and drought indicators</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Color-coded Alerts</strong>
                  <span>Quick visual risk assessment</span>
                </div>
              </div>
            </div>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">SOIL</div>
              <h2>Soil Health</h2>
            </div>
            <p>
              Detailed soil health metrics and recommendations for optimal land use. Understand
              soil composition, fertility, and suitability for different agricultural purposes.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Health Scores</strong>
                  <span>Comprehensive soil quality metrics</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Composition Analysis</strong>
                  <span>Nutrient and mineral data</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Recommendations</strong>
                  <span>Optimal crop suggestions</span>
                </div>
              </div>
            </div>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">CHANGE</div>
              <h2>Change Detection</h2>
            </div>
            <p>
              Track land use changes over time with historical comparison data. Monitor
              deforestation, urbanization, agricultural expansion, and environmental changes.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Historical Data</strong>
                  <span>Compare changes over time</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Trend Analysis</strong>
                  <span>Identify patterns and changes</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Alerts</strong>
                  <span>Get notified of significant changes</span>
                </div>
              </div>
            </div>
          </div>

          <div className="feature-detail">
            <div className="feature-detail-header">
              <div className="feature-icon-large">SCORE</div>
              <h2>Trust Score</h2>
            </div>
            <p>
              AI-generated trust score based on multiple data sources and analysis quality.
              Understand the reliability and confidence level of each analysis.
            </p>
            <div className="feature-benefits">
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Multi-source Data</strong>
                  <span>Combined satellite and sensor data</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Quality Metrics</strong>
                  <span>Data accuracy indicators</span>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon">+</span>
                <div className="benefit-text">
                  <strong>Confidence Levels</strong>
                  <span>Reliability scoring system</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section-block" id="about">
          <div className="page-header">
            <h1>About Land Intelligence</h1>
            <p>Revolutionizing land analysis with AI-powered insights</p>
          </div>

          <div className="content-section">
            <h2>Our Mission</h2>
            <p>
              Land Intelligence System is designed to democratize access to advanced land analysis
              tools. Whether you are a farmer planning your next crop, a developer evaluating a
              site, or an environmental researcher studying land use changes, our platform provides
              instant, AI-powered insights to help you make informed decisions.
            </p>
            <p>
              We combine satellite imagery, machine learning, and comprehensive data sources to
              deliver accurate, actionable intelligence about any piece of land on Earth.
            </p>
          </div>

          <div className="content-section">
            <h2>How It Works</h2>
            <p>
              Simply select a land parcel on our interactive map by drawing a polygon. Our AI system
              then analyzes multiple data sources including satellite imagery, weather patterns,
              soil databases, and historical records to provide comprehensive insights.
            </p>
            <p>
              Within seconds, you receive detailed information about vegetation health (NDVI), flood
              and drought risks, soil quality, land use changes, and an overall trust score
              indicating the reliability of the analysis.
            </p>
          </div>

          <div className="content-section">
            <h2>Technology Stack</h2>
            <p>Built with modern web technologies for performance and reliability:</p>
            <div className="tech-stack">
              <div className="tech-item">
                <strong>React</strong>
                <span>Frontend Framework</span>
              </div>
              <div className="tech-item">
                <strong>Leaflet</strong>
                <span>Interactive Maps</span>
              </div>
              <div className="tech-item">
                <strong>AI/ML</strong>
                <span>Analysis Engine</span>
              </div>
              <div className="tech-item">
                <strong>Satellite Data</strong>
                <span>Imagery Sources</span>
              </div>
            </div>
          </div>

          <div className="content-section">
            <h2>Use Cases</h2>
            <p><strong>Agriculture:</strong> Optimize crop planning, monitor field health, and assess soil quality.</p>
            <p><strong>Real Estate:</strong> Evaluate properties, assess environmental risks, and understand land value.</p>
            <p><strong>Environmental Research:</strong> Track deforestation, monitor ecosystem changes, and study land use patterns.</p>
            <p><strong>Urban Planning:</strong> Analyze development sites, assess infrastructure needs, and plan sustainable growth.</p>
          </div>
        </section>
      </main>

      <footer>
        <div className="footer-content">
          <div className="footer-links">
            <a href="#top" onClick={e=>{e.preventDefault();document.getElementById("top")?.scrollIntoView()}}>Home</a>
            <a href="#features" onClick={e=>{e.preventDefault();document.getElementById("features")?.scrollIntoView()}}>Features</a>
            <a href="#about" onClick={e=>{e.preventDefault();document.getElementById("about")?.scrollIntoView()}}>About</a>
            <Link to="/dashboard">Dashboard</Link>
          </div>
          <div className="footer-copyright">
            <p>&copy; 2026 Land Intelligence System. Built for Hackathon.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

