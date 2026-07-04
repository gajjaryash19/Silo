<?php
session_start();
require_once '../includes/config.php';

// Check if user is logged in
if (!isset($_SESSION['user_id'])) {
    header("Location: ../user/login.php");
    exit();
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Validate CSRF
    verify_csrf_request();

    $user_id = $_SESSION['user_id'];
    $full_name = trim($_POST['full_name']);
    $email = trim($_POST['email']);
    $phone_number = !empty($_POST['phone_number']) ? trim($_POST['phone_number']) : NULL;
    $address = !empty($_POST['address']) ? trim($_POST['address']) : NULL;

    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        header("Location: ../user/profile.php?error=invalidemail");
        exit();
    }

    // Check if email already exists for another user
    $email_check = $conn->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
    $email_check->bind_param("si", $email, $user_id);
    $email_check->execute();
    $email_check->store_result();
    if ($email_check->num_rows > 0) {
        $email_check->close();
        header("Location: ../user/profile.php?error=emailtaken");
        exit();
    }
    $email_check->close();

    // Check if phone already exists for another user
    if ($phone_number !== NULL) {
        $phone_check = $conn->prepare("SELECT id FROM users WHERE phone_number = ? AND id != ?");
        $phone_check->bind_param("si", $phone_number, $user_id);
        $phone_check->execute();
        $phone_check->store_result();
        if ($phone_check->num_rows > 0) {
            $phone_check->close();
            header("Location: ../user/profile.php?error=phonetaken");
            exit();
        }
        $phone_check->close();
    }

    // Prepare the update statement
    // FIXED: phone_number is varchar(20), so bind as string ('ssssi') rather than int ('ssisi')
    $stmt = $conn->prepare("UPDATE users SET full_name = ?, email = ?, phone_number = ?, address = ? WHERE id = ?");
    $stmt->bind_param("ssssi", $full_name, $email, $phone_number, $address, $user_id);

    if ($stmt->execute()) {
        // Update session variable with new name
        $_SESSION['full_name'] = $full_name;
        $stmt->close();
        $conn->close();
        header("Location: ../user/profile.php?success=updated");
        exit();
    } else {
        $stmt->close();
        $conn->close();
        header("Location: ../user/profile.php?error=updatefailed");
        exit();
    }
}
