# CSV Studio

> Upload any CSV. Filter, sort, search, chart, and analyse — no code, no SQL.

---

## Quick Start

```bash
unzip csv-studio.zip && cd csv-studio
./up.sh        # build + start
# → http://localhost:3000

./down.sh      # stop
./clean.sh     # stop + remove images + free ports 3000 & 8080
```

---

## Full Feature List

### Upload & Parsing
| Feature | Detail |
|---------|--------|
| Drag & drop upload | Large dashed drop zone with visual feedback |
| Click-to-browse    | Standard file picker fallback |
| Streaming parser   | Handles files 500MB+ without crashing the browser |
| Auto type detection | Detects **number**, **date**, **category**, **boolean**, **string** per column |
| LazyQuotes support  | Handles messy CSVs with commas inside quoted fields |
| BOM stripping       | Removes UTF-8 BOM from Excel exports automatically |
| Instant preview    | First 10 rows shown immediately on upload |
| Row + column count | Displayed in the header after upload |

---

### Global Search
| Feature | Detail |
|---------|--------|
| Real-time WebSocket autocomplete | Suggestions appear as you type, via a persistent WS connection |
| Value suggestions  | Shows top matching cell values ranked by frequency across all columns |
| Column name suggestions | Matches column names as you type |
| Keyboard navigation | ↑ ↓ to move, Enter to apply, Esc to dismiss |
| `/` shortcut       | Press `/` anywhere to instantly focus the search bar |
| Clear button       | One-click `×` to reset the search |
| Auto-reconnect     | WS reconnects automatically if connection drops |

---

### Data Table (Explore tab)
| Feature | Detail |
|---------|--------|
| Column sort         | Click any column header to sort **asc → desc → off** |
| Multi-column sort   | Sort state shown in column headers with ↑ ↓ icons |
| Active sort chip    | Shows current sort column + direction in the header bar |
| Copy cell value     | Click any cell to copy its value to clipboard (toast confirmation) |
| Column hide/show    | Eye icon per column in the sidebar; hidden count shown |
| Color-coded cells   | Numbers = green, Dates = blue, Categories = yellow, blank = grey dash |
| Pagination          | 100 rows/page with «First ‹Prev Next› Last» navigation |
| Page indicator      | "Page X / Y" shown next to navigation buttons |
| Row numbers         | Absolute row index shown in first column |
| Export CSV          | Downloads the **full dataset** (unfiltered) as a CSV file |
| Empty state         | Helpful message when no rows match current filters/search |
| Skeleton loading    | Loading indicator while data fetches |

---

### Filters (Sidebar)
| Feature | Detail |
|---------|--------|
| Visual clause builder | No SQL — dropdown menus for column, operator, value |
| 11 operators      | `=`, `≠`, `contains`, `starts with`, `∈ in list`, `>`, `≥`, `<`, `≤`, `∅ is blank`, `✓ not blank` |
| AND / OR logic    | Toggle AND/OR between each filter clause |
| Smart value dropdown | Category columns show a pre-loaded dropdown of top 30 values |
| Comma-separated `in` | "a, b, c" matches any of those values |
| Active filter count  | Badge on the Filters section title |
| Save filter presets  | Name and save any combination of filters for quick recall |
| Apply presets        | One-click to restore a saved filter set |
| Delete presets       | Remove saved presets individually |
| Clear all filters    | Single button to reset all active clauses |
| Undo toast           | "Filter removed" notification on individual filter removal |
| Real-time row count  | Table updates within 120ms of any filter change |

---

### Column Management (Sidebar)
| Feature | Detail |
|---------|--------|
| Column list         | All columns shown with type dot and type label |
| Hide column         | Click eye icon to hide from table (eye-off state shown) |
| Restore column      | Click again to restore |
| Hidden count badge  | "N hidden" shown in sidebar header |
| Sort from sidebar   | Click column name in sidebar to toggle sort |
| Sort indicator      | ↑ / ↓ shown next to sorted column name |
| Type colour coding  | Dot colour matches detected type |
| Missing value footer| Shows columns with >5% missing values and count |

---

### Charts (Charts tab)
| Feature | Detail |
|---------|--------|
| Smart recommendations | Auto-suggests charts based on column types (line for date+num, bar for cat+num, etc.) |
| 5 chart types       | **Bar**, **Line**, **Area**, **Pie**, **Scatter** |
| Chart type toggle   | Switch between types without losing configuration |
| X / Y axis picker   | Dropdown for any column |
| Aggregation picker  | `sum`, `avg`, `count`, `min`, `max` |
| Sort result         | Sort chart output **Desc ↓**, **Asc ↑**, or **Original** order |
| Top N limiter       | Show top 5 / 10 / 20 / 50 / 100 values |
| Color picker        | Native colour input to choose chart series colour |
| Rename chart        | Double-click the chart title to edit inline (Enter to save, Esc to cancel) |
| Export chart SVG    | Download any chart as a `.svg` file |
| Refresh button      | Re-run chart with current filters applied |
| Multiple charts     | Add as many chart cards as needed |
| Remove chart        | Trash icon per chart card |
| Respects filters    | All charts honour active sidebar filters |
| Angled X labels     | Long labels rotated 30° to prevent overlap |

---

### Stats Panel (Stats tab)
| Feature | Detail |
|---------|--------|
| Overview cards      | Total rows, total columns, completeness %, duplicate row count |
| Completeness colour | Green >90%, amber 70–90%, red <70% |
| Per-column cards    | One card per column, click to expand |
| Completeness mini-bar | Visual fill bar showing % non-missing values |
| Quick stats         | Unique count, missing count, mean — visible without expanding |
| Expanded stats      | **Min**, **Max**, **Mean**, **Median**, **Std Dev**, **Fill %** for numeric columns |
| Top values          | Top 5 values with frequency bar chart and count |
| Duplicate row detection | Counts exact duplicate rows across the dataset |
| Lazy loading        | Stats computed on first visit to tab, cached thereafter |

---

### Sidekick Panel (right sidebar)
| Feature | Detail |
|---------|--------|
| Context-aware tips   | Tips update as you explore (filters added, charts created, etc.) |
| Data quality alerts  | Flags columns with >5% missing values |
| Duplicate row alert  | Warns if duplicates detected (clickable → Stats tab) |
| Chart suggestions    | Recommends chart types based on column type combinations |
| Hidden column notice | Reminds you when columns are hidden |
| Clickable tips       | "Trend" and "Group" tips switch to Charts tab; "Duplicates" opens Stats |
| Schema panel         | Always-visible list of column names and types |
| Search tip           | Reminds you of the `/` shortcut |
| Copy tip             | Reminds you cells are clickable to copy |

---

### UX & Usability
| Feature | Detail |
|---------|--------|
| Keyboard shortcut help | Press `?` to open a modal with all shortcuts |
| Active filter chips   | Header bar shows how many filters are active + current sort |
| Tab navigation       | Explore / Charts / Stats tabs in the header |
| New File button       | Resets the entire workspace to upload a fresh CSV |
| Toast notifications  | Success/error feedback for all actions (copy, export, save preset, etc.) |
| Responsive sidebar   | Columns and Filters sections collapsible independently |
| 500MB file support   | Backend and nginx both configured for large uploads |
| Dark theme           | Full dark colour scheme with CSS variables |
| Monospace + display fonts | Space Mono for data, Syne for headings |

---

### API Reference

All REST endpoints return `{ success: bool, data: ..., error?: string }`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/upload` | Upload CSV (multipart). Returns metadata + 10-row preview |
| `GET`  | `/api/analyze?fileId=` | Get column types for a loaded file |
| `PATCH`| `/api/column-type` | Override detected type for a column |
| `POST` | `/api/filter` | Filter, sort, paginate, and project columns |
| `POST` | `/api/chart` | Aggregate data for a chart with optional group-by |
| `GET`  | `/api/recommend?fileId=` | Get smart chart recommendations |
| `GET`  | `/api/search/suggest?fileId=&q=` | REST autocomplete fallback |
| `GET`  | `/api/values?fileId=&column=` | Top 50 values + frequency for a column |
| `GET`  | `/api/stats?fileId=` | Full column stats: min/max/mean/median/stddev/top values/duplicates |
| `GET`  | `/api/export?fileId=` | Download full dataset as `export.csv` |
| `WS`   | `/ws` | WebSocket for real-time search autocomplete |

#### Filter request body (`POST /api/filter`)
```json
{
  "fileId": "uuid",
  "filters": [
    { "column": "Region", "operator": "eq", "value": "North" },
    { "column": "Sales",  "operator": "gt", "value": "1000"  }
  ],
  "search": "london",
  "limit": 100,
  "offset": 0,
  "sort": [{ "column": "Sales", "direction": "desc" }],
  "columns": ["Date", "Region", "Sales"]
}
```

#### WebSocket protocol
```json
// Send:
{ "type": "search", "fileId": "uuid", "query": "north" }

// Receive:
{
  "type": "suggestions",
  "suggestions": [
    { "column": "Region", "value": "North",     "count": 142, "type": "value"  },
    { "column": "Region", "value": "Northeast",  "count": 89,  "type": "value"  },
    { "column": "Region", "value": "Region",     "count": 0,   "type": "column" }
  ]
}
```

---

## Project Structure

```
csv-studio/
├── backend/
│   ├── cmd/server/main.go              # HTTP server, all routes
│   ├── internal/
│   │   ├── csv/
│   │   │   ├── parser.go               # Streaming CSV parser, type detection, autocomplete
│   │   │   └── filter.go               # Filter engine, sort, aggregation engine
│   │   ├── handlers/
│   │   │   ├── upload.go               # /api/upload, /api/analyze, /api/column-type
│   │   │   ├── filter.go               # /api/filter (with sort + column projection)
│   │   │   ├── chart.go                # /api/chart, /api/recommend, /api/search/suggest, /api/values
│   │   │   ├── stats.go                # /api/stats (column stats, duplicates), /api/export
│   │   │   ├── ws.go                   # WebSocket real-time search
│   │   │   └── store.go                # In-memory session store (sync.RWMutex)
│   │   └── models/data.go              # All shared Go types
│   └── pkg/utils/response.go           # JSON response helpers
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Uploader.tsx            # Drag & drop upload zone
│   │   │   ├── Workspace.tsx           # Main layout, tabs, header, help modal
│   │   │   ├── SearchBar.tsx           # Global search with WS autocomplete dropdown
│   │   │   ├── Sidebar.tsx             # Column list, filter builder, presets, sort
│   │   │   ├── DataTable.tsx           # Sortable, paginated, filterable data table
│   │   │   ├── ChartPanel.tsx          # Multi-chart builder with recommendations
│   │   │   ├── StatsPanel.tsx          # Column stats, overview cards, top values
│   │   │   └── Sidekick.tsx            # Context-aware tips panel
│   │   ├── hooks/
│   │   │   ├── useRealtimeSearch.ts    # WebSocket hook with auto-reconnect
│   │   │   └── useKeyboard.ts          # Global keyboard shortcut handler
│   │   ├── services/api.ts             # Typed fetch wrapper for all endpoints
│   │   ├── store/store.ts              # Zustand global state (dataset, filters, sort, charts...)
│   │   ├── types/index.ts              # All shared TypeScript interfaces
│   │   └── index.css                   # Full design system (CSS variables, all component styles)
│   ├── nginx.conf                      # Nginx: SPA routing + /api + /ws reverse proxy
│   └── Dockerfile                      # Multi-stage: node build → nginx serve
├── docker-compose.yml                  # Backend + frontend services, health checks
├── up.sh                               # Build + start with status output
├── down.sh                             # Stop containers
├── clean.sh                            # Stop + remove images + kill ports 3000 & 8080
└── README.md                           # This file
```

---

## Stack

| Layer      | Technology |
|------------|-----------|
| Frontend   | React 18 + TypeScript + Vite |
| State      | Zustand |
| Charts     | Recharts |
| Upload     | react-dropzone |
| Toasts     | react-hot-toast |
| Icons      | lucide-react |
| Backend    | Go 1.22 (`net/http`, no framework) |
| Realtime   | WebSocket (`gorilla/websocket`) |
| Proxy      | Nginx (reverse proxy for API + WS) |
| Containers | Docker Compose |

---

## Development (without Docker)

```bash
# Backend
cd backend
go mod tidy
go run ./cmd/server     # :8080

# Frontend (separate terminal)
cd frontend
npm install
npm run dev             # :3000 — proxies /api and /ws to :8080
```

---

## Notes

- **In-memory storage** — restarting the backend clears all sessions. By design for a stateless, privacy-first tool. For persistence, swap the store map for Redis.
- **500MB upload limit** — set in both Go (`MaxBytesReader`) and Nginx (`client_max_body_size`).
- **go.sum** — generated fresh inside Docker via `go mod tidy` during the build stage; no pre-committed hashes needed.
- **WebSocket auto-reconnects** every 2 seconds on drop, with ping/pong keepalive every 30 seconds.
- **Column type override** — the UI lets you change a detected type (e.g. treat an ID column as string, not number); this persists for the session.
