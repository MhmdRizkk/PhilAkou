<?php
if (php_sapi_name() === 'cli-server') {
    $requested_file = __DIR__ . parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if (is_file($requested_file) && $requested_file !== __FILE__) {
        return false; // Serve the requested file as-is.
    }
}

// Only apply POST restriction to API endpoints
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (strpos($path, '.php') !== false && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Only POST allowed for API endpoints']);
    exit;
}

header('Content-Type: application/json');
require_once 'db_connect.php';
require_once __DIR__ . '/vendor/autoload.php';

use OpenAI\Factory;
use GuzzleHttp\Client as GuzzleClient;

$data = json_decode(file_get_contents("php://input"), true);
$action = $data['action'] ?? '';

switch ($action) {
    case 'register':
        if (!isset($data['fullName'], $data['email'], $data['gender'], $data['password'])) {
            echo json_encode(['success' => false, 'error' => 'Missing required fields']);
            break;
        }

        $stmt = $pdo->prepare("INSERT INTO users (full_name, email, gender, password, description) VALUES (?, ?, ?, ?, ?)");
        $success = $stmt->execute([
            $data['fullName'],
            $data['email'],
            $data['gender'],
            password_hash($data['password'], PASSWORD_DEFAULT),
            $data['description']
        ]);
        echo json_encode(['success' => $success, 'message' => 'User registered successfully!']);
        break;

    case 'login':
        if (!isset($data['email'], $data['password'])) {
            echo json_encode(['success' => false, 'error' => 'Missing credentials']);
            break;
        }

        $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
        $stmt->execute([$data['email']]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && password_verify($data['password'], $user['password'])) {
            echo json_encode(['success' => true, 'message' => 'Login successful', 'email' => $user['email'], 'userId' => $user['id']]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Invalid credentials']);
        }
        break;

    case 'chat':
        $email = $data['email'];
        $message = $data['message'];

        $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user) {
            echo json_encode(['success' => false, 'error' => 'User not found']);
            break;
        }

        $userId = $user['id'];

        // ✅ Correct instantiation of OpenAI client using Factory
       

$client = OpenAI::client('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');

$response = $client->chat()->create([
    'model' => 'gpt-4o',
    'messages' => [
        ['role' => 'user', 'content' => $message]
    ]
]);


$reply = $response->choices[0]['message']['content'] ?? "I'm not sure how to respond.";

        // Save chat to DB
        $stmt = $pdo->prepare("INSERT INTO messages (user_id, message, is_from_user) VALUES (?, ?, ?), (?, ?, ?)");
        $stmt->execute([$userId, $message, true, $userId, $reply, false]);

        echo json_encode(['success' => true, 'reply' => $reply]);
        break;

    case 'submit_mood':
        $email = $data['email'];
        $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        if (!$user) {
            echo json_encode(['success' => false, 'error' => 'User not found']);
            break;
        }

        $userId = $user['id'];
        $stmt = $pdo->prepare("INSERT INTO moods (user_id, mood, note) VALUES (?, ?, ?)");
        $stmt->execute([$userId, $data['mood'], $data['note'] ?? '']);
        echo json_encode(['success' => true, 'message' => 'Mood saved successfully.']);
        break;

    default:
        echo json_encode(['success' => false, 'error' => 'Invalid action']);
}
?>
