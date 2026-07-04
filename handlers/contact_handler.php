<?php
session_start();
require_once '../includes/config.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Validate CSRF
    verify_csrf_request();

    // Sanitize and validate input (prepared statement handles SQL injection, no need to apply htmlspecialchars before database insertion)
    $name = isset($_POST['name']) ? trim($_POST['name']) : '';
    $email = isset($_POST['email']) ? trim(filter_var($_POST['email'], FILTER_SANITIZE_EMAIL)) : '';
    $subject = isset($_POST['subject']) ? trim($_POST['subject']) : '';
    $message = isset($_POST['message']) ? trim($_POST['message']) : '';

    // Check for empty fields
    if (empty($name) || empty($email) || empty($subject) || empty($message)) {
        // Redirect back with an error message
        header("Location: ../pages/contact.php?status=error&msg=emptyfields");
        exit();
    }

    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        // Redirect back with an error message
        header("Location: ../pages/contact.php?status=error&msg=invalidemail");
        exit();
    }

    // Prepare and bind the SQL statement to prevent SQL injection
    $stmt = $conn->prepare("INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)");
    $stmt->bind_param("ssss", $name, $email, $subject, $message);

    // Execute the statement and redirect based on the result
    if ($stmt->execute()) {
        // On success, redirect to the contact page with a success message
        $stmt->close();
        $conn->close();
        header("Location: ../pages/contact.php?status=success");
        exit();
    } else {
        // On failure, redirect with a database error message
        $stmt->close();
        $conn->close();
        header("Location: ../pages/contact.php?status=error&msg=dberror");
        exit();
    }
} else {
    // If the page is accessed directly, not via POST, redirect to the contact page
    header("Location: ../pages/contact.php");
    exit();
}
