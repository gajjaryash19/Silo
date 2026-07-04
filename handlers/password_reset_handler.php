<?php
session_start();
require_once '../includes/config.php';

function generate_token($user_id)
{
    $secret_key = SECRET_KEY;
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);

    // Token expires in 10 minutes (600 seconds)
    $payload = json_encode(['user_id' => $user_id, 'exp' => time() + 600]);

    $base64_header = str_replace(['+', '=', '/'], ['-', '', '_'], base64_encode($header));
    $base64_payload = str_replace(['+', '=', '/'], ['-', '', '_'], base64_encode($payload));

    $signature = hash_hmac('sha256', $base64_header . '.' . $base64_payload, $secret_key, true);
    $base64_signature = str_replace(['+', '=', '/'], ['-', '', '_'], base64_encode($signature));

    return $base64_header . '.' . $base64_payload . '.' . $base64_signature;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    // Validate CSRF
    verify_csrf_request();

    if ($_POST['action'] === 'verify_user') {
        // Rate limit verification attempts (max 5 per minute)
        if (!isset($_SESSION['verify_attempts'])) {
            $_SESSION['verify_attempts'] = 0;
            $_SESSION['last_verify_attempt'] = time();
        }
        if ($_SESSION['verify_attempts'] >= 5 && (time() - $_SESSION['last_verify_attempt']) < 60) {
            header("Location: ../user/forgot-password.php?error=ratelimit");
            exit();
        }

        $email = trim($_POST['email']);
        $phone_number = trim($_POST['phone_number']);

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $_SESSION['verify_attempts']++;
            $_SESSION['last_verify_attempt'] = time();
            header("Location: ../user/forgot-password.php?error=invalidemail");
            exit();
        }

        $stmt = $conn->prepare("SELECT id FROM users WHERE email = ? AND phone_number = ?");
        $stmt->bind_param("ss", $email, $phone_number);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 1) {
            $user = $result->fetch_assoc();
            $_SESSION['verify_attempts'] = 0; // Reset attempts
            // User verified, create a temporary token and store it in the session
            $_SESSION['reset_token'] = generate_token($user['id']);
            $stmt->close();
            header("Location: ../user/reset-password.php?status=found");
            exit();
        } else {
            $_SESSION['verify_attempts']++;
            $_SESSION['last_verify_attempt'] = time();
            $stmt->close();
            // Verification failed
            header("Location: ../user/forgot-password.php?error=notfound");
            exit();
        }
    } elseif ($_POST['action'] === 'reset_password') {
        // Validate reset token from session
        $token = $_SESSION['reset_token'] ?? '';
        $is_token_valid = false;
        $token_user_id = null;

        if ($token) {
            $parts = explode('.', $token);
            if (count($parts) === 3) {
                list($header_encoded, $payload_encoded, $signature_encoded) = $parts;
                $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $payload_encoded)), true);

                $data_to_sign = $header_encoded . '.' . $payload_encoded;
                $expected_signature = hash_hmac('sha256', $data_to_sign, SECRET_KEY, true);
                $expected_signature_encoded = str_replace(['+', '=', '/'], ['-', '', '_'], base64_encode($expected_signature));

                if (hash_equals($expected_signature_encoded, $signature_encoded)) {
                    if (isset($payload['exp']) && $payload['exp'] >= time()) {
                        $is_token_valid = true;
                        $token_user_id = $payload['user_id'];
                    }
                }
            }
        }

        if (!$is_token_valid) {
            header("Location: ../user/forgot-password.php?error=invalid_session");
            exit();
        }

        $new_password = $_POST['new_password'];
        $confirm_password = $_POST['confirm_password'];

        // Validate password strength
        if (strlen($new_password) < 8) {
            header("Location: ../user/reset-password.php?status=length");
            exit();
        }
        if (!preg_match('/[A-Z]/', $new_password)) {
            header("Location: ../user/reset-password.php?status=uppercase");
            exit();
        }
        if (!preg_match('/[a-z]/', $new_password)) {
            header("Location: ../user/reset-password.php?status=lowercase");
            exit();
        }
        if (!preg_match('/[0-9]/', $new_password)) {
            header("Location: ../user/reset-password.php?status=number");
            exit();
        }
        if (!preg_match('/[^A-Za-z0-9]/', $new_password)) {
            header("Location: ../user/reset-password.php?status=special");
            exit();
        }

        if ($new_password !== $confirm_password) {
            // Redirect back with an error. Keep current session reset token
            header("Location: ../user/reset-password.php?status=mismatch");
            exit();
        }

        // Hash the new password and update the database
        $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $hashed_password, $token_user_id);

        if ($stmt->execute()) {
            unset($_SESSION['reset_token']); // Clean up reset token on success
            $stmt->close();
            header("Location: ../user/login.php?status=pw_reset_success");
        } else {
            $stmt->close();
            header("Location: ../user/reset-password.php?status=error");
        }
        exit();
    }
}