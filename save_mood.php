<?php
require_once 'db_connect.php';

header('Content-Type: application/json');

// Validate request method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON data');
    }

    $userEmail = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
    $mood = trim($data['mood'] ?? '');
    $note = trim($data['note'] ?? '');

    // Validate required fields
    if (!$userEmail) {
        throw new Exception('Invalid email address');
    }

    if (!$mood || strlen($mood) > 50) {
        throw new Exception('Invalid mood value');
    }

    // Sanitize and limit note length
    if (strlen($note) > 1000) {
        $note = substr($note, 0, 1000);
    }

    // Begin transaction
    $pdo->beginTransaction();

    // Get user ID
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$userEmail]);
    $user = $stmt->fetch();

    if (!$user) {
        throw new Exception('User not found');
    }

    // Insert mood entry
    $stmt = $pdo->prepare("INSERT INTO moods (user_id, mood, note, created_at) VALUES (?, ?, ?, NOW())");
    $stmt->execute([$user['id'], $mood, $note]);

    // Commit transaction
    $pdo->commit();

    http_response_code(201); // Created
    echo json_encode([
        'success' => true,
        'message' => 'Mood saved successfully',
        'data' => [
            'mood' => $mood,
            'note' => $note,
            'created_at' => date('Y-m-d H:i:s')
        ]
    ]);

} catch (Exception $e) {
    // Rollback transaction if active
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'debug' => DEBUG ? $e->getTraceAsString() : null
    ]);
}
?>
