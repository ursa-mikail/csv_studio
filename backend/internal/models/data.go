package models

import "time"

type ColumnType string

const (
	ColumnTypeString   ColumnType = "string"
	ColumnTypeNumber   ColumnType = "number"
	ColumnTypeDate     ColumnType = "date"
	ColumnTypeCategory ColumnType = "category"
	ColumnTypeBoolean  ColumnType = "boolean"
)

type ColumnMeta struct {
	Name        string     `json:"name"`
	Type        ColumnType `json:"type"`
	Unique       int        `json:"unique"`
	Missing     int        `json:"missing"`
	SuggestedUse string    `json:"suggestedUse"`
	Sample      []string   `json:"sample"`
	Min         *float64   `json:"min,omitempty"`
	Max         *float64   `json:"max,omitempty"`
}

type CSVData struct {
	ID          string       `json:"id"`
	Filename    string       `json:"filename"`
	Rows        [][]string   `json:"rows"`
	Headers     []string     `json:"headers"`
	Columns     []ColumnMeta `json:"columns"`
	TotalRows   int          `json:"totalRows"`
	UploadedAt  time.Time    `json:"uploadedAt"`
}

type FilterClause struct {
	Column   string `json:"column"`
	Operator string `json:"operator"` // eq, neq, gt, lt, gte, lte, contains, in, notnull, isnull
	Value    string `json:"value"`
}

type FilterRequest struct {
	FileID  string         `json:"fileId"`
	Filters []FilterClause `json:"filters"`
	Search  string         `json:"search"`
	Limit   int            `json:"limit"`
	Offset  int            `json:"offset"`
}

type FilterResponse struct {
	Rows      [][]string `json:"rows"`
	Headers   []string   `json:"headers"`
	TotalRows int        `json:"totalRows"`
	Filtered  int        `json:"filtered"`
}

type ChartRequest struct {
	FileID      string         `json:"fileId"`
	XColumn     string         `json:"xColumn"`
	YColumn     string         `json:"yColumn"`
	GroupBy     string         `json:"groupBy"`
	Aggregation string         `json:"aggregation"` // sum, avg, count, min, max
	Filters     []FilterClause `json:"filters"`
	Limit       int            `json:"limit"`
}

type ChartDataPoint struct {
	Label string      `json:"label"`
	Value interface{} `json:"value"`
	Group string      `json:"group,omitempty"`
}

type ChartResponse struct {
	Data        []ChartDataPoint `json:"data"`
	XLabel      string           `json:"xLabel"`
	YLabel      string           `json:"yLabel"`
	ChartType   string           `json:"chartType"`
	Aggregation string           `json:"aggregation"`
}

type SearchSuggestion struct {
	Column string `json:"column"`
	Value  string `json:"value"`
	Count  int    `json:"count"`
	Type   string `json:"type"` // "value", "column", "filter"
}

type UploadResponse struct {
	FileID   string       `json:"fileId"`
	Filename string       `json:"filename"`
	Columns  []ColumnMeta `json:"columns"`
	Preview  [][]string   `json:"preview"`
	Headers  []string     `json:"headers"`
	TotalRows int         `json:"totalRows"`
}

type APIResponse struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
}
