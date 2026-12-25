package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"embed"
	"encoding/json"
	"io/fs"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

//go:embed dist
var bundle embed.FS

var vietnam = time.FixedZone("Asia/Ho_Chi_Minh", 7*3600)

type Card struct {
	ID       int  `json:"id"`
	Reversed bool `json:"reversed"`
}
type Reading struct {
	Day     string `json:"day"`
	Expires int64  `json:"expires"`
	Now     int64  `json:"now"`
	Cards   []Card `json:"cards"`
}

// Only the server clock selects the spread. Replaying a request never spends another turn.
func today(now time.Time, key []byte) Reading {
	local := now.In(vietnam)
	day := local.Format(time.DateOnly)
	midnight := time.Date(local.Year(), local.Month(), local.Day()+1, 0, 0, 0, 0, vietnam)
	mac := hmac.New(sha256.New, key)
	mac.Write([]byte("quyen-v1/" + day))
	stream := mac.Sum(nil)
	// Rejection sampling keeps the remaining deck positions equiprobable.
	pick := func(n int) int {
		for {
			if len(stream) == 0 {
				mac.Write([]byte{1})
				stream = mac.Sum(nil)
			}
			x := int(stream[0])
			stream = stream[1:]
			if x < 256-256%n {
				return x % n
			}
		}
	}
	deck := [78]int{}
	for i := range deck {
		deck[i] = i
	}
	cards := make([]Card, 5+5*pick(2))
	for i := range cards {
		j := i + pick(len(deck)-i)
		deck[i], deck[j] = deck[j], deck[i]
		cards[i] = Card{deck[i], pick(2) == 1}
	}
	return Reading{day, midnight.UnixMilli(), now.UnixMilli(), cards}
}

func handler(key []byte) http.Handler {
	assets, _ := fs.Sub(bundle, "dist")
	static := http.FileServerFS(assets)
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })
	mux.HandleFunc("GET /api/today", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(today(time.Now(), key))
	})
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path
		if path != "/" {
			info, err := fs.Stat(assets, strings.TrimPrefix(path, "/"))
			if err != nil || info.IsDir() {
				http.NotFound(w, r)
				return
			}
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
		w.Header().Set("Cache-Control", "no-cache")
		if strings.HasSuffix(path, ".woff2") || strings.HasSuffix(path, ".webp") {
			w.Header().Set("Cache-Control", "public, max-age=604800")
		}
		if strings.HasSuffix(path, ".js") || strings.HasSuffix(path, ".css") {
			w.Header().Set("Vary", "Accept-Encoding")
			if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
				if _, err := fs.Stat(assets, path[1:]+".gz"); err == nil {
					w.Header().Set("Content-Encoding", "gzip")
					if strings.HasSuffix(path, ".js") {
						w.Header().Set("Content-Type", "text/javascript")
					} else {
						w.Header().Set("Content-Type", "text/css")
					}
					r.URL.Path += ".gz"
				}
			}
		}
		static.ServeHTTP(w, r)
	})
	return mux
}
func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	key := os.Getenv("TAROT_KEY")
	if key == "" {
		if os.Getenv("APP_ENV") == "production" {
			log.Fatal("Set a stable TAROT_KEY in the deployment environment")
		}
		key = "quyen-local-preview"
	}
	srv := http.Server{Addr: ":" + port, Handler: handler([]byte(key)), ReadHeaderTimeout: 5 * time.Second, WriteTimeout: 20 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16384}
	log.Printf("Quyen Tarot :%s", port)
	log.Fatal(srv.ListenAndServe())
}
