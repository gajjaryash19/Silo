<?php
$pageTitle = "User Profiles";
$pageName = "User Profiles";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
$db = getDatabaseConnection();

$search = isset($_GET['search']) ? trim($_GET['search']) : '';

try {
    if ($search !== '') {
        $stmt = $db->prepare("
            SELECT * FROM users 
            WHERE full_name LIKE :search1 
               OR email LIKE :search2 
               OR phone_number LIKE :search3
            ORDER BY created_at DESC
        ");
        $stmt->execute([
            'search1' => "%$search%",
            'search2' => "%$search%",
            'search3' => "%$search%"
        ]);
    } else {
        $stmt = $db->query("SELECT * FROM users ORDER BY created_at DESC");
    }
    $usersList = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log("Users query error: " . $e->getMessage());
    $usersList = [];
}
?>

<div class="panel-header">
    <div>
        <h1 class="panel-title">User Profiles</h1>
        <p class="panel-desc">A list of all registered users on your store. You can search for and dive into their specific properties.</p>
    </div>
</div>

<div class="panel-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search user by name or email..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>

    <?php if (count($usersList) > 0): ?>
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">User ID</th>
                        <th>Name</th>
                        <th>Email Address</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th>Joined Date</th>
                        <th style="width: 100px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($usersList as $userRow): ?>
                        <tr>
                            <td>
                                <span style="font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-secondary-color);">
                                    #<?php echo sanitizeInput($userRow['id']); ?>
                                </span>
                            </td>
                            <td>
                                <div style="display: flex; align-items: center; gap: 0.75rem;">
                                    <div class="admin-user-avatar">
                                        <?php echo substr(sanitizeInput($userRow['full_name']), 0, 1); ?>
                                    </div>
                                    <span style="font-weight: 500;"><?php echo sanitizeInput($userRow['full_name']); ?></span>
                                </div>
                            </td>
                            <td><?php echo sanitizeInput($userRow['email']); ?></td>
                            <td>
                                <?php echo !empty($userRow['phone_number']) ? sanitizeInput($userRow['phone_number']) : '<span style="color: #c4c7c5;">—</span>'; ?>
                            </td>
                            <td>
                                <?php if ((int)$userRow['is_admin'] === 1): ?>
                                    <span class="badge badge-success">Administrator</span>
                                <?php else: ?>
                                    <span class="badge badge-info">Customer</span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php echo date('Y-m-d', strtotime($userRow['created_at'])); ?>
                            </td>
                            <td style="text-align: center;">
                                <div class="admin-action-btn-group" style="justify-content: center;">
                                    <a href="user-details.php?id=<?php echo $userRow['id']; ?>" class="btn-icon" title="View details">
                                        <span class="material-symbols-rounded">visibility</span>
                                    </a>
                                </div>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php else: ?>
        <div class="empty-state">
            <div class="empty-icon">
                <span class="material-symbols-rounded">group</span>
            </div>
            <h3 class="empty-title">No users found</h3>
            <p class="empty-desc">No user profiles matched your search criteria.</p>
        </div>
    <?php endif; ?>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
