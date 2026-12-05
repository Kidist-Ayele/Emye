package ratelimit

import (
	"net/http/httptest"
	"testing"
	"time"
)

func TestLimiterWindow(t *testing.T) {
	now := time.Date(2026, 12, 5, 10, 0, 0, 0, time.UTC)
	l := New(3, time.Minute)
	l.now = func() time.Time { return now }
	for i := range 3 {
		if ok, _ := l.Allow("a"); !ok {
			t.Fatalf("event %d refused", i+1)
		}
	}
	ok, retry := l.Allow("a")
	if ok || retry != time.Minute {
		t.Fatalf("4th event: ok=%v retry=%v", ok, retry)
	}
	if ok, _ := l.Allow("b"); !ok {
		t.Fatal("other keys must not be limited")
	}
	now = now.Add(time.Minute)
	if ok, _ := l.Allow("a"); !ok {
		t.Fatal("window did not reset")
	}
}

func TestBlockedAndAdd(t *testing.T) {
	l := New(2, time.Minute)
	if b, _ := l.Blocked("u"); b {
		t.Fatal("blocked before any event")
	}
	l.Add("u")
	l.Add("u")
	if b, _ := l.Blocked("u"); !b {
		t.Fatal("not blocked after reaching the limit")
	}
}

func TestClientIP(t *testing.T) {
	r := httptest.NewRequest("GET", "/", nil)
	r.RemoteAddr = "10.0.0.1:5555"
	r.Header.Set("X-Forwarded-For", "203.0.113.7, 10.0.0.2")
	if got := ClientIP(r, false); got != "10.0.0.1" {
		t.Fatalf("without trustProxy = %q, want the peer address", got)
	}
	if got := ClientIP(r, true); got != "203.0.113.7" {
		t.Fatalf("with trustProxy = %q", got)
	}
}
