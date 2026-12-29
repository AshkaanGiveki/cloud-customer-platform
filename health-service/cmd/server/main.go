package main
import (
 "context"
 "log"
 "net/http"
 "os"
 "os/signal"
 "syscall"
 "time"
 "cloud-customer-platform/health-service/internal/health"
)
func main(){
 base:=os.Getenv("API_BASE_URL"); if base=="" {base="http://backend:8000"}
 handler,err:=health.New(base); if err!=nil {log.Fatal(err)}
 addr:=os.Getenv("LISTEN_ADDR"); if addr=="" {addr=":8080"}
 srv:=&http.Server{Addr:addr,Handler:handler,ReadHeaderTimeout:5*time.Second,ReadTimeout:10*time.Second,WriteTimeout:10*time.Second,IdleTimeout:60*time.Second}
 ctx, stop:=signal.NotifyContext(context.Background(),syscall.SIGTERM,syscall.SIGINT); defer stop()
 go func(){ <-ctx.Done(); c,cancel:=context.WithTimeout(context.Background(),5*time.Second); defer cancel(); if err:=srv.Shutdown(c); err!=nil {log.Printf("shutdown: %v",err)} }()
 log.Printf("health server listening on %s",addr)
 if err:=srv.ListenAndServe(); err!=nil && err!=http.ErrServerClosed {log.Fatal(err)}
}
