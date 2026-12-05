// Package httpx holds small HTTP helpers shared by every feature package.
package httpx

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strings"
	"time"
)

// MaxBody caps request bodies at 64 KB.
const MaxBody = 64 << 10

// JSON writes v as JSON with the given status.
func JSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if v != nil {
		_ = json.NewEncoder(w).Encode(v)
	}
}

// Error writes {"error": msg}.
func Error(w http.ResponseWriter, status int, msg string) {
	JSON(w, status, map[string]string{"error": msg})
}

// Decode reads a JSON body into v. Unknown fields are rejected so typos show up early.
func Decode(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, MaxBody)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(v); err != nil {
		var tooBig *http.MaxBytesError
		if errors.As(err, &tooBig) {
			Error(w, http.StatusRequestEntityTooLarge, "body too large")
			return false
		}
		// The decoder's message names Go types and fields; keep it out of the response.
		Error(w, http.StatusBadRequest, "invalid JSON body")
		return false
	}
	if dec.More() {
		Error(w, http.StatusBadRequest, "invalid JSON body")
		return false
	}
	return true
}

// Internal logs err (never the request body) and sends a generic 500.
// Use it for unexpected failures such as a database error, so clients never see internals.
func Internal(w http.ResponseWriter, r *http.Request, err error) {
	log.Printf("internal error on %s: %v", r.Pattern, err)
	Error(w, http.StatusInternalServerError, "internal error")
}

type statusWriter struct {
	http.ResponseWriter
	status int
}

func (s *statusWriter) WriteHeader(code int) {
	s.status = code
	s.ResponseWriter.WriteHeader(code)
}

// Flush keeps Server-Sent Events working through the wrapper.
func (s *statusWriter) Flush() {
	if f, ok := s.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}

// Log logs method, route pattern, status and duration.
// Privacy rule: never log bodies, query strings (SSE tokens travel there) or IP addresses.
func Log(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		sw := &statusWriter{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(sw, r)
		route := r.Pattern // e.g. "POST /api/sessions/{id}/messages": ids never reach the log
		if route == "" {
			route = r.Method + " (static)"
			if strings.HasPrefix(r.URL.Path, "/api/") {
				route = r.Method + " /api (no route: CORS preflight or unknown)"
			}
		}
		log.Printf("%s %d %s", route, sw.status, time.Since(start).Round(time.Millisecond))
	})
}

// Recover turns panics into 500s instead of crashing the server.
func Recover(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				log.Printf("panic: %v", v)
				Error(w, http.StatusInternalServerError, "internal error")
			}
		}()
		next.ServeHTTP(w, r)
	})
}

// SecurityHeaders sets basic headers for every response.
func SecurityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("X-Frame-Options", "DENY")
		next.ServeHTTP(w, r)
	})
}
