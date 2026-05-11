package handlers

import (
	"sync"
	"csv-studio/internal/models"
)

var (
	store   = map[string]*models.CSVData{}
	storeMu sync.RWMutex
)

func storeData(data *models.CSVData) {
	storeMu.Lock()
	defer storeMu.Unlock()
	store[data.ID] = data
}

func getData(id string) (*models.CSVData, bool) {
	storeMu.RLock()
	defer storeMu.RUnlock()
	d, ok := store[id]
	return d, ok
}
