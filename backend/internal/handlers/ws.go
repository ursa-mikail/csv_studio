package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"time"

	"github.com/gorilla/websocket"
	csvpkg "csv-studio/internal/csv"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin:     func(r *http.Request) bool { return true },
}

type WSMessage struct {
	Type   string `json:"type"`
	FileID string `json:"fileId"`
	Query  string `json:"query"`
}

type WSResponse struct {
	Type        string      `json:"type"`
	Suggestions interface{} `json:"suggestions,omitempty"`
	Error       string      `json:"error,omitempty"`
}

func WSHandler(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("ws upgrade error:", err)
		return
	}
	defer conn.Close()

	conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	conn.SetPongHandler(func(string) error {
		conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		return nil
	})

	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	msgCh := make(chan WSMessage, 8)
	errCh := make(chan error, 1)

	go func() {
		for {
			var msg WSMessage
			if err := conn.ReadJSON(&msg); err != nil {
				errCh <- err
				return
			}
			msgCh <- msg
		}
	}()

	for {
		select {
		case <-ticker.C:
			if err := conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		case err := <-errCh:
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway) {
				log.Println("ws read error:", err)
			}
			return
		case msg := <-msgCh:
			switch msg.Type {
			case "search":
				data, ok := getData(msg.FileID)
				if !ok {
					conn.WriteJSON(WSResponse{Type: "error", Error: "file not found"})
					continue
				}
				suggestions := csvpkg.GetSearchSuggestions(data, msg.Query, 12)
				if err := conn.WriteJSON(WSResponse{
					Type:        "suggestions",
					Suggestions: suggestions,
				}); err != nil {
					return
				}
			default:
				var raw json.RawMessage
				_ = raw
			}
		}
	}
}
