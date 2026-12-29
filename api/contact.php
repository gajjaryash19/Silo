<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';

AuthMiddleware::requireMethod('POST');
secureSessionStart();

$data = getRequestData();
$name = sanitizeText((string)($data['name'] ?? ''));
$email = strtolower(sanitizeText((string)($data['email'] ?? '')));
$subject = sanitizeText((string)($data['subject'] ?? ''));
$message = sanitizeText((string)($data['message'] ?? ''));

if ($name === '' || $email === '' || $subject === '' || $message === '') {
    jsonResponse(false, 'All fields are required.', [], 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(false, 'Enter a valid email address.', [], 400);
}
if (strlen($message) < 10) {
    jsonResponse(false, 'Message must be at least 10 characters.', [], 400);
}

$now = time();
$hits = $_SESSION['contact_hits'] ?? [];
$hits = array_values(array_filter($hits, fn($t) => ($now - (int)$t) < 600));
if (count($hits) >= 5) {
    jsonResponse(false, 'Too many messages sent recently. Please wait before trying again.', [], 429);
}
$hits[] = $now;
$_SESSION['contact_hits'] = $hits;

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare('
        INSERT INTO contact_messages (name, email, subject, message)
        VALUES (:name, :email, :subject, :message)
        RETURNING message_id
    ');
    $stmt->execute([
        'name' => $name,
        'email' => $email,
        'subject' => $subject,
        'message' => $message,
    ]);
    $id = (int)$stmt->fetchColumn();
    jsonResponse(true, 'Message received. Our support team will respond shortly.', ['message_id' => $id], 201);
} catch (PDOException $e) {
    error_log('Contact API error: ' . $e->getMessage());
    jsonResponse(false, 'Unable to submit message right now.', [], 500);
}
