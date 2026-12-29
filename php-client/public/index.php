<?php
declare(strict_types=1);
session_set_cookie_params(['httponly'=>true,'samesite'=>'Lax','secure'=>getenv('COOKIE_SECURE')==='1']);
session_start();
function esc(string $s): string {return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');}
function api(string $path, string $method='GET', ?array $payload=null): array {
    $session = $_COOKIE['sessionid'] ?? '';
    if (!is_string($session) || !preg_match('/^[a-zA-Z0-9]{1,128}$/', $session)) return [401, null];
    $ch = curl_init('http://backend:8000/api/v1'.$path);
    $headers=['Accept: application/json'];
    $cookies='sessionid='.$session;
    if ($method==='PATCH') {
        $csrf=$_COOKIE['csrftoken'] ?? '';
        if (!is_string($csrf) || !preg_match('/^[a-zA-Z0-9]{1,128}$/',$csrf)) return [403,null];
        $cookies.='; csrftoken='.$csrf; $headers[]='X-CSRFToken: '.$csrf; $headers[]='Content-Type: application/json';
        curl_setopt($ch,CURLOPT_POSTFIELDS,json_encode($payload,JSON_THROW_ON_ERROR));
        $headers[]='Referer: '.(getenv('PUBLIC_ORIGIN') ?: 'http://localhost:8080').'/php/';
    }
    curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CUSTOMREQUEST=>$method,CURLOPT_HTTPHEADER=>$headers,CURLOPT_COOKIE=>$cookies,CURLOPT_TIMEOUT=>5,CURLOPT_FOLLOWLOCATION=>false]);
    $body=curl_exec($ch); $code=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);
    if ($body===false) return [502,null];
    return [$code,json_decode($body,true)];
}
$id=filter_input(INPUT_GET,'id',FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
if (!$id) {http_response_code(400);exit('شناسه مشتری نامعتبر است.');}
if (empty($_SESSION['csrf'])) $_SESSION['csrf']=bin2hex(random_bytes(32));
$error='';
if ($_SERVER['REQUEST_METHOD']==='POST') {
    $token=$_POST['csrf'] ?? '';
    if (!is_string($token)||!hash_equals($_SESSION['csrf'],$token)) {http_response_code(403);exit('درخواست نامعتبر است.');}
    $sid=filter_input(INPUT_POST,'service_id',FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
    $status=$_POST['status'] ?? '';
    if (!$sid || !in_array($status,['active','suspended'],true)) {http_response_code(400);exit('ورودی نامعتبر است.');}
    // Verify the service belongs to the displayed customer before changing it.
    [$sc,$service]=api('/services/'.$sid.'/');
    if ($sc!==200 || ($service['customer_id'] ?? null)!==$id) {http_response_code(404);exit('سرویس پیدا نشد.');}
    [$code]=api('/services/'.$sid.'/status/','PATCH',['status'=>$status]);
    if ($code===200) {header('Location: /php/?id='.$id, true, 303);exit;}
    $error='تغییر وضعیت انجام نشد.';
}
[$code,$customer]=api('/customers/'.$id.'/');
if ($code===401 || $code===403) {http_response_code(403);exit('برای مشاهده این صفحه وارد حساب مجاز شوید.');}
if ($code!==200 || !is_array($customer)) {http_response_code($code===404?404:502);exit('دریافت اطلاعات مشتری ممکن نیست.');}
[$code,$services]=api('/customers/'.$id.'/services/');
if ($code!==200 || !is_array($services)) {http_response_code(502);exit('دریافت سرویس‌ها ممکن نیست.');}
?><!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>سرویس‌های مشتری</title><style>body{font-family:Tahoma,sans-serif;background:#f5f6fa;color:#25324a;margin:40px}main{max-width:760px;margin:auto;background:#fff;padding:30px;border-radius:16px}article{padding:18px 0;border-top:1px solid #eee;display:flex;justify-content:space-between;align-items:center}button{padding:9px;border:1px solid #ddd;border-radius:8px;background:#fff}small{color:#69758a}</style><main><h1><?=esc((string)$customer['full_name'])?></h1><p dir="ltr"><?=esc((string)$customer['email'])?></p><h2>سرویس‌های مشتری</h2><?php if ($error):?><p role="alert"><?=esc($error)?></p><?php endif;?><?php foreach (($services['results'] ?? []) as $s):?><article><div><b><?=esc((string)$s['name'])?></b><br><small><?=($s['status']==='active'?'فعال':'تعلیق‌شده')?></small></div><form method="post"><input type="hidden" name="csrf" value="<?=esc($_SESSION['csrf'])?>"><input type="hidden" name="service_id" value="<?=esc((string)$s['id'])?>"><input type="hidden" name="status" value="<?=($s['status']==='active'?'suspended':'active')?>"><button type="submit">تغییر وضعیت</button></form></article><?php endforeach;?></main></html>
