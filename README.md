# Graph-Based-Timetable-Clash-Detection
# TimetableIQ — Graph-Based Timetable Clash Detection System

A production-ready full-stack web app that detects scheduling conflicts using **interval graph theory**, **greedy graph coloring**, and **mathematical interval overlap**.

---

## Features

| Feature | Description |
|---|---|
| **Clash Detection** | Interval overlap formula: `(S1 < E2) AND (S2 < E1)` |
| **Interval Graph** | Each class = node, each clash = edge |
| **Greedy Coloring** | Minimum conflict-free schedule slots χ(G) |
| **D3 Graph Viz** | Interactive force-directed graph with zoom/drag |
| **PDF Upload** | Extract timetable from PDF, detect clashes |
| **PDF Export** | Annotated PDF with RED clash highlights |
| **Weekly Grid** | Google Calendar-style timetable view |
| **Real-time Detection** | Clash preview while typing new class |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Tailwind CSS, D3.js, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) |
| PDF In | pdf-parse |
| PDF Out | pdf-lib |
| File Upload | Multer |

---

## Project Structure

```
timetable-clash-system/
├── server/
│   ├── index.js                  # Express app + MongoDB connection
│   ├── models/
│   │   └── Class.js              # Mongoose schema with virtuals
│   ├── controllers/
│   │   ├── classController.js    # CRUD operations
│   │   ├── clashController.js    # Clash detection + free slots
│   │   ├── graphController.js    # Graph build endpoint
│   │   └── pdfController.js      # PDF parse + generate
│   ├── routes/
│   │   ├── classRoutes.js
│   │   ├── clashRoutes.js
│   │   ├── graphRoutes.js
│   │   └── pdfRoutes.js
│   └── utils/
│       ├── clashDetector.js      # Core math: interval overlap
│       ├── graphBuilder.js       # Interval graph + greedy coloring
│       └── pdfProcessor.js       # PDF text extract + annotate
│
└── client/
    └── src/
        ├── App.js
        ├── index.js
        ├── index.css              # Tailwind + custom styles
        ├── hooks/
        │   └── useTimetable.js    # Global state context
        ├── services/
        │   └── api.js             # Axios API layer
        ├── utils/
        │   └── clashDetector.js   # Frontend clash math
        ├── components/
        │   ├── layout/Layout.js   # Sidebar + header
        │   ├── timetable/
        │   │   ├── AddClassForm.js
        │   │   ├── WeeklyGrid.js
        │   │   └── ClashList.js
        │   ├── graph/
        │   │   ├── IntervalGraph.js  # D3 force graph
        │   │   └── GraphStats.js
        │   └── pdf/
        │       └── PDFUploader.js
        └── pages/
            ├── DashboardPage.js
            ├── AddClassPage.js
            ├── TimetablePage.js
            ├── GraphPage.js
            └── PDFPage.js
```

---

## Setup Instructions

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone and Install

```bash
# Install root dependencies
npm install

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 2. Configure Environment

Edit `server/.env`:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/timetable_clash_db
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

For MongoDB Atlas:
```
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/timetable_clash_db
```

### 3. Run Development

```bash
# From root — runs both server and client
npm run dev
```

Or separately:
```bash
# Terminal 1 — backend
cd server && npm run dev

# Terminal 2 — frontend
cd client && npm start
```

### 4. Open App

- Frontend: http://localhost:3000
- API: http://localhost:5000/api
- Health: http://localhost:5000/api/health

---

## API Endpoints

### Classes
```
GET    /api/classes          # Get all classes
POST   /api/classes          # Create a class
PUT    /api/classes/:id      # Update a class
DELETE /api/classes/:id      # Delete a class
POST   /api/classes/bulk     # Bulk insert
DELETE /api/classes          # Delete all
```

### Clashes
```
GET /api/clashes/detect      # Detect all clashes
GET /api/clashes/free-slots  # Find free time slots
```

### Graph
```
GET /api/graph               # Build interval graph + coloring
```

### PDF
```
POST /api/pdf/upload              # Upload + parse PDF
GET  /api/pdf/generate            # Export annotated PDF from DB
POST /api/pdf/generate-from-data  # Annotate provided JSON classes
```

---

## Mathematical Model

### Clash Detection
Two classes A and B clash if they are on the **same day** and their intervals overlap:

```
CLASH ⟺ (StartA < EndB) AND (StartB < EndA)
```

This is the standard interval intersection test. The complement is:
```
NO CLASH ⟺ (EndA ≤ StartB) OR (EndB ≤ StartA)
```

### Interval Graph
- **Vertices V:** Each class is a vertex
- **Edges E:** An edge `(u, v)` ∈ E iff classes u and v clash
- **Interval graph property:** Clique number ω(G) = chromatic number χ(G)

### Greedy Graph Coloring
```
For each vertex v (sorted by degree, descending):
  color[v] = min color not used by any neighbor of v
```

The number of colors used = **minimum number of conflict-free time slots** needed.

---

## Sample PDF Format

The PDF parser looks for lines containing a day name + two times:

```
Mathematics    Monday    09:00    11:00
Physics        Monday    10:00    11:30    ← CLASH with above
Data Structures  Tuesday  09:00   10:30
```

---

## Sample Test Data

Load from the Dashboard → "Load Sample Timetable" button. Includes intentional clashes on Monday and Tuesday for demonstration.

---

## Resume / Hackathon Highlights

- **Graph Theory:** Interval graph construction, chromatic number computation
- **Algorithm Design:** Greedy coloring (O(V² + E)), interval overlap detection
- **Full-Stack:** React + Express + MongoDB complete architecture
- **PDF Processing:** Extract structured data from unstructured PDF text
- **Real-World Problem:** Directly applicable to university scheduling systems
