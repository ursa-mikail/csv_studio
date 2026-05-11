package csv

import (
	"encoding/csv"
	"fmt"
	"io"
	"math"
	"sort"
	"strconv"
	"strings"
	"time"
	"unicode"

	"csv-studio/internal/models"
)

var dateFormats = []string{
	"2006-01-02",
	"01/02/2006",
	"02/01/2006",
	"2006/01/02",
	"January 2, 2006",
	"Jan 2, 2006",
	"2006-01-02T15:04:05Z",
	"2006-01-02 15:04:05",
	"02-Jan-2006",
}

func ParseCSV(r io.Reader, filename string, fileID string) (*models.CSVData, error) {
	reader := csv.NewReader(r)
	reader.LazyQuotes = true
	reader.TrimLeadingSpace = true
	reader.FieldsPerRecord = -1

	headers, err := reader.Read()
	if err != nil {
		return nil, fmt.Errorf("failed to read headers: %w", err)
	}
	// Trim BOM and whitespace
	for i, h := range headers {
		headers[i] = strings.TrimSpace(strings.TrimPrefix(h, "\uFEFF"))
	}

	var rows [][]string
	for {
		record, err := reader.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			continue // skip malformed rows
		}
		// Pad short rows
		for len(record) < len(headers) {
			record = append(record, "")
		}
		rows = append(rows, record[:len(headers)])
	}

	columns := detectColumnTypes(headers, rows)

	return &models.CSVData{
		ID:        fileID,
		Filename:  filename,
		Rows:      rows,
		Headers:   headers,
		Columns:   columns,
		TotalRows: len(rows),
		UploadedAt: time.Now(),
	}, nil
}

func detectColumnTypes(headers []string, rows [][]string) []models.ColumnMeta {
	cols := make([]models.ColumnMeta, len(headers))
	for i, h := range headers {
		cols[i] = analyzeColumn(h, i, rows)
	}
	return cols
}

func analyzeColumn(name string, idx int, rows [][]string) models.ColumnMeta {
	meta := models.ColumnMeta{
		Name:   name,
		Type:   models.ColumnTypeString,
		Sample: []string{},
	}

	valueCounts := map[string]int{}
	var numericVals []float64
	missingCount := 0
	dateCount := 0
	numericCount := 0
	boolCount := 0
	seen := map[string]bool{}
	sampleSet := []string{}

	for _, row := range rows {
		if idx >= len(row) {
			missingCount++
			continue
		}
		val := strings.TrimSpace(row[idx])
		if val == "" || strings.EqualFold(val, "null") || strings.EqualFold(val, "n/a") || strings.EqualFold(val, "na") {
			missingCount++
			continue
		}

		valueCounts[val]++
		if !seen[val] {
			seen[val] = true
			if len(sampleSet) < 5 {
				sampleSet = append(sampleSet, val)
			}
		}

		// Try boolean
		lower := strings.ToLower(val)
		if lower == "true" || lower == "false" || lower == "yes" || lower == "no" || lower == "1" || lower == "0" {
			boolCount++
		}

		// Try numeric
		cleaned := strings.ReplaceAll(strings.ReplaceAll(val, ",", ""), "$", "")
		cleaned = strings.TrimSuffix(strings.TrimPrefix(cleaned, "("), ")")
		if f, err := strconv.ParseFloat(cleaned, 64); err == nil {
			numericCount++
			numericVals = append(numericVals, f)
		}

		// Try date
		for _, fmt := range dateFormats {
			if _, err := time.Parse(fmt, val); err == nil {
				dateCount++
				break
			}
		}
	}

	total := len(rows) - missingCount
	meta.Missing = missingCount
	meta.Unique = len(seen)
	meta.Sample = sampleSet

	if total == 0 {
		return meta
	}

	ratio := func(n int) float64 { return float64(n) / float64(total) }

	switch {
	case ratio(dateCount) > 0.8:
		meta.Type = models.ColumnTypeDate
		meta.SuggestedUse = "Time axis"
	case ratio(numericCount) > 0.8:
		meta.Type = models.ColumnTypeNumber
		meta.SuggestedUse = "Measure / Aggregate"
		if len(numericVals) > 0 {
			minVal := numericVals[0]
			maxVal := numericVals[0]
			for _, v := range numericVals {
				if v < minVal { minVal = v }
				if v > maxVal { maxVal = v }
			}
			meta.Min = &minVal
			meta.Max = &maxVal
		}
	case ratio(boolCount) > 0.9 && meta.Unique <= 2:
		meta.Type = models.ColumnTypeBoolean
		meta.SuggestedUse = "Filter / Split"
	case meta.Unique <= int(math.Max(10, float64(total)*0.05)):
		meta.Type = models.ColumnTypeCategory
		meta.SuggestedUse = "Group by / Color"
	default:
		meta.Type = models.ColumnTypeString
		meta.SuggestedUse = "Label / Search"
	}

	return meta
}

func isNumeric(s string) bool {
	cleaned := strings.ReplaceAll(strings.ReplaceAll(s, ",", ""), "$", "")
	_, err := strconv.ParseFloat(strings.TrimSpace(cleaned), 64)
	return err == nil
}

func isLetter(s string) bool {
	for _, r := range s {
		if !unicode.IsLetter(r) {
			return false
		}
	}
	return true
}

// GetSearchSuggestions returns autocomplete candidates for a query across all columns
func GetSearchSuggestions(data *models.CSVData, query string, limit int) []models.SearchSuggestion {
	query = strings.ToLower(strings.TrimSpace(query))
	if query == "" {
		return nil
	}

	seen := map[string]bool{}
	results := []models.SearchSuggestion{}

	// Match column names
	for _, col := range data.Columns {
		if strings.Contains(strings.ToLower(col.Name), query) {
			key := "col:" + col.Name
			if !seen[key] {
				seen[key] = true
				results = append(results, models.SearchSuggestion{
					Column: col.Name,
					Value:  col.Name,
					Type:   "column",
				})
			}
		}
	}

	// Find value counts per column
	colIndex := map[string]int{}
	for i, h := range data.Headers {
		colIndex[h] = i
	}

	valueCounts := map[string]map[string]int{} // col -> val -> count
	for _, row := range data.Rows {
		for i, col := range data.Columns {
			if i >= len(row) { continue }
			val := strings.TrimSpace(row[i])
			if val == "" { continue }
			if strings.Contains(strings.ToLower(val), query) {
				if valueCounts[col.Name] == nil {
					valueCounts[col.Name] = map[string]int{}
				}
				valueCounts[col.Name][val]++
			}
		}
	}

	type kv struct {
		col, val string
		count    int
	}
	var ranked []kv
	for col, vals := range valueCounts {
		for val, count := range vals {
			ranked = append(ranked, kv{col, val, count})
		}
	}
	sort.Slice(ranked, func(i, j int) bool { return ranked[i].count > ranked[j].count })

	for _, r := range ranked {
		key := r.col + ":" + r.val
		if !seen[key] {
			seen[key] = true
			results = append(results, models.SearchSuggestion{
				Column: r.col,
				Value:  r.val,
				Count:  r.count,
				Type:   "value",
			})
		}
		if len(results) >= limit {
			break
		}
	}

	if len(results) > limit {
		results = results[:limit]
	}
	return results
}
