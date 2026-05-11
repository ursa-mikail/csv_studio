package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/google/uuid"
	csvpkg "csv-studio/internal/csv"
	"csv-studio/internal/models"
	"csv-studio/pkg/utils"
)

func UploadHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		utils.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 500<<20) // 500MB
	if err := r.ParseMultipartForm(100 << 20); err != nil {
		utils.Error(w, "file too large or bad form", http.StatusBadRequest)
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		utils.Error(w, "missing file field", http.StatusBadRequest)
		return
	}
	defer file.Close()

	fileID := uuid.New().String()
	data, err := csvpkg.ParseCSV(file, header.Filename, fileID)
	if err != nil {
		utils.Error(w, "failed to parse CSV: "+err.Error(), http.StatusUnprocessableEntity)
		return
	}

	storeData(data)

	preview := data.Rows
	if len(preview) > 10 {
		preview = preview[:10]
	}

	utils.JSON(w, models.UploadResponse{
		FileID:    data.ID,
		Filename:  data.Filename,
		Columns:   data.Columns,
		Preview:   preview,
		Headers:   data.Headers,
		TotalRows: data.TotalRows,
	})
}

func AnalyzeHandler(w http.ResponseWriter, r *http.Request) {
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
	utils.JSON(w, map[string]interface{}{
		"columns":   data.Columns,
		"totalRows": data.TotalRows,
		"filename":  data.Filename,
	})
}

func UpdateColumnTypeHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPatch {
		utils.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var req struct {
		FileID string           `json:"fileId"`
		Column string           `json:"column"`
		Type   models.ColumnType `json:"type"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		utils.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	data, ok := getData(req.FileID)
	if !ok {
		utils.Error(w, "file not found", http.StatusNotFound)
		return
	}
	for i, col := range data.Columns {
		if col.Name == req.Column {
			data.Columns[i].Type = req.Type
			break
		}
	}
	storeData(data)
	utils.JSON(w, map[string]bool{"updated": true})
}
