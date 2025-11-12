<?php
require_once 'db_connect.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405); // Method Not Allowed
    echo json_encode(['success' => false, 'message' => 'POST method required.']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400); // Bad Request
    echo json_encode(['success' => false, 'message' => 'Invalid JSON payload.']);
    exit;
}

$email = filter_var($data['email'] ?? null, FILTER_VALIDATE_EMAIL);
$fullname = trim(htmlspecialchars($data['fullname'] ?? ''));
$rawGender = trim(htmlspecialchars($data['gender'] ?? ''));
$description = trim(htmlspecialchars($data['description'] ?? ''));

// Normalize gender to Title Case for validation, unless it's an empty string.
$gender = $rawGender === '' ? '' : ucfirst(strtolower($rawGender));

if (!$email) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Valid email is required.']);
    exit;
}

// Validate other fields as necessary (e.g., length)
if (empty($fullname) || strlen($fullname) > 100) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Full name is required and must be under 100 characters.']);
    exit;
}

$allowedGenders = ['Male', 'Female', 'Other', 'Prefer not to say', '']; // Allow empty string if user clears it
if (!in_array($gender, $allowedGenders)) {
    http_response_code(400);
    // Include the problematic gender value in the error for easier debugging
    echo json_encode(['success' => false, 'message' => 'Invalid gender selected. Received: "' . $rawGender . '", Processed as: "' . $gender . '"']);
    exit;
}

if (strlen($description) > 1000) { // Example limit
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Description must be under 1000 characters.']);
    exit;
}

try {
    $stmt = $pdo->prepare("UPDATE users SET full_name = ?, gender = ?, description = ? WHERE email = ?");
    $success = $stmt->execute([$fullname, $gender, $description, $email]);

    if ($success) {
        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true, 'message' => 'Profile updated successfully.']);
        } else {
            // Email not found or data was the same
            echo json_encode(['success' => true, 'message' => 'No changes made or user not found.']);
        }
    } else {
        throw new Exception("Database update failed.");
    }

} catch (PDOException $e) {
    http_response_code(500); // Internal Server Error
    error_log("Database error: " . $e->getMessage()); // Log the actual error
    echo json_encode(['success' => false, 'message' => 'A database error occurred. Please try again. Debug: ' . $e->getMessage()]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'An unexpected error occurred: ' . $e->getMessage()]);
}

?> 