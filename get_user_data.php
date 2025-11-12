<?php
require_once 'db_connect.php';

header('Content-Type: application/json');

// Validate request method
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    $email = filter_var($_GET['email'] ?? '', FILTER_VALIDATE_EMAIL);

    if (!$email) {
        throw new Exception('Invalid email address');
    }

    // Get user data
    $stmt = $pdo->prepare("SELECT full_name, email, gender, description FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        throw new Exception('User not found');
    }

    echo json_encode([
        'success' => true,
        'user' => [
            'fullname' => $user['full_name'],
            'email' => $user['email'],
            'gender' => $user['gender'],
            'description' => $user['description']
        ]
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'debug' => DEBUG ? $e->getTraceAsString() : null
    ]);
}
?> 