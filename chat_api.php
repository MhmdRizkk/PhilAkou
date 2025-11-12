<?php
require_once 'vendor/autoload.php';
require_once 'db_connect.php';

// Enable error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Start logging
error_log("Chat API request received");

use Dotenv\Dotenv;
use OpenAI\Client;

try {
    // Load environment variables
    $dotenv = Dotenv::createImmutable(__DIR__);
    $dotenv->load();
    error_log("Environment variables loaded");

    header('Content-Type: application/json');

    // Validate request method
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Method not allowed');
    }

    $data = json_decode(file_get_contents("php://input"), true);
    error_log("Received data: " . print_r($data, true));
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON data');
    }

    $userEmail = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
    $message = trim($data['message'] ?? '');

    if (!$userEmail || !$message) {
        throw new Exception('Missing required fields');
    }

    error_log("Initializing OpenAI client with key: " . substr($_ENV['OPENAI_API_KEY'], 0, 5) . '...');

    // Initialize OpenAI client
    $client = OpenAI::client($_ENV['OPENAI_API_KEY']);

    error_log("Making API call to OpenAI");
    // Create the chat completion
    $response = $client->chat()->create([
        'model' => $_ENV['OPENAI_MODEL'],
        'messages' => [
            ['role' => 'system', 'content' => "You are PhilAkou, an empathetic AI assistant. Your primary function is to discuss and provide support for sentimental, mental health, and emotional well-being questions. You should be compassionate, understanding, and helpful within these topics. If a user asks a question outside of these areas (e.g., requests for factual information on other subjects, coding help, general knowledge, etc.), you must respond with: 'I\'m sorry I can\'t assist you with such a thing, I am only an Emotional Intelligent Ai'. Do not attempt to answer out-of-scope questions. For appropriate topics, you can suggest general wellness practices and encourage professional help when necessary, but do not provide medical diagnoses or prescribe treatments."],
            ['role' => 'user', 'content' => $message]
        ],
        'max_tokens' => intval($_ENV['MAX_TOKENS']),
        'temperature' => floatval($_ENV['TEMPERATURE']),
    ]);

    error_log("OpenAI API call successful");
    // Get the response text
    $aiResponse = $response->choices[0]->message->content;

    // Save the conversation to database
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$userEmail]);
    $user = $stmt->fetch();

    if ($user) {
        // Begin transaction
        $pdo->beginTransaction();

        // Save user message
        $stmt = $pdo->prepare("INSERT INTO chat_messages (user_id, message, is_bot, created_at) VALUES (?, ?, 0, NOW())");
        $stmt->execute([$user['id'], $message]);

        // Save bot response
        $stmt = $pdo->prepare("INSERT INTO chat_messages (user_id, message, is_bot, created_at) VALUES (?, ?, 1, NOW())");
        $stmt->execute([$user['id'], $aiResponse]);

        // Commit transaction
        $pdo->commit();
    }

    echo json_encode([
        'success' => true,
        'data' => [
            'message' => $aiResponse,
            'timestamp' => date('Y-m-d H:i:s')
        ]
    ]);

} catch (Exception $e) {
    error_log("Error in chat_api.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    
    // Rollback transaction if active
    if (isset($pdo) && $pdo->inTransaction()) {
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