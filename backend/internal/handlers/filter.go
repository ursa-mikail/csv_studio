package handlers

import (
	"encoding/json"
	"net/http"
	"sort"
	"strconv"
	"strings"

	csvpkg "csv-studio/internal/csv"
	"csv-studio/internal/models"
	"csv-studio/pkg/utils"
)

type SortClause struct {
	Column    string `json:"column"`
	Direction string `json:"direction"` // asc | desc
}

type ExtFilterRequest struct {
	models.FilterRequest
	Sort    []SortClause `json:"sort"`
	Columns []string     `json:"columns"` // visible columns (empty = all)
}

func FilterHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		utils.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var req ExtFilterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.Error(w, "bad request: "+err.Error(), http.StatusBadRequest)
		return
	}
	data, ok := getData(req.FileID)
	if !ok {
		utils.Error(w, "file not found", http.StatusNotFound)
		return
	}

	result := csvpkg.ApplyFilters(data, req.FilterRequest)

	// Apply sorting
	if len(req.Sort) > 0 && len(result.Rows) > 0 {
		colIndex := map[string]int{}
		for i, h := range result.Headers { colIndex[h] = i }

		sort.SliceStable(result.Rows, func(a, b int) bool {
			for _, s := range req.Sort {
				idx, ok := colIndex[s.Column]
				if !ok { continue }
				va, vb := "", ""
				if idx < len(result.Rows[a]) { va = result.Rows[a][idx] }
				if idx < len(result.Rows[b]) { vb = result.Rows[b][idx] }

				// Try numeric
				fa, ea := strconv.ParseFloat(strings.ReplaceAll(strings.ReplaceAll(va, ",", ""), "$", ""), 64)
				fb, eb := strconv.ParseFloat(strings.ReplaceAll(strings.ReplaceAll(vb, ",", ""), "$", ""), 64)
				var cmp int
				if ea == nil && eb == nil {
					if fa < fb { cmp = -1 } else if fa > fb { cmp = 1 }
				} else {
					cmp = strings.Compare(strings.ToLower(va), strings.ToLower(vb))
				}
				if cmp == 0 { continue }
				if s.Direction == "desc" { return cmp > 0 }
				return cmp < 0
			}
			return false
		})
	}

	// Column projection
	if len(req.Columns) > 0 {
		colIdx := map[string]int{}
		for i, h := range result.Headers { colIdx[h] = i }
		newHeaders := []string{}
		indices := []int{}
		for _, c := range req.Columns {
			if i, ok := colIdx[c]; ok {
				newHeaders = append(newHeaders, c)
				indices = append(indices, i)
			}
		}
		newRows := make([][]string, len(result.Rows))
		for ri, row := range result.Rows {
			nr := make([]string, len(indices))
			for j, idx := range indices {
				if idx < len(row) { nr[j] = row[idx] }
			}
			newRows[ri] = nr
		}
		result.Headers = newHeaders
		result.Rows = newRows
	}

	utils.JSON(w, result)
}
