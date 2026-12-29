package health

import (
 "encoding/json"
 "errors"
 "fmt"
 "io"
 "net/http"
 "net/url"
 "strconv"
 "strings"
 "time"
)

// Handler reports liveness and delegates resource authorization to the API.
// The upstream address is configured by the operator, never supplied by a caller.
type Handler struct { APIBase *url.URL; Client *http.Client }

func New(raw string) (*Handler, error) {
 u, err := url.Parse(raw)
 if err != nil || u.Host == "" || (u.Scheme != "http" && u.Scheme != "https") || u.User != nil || u.RawQuery != "" || u.Fragment != "" { return nil, errors.New("invalid API_BASE_URL") }
 return &Handler{APIBase:u, Client:&http.Client{Timeout:3*time.Second, CheckRedirect:func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}, nil
}

func write(w http.ResponseWriter, code int, body any) {
 w.Header().Set("Content-Type", "application/json; charset=utf-8")
 w.Header().Set("Cache-Control", "no-store")
 w.WriteHeader(code)
 _ = json.NewEncoder(w).Encode(body)
}
func fail(w http.ResponseWriter, code int, msg string) { write(w, code, map[string]string{"error":msg}) }
func (h *Handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
 if r.URL.Path != "/health" { fail(w, http.StatusNotFound, "not found"); return }
 if r.Method != http.MethodGet { w.Header().Set("Allow", http.MethodGet); fail(w, http.StatusMethodNotAllowed, "method not allowed"); return }
 values, exists := r.URL.Query()["service_id"]
 if !exists { write(w, http.StatusOK, map[string]string{"status":"healthy"}); return }
 if len(values) != 1 || values[0] == "" { fail(w, http.StatusBadRequest, "invalid service_id"); return }
 id, err := strconv.ParseInt(values[0],10,64)
 if err != nil || id < 1 { fail(w,http.StatusBadRequest,"invalid service_id"); return }
 cookie, err := r.Cookie("sessionid")
 if err != nil || cookie.Value == "" { fail(w,http.StatusUnauthorized,"authentication required"); return }
 u := *h.APIBase
 u.Path = strings.TrimRight(u.Path,"/") + "/api/v1/services/" + strconv.FormatInt(id,10) + "/"
 req, err := http.NewRequestWithContext(r.Context(),http.MethodGet,u.String(),nil)
 if err != nil { fail(w,http.StatusBadGateway,"upstream unavailable"); return }
 req.AddCookie(&http.Cookie{Name:"sessionid",Value:cookie.Value})
 res, err := h.Client.Do(req)
 if err != nil { fail(w,http.StatusBadGateway,"upstream unavailable"); return }
 defer res.Body.Close()
 switch res.StatusCode {
 case http.StatusUnauthorized, http.StatusForbidden, http.StatusNotFound:
  fail(w,res.StatusCode,http.StatusText(res.StatusCode)); return
 case http.StatusOK:
 default:
  fail(w,http.StatusBadGateway,"upstream unavailable"); return
 }
 var service struct { ID int64 `json:"id"`; Status string `json:"status"` }
 if err = json.NewDecoder(io.LimitReader(res.Body,64*1024)).Decode(&service); err != nil || service.ID != id || (service.Status != "active" && service.Status != "suspended") { fail(w,http.StatusBadGateway,"invalid upstream response"); return }
 write(w,http.StatusOK,map[string]any{"status":"healthy","service_id":id,"service_status":service.Status})
}

func (h *Handler) String() string { return fmt.Sprintf("health handler upstream=%s",h.APIBase.Host) }
