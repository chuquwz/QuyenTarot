package main

import (
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
	"time"
)

func TestDaily(t *testing.T) {
	key := []byte("test")
	start := time.Date(2024, 2, 28, 17, 0, 0, 0, time.UTC)
	if today(start.Add(-time.Millisecond), key).Day != "2024-02-28" || today(start, key).Day != "2024-02-29" {
		t.Fatal("midnight")
	}
	counts := map[int]int{}
	for i := range 4096 {
		instant := start.AddDate(0, 0, i)
		a := today(instant, key)
		b := today(instant.Add(24*time.Hour-time.Millisecond), key)
		if a.Day != b.Day || a.Expires != b.Now+1 || !reflect.DeepEqual(a.Cards, b.Cards) {
			t.Fatal("unstable", a.Day)
		}
		n := len(a.Cards)
		counts[n]++
		if n != 5 && n != 10 {
			t.Fatal(n)
		}
		ids := map[int]bool{}
		for _, c := range a.Cards {
			if c.ID < 0 || c.ID > 77 || ids[c.ID] {
				t.Fatal(c.ID)
			}
			ids[c.ID] = true
		}
	}
	if counts[5] < 1800 || counts[5] > 2300 {
		t.Fatal(counts)
	}
	t.Log(counts)
}
func TestRoutes(t *testing.T) {
	h := handler([]byte("test"))
	for path, code := range map[string]int{"/": 200, "/healthz": 200, "/cards/0.webp": 200, "/api/today": 200, "/cards/": 404, "/decks/README.txt": 404, "/api/history": 404, "/main.go": 404, "/app.js": 200} {
		req := httptest.NewRequest("GET", path, nil)
		req.Header.Set("Accept-Encoding", "gzip")
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != code {
			t.Fatal(path, rec.Code)
		}
		if path == "/api/today" && rec.Header().Get("Cache-Control") != "no-store" {
			t.Fatal("api cache")
		}
		if path == "/app.js" && (rec.Header().Get("Content-Encoding") != "gzip" || !strings.Contains(rec.Header().Get("Content-Type"), "javascript")) {
			t.Fatal(rec.Header())
		}
	}
}
func BenchmarkDaily(b *testing.B) {
	key := []byte("bench")
	for b.Loop() {
		today(time.Now(), key)
	}
}
