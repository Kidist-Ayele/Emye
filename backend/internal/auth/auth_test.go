package auth_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"mela/internal/auth"
	"mela/internal/notify"
	"mela/internal/platform/sse"
	"mela/internal/platform/store"
	"mela/internal/seed"
	"mela/internal/sessions"
)

type fakeSender struct {
	sent []string
}

func (f *fakeSender) Send(to, subject, body string) error {
	f.sent = append(f.sent, to+"|"+subject)
	return nil
}

func TestProfileSessionNicknameAndNotify(t *testing.T) {
	st, err := store.Open("")
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	if err := seed.Apply(st); err != nil {
		t.Fatalf("seed: %v", err)
	}
	a := auth.New(st)
	hub := sse.NewHub()
	sender := &fakeSender{}

	mux := http.NewServeMux()
	a.Register(mux)
	sessions.New(st, hub, a).Register(mux)
	notify.NewWithSender(st, a, sender).Register(mux)

	// 1. Create anonymous survivor account
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/auth/anonymous", nil))
	if rec.Code != http.StatusCreated {
		t.Fatalf("anonymous auth status = %d, want 201", rec.Code)
	}
	var tok struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &tok)

	// 2. Reject invalid email
	badReq := httptest.NewRequest(http.MethodPost, "/api/profile", bytes.NewBufferString(`{"nickname":"Sena","email":"not-an-email","emailNotifications":true}`))
	badReq.Header.Set("Authorization", "Bearer "+tok.Token)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, badReq)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("invalid email status = %d, want 400", rec.Code)
	}

	// 3. Save valid profile
	okReq := httptest.NewRequest(http.MethodPost, "/api/profile", bytes.NewBufferString(`{"nickname":"Sena","email":"Sena@Example.com","emailNotifications":true}`))
	okReq.Header.Set("Authorization", "Bearer "+tok.Token)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, okReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("profile save status = %d, want 200 (%s)", rec.Code, rec.Body.String())
	}

	// 4. Create chat session and verify chosen nickname is used
	sessReq := httptest.NewRequest(http.MethodPost, "/api/sessions", bytes.NewBufferString(`{"counsellorType":"therapist","faithPath":"neutral","mode":"chat"}`))
	sessReq.Header.Set("Authorization", "Bearer "+tok.Token)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, sessReq)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create session status = %d, want 201 (%s)", rec.Code, rec.Body.String())
	}
	var sess store.Session
	_ = json.Unmarshal(rec.Body.Bytes(), &sess)
	if sess.Nickname != "Sena" {
		t.Fatalf("session nickname = %q, want %q", sess.Nickname, "Sena")
	}

	// 5. Staff broadcast notification sends to opted-in subscriber
	loginReq := httptest.NewRequest(http.MethodPost, "/api/staff/login", bytes.NewBufferString(`{"username":"therapist1","password":"mela-demo"}`))
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, loginReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("staff login status = %d, want 200", rec.Code)
	}
	var staffTok struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &staffTok)

	notifyReq := httptest.NewRequest(http.MethodPost, "/api/staff/notify", bytes.NewBufferString(`{"subject":"New lesson available","body":"A new lesson has been added."}`))
	notifyReq.Header.Set("Authorization", "Bearer "+staffTok.Token)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, notifyReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("notify status = %d, want 200 (%s)", rec.Code, rec.Body.String())
	}
	if len(sender.sent) != 1 || sender.sent[0] != "sena@example.com|New lesson available" {
		t.Fatalf("unexpected sent emails: %+v", sender.sent)
	}
}
