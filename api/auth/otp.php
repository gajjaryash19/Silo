<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod('POST');
$userId = AuthMiddleware::requireAuth();
AuthMiddleware::checkCSRF();

$data = getRequestData();
$action = trim((string)($data['action'] ?? ''));
$channel = trim((string)($data['channel'] ?? 'email'));

if (!in_array($channel, ['email', 'phone'], true)) {
    jsonResponse(false, 'Verification channel must be email or phone.', [], 400);
}

$db = getDatabaseConnection();

function writeSandboxOtpLog(string $channel, string $target, string $code): void
{
    $logDir = dirname(__DIR__) . '/logs';
    if (!is_dir($logDir)) {
        mkdir($logDir, 0755, true);
    }
    $line = sprintf(
        "[%s] [SANDBOX %s OTP] To: %s | Code: %s | Valid 10 minutes\n",
        date('Y-m-d H:i:s'),
        strtoupper($channel),
        $target,
        $code
    );
    file_put_contents($logDir . '/otp.log', $line, FILE_APPEND);
}

try {
    $uStmt = $db->prepare('SELECT id, email, phone_number, email_verified, phone_verified FROM users WHERE id = :id');
    $uStmt->execute(['id' => $userId]);
    $user = $uStmt->fetch();
    if (!$user) {
        jsonResponse(false, 'Account not found.', [], 404);
    }

    $target = $channel === 'email'
        ? strtolower(trim((string)($user['email'] ?? '')))
        : trim((string)($user['phone_number'] ?? ''));

    if ($target === '') {
        jsonResponse(
            false,
            $channel === 'phone'
                ? 'Save a phone number in your profile before requesting a phone OTP.'
                : 'Email address is missing.',
            [],
            400
        );
    }

    if ($action === 'send') {
        $alreadyVerified = $channel === 'email' ? (bool)$user['email_verified'] : (bool)$user['phone_verified'];
        if ($alreadyVerified) {
            jsonResponse(true, ucfirst($channel) . ' is already verified.', ['already_verified' => true]);
        }

        // Enforce 45-second resend cooldown
        $coolStmt = $db->prepare('
            SELECT created_at FROM otp_verifications
            WHERE user_id = :uid AND channel = :ch AND consumed_at IS NULL
            ORDER BY created_at DESC LIMIT 1
        ');
        $coolStmt->execute(['uid' => $userId, 'ch' => $channel]);
        $lastCreated = $coolStmt->fetchColumn();
        if ($lastCreated) {
            $elapsed = time() - strtotime((string)$lastCreated);
            if ($elapsed < 45) {
                $wait = 45 - $elapsed;
                jsonResponse(false, "Please wait {$wait}s before requesting another OTP.", ['retry_after' => $wait], 429);
            }
        }

        // Invalidate prior pending codes for this user + channel
        $db->prepare('
            UPDATE otp_verifications SET consumed_at = CURRENT_TIMESTAMP
            WHERE user_id = :uid AND channel = :ch AND consumed_at IS NULL
        ')->execute(['uid' => $userId, 'ch' => $channel]);

        $code = (string)random_int(100000, 999999);
        $expiresAt = gmdate('Y-m-d\TH:i:s\Z', time() + 600);

        $db->prepare("
            INSERT INTO otp_verifications (user_id, channel, target, purpose, code_hash, expires_at)
            VALUES (:uid, :ch, :target, 'verify_contact', :hash, :exp)
        ")->execute([
            'uid' => $userId,
            'ch' => $channel,
            'target' => $target,
            'hash' => hashToken($code . ':' . $userId . ':' . $channel),
            'exp' => $expiresAt,
        ]);

        writeSandboxOtpLog($channel, $target, $code);

        $host = $_SERVER['HTTP_HOST'] ?? '';
        $isDev = (envValue('APP_ENV', 'development') === 'development')
            || str_contains($host, 'localhost')
            || str_contains($host, '127.0.0.1');

        jsonResponse(true, "6-digit verification code sent via sandbox {$channel} adapter.", [
            'channel' => $channel,
            'target' => $target,
            'expires_at' => $expiresAt,
            'cooldown_seconds' => 45,
            'sandbox_mode' => true,
            'debug_otp' => $isDev ? $code : null,
        ]);
    }

    if ($action === 'verify') {
        $code = preg_replace('/\D+/', '', (string)($data['code'] ?? ''));
        if (strlen($code) !== 6) {
            jsonResponse(false, 'Enter the 6-digit verification code.', [], 400);
        }

        $rowStmt = $db->prepare('
            SELECT * FROM otp_verifications
            WHERE user_id = :uid AND channel = :ch AND target = :target AND consumed_at IS NULL
            ORDER BY created_at DESC LIMIT 1
        ');
        $rowStmt->execute(['uid' => $userId, 'ch' => $channel, 'target' => $target]);
        $otp = $rowStmt->fetch();

        if (!$otp) {
            jsonResponse(false, 'No active verification code found. Request a new OTP.', [], 400);
        }
        if (strtotime((string)$otp['expires_at']) < time()) {
            $db->prepare('UPDATE otp_verifications SET consumed_at = CURRENT_TIMESTAMP WHERE otp_id = :id')
                ->execute(['id' => (int)$otp['otp_id']]);
            jsonResponse(false, 'This OTP has expired. Please request a new code.', [], 400);
        }
        if ((int)$otp['attempts'] >= (int)$otp['max_attempts']) {
            $db->prepare('UPDATE otp_verifications SET consumed_at = CURRENT_TIMESTAMP WHERE otp_id = :id')
                ->execute(['id' => (int)$otp['otp_id']]);
            jsonResponse(false, 'Too many failed attempts. Please request a new OTP.', [], 429);
        }

        $expected = (string)$otp['code_hash'];
        $actual = hashToken($code . ':' . $userId . ':' . $channel);
        if (!hash_equals($expected, $actual)) {
            $db->prepare('UPDATE otp_verifications SET attempts = attempts + 1 WHERE otp_id = :id')
                ->execute(['id' => (int)$otp['otp_id']]);
            $left = max(0, (int)$otp['max_attempts'] - ((int)$otp['attempts'] + 1));
            jsonResponse(false, "Incorrect code. {$left} attempt(s) remaining.", [], 400);
        }

        $db->beginTransaction();
        $db->prepare('UPDATE otp_verifications SET consumed_at = CURRENT_TIMESTAMP WHERE otp_id = :id')
            ->execute(['id' => (int)$otp['otp_id']]);

        if ($channel === 'email') {
            $db->prepare('UPDATE users SET email_verified = TRUE, email_verified_at = CURRENT_TIMESTAMP WHERE id = :id')
                ->execute(['id' => $userId]);
        } else {
            $db->prepare('UPDATE users SET phone_verified = TRUE, phone_verified_at = CURRENT_TIMESTAMP WHERE id = :id')
                ->execute(['id' => $userId]);
        }
        $db->commit();

        logActivity($userId, "user.{$channel}_verified", 'user', $userId, ['target' => $target]);
        jsonResponse(true, ucfirst($channel) . ' verified successfully.', [
            'channel' => $channel,
            'verified' => true,
        ]);
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log('OTP API error: ' . $e->getMessage());
    jsonResponse(false, 'Verification error occurred.', [], 500);
}
