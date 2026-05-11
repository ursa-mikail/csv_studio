package csv

import (
	"math"
	"sort"
	"strconv"
	"strings"
	"time"

	"csv-studio/internal/models"
)

func ApplyFilters(data *models.CSVData, req models.FilterRequest) models.FilterResponse {
	colIndex := map[string]int{}
	for i, h := range data.Headers {
		colIndex[h] = i
	}

	var filtered [][]string

	for _, row := range data.Rows {
		if matchesFilters(row, req.Filters, colIndex) && matchesSearch(row, req.Search) {
			filtered = append(filtered, row)
		}
	}

	total := len(filtered)
	limit := req.Limit
	if limit <= 0 { limit = 100 }
	offset := req.Offset
	if offset < 0 { offset = 0 }
	if offset > total { offset = total }
	end := offset + limit
	if end > total { end = total }

	return models.FilterResponse{
		Rows:      filtered[offset:end],
		Headers:   data.Headers,
		TotalRows: data.TotalRows,
		Filtered:  total,
	}
}

func matchesSearch(row []string, search string) bool {
	if search == "" { return true }
	q := strings.ToLower(search)
	for _, cell := range row {
		if strings.Contains(strings.ToLower(cell), q) {
			return true
		}
	}
	return false
}

func matchesFilters(row []string, filters []models.FilterClause, colIndex map[string]int) bool {
	for _, f := range filters {
		idx, ok := colIndex[f.Column]
		if !ok { continue }
		var cellVal string
		if idx < len(row) {
			cellVal = strings.TrimSpace(row[idx])
		}
		if !matchClause(cellVal, f.Operator, f.Value) {
			return false
		}
	}
	return true
}

func matchClause(cell, op, value string) bool {
	switch op {
	case "isnull":
		return cell == "" || strings.EqualFold(cell, "null")
	case "notnull":
		return cell != "" && !strings.EqualFold(cell, "null")
	case "eq":
		return strings.EqualFold(cell, value)
	case "neq":
		return !strings.EqualFold(cell, value)
	case "contains":
		return strings.Contains(strings.ToLower(cell), strings.ToLower(value))
	case "startswith":
		return strings.HasPrefix(strings.ToLower(cell), strings.ToLower(value))
	case "in":
		vals := strings.Split(value, ",")
		for _, v := range vals {
			if strings.EqualFold(strings.TrimSpace(v), cell) {
				return true
			}
		}
		return false
	case "gt", "lt", "gte", "lte":
		cn, err1 := parseNum(cell)
		vn, err2 := parseNum(value)
		if err1 == nil && err2 == nil {
			switch op {
			case "gt": return cn > vn
			case "lt": return cn < vn
			case "gte": return cn >= vn
			case "lte": return cn <= vn
			}
		}
		// Try date comparison
		cd, err3 := parseDate(cell)
		vd, err4 := parseDate(value)
		if err3 == nil && err4 == nil {
			switch op {
			case "gt": return cd.After(vd)
			case "lt": return cd.Before(vd)
			case "gte": return !cd.Before(vd)
			case "lte": return !cd.After(vd)
			}
		}
	}
	return true
}

func parseNum(s string) (float64, error) {
	s = strings.ReplaceAll(strings.ReplaceAll(strings.TrimSpace(s), ",", ""), "$", "")
	return strconv.ParseFloat(s, 64)
}

func parseDate(s string) (time.Time, error) {
	for _, f := range dateFormats {
		if t, err := time.Parse(f, s); err == nil {
			return t, nil
		}
	}
	return time.Time{}, &time.ParseError{}
}

// Aggregate builds chart data
func Aggregate(data *models.CSVData, req models.ChartRequest) models.ChartResponse {
	colIndex := map[string]int{}
	for i, h := range data.Headers {
		colIndex[h] = i
	}

	xIdx, xOk := colIndex[req.XColumn]
	yIdx, yOk := colIndex[req.YColumn]

	type groupKey struct{ x, group string }
	sums := map[groupKey]float64{}
	counts := map[groupKey]int{}
	mins := map[groupKey]float64{}
	maxs := map[groupKey]float64{}

	for _, row := range data.Rows {
		if !matchesFilters(row, req.Filters, colIndex) { continue }

		var xVal, groupVal, yVal string
		if xOk && xIdx < len(row) { xVal = strings.TrimSpace(row[xIdx]) }
		if req.GroupBy != "" {
			if gi, ok := colIndex[req.GroupBy]; ok && gi < len(row) {
				groupVal = strings.TrimSpace(row[gi])
			}
		}
		if yOk && yIdx < len(row) { yVal = strings.TrimSpace(row[yIdx]) }

		key := groupKey{xVal, groupVal}
		counts[key]++

		if n, err := parseNum(yVal); err == nil {
			sums[key] += n
			if c := counts[key]; c == 1 {
				mins[key] = n
				maxs[key] = n
			} else {
				if n < mins[key] { mins[key] = n }
				if n > maxs[key] { maxs[key] = n }
			}
		}
	}

	// Collect unique x values in order
	xOrder := []string{}
	xSeen := map[string]bool{}
	for _, row := range data.Rows {
		if !xOk || xIdx >= len(row) { continue }
		v := strings.TrimSpace(row[xIdx])
		if !xSeen[v] { xSeen[v] = true; xOrder = append(xOrder, v) }
	}

	var points []models.ChartDataPoint
	limit := req.Limit
	if limit <= 0 { limit = 50 }

	for _, x := range xOrder {
		for key, count := range counts {
			if key.x != x { continue }
			var val interface{}
			switch req.Aggregation {
			case "count":
				val = count
			case "avg":
				if count > 0 { val = math.Round(sums[key]/float64(count)*100) / 100 }
			case "min":
				val = mins[key]
			case "max":
				val = maxs[key]
			default: // sum
				val = math.Round(sums[key]*100) / 100
			}
			points = append(points, models.ChartDataPoint{
				Label: x,
				Value: val,
				Group: key.group,
			})
		}
		if len(points) >= limit { break }
	}

	// Sort by value desc for bar charts
	sort.Slice(points, func(i, j int) bool {
		vi, _ := toFloat(points[i].Value)
		vj, _ := toFloat(points[j].Value)
		return vi > vj
	})

	agg := req.Aggregation
	if agg == "" { agg = "sum" }

	return models.ChartResponse{
		Data:        points,
		XLabel:      req.XColumn,
		YLabel:      req.YColumn,
		Aggregation: agg,
	}
}

func toFloat(v interface{}) (float64, bool) {
	switch n := v.(type) {
	case float64: return n, true
	case int: return float64(n), true
	}
	return 0, false
}
