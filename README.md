# 🚑 Smart Ambulance Routing System

A **Graph-Theory based routing system** for ambulance dispatch using **Dijkstra's Algorithm** and **A* Algorithm**. This project demonstrates the correct application of graph algorithms for emergency vehicle routing.

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Mapbox](https://img.shields.io/badge/Mapbox-000000?style=flat&logo=mapbox&logoColor=white)

---

## 📋 Project Overview

This system computes optimal routes from a user's location to the nearest hospital using a pre-processed road network graph of Delhi. All routing logic is implemented from scratch without relying on external routing services.

### ✨ Key Features

- **Custom Graph Algorithms**: Dijkstra and A* implemented manually
- **Pre-processed Road Graph**: 700K+ nodes, 800K+ edges from Delhi road network
- **Multiple Hospital Support**: Routes to nearest of 10 hospitals
- **Haversine Distance**: Accurate geographic distance calculations
- **REST API**: Express.js backend with comprehensive endpoints
- **Interactive Map**: React + Mapbox frontend for visualization

---

## 🏗️ Project Structure

```
smart-ambulance-routing-system/
├── backend/                    # Node.js Express server
│   ├── server.js              # API endpoints
│   ├── graph.json             # Pre-processed graph (148 MB)
│   ├── buildGraph.js          # GeoJSON to graph converter
│   ├── algorithms/
│   │   ├── dijkstra.js        # Dijkstra's algorithm
│   │   ├── astar.js           # A* algorithm
│   │   └── nearestNode.js     # Map matching
│   └── utils/
│       └── geo.js             # Haversine distance
├── frontend/                   # React + Vite frontend
│   ├── src/
│   │   ├── App.tsx            # Main application
│   │   ├── components/
│   │   │   ├── MapView.tsx    # Mapbox map component
│   │   │   └── LocationForm.tsx
│   │   └── services/
│   │       └── routeApi.ts    # API client
│   └── .env                   # Environment variables
├── data/
│   └── city-roads.geojson     # Delhi road network data
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm
- Mapbox Access Token (free at [mapbox.com](https://account.mapbox.com/access-tokens/))

### 1. Clone and Install

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Configure Environment

Edit `frontend/.env` and add your Mapbox token:

```env
VITE_MAPBOX_ACCESS_TOKEN=pk.your_mapbox_token_here
VITE_BACKEND_API_URL=http://localhost:3000
```

### 3. Build Graph (First time only)

```bash
npm run build-graph
```

This processes the GeoJSON road data into a graph (~20 seconds).

### 4. Start the Application

**Terminal 1 - Backend:**
```bash
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Open http://localhost:5173 to use the application!

---

## 🌐 API Endpoints

### POST `/route`
Compute route from user location to nearest hospital.

```json
// Request
{
  "lat": 28.61,
  "lon": 77.20,
  "algorithm": "dijkstra"  // or "astar"
}

// Response
{
  "success": true,
  "distance": 2362,
  "distanceKm": "2.36",
  "route": [[77.20, 28.61], ...],
  "hospital": {
    "name": "Ram Manohar Lohia Hospital",
    "location": [77.207, 28.6265]
  },
  "algorithm": "dijkstra",
  "nodesExplored": 6968,
  "computeTimeMs": 2655
}
```

### Other Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/hospitals` | GET | List all hospitals |
| `/graph/stats` | GET | Graph statistics |
| `/route/compare` | POST | Compare Dijkstra vs A* |
| `/nearest-node` | GET | Find nearest graph node |

---

## 🧠 Algorithm Details (Viva Notes)

### 1. Nearest Node Search (Map Matching)

**Purpose:** Map user's GPS location to closest road intersection.

**Time Complexity:** O(V) - Linear scan with Haversine distance

---

### 2. Dijkstra's Algorithm (Default)

**Purpose:** Find shortest weighted path from source to destination.

**Why Dijkstra?**
- ✅ Road distances are always positive (no negative edges)
- ✅ Guarantees optimal (shortest) path
- ✅ Works well for "find nearest among multiple targets"

**Time Complexity:** O((V + E) log V)

---

### 3. A* Algorithm (Optimized)

**Purpose:** Shortest path with heuristic guidance toward goal.

**Heuristic:** Haversine (straight-line) distance
- Admissible: Never overestimates (straight-line ≤ road distance)
- Consistent: Satisfies triangle inequality

**Performance Improvement:**
```
Route to AIIMS Delhi:
- Dijkstra: 49,214 nodes explored
- A*:        3,850 nodes explored (92.2% reduction!)
- Same optimal distance: 5,773m
```

---

### 4. Graph Model

**Representation:** Adjacency List

**Structure:**
```json
// Nodes
{ "nodeId": { "lat": 28.61, "lon": 77.20 } }

// Edges
{ "nodeId": [{ "to": "otherNode", "weight": 150.5 }] }
```

**Properties:** Undirected, Weighted, Non-negative weights

---

## 📊 Graph Statistics

| Metric | Value |
|--------|-------|
| Nodes | 704,278 |
| Edges | 811,280 |
| Total Road Length | 24,753 km |
| Average Edge | 30.5 m |
| Hospitals | 10 |

---

## 🏥 Configured Hospitals

1. AIIMS Delhi
2. Safdarjung Hospital
3. Sir Ganga Ram Hospital
4. Apollo Hospital
5. Max Super Speciality Hospital
6. Fortis Hospital
7. Ram Manohar Lohia Hospital
8. GTB Hospital
9. Lok Nayak Hospital
10. Hindu Rao Hospital

---

## 🔒 Design Constraints

As per project requirements:
- ❌ No Mapbox / Google Directions APIs for routing
- ❌ No external routing libraries
- ❌ No ML-based routing
- ✅ All graph algorithms implemented from scratch
- ✅ Mapbox used only for visualization

---

## 🎓 Viva Quick Reference

| Topic | Quick Answer |
|-------|--------------|
| Why Adjacency List? | O(V+E) space vs O(V²) for matrix |
| Why Haversine? | Earth is spherical, need great-circle distance |
| Why Dijkstra works? | Greedy + non-negative weights = optimal |
| A* heuristic? | Straight-line distance (admissible & consistent) |
| A* vs Dijkstra? | Same result, fewer nodes explored |
| Time complexity? | O((V+E) log V) with priority queue |

---

## 📝 License

MIT

---

## 🚀 Deployment Guide

### Prerequisites for Deployment
- GitHub account
- Render account ([render.com](https://render.com))
- Mapbox Access Token

---

### 📤 Uploading to GitHub

**Step 1: Initialize Git Repository**
```bash
cd "d:\Rescue Route"
git init
git branch -M main
```

**Step 2: Add Remote Repository**
```bash
# Create a new repository on GitHub first, then:
git remote add origin https://github.com/YOUR_USERNAME/rescue-route.git
```

**Step 3: Stage and Commit**
```bash
git add .
git commit -m "Initial commit: Smart Ambulance Routing System"
```

**Step 4: Push to GitHub**
```bash
git push -u origin main
```

> ⚠️ **Important:** The `.gitignore` file automatically excludes:
> - `node_modules/` - Dependencies (will be installed during deployment)
> - `.env` files - Contain secret tokens
> - `backend/graph.json` - Large file (148MB), will be generated during build

---

### 🌐 Deploying to Render

#### Option 1: Using Render Blueprint (Recommended)

1. Push your code to GitHub
2. Go to [Render Dashboard](https://dashboard.render.com)
3. Click **New** → **Blueprint**
4. Connect your GitHub repository
5. Render will auto-detect `render.yaml` and create both services
6. Set the **VITE_MAPBOX_ACCESS_TOKEN** environment variable in the frontend service

#### Option 2: Manual Deployment

**Deploy Backend (Web Service):**

1. Click **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:
   | Setting | Value |
   |---------|-------|
   | Name | `rescue-route-api` |
   | Runtime | Node |
   | Build Command | `npm install && npm run build-graph` |
   | Start Command | `npm start` |
   | Instance Type | Free (or Starter for production) |
4. Add environment variable:
   - `NODE_ENV` = `production`
5. Click **Create Web Service**

**Deploy Frontend (Static Site):**

1. Click **New** → **Static Site**
2. Connect your GitHub repo
3. Configure:
   | Setting | Value |
   |---------|-------|
   | Name | `rescue-route-frontend` |
   | Build Command | `cd frontend && npm install && npm run build` |
   | Publish Directory | `frontend/dist` |
4. Add environment variables:
   - `VITE_MAPBOX_ACCESS_TOKEN` = `your_mapbox_token`
   - `VITE_BACKEND_API_URL` = `https://rescue-route-api.onrender.com`
5. Add rewrite rule: `/*` → `/index.html` (for SPA routing)
6. Click **Create Static Site**

---

### 🔧 Post-Deployment Configuration

After deployment, update your frontend to point to the deployed backend:

1. Go to your **Frontend Static Site** on Render
2. Navigate to **Environment**
3. Update `VITE_BACKEND_API_URL` to your backend URL:
   ```
   https://rescue-route-api.onrender.com
   ```
4. Trigger a new deploy

---

### 📋 Environment Variables Reference

**Backend (rescue-route-api):**
| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port (auto-set by Render) | `3000` |
| `NODE_ENV` | Environment mode | `production` |

**Frontend (rescue-route-frontend):**
| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_MAPBOX_ACCESS_TOKEN` | Mapbox API token | `pk.eyJ1...` |
| `VITE_BACKEND_API_URL` | Backend API URL | `https://rescue-route-api.onrender.com` |

---

### ⚡ Performance Notes

- **First Request Delay:** Free tier services spin down after inactivity. First request may take 30-60 seconds.
- **Graph Generation:** The `npm run build-graph` step takes ~20 seconds during build.
- **Memory Usage:** The graph requires ~500MB RAM. Use Starter plan for consistent performance.

---

## 👨‍💻 Author

Smart Ambulance Routing System - Graph Theory Project

