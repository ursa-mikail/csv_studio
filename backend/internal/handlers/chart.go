package handlers

import (
	"encoding/json"
	"net/http"

	csvpkg "csv-studio/internal/csv"
	"csv-studio/internal/models"
	"csv-studio/pkg/utils"
)

func ChartHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		utils.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var req models.ChartRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	data, ok := getData(req.FileID)
	if !ok {
		utils.Error(w, "file not found", http.StatusNotFound)
		return
	}
	result := csvpkg.Aggregate(data, req)
	utils.JSON(w, result)
}

func RecommendChartsHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		utils.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	fileID := r.URL.Query().Get("fileId")
	data, ok := getData(fileID)
	if !ok {
		utils.Error(w, "file not found", http.StatusNotFound)
		return
	}

	type Recommendation struct {
		Type        string `json:"type"`
		XColumn     string `json:"xColumn"`
		YColumn     string `json:"yColumn"`
		Aggregation string `json:"aggregation"`
		Label       string `json:"label"`
		Icon        string `json:"icon"`
	}

	var recs []Recommendation

	var dateCol, numCol, catCol string
	for _, col := range data.Columns {
		switch col.Type {
		case models.ColumnTypeDate:
			if dateCol == "" { dateCol = col.Name }
		case models.ColumnTypeNumber:
			if numCol == "" { numCol = col.Name }
		case models.ColumnTypeCategory:
			if catCol == "" { catCol = col.Name }
		}
	}

	if dateCol != "" && numCol != "" {
		recs = append(recs, Recommendation{"line", dateCol, numCol, "sum", numCol + " over time", "📈"})
	}
	if catCol != "" && numCol != "" {
		recs = append(recs, Recommendation{"bar", catCol, numCol, "sum", numCol + " by " + catCol, "📊"})
		recs = append(recs, Recommendation{"pie", catCol, numCol, "sum", catCol + " distribution", "🥧"})
	}
	if numCol != "" {
		recs = append(recs, Recommendation{"bar", numCol, numCol, "count", numCol + " frequency", "📉"})
	}
	if catCol != "" {
		recs = append(recs, Recommendation{"bar", catCol, catCol, "count", catCol + " counts", "🔢"})
	}

	utils.JSON(w, recs)
}

// SearchSuggestHandler handles real-time autocomplete for the global search bar
func SearchSuggestHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		utils.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	fileID := r.URL.Query().Get("fileId")
	query := r.URL.Query().Get("q")
	data, ok := getData(fileID)
	if !ok {
		utils.Error(w, "file not found", http.StatusNotFound)
		return
	}
	suggestions := csvpkg.GetSearchSuggestions(data, query, 12)
	utils.JSON(w, suggestions)
}

// ValueDistHandler returns value frequencies for a column (for filter dropdowns)
func ValueDistHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		utils.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	fileID := r.URL.Query().Get("fileId")
	column := r.URL.Query().Get("column")

	data, ok := getData(fileID)
	if !ok {
		utils.Error(w, "file not found", http.StatusNotFound)
		return
	}

	colIndex := -1
	for i, h := range data.Headers {
		if h == column { colIndex = i; break }
	}
	if colIndex == -1 {
		utils.Error(w, "column not found", http.StatusNotFound)
		return
	}

	counts := map[string]int{}
	for _, row := range data.Rows {
		if colIndex < len(row) {
			v := row[colIndex]
			if v != "" { counts[v]++ }
		}
	}

	type KV struct {
		Value string `json:"value"`
		Count int    `json:"count"`
	}
	var result []KV
	for k, v := range counts {
		result = append(result, KV{k, v})
	}
	// Sort by count desc
	for i := 0; i < len(result); i++ {
		for j := i + 1; j < len(result); j++ {
			if result[j].Count > result[i].Count {
				result[i], result[j] = result[j], result[i]
			}
		}
	}
	if len(result) > 50 { result = result[:50] }

	var req struct{}
	_ = json.NewDecoder(r.Body).Decode(&req)

	utils.JSON(w, result)
}
