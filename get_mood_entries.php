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
    // Get and validate parameters
    $userEmail = filter_var($_GET['email'] ?? '', FILTER_VALIDATE_EMAIL);
    $page = max(1, intval($_GET['page'] ?? 1));
    $limit = max(1, min(50, intval($_GET['limit'] ?? 5)));
    $offset = ($page - 1) * $limit;
    

    if (!$userEmail) {
        throw new Exception('Invalid email address');
    }

    // Get user ID
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$userEmail]);
    $user = $stmt->fetch();

    if (!$user) {
        throw new Exception('User not found');
    }

    // Get total count for pagination
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM moods WHERE user_id = ?");
    $stmt->execute([$user['id']]);
    $total = $stmt->fetch()['total'];

    // Get mood entries with pagination
    $stmt = $pdo->prepare("
        SELECT 
            id,
            mood,
            note,
            created_at,
            DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as formatted_date
        FROM moods 
        WHERE user_id = ? 
        ORDER BY created_at DESC 
        LIMIT ? OFFSET ?
    ");
    $stmt->execute([$user['id'], $limit, $offset]);
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Format the response
    $response = [
        'success' => true,
        'data' => array_map(function($entry) {
            return [
                'id' => $entry['id'],
                'mood' => sanitizeOutput($entry['mood']),
                'note' => sanitizeOutput($entry['note']),
                'created_at' => $entry['formatted_date']
            ];
        }, $results),
        'pagination' => [
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'pages' => ceil($total / $limit)
        ]
    ];

    echo json_encode($response);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'debug' => DEBUG ? $e->getTraceAsString() : null
    ]);
}
?>
