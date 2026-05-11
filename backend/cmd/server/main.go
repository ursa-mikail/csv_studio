package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"csv-studio/internal/handlers"
)

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin == "" { origin = "*" }
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		if r.Method == http.MethodOptions { w.WriteHeader(http.StatusNoContent); return }
		next.ServeHTTP(w, r)
	})
}

func logger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
	})
}

func main() {
	port := os.Getenv("PORT")
	if port == "" { port = "8080" }

	mux := http.NewServeMux()

	// Core
	mux.HandleFunc("/api/upload", handlers.UploadHandler)
	mux.HandleFunc("/api/analyze", handlers.AnalyzeHandler)
	mux.HandleFunc("/api/column-type", handlers.UpdateColumnTypeHandler)
	mux.HandleFunc("/api/filter", handlers.FilterHandler)
	mux.HandleFunc("/api/chart", handlers.ChartHandler)
	mux.HandleFunc("/api/recommend", handlers.RecommendChartsHandler)
	mux.HandleFunc("/api/search/suggest", handlers.SearchSuggestHandler)
	mux.HandleFunc("/api/values", handlers.ValueDistHandler)

	// New
	mux.HandleFunc("/api/stats", handlers.StatsHandler)
	mux.HandleFunc("/api/export", handlers.ExportHandler)

	// WebSocket
	mux.HandleFunc("/ws", handlers.WSHandler)

	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"ok"}`))
	})

	handler := cors(logger(mux))
	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      handler,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 60 * time.Second,
		IdleTimeout:  120 * time.Second,
	}

	log.Printf("CSV Studio backend :%s", port)
	if err := srv.ListenAndServe(); err != nil {
		log.Fatal(err)
	}
}
