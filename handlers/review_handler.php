<?php
session_start();
require_once '../includes/config.php';

// Check if user is logged in
if (!isset($_SESSION['user_id'])) {
    header("Location: ../user/login.php?error=loginrequired");
    exit();
}

if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    // Validate CSRF
    verify_csrf_request();

    $product_id = $_POST['product_id'];
    $user_id = $_SESSION['user_id'];
    $rating = $_POST['rating'];
    $comment = trim($_POST['comment']);

    // Simple validation
    if (empty($product_id) || empty($rating)) {
        header("Location: ../products/product.php?id=$product_id&error=missingfields");
        exit();
    }

    // Validate rating is integer 1 to 5
    $rating = (int)$rating;
    if ($rating < 1 || $rating > 5) {
        header("Location: ../products/product.php?id=$product_id&error=invalidrating");
        exit();
    }

    // Prevent duplicate reviews per product per user
    $dup_stmt = $conn->prepare("SELECT review_id FROM reviews WHERE product_id = ? AND user_id = ?");
    $dup_stmt->bind_param("ii", $product_id, $user_id);
    $dup_stmt->execute();
    $dup_stmt->store_result();
    if ($dup_stmt->num_rows > 0) {
        $dup_stmt->close();
        header("Location: ../products/product.php?id=$product_id&error=duplicatereview");
        exit();
    }
    $dup_stmt->close();

    // Insert the review into the database
    $stmt = $conn->prepare("INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)");
    $stmt->bind_param("iiis", $product_id, $user_id, $rating, $comment);

    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        header("Location: ../products/product.php?id=$product_id&success=reviewadded");
        exit();
    } else {
        $stmt->close();
        $conn->close();
        header("Location: ../products/product.php?id=$product_id&error=dberror");
        exit();
    }
} else {
    header("Location: ../index.php");
    exit();
}
