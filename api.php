<?php
// api.php - server-side proxy for ArrowLinks API (use curl)
header('Content-Type: application/json; charset=utf-8');

$api_key = 'c794f3f34ad5d69fc3cb77db6aa4b1a04fde9978';
if (!isset($_GET['url'])) {
    http_response_code(400);
    echo json_encode(['error' => 'missing url parameter']);
    exit;
}
$dest = $_GET['url'];

// Validate URL (basic)
if (!filter_var($dest, FILTER_VALIDATE_URL)) {
    http_response_code(400);
    echo json_encode(['error' => 'invalid url']);
    exit;
}

$apiURL = 'https://arolinks.com/api?api=' . urlencode($api_key) . '&url=' . urlencode($dest);

// cURL request
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $apiURL);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
$response = curl_exec($ch);
$err = curl_error($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($err) {
    http_response_code(502);
    echo json_encode(['error' => 'curl_error', 'message' => $err]);
    exit;
}

if ($http_code < 200 || $http_code >= 300) {
    http_response_code($http_code);
    echo json_encode(['error' => 'upstream_http_' . $http_code, 'raw' => $response]);
    exit;
}

// Try to parse as JSON; if not JSON, just return raw text
$decoded = json_decode($response, true);
if ($decoded === null) {
    echo json_encode(['raw' => $response]);
} else {
    echo json_encode($decoded);
}
?>