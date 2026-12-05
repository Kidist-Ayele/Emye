// Package notify sends discreet email updates to opted-in subscribers when SMTP is configured.
package notify

import (
	"fmt"
	"log"
	"net/http"
	"net/smtp"
	"os"
	"strings"
	"unicode/utf8"

	"mela/internal/auth"
	"mela/internal/platform/httpx"
	"mela/internal/platform/store"
)

// Sender dispatches email notifications via SMTP when configured via environment variables.
type Sender interface {
	Send(to, subject, body string) error
}

type smtpSender struct {
	host string
	port string
	user string
	pass string
	from string
}

func (s smtpSender) configured() bool {
	return s.host != "" && s.from != ""
}

func (s smtpSender) Send(to, subject, body string) error {
	addr := s.host + ":" + s.port
	var a smtp.Auth
	if s.user != "" {
		a = smtp.PlainAuth("", s.user, s.pass, s.host)
	}
	msg := strings.Join([]string{
		"From: " + s.from,
		"To: " + to,
		"Subject: " + subject,
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=UTF-8",
		"",
		body,
	}, "\r\n")
	return smtp.SendMail(addr, a, s.from, []string{to}, []byte(msg))
}

// Handler serves staff-triggered update notification endpoints.
type Handler struct {
	st     store.Store
	auth   *auth.Auth
	sender Sender
}

// New creates a Handler configured from SMTP_* environment variables.
func New(st store.Store, a *auth.Auth) *Handler {
	port := os.Getenv("SMTP_PORT")
	if port == "" {
		port = "587"
	}
	var sender Sender
	cfg := smtpSender{
		host: os.Getenv("SMTP_HOST"),
		port: port,
		user: os.Getenv("SMTP_USER"),
		pass: os.Getenv("SMTP_PASS"),
		from: os.Getenv("SMTP_FROM"),
	}
	if cfg.configured() {
		sender = cfg
	}
	return &Handler{st: st, auth: a, sender: sender}
}

// NewWithSender creates a Handler with a custom Sender for testing.
func NewWithSender(st store.Store, a *auth.Auth, sender Sender) *Handler {
	return &Handler{st: st, auth: a, sender: sender}
}

// Register adds notification routes.
func (h *Handler) Register(mux *http.ServeMux) {
	c := h.auth.Staff(store.RoleTherapist, store.RoleReligious)
	mux.HandleFunc("POST /api/staff/notify", c(h.broadcast))
}

func (h *Handler) broadcast(w http.ResponseWriter, r *http.Request, _ store.Staff) {
	var in struct {
		Subject string `json:"subject"`
		Body    string `json:"body"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	subject := strings.TrimSpace(in.Subject)
	body := strings.TrimSpace(in.Body)
	if subject == "" || body == "" {
		httpx.Error(w, http.StatusBadRequest, "subject and body are required")
		return
	}
	// The subject becomes an email header: a line break would let it add other headers.
	if strings.ContainsAny(subject, "\r\n") || utf8.RuneCountInString(subject) > 200 {
		httpx.Error(w, http.StatusBadRequest, "subject must be one line of at most 200 characters")
		return
	}

	recipients, err := h.st.OptedInEmails(r.Context())
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}

	if h.sender == nil {
		log.Printf("notify: SMTP not configured; %d opted-in subscribers matched", len(recipients))
		httpx.JSON(w, http.StatusOK, map[string]any{
			"sent":        0,
			"subscribers": len(recipients),
			"smtpReady":   false,
		})
		return
	}

	sent := 0
	for _, to := range recipients {
		if err := h.sender.Send(to, subject, body); err != nil {
			log.Printf("notify: delivery error: %v", fmt.Errorf("smtp send failed: %w", err))
			continue
		}
		sent++
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"sent":        sent,
		"subscribers": len(recipients),
		"smtpReady":   true,
	})
}
