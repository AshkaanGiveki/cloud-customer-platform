package health
import (
 "encoding/json"
 "net/http"
 "net/http/httptest"
 "testing"
 "time"
)
func TestLiveness(t *testing.T){ h,_:=New("http://localhost:8000"); w:=httptest.NewRecorder();h.ServeHTTP(w,httptest.NewRequest("GET","/health",nil)); if w.Code!=200 {t.Fatal(w.Code)}; var v map[string]any; _=json.Unmarshal(w.Body.Bytes(),&v);if v["status"]!="healthy"{t.Fatal(v)} }
func TestInvalidInput(t *testing.T){ h,_:=New("http://localhost:8000"); for _,q:=range []string{"?service_id=", "?service_id=0", "?service_id=-1", "?service_id=abc", "?service_id=999999999999999999999", "?service_id=1&service_id=2"} { w:=httptest.NewRecorder();h.ServeHTTP(w,httptest.NewRequest("GET","/health"+q,nil));if w.Code!=400 {t.Fatalf("%s: %d",q,w.Code)} } }
func TestAuthorizedLookup(t *testing.T){
 upstream:=httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){if r.URL.Path!="/api/v1/services/12/"{t.Error(r.URL.Path)}; c,e:=r.Cookie("sessionid");if e!=nil||c.Value!="demo"{t.Error("session missing")}; w.Header().Set("Content-Type","application/json"); _,_=w.Write([]byte(`{"id":12,"status":"suspended"}`))}));defer upstream.Close()
 h,_:=New(upstream.URL);r:=httptest.NewRequest("GET","/health?service_id=12",nil);r.AddCookie(&http.Cookie{Name:"sessionid",Value:"demo"});w:=httptest.NewRecorder();h.ServeHTTP(w,r);if w.Code!=200 {t.Fatal(w.Code,w.Body.String())}; var v map[string]any;_=json.Unmarshal(w.Body.Bytes(),&v);if v["service_status"]!="suspended" {t.Fatal(v)}
}
func TestUnauthorizedAndErrors(t *testing.T){
 for _,code:=range []int{401,403,404,500} { t.Run(http.StatusText(code),func(t *testing.T){up:=httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){w.WriteHeader(code)}));defer up.Close();h,_:=New(up.URL);r:=httptest.NewRequest("GET","/health?service_id=1",nil);r.AddCookie(&http.Cookie{Name:"sessionid",Value:"demo"});w:=httptest.NewRecorder();h.ServeHTTP(w,r);want:=code;if code==500{want=502};if w.Code!=want{t.Fatalf("got %d want %d",w.Code,want)}}) }
 h,_:=New("http://localhost:8000"); w:=httptest.NewRecorder();h.ServeHTTP(w,httptest.NewRequest("GET","/health?service_id=1",nil));if w.Code!=401{t.Fatal(w.Code)}
}
func TestTimeoutAndMethods(t *testing.T){up:=httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){time.Sleep(50*time.Millisecond)}));defer up.Close();h,_:=New(up.URL);h.Client.Timeout=time.Millisecond;r:=httptest.NewRequest("GET","/health?service_id=1",nil);r.AddCookie(&http.Cookie{Name:"sessionid",Value:"demo"});w:=httptest.NewRecorder();h.ServeHTTP(w,r);if w.Code!=502{t.Fatal(w.Code)};w=httptest.NewRecorder();h.ServeHTTP(w,httptest.NewRequest("POST","/health",nil));if w.Code!=405{t.Fatal(w.Code)}}
