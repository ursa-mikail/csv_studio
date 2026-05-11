package handlers

import (
	"encoding/csv"
	"math"
	"net/http"
	"sort"
	"strconv"
	"strings"

	"csv-studio/pkg/utils"
)

type ColumnStats struct {
	Name      string  `json:"name"`
	Type      string  `json:"type"`
	Count     int     `json:"count"`
	Missing   int     `json:"missing"`
	Unique    int     `json:"unique"`
	Min       *float64 `json:"min,omitempty"`
	Max       *float64 `json:"max,omitempty"`
	Mean      *float64 `json:"mean,omitempty"`
	Median    *float64 `json:"median,omitempty"`
	StdDev    *float64 `json:"stdDev,omitempty"`
	TopValues []KV    `json:"topValues"`
}

type KV struct {
	Value string `json:"value"`
	Count int    `json:"count"`
}

type DataOverview struct {
	TotalRows       int           `json:"totalRows"`
	TotalCols       int           `json:"totalCols"`
	CompletenessPct float64       `json:"completenessPct"`
	DuplicateRows   int           `json:"duplicateRows"`
	Columns         []ColumnStats `json:"columns"`
}

func StatsHandler(w http.ResponseWriter, r *http.Request) {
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

	colStats := make([]ColumnStats, len(data.Headers))
	totalCells := len(data.Rows) * len(data.Headers)
	totalMissing := 0

	rowSigs := map[string]int{}
	for _, row := range data.Rows {
		sig := strings.Join(row, "\x00")
		rowSigs[sig]++
	}
	dupRows := 0
	for _, cnt := range rowSigs {
		if cnt > 1 {
			dupRows += cnt - 1
		}
	}

	for i, col := range data.Columns {
		cs := ColumnStats{Name: col.Name, Type: string(col.Type)}
		valueCounts := map[string]int{}
		var nums []float64
		missing := 0

		for _, row := range data.Rows {
			if i >= len(row) { missing++; continue }
			v := strings.TrimSpace(row[i])
			if v == "" || strings.EqualFold(v, "null") || strings.EqualFold(v, "n/a") {
				missing++; continue
			}
			valueCounts[v]++
			cleaned := strings.ReplaceAll(strings.ReplaceAll(v, ",", ""), "$", "")
			if f, err := strconv.ParseFloat(cleaned, 64); err == nil {
				nums = append(nums, f)
			}
		}

		cs.Count = len(data.Rows) - missing
		cs.Missing = missing
		cs.Unique = len(valueCounts)
		totalMissing += missing

		if len(nums) > 0 {
			sort.Float64s(nums)
			minV, maxV := nums[0], nums[len(nums)-1]
			cs.Min, cs.Max = &minV, &maxV
			sum := 0.0
			for _, n := range nums { sum += n }
			mean := sum / float64(len(nums))
			cs.Mean = &mean
			mid := len(nums) / 2
			var median float64
			if len(nums)%2 == 0 { median = (nums[mid-1] + nums[mid]) / 2 } else { median = nums[mid] }
			cs.Median = &median
			variance := 0.0
			for _, n := range nums { d := n - mean; variance += d * d }
			stddev := math.Sqrt(variance / float64(len(nums)))
			cs.StdDev = &stddev
		}

		type kv struct{ k string; v int }
		var sorted []kv
		for k, v := range valueCounts { sorted = append(sorted, kv{k, v}) }
		sort.Slice(sorted, func(a, b int) bool { return sorted[a].v > sorted[b].v })
		limit := 10
		if len(sorted) < limit { limit = len(sorted) }
		for _, item := range sorted[:limit] {
			cs.TopValues = append(cs.TopValues, KV{item.k, item.v})
		}
		colStats[i] = cs
	}

	completeness := 1.0
	if totalCells > 0 { completeness = float64(totalCells-totalMissing) / float64(totalCells) }

	utils.JSON(w, DataOverview{
		TotalRows:       data.TotalRows,
		TotalCols:       len(data.Headers),
		CompletenessPct: math.Round(completeness*10000) / 100,
		DuplicateRows:   dupRows,
		Columns:         colStats,
	})
}

func ExportHandler(w http.ResponseWriter, r *http.Request) {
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

	w.Header().Set("Content-Type", "text/csv")
	w.Header().Set("Content-Disposition", `attachment; filename="export.csv"`)

	cw := csv.NewWriter(w)
	cw.Write(data.Headers)
	for _, row := range data.Rows {
		cw.Write(row)
	}
	cw.Flush()
}
