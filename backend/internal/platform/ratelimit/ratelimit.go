// Package ratelimit is a small fixed-window counter kept in memory.
//
// It is per process: with more than one server instance each keeps its own counts.
// Keys (client addresses, usernames) are held only in memory and never logged.
package ratelimit

import (
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

// Limiter allows at most Max events per key in each Window.
type Limiter struct {
	Max    int
	Window time.Duration

	mu      sync.Mutex
	windows map[string]*window
	now     func() time.Time
	sweepAt time.Time
}

type window struct {
	start time.Time
	count int
}

// New makes a Limiter.
func New(max int, w time.Duration) *Limiter {
	return &Limiter{Max: max, Window: w, windows: map[string]*window{}, now: time.Now}
}

func (l *Limiter) current(key string, now time.Time) *window {
	if now.After(l.sweepAt) { // drop old windows now and then so memory stays small
		for k, w := range l.windows {
			if now.Sub(w.start) >= l.Window {
				delete(l.windows, k)
			}
		}
		l.sweepAt = now.Add(l.Window)
	}
	w := l.windows[key]
	if w == nil || now.Sub(w.start) >= l.Window {
		w = &window{start: now}
		l.windows[key] = w
	}
	return w
}

// Allow counts one event for key and reports whether it is within the limit.
// When it is not, retryAfter says when the window resets.
func (l *Limiter) Allow(key string) (ok bool, retryAfter time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()
	w := l.current(key, now)
	if w.count >= l.Max {
		return false, w.start.Add(l.Window).Sub(now)
	}
	w.count++
	return true, 0
}

// Blocked reports whether key has used up its window, without counting an event.
func (l *Limiter) Blocked(key string) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()
	w := l.current(key, now)
	if w.count >= l.Max {
		return true, w.start.Add(l.Window).Sub(now)
	}
	return false, 0
}

// Add counts one event for key without checking the limit (for example a failed login).
func (l *Limiter) Add(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.current(key, l.now()).count++
}

// ClientIP returns the caller's address for rate limiting.
// With trustProxy (the server runs behind a proxy such as Render's), it uses the first
// X-Forwarded-For entry, which the proxy sets; otherwise the TCP peer address.
func ClientIP(r *http.Request, trustProxy bool) string {
	if trustProxy {
		if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
			first, _, _ := strings.Cut(xff, ",")
			if ip := strings.TrimSpace(first); ip != "" {
				return ip
			}
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}
