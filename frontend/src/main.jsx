import React from "react";
import ReactDOM from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

class Recover extends React.Component {
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<main className="landbox"><h3>This view couldn’t load.</h3><p>Restart the workspace with a blank draft. Saved cases are preserved.</p><button className="ts-btn" onClick={()=>{try{sessionStorage.removeItem('terravo.draft');sessionStorage.removeItem('terravo.visit')}catch{}location.hash='/';location.reload()}}>Restart workspace</button></main>:this.props.children}
}
const Router=import.meta.env.VITE_FIELD_MODE==="local"?HashRouter:BrowserRouter;
ReactDOM.createRoot(document.getElementById("root")).render(
  <Router>
    <Recover><App /></Recover>
  </Router>
);
